import { supabase } from './supabase';
import { Menu, Room, Participant, DailyLog, RoomStatus, Deck, CustomDishInput } from './types';
import { estimateDishCarbon } from './sustainability';

// Utility to generate 6-character room code like KIN482
export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'KIN';
  for (let i = 0; i < 3; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// 1. Create Room & Host Participant
export async function createRoom(
  hostNickname: string,
  avatarEmoji: string,
  vetoRestrictions: string[],
  customDeckId?: string | null
): Promise<{ room: Room; participant: Participant }> {
  const code = generateRoomCode();
  
  let deckId = customDeckId;
  if (!deckId) {
    // Get default deck
    const { data: deck } = await supabase
      .from('decks')
      .select('id')
      .limit(1)
      .single();

    deckId = deck?.id || 'd1111111-1111-1111-1111-111111111111';
  }

  // Create room
  const { data: room, error: roomError } = await supabase
    .from('rooms')
    .insert({
      room_code: code,
      host_nickname: hostNickname,
      deck_id: deckId,
      status: 'lobby',
    })
    .select()
    .single();

  if (roomError || !room) {
    throw new Error(roomError?.message || 'Failed to create room');
  }

  // Create host participant
  const { data: participant, error: pError } = await supabase
    .from('participants')
    .insert({
      room_id: room.id,
      nickname: hostNickname,
      avatar_emoji: avatarEmoji,
      veto_restrictions: vetoRestrictions,
      is_ready: true,
    })
    .select()
    .single();

  if (pError || !participant) {
    throw new Error(pError?.message || 'Failed to join room as host');
  }

  return { room, participant };
}

// 2. Join Room by Code
export async function joinRoom(roomCode: string, nickname: string, avatarEmoji: string, vetoRestrictions: string[]): Promise<{ room: Room; participant: Participant }> {
  const cleanCode = roomCode.trim().toUpperCase();

  const { data: room, error: roomError } = await supabase
    .from('rooms')
    .select('*')
    .eq('room_code', cleanCode)
    .single();

  if (roomError || !room) {
    throw new Error('ไม่พบห้องนี้ กรุณาตรวจสอบรหัสห้องอีกครั้ง');
  }

  if (room.status === 'finished') {
    throw new Error('ห้องนี้สิ้นสุดการโหวตไปแล้ว');
  }

  const { data: participant, error: pError } = await supabase
    .from('participants')
    .insert({
      room_id: room.id,
      nickname,
      avatar_emoji: avatarEmoji,
      veto_restrictions: vetoRestrictions,
      is_ready: false,
    })
    .select()
    .single();

  if (pError || !participant) {
    throw new Error(pError?.message || 'ไม่สามารถเข้าร่วมห้องได้');
  }

  return { room, participant };
}

// 3. Get Participants in Room
export async function getRoomParticipants(roomId: string): Promise<Participant[]> {
  const { data, error } = await supabase
    .from('participants')
    .select('*')
    .eq('room_id', roomId)
    .order('joined_at', { ascending: true });

  if (error) throw error;
  return data || [];
}

// 4. Update Participant Ready / Veto
export async function updateParticipant(participantId: string, updates: Partial<Participant>): Promise<void> {
  const { error } = await supabase
    .from('participants')
    .update(updates)
    .eq('id', participantId);

  if (error) throw error;
}

// 5. Start Swiping Phase (Host Only)
export async function startSwiping(roomId: string): Promise<void> {
  const { error } = await supabase
    .from('rooms')
    .update({ status: 'swiping', updated_at: new Date().toISOString() })
    .eq('id', roomId);

  if (error) throw error;
}

// 6. Fetch Filtered Menus for Deck & Room Veto
export async function getFilteredMenusForRoom(roomId: string, deckId?: string | null): Promise<Menu[]> {
  // 1. Fetch all participants to collect aggregated veto tags
  const participants = await getRoomParticipants(roomId);
  const allVetos = new Set<string>();
  participants.forEach(p => {
    (p.veto_restrictions || []).forEach(v => allVetos.add(v));
  });

  // Determine deck id from parameter or room record
  let targetDeckId = deckId;
  if (!targetDeckId) {
    const { data: roomData } = await supabase
      .from('rooms')
      .select('deck_id')
      .eq('id', roomId)
      .single();
    targetDeckId = roomData?.deck_id;
  }

  // 2. Fetch menus in deck (or fallback to all menus)
  let allMenus: Menu[] = [];
  if (targetDeckId) {
    allMenus = await getDeckMenus(targetDeckId);
  }

  if (allMenus.length === 0) {
    const { data, error } = await supabase.from('menus').select('*');
    if (error || !data) throw error || new Error('Failed to fetch menus');
    allMenus = data;
  }

  // 3. Apply Collaborative Veto logic
  let filtered = allMenus.filter(menu => {
    const tags = menu.tags || [];

    if (allVetos.has('no_spicy') && tags.includes('spicy')) return false;
    if (allVetos.has('no_beef') && tags.includes('beef')) return false;
    if (allVetos.has('no_pork') && tags.includes('pork')) return false;
    if (allVetos.has('no_seafood') && (tags.includes('seafood') || tags.includes('prawn') || tags.includes('fish'))) return false;
    if (allVetos.has('halal') && !tags.includes('halal') && !tags.includes('vegetarian') && !tags.includes('vegan')) return false;
    if (allVetos.has('vegetarian') && !tags.includes('vegetarian') && !tags.includes('vegan')) return false;
    if (allVetos.has('budget_friendly') && !tags.includes('budget_friendly')) return false;
    if (allVetos.has('low_carbon') && !tags.includes('low_carbon') && (menu.carbon_kg_co2e && menu.carbon_kg_co2e > 2.0)) return false;

    return true;
  });

  // 4. Neutral Dishes Auto-Fill if too few dishes
  if (filtered.length < 5) {
    const neutralDishes = allMenus.filter(m => m.is_neutral_dish && !filtered.some(f => f.id === m.id));
    filtered = [...filtered, ...neutralDishes];
  }

  // Fallback to all menus if somehow 0
  if (filtered.length === 0) {
    filtered = allMenus;
  }

  return filtered;
}

// 7. Record Swipe
export async function submitSwipe(
  roomId: string,
  participantId: string,
  menuId: string,
  action: 'pass' | 'like' | 'super_like'
): Promise<boolean> {
  const scoreWeight = action === 'super_like' ? 2 : action === 'like' ? 1 : 0;

  const { error } = await supabase
    .from('swipes')
    .upsert({
      room_id: roomId,
      participant_id: participantId,
      menu_id: menuId,
      action,
      score_weight: scoreWeight,
    }, { onConflict: 'room_id,participant_id,menu_id' });

  if (error) {
    console.error('Error submitting swipe:', error);
    return false;
  }

  return true;
}

// 8. Re-roll Room
export async function rerollRoom(roomId: string): Promise<void> {
  // Clear old swipes for this room
  await supabase.from('swipes').delete().eq('room_id', roomId);

  // Set status back to swiping
  await supabase
    .from('rooms')
    .update({
      status: 'swiping',
      matched_menu_id: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', roomId);
}

// 9. Fetch Matched Menu
export async function getMatchedMenu(menuId: string): Promise<Menu | null> {
  const { data, error } = await supabase
    .from('menus')
    .select('*')
    .eq('id', menuId)
    .single();

  if (error) return null;
  return data;
}

// 10. Log Daily Intake ("ฉันกินจานนี้")
export async function logDailyMeal(
  userIdentifier: string,
  menuId: string,
  extraCalories: number,
  baseCalories: number,
  protein: number,
  options?: {
    isZeroWaste?: boolean;
    portionSize?: string;
    savedFoodWasteG?: number;
    carbonKgCo2e?: number;
  }
): Promise<DailyLog> {
  const totalCalories = baseCalories + extraCalories;

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('กรุณาเข้าสู่ระบบก่อนบันทึกมื้ออาหาร');

  const { data, error } = await supabase
    .from('users_daily_logs')
    .insert({
      user_identifier: user.id,
      user_id: user.id,
      menu_id: menuId,
      extra_calories: extraCalories,
      total_calories: totalCalories,
      total_protein_g: protein,
      is_zero_waste: options?.isZeroWaste ?? false,
      portion_size: options?.portionSize ?? 'regular',
      saved_food_waste_g: options?.savedFoodWasteG ?? 0,
      carbon_kg_co2e: options?.carbonKgCo2e ?? 0,
    })
    .select('*, menus(*)')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to log daily meal');
  }

  return data as DailyLog;
}

// 11. Fetch Today's Logs for user
export async function getDailyLogs(userIdentifier?: string): Promise<DailyLog[]> {
  const today = new Date().toISOString().split('T')[0];

  const { data: { user } } = await supabase.auth.getUser();
  const effectiveIdentifier = user?.id || userIdentifier;
  if (!effectiveIdentifier) return [];

  const { data, error } = await supabase
    .from('users_daily_logs')
    .select('*, menus(*)')
    .eq('user_id', effectiveIdentifier)
    .eq('log_date', today)
    .order('logged_at', { ascending: false });

  if (error) {
    console.error('Error fetching daily logs:', error);
    return [];
  }

  return (data || []) as DailyLog[];
}

// 12. Fetch All Public Decks with Dish Counts
export async function getPublicDecks(): Promise<Deck[]> {
  const { data: decks, error } = await supabase
    .from('decks')
    .select('*, deck_menus(count)')
    .order('created_at', { ascending: false });

  if (error || !decks) {
    console.error('Error fetching decks:', error);
    return [];
  }

  return decks.map((d: any) => ({
    id: d.id,
    title: d.title,
    deck_code: d.deck_code,
    description: d.description,
    is_public: d.is_public,
    created_at: d.created_at,
    dish_count: d.deck_menus?.[0]?.count ?? 0,
  }));
}

export async function resolveRoomRound(roomId: string, menuCount: number): Promise<{ status: 'matched' | 'finished' | 'swiping'; matched_menu_id: string | null }> {
  const { data, error } = await supabase.rpc('resolve_room_round', { p_room_id: roomId, p_menu_count: menuCount });
  if (error) throw error;
  const result = Array.isArray(data) ? data[0] : data;
  return result ?? { status: 'swiping', matched_menu_id: null };
}

// 13. Fetch Single Deck by Code
export async function getDeckByCode(code: string): Promise<Deck | null> {
  const cleanCode = code.trim().toUpperCase();
  const { data, error } = await supabase
    .from('decks')
    .select('*, deck_menus(count)')
    .eq('deck_code', cleanCode)
    .single();

  if (error || !data) return null;

  return {
    id: data.id,
    title: data.title,
    deck_code: data.deck_code,
    description: data.description,
    is_public: data.is_public,
    created_at: data.created_at,
    dish_count: (data as any).deck_menus?.[0]?.count ?? 0,
  };
}

// 14. Fetch All Menus in a Deck
export async function getDeckMenus(deckId: string): Promise<Menu[]> {
  const { data, error } = await supabase
    .from('deck_menus')
    .select('menu_id, menus(*)')
    .eq('deck_id', deckId);

  if (error || !data) return [];
  return data.map((item: any) => item.menus).filter(Boolean) as Menu[];
}

// 15. Upload Dish Image to Supabase Storage
export async function uploadDishImage(uri: string): Promise<string> {
  const fileExt = uri.split('.').pop()?.split('?')[0]?.toLowerCase() || 'jpg';
  const cleanExt = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(fileExt) ? fileExt : 'jpg';
  const fileName = `dish_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${cleanExt}`;
  const filePath = `uploads/${fileName}`;

  const response = await fetch(uri);
  const blob = await response.blob();

  const { error: uploadError } = await supabase.storage
    .from('dish-images')
    .upload(filePath, blob, {
      contentType: `image/${cleanExt === 'jpg' ? 'jpeg' : cleanExt}`,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`อัปโหลดรูปภาพไม่สำเร็จ: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from('dish-images').getPublicUrl(filePath);
  return data.publicUrl;
}

// 16. Create Custom Deck
export async function createCustomDeck(params: {
  title: string;
  description?: string;
  isPublic?: boolean;
  selectedMenuIds?: string[];
  newDishes?: CustomDishInput[];
}): Promise<Deck> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('กรุณาเข้าสู่ระบบก่อนสร้างสำรับอาหาร');

  // Generate random 4-character suffix for Deck code like DECK-A8K2
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  const deckCode = `DECK-${rand}`;

  // 1. Insert new dishes into menus if provided
  const addedMenuIds: string[] = [];
  if (params.newDishes && params.newDishes.length > 0) {
    const dishesToInsert = params.newDishes.map((d) => ({
      name_th: d.name_th.trim(),
      name_en: d.name_en?.trim() || null,
      category: d.category || 'custom',
      image_url: d.image_url || null,
      tags: d.tags || [],
      calories: Number(d.calories) || 400,
      protein_g: Number(d.protein_g) || 15,
      carbs_g: Number(d.carbs_g) || 45,
      fat_g: Number(d.fat_g) || 12,
      sodium_mg: Number(d.sodium_mg) || 600,
      is_neutral_dish: d.is_neutral_dish ?? false,
      carbon_kg_co2e: d.carbon_kg_co2e !== undefined ? Number(d.carbon_kg_co2e) : estimateDishCarbon(d.tags || [], d.category || ''),
      owner_id: user.id,
    }));

    const { data: insertedMenus, error: menuErr } = await supabase
      .from('menus')
      .insert(dishesToInsert)
      .select('id');

    if (menuErr) {
      throw new Error(`เพิ่มเมนูอาหารไม่สำเร็จ: ${menuErr.message}`);
    }

    if (insertedMenus) {
      insertedMenus.forEach((m) => addedMenuIds.push(m.id));
    }
  }

  // 2. Insert Deck record
  const { data: deck, error: deckErr } = await supabase
    .from('decks')
    .insert({
      title: params.title.trim(),
      deck_code: deckCode,
      description: params.description?.trim() || null,
      is_public: params.isPublic ?? true,
      owner_id: user.id,
    })
    .select()
    .single();

  if (deckErr || !deck) {
    throw new Error(`สร้างสำรับไม่สำเร็จ: ${deckErr?.message || 'Unknown error'}`);
  }

  // 3. Link existing and new dishes in deck_menus
  const allMenuIds = Array.from(new Set([...(params.selectedMenuIds || []), ...addedMenuIds]));
  if (allMenuIds.length > 0) {
    const relations = allMenuIds.map((menuId) => ({
      deck_id: deck.id,
      menu_id: menuId,
    }));

    const { error: linkErr } = await supabase.from('deck_menus').insert(relations);
    if (linkErr) {
      console.error('Error linking deck menus:', linkErr);
    }
  }

  return {
    ...deck,
    dish_count: allMenuIds.length,
  };
}

// 17. Supabase Authentication Helpers
export async function getSessionUser() {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) return session.user;
    const { data: { user } } = await supabase.auth.getUser();
    return user || null;
  } catch (err) {
    console.error('Error fetching session user:', err);
    return null;
  }
}

export async function signInWithEmail(email: string, password: string) {
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });
  if (error) throw error;
  return data.user;
}

export async function signUpWithEmail(email: string, password: string) {
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
  });
  if (error) throw error;

  // If session was not immediately issued, sign in automatically
  if (!data.session) {
    try {
      const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (!signInErr && signInData.user) {
        return signInData.user;
      }
    } catch {
      // Ignore fallback error
    }
  }

  return data.user;
}

export async function signOutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// ====================================================================
// ADMIN OPERATIONS (CRUD FOR MENUS & DECKS)
// ====================================================================

// 18. Admin: Fetch All Menus
export async function fetchAllMenusAdmin(): Promise<Menu[]> {
  const { data, error } = await supabase
    .from('menus')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`โหลดรายการเมนูไม่สำเร็จ: ${error.message}`);
  }
  return (data || []) as Menu[];
}

// Helper to upload multiple images concurrently
export async function uploadDishImages(uris: string[]): Promise<string[]> {
  const uploadPromises = uris.map((uri) => uploadDishImage(uri));
  return Promise.all(uploadPromises);
}

// 19. Admin: Create Menu
export async function createMenuAdmin(menu: {
  name_th: string;
  name_en?: string | null;
  category?: string;
  image_url?: string | null;
  image_urls?: string[];
  tags?: string[];
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  sodium_mg: number;
  is_neutral_dish?: boolean;
  carbon_kg_co2e?: number;
}): Promise<Menu> {
  const primaryImageUrl = (menu.image_urls && menu.image_urls.length > 0)
    ? menu.image_urls[0]
    : (menu.image_url?.trim() || null);

  const cleanImageUrls = (menu.image_urls && menu.image_urls.length > 0)
    ? menu.image_urls.filter(Boolean)
    : (primaryImageUrl ? [primaryImageUrl] : []);

  const { data, error } = await supabase
    .from('menus')
    .insert({
      name_th: menu.name_th.trim(),
      name_en: menu.name_en?.trim() || null,
      category: menu.category?.trim() || 'general',
      image_url: primaryImageUrl,
      image_urls: cleanImageUrls,
      tags: menu.tags || [],
      calories: Number(menu.calories) || 0,
      protein_g: Number(menu.protein_g) || 0,
      carbs_g: Number(menu.carbs_g) || 0,
      fat_g: Number(menu.fat_g) || 0,
      sodium_mg: Number(menu.sodium_mg) || 0,
      is_neutral_dish: menu.is_neutral_dish ?? false,
      carbon_kg_co2e: Number(menu.carbon_kg_co2e) || 2.5,
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(`เพิ่มเมนูอาหารไม่สำเร็จ: ${error?.message}`);
  }
  return data as Menu;
}

// 20. Admin: Update Menu
export async function updateMenuAdmin(
  id: string,
  menu: {
    name_th: string;
    name_en?: string | null;
    category?: string;
    image_url?: string | null;
    image_urls?: string[];
    tags?: string[];
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    sodium_mg: number;
    is_neutral_dish?: boolean;
    carbon_kg_co2e?: number;
  }
): Promise<Menu> {
  const primaryImageUrl = (menu.image_urls && menu.image_urls.length > 0)
    ? menu.image_urls[0]
    : (menu.image_url?.trim() || null);

  const cleanImageUrls = (menu.image_urls && menu.image_urls.length > 0)
    ? menu.image_urls.filter(Boolean)
    : (primaryImageUrl ? [primaryImageUrl] : []);

  const { data, error } = await supabase
    .from('menus')
    .update({
      name_th: menu.name_th.trim(),
      name_en: menu.name_en?.trim() || null,
      category: menu.category?.trim() || 'general',
      image_url: primaryImageUrl,
      image_urls: cleanImageUrls,
      tags: menu.tags || [],
      calories: Number(menu.calories) || 0,
      protein_g: Number(menu.protein_g) || 0,
      carbs_g: Number(menu.carbs_g) || 0,
      fat_g: Number(menu.fat_g) || 0,
      sodium_mg: Number(menu.sodium_mg) || 0,
      is_neutral_dish: menu.is_neutral_dish ?? false,
      carbon_kg_co2e: Number(menu.carbon_kg_co2e) || 2.5,
    })
    .eq('id', id)
    .select()
    .single();

  if (error || !data) {
    throw new Error(`แก้ไขเมนูอาหารไม่สำเร็จ: ${error?.message}`);
  }
  return data as Menu;
}

// 21. Admin: Delete Menu
export async function deleteMenuAdmin(id: string): Promise<void> {
  const { error } = await supabase
    .from('menus')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`ลบเมนูอาหารไม่สำเร็จ: ${error.message}`);
  }
}

// 22. Admin: Fetch All Decks
export async function fetchAllDecksAdmin(): Promise<Deck[]> {
  const { data, error } = await supabase
    .from('decks')
    .select('*, deck_menus(count)')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`โหลดรายการสำรับไม่สำเร็จ: ${error.message}`);
  }
  return (data || []).map((d: any) => ({
    id: d.id,
    title: d.title,
    deck_code: d.deck_code,
    description: d.description,
    is_public: d.is_public,
    created_at: d.created_at,
    dish_count: d.deck_menus?.[0]?.count ?? 0,
  }));
}

// 23. Admin: Get Deck Menu IDs
export async function getDeckMenuIds(deckId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('deck_menus')
    .select('menu_id')
    .eq('deck_id', deckId);

  if (error || !data) return [];
  return data.map((item: any) => item.menu_id);
}

// 24. Admin: Create Deck
export async function createDeckAdmin(
  deck: { title: string; deck_code?: string; description?: string; is_public?: boolean },
  menuIds: string[]
): Promise<Deck> {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  const deckCode = deck.deck_code?.trim() || `DECK-${rand}`;

  const { data, error } = await supabase
    .from('decks')
    .insert({
      title: deck.title.trim(),
      deck_code: deckCode,
      description: deck.description?.trim() || null,
      is_public: deck.is_public ?? true,
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(`สร้างสำรับไม่สำเร็จ: ${error?.message}`);
  }

  if (menuIds.length > 0) {
    const relations = menuIds.map((mId) => ({
      deck_id: data.id,
      menu_id: mId,
    }));
    await supabase.from('deck_menus').insert(relations);
  }

  return {
    ...data,
    dish_count: menuIds.length,
  };
}

// 25. Admin: Update Deck
export async function updateDeckAdmin(
  deckId: string,
  deck: { title: string; deck_code: string; description?: string; is_public?: boolean },
  menuIds: string[]
): Promise<void> {
  const { error } = await supabase
    .from('decks')
    .update({
      title: deck.title.trim(),
      deck_code: deck.deck_code.trim(),
      description: deck.description?.trim() || null,
      is_public: deck.is_public ?? true,
    })
    .eq('id', deckId);

  if (error) {
    throw new Error(`อัปเดตสำรับไม่สำเร็จ: ${error.message}`);
  }

  // Clear existing links and re-insert
  await supabase.from('deck_menus').delete().eq('deck_id', deckId);

  if (menuIds.length > 0) {
    const relations = menuIds.map((mId) => ({
      deck_id: deckId,
      menu_id: mId,
    }));
    const { error: relError } = await supabase.from('deck_menus').insert(relations);
    if (relError) {
      console.error('Error updating deck_menus:', relError);
    }
  }
}

// 26. Admin: Delete Deck
export async function deleteDeckAdmin(deckId: string): Promise<void> {
  const { error } = await supabase
    .from('decks')
    .delete()
    .eq('id', deckId);

  if (error) {
    throw new Error(`ลบสำรับไม่สำเร็จ: ${error.message}`);
  }
}
