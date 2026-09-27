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
): Promise<void> {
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
  }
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

  // Prefer authenticated user id if logged in
  const { data: { user } } = await supabase.auth.getUser();
  const effectiveIdentifier = user?.id || userIdentifier;

  const { data, error } = await supabase
    .from('users_daily_logs')
    .insert({
      user_identifier: effectiveIdentifier,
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

  // Prefer authenticated user id if logged in
  const { data: { user } } = await supabase.auth.getUser();
  const effectiveIdentifier = user?.id || userIdentifier || 'guest';

  const { data, error } = await supabase
    .from('users_daily_logs')
    .select('*, menus(*)')
    .eq('user_identifier', effectiveIdentifier)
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
