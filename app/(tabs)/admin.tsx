import { confirmInBrowser, showAlert } from '@/lib/alerts';
import { getMenuName, useLanguage } from '@/lib/language';
import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Image,
  Dimensions,
  Platform,
} from 'react-native';
import { platformShadow } from '@/lib/platformShadow';
import { Text, TextInput, View } from '@/components/Themed';
import { Menu, Deck } from '@/lib/types';
import {
  fetchAllMenusAdmin,
  createMenuAdmin,
  updateMenuAdmin,
  deleteMenuAdmin,
  fetchAllDecksAdmin,
  getDeckMenuIds,
  createDeckAdmin,
  updateDeckAdmin,
  deleteDeckAdmin,
  uploadDishImage,
  uploadDishImages,
} from '@/lib/api';
import { ADMIN_CONFIG } from '@/constants/AdminConfig';
import { feedback } from '@/lib/feedback';
import Colors from '@/constants/Colors';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { getSessionUser, signOutUser } from '@/lib/api';
import AuthModal from '@/components/AuthModal';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const COMMON_TAGS = [
  'spicy',
  'non_spicy',
  'pork',
  'chicken',
  'beef',
  'seafood',
  'halal',
  'vegetarian',
  'healthy',
  'noodles',
  'rice',
  'soup',
  'fried',
];

const COMMON_CATEGORIES = [
  'general',
  'street_food',
  'noodles',
  'rice_dishes',
  'seafood',
  'healthy',
  'dessert',
  'beverage',
];

const CATEGORY_INFO_MAP: Record<string, { label: string; icon: string }> = {
  all: { label: 'ทุกหมวดหมู่', icon: '🍽️' },
  general: { label: 'ทั่วไป', icon: '🍱' },
  street_food: { label: 'สตรีทฟู้ด', icon: '🍢' },
  noodles: { label: 'ก๋วยเตี๋ยว/เส้น', icon: '🍜' },
  rice_dishes: { label: 'อาหารจานเดียว/ข้าว', icon: '🍛' },
  seafood: { label: 'ซีฟู้ด/ทะเล', icon: '🦐' },
  healthy: { label: 'สุขภาพ/คลีน', icon: '🥗' },
  dessert: { label: 'ของหวาน', icon: '🍰' },
  beverage: { label: 'เครื่องดื่ม', icon: '🥤' },
};

export default function AdminScreen() {
  const { language } = useLanguage();
  // 1. Check if Admin is enabled
  const isAdminEnabled = ADMIN_CONFIG.ENABLE_ADMIN;

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // 3. Admin Active Sub-tab ('menus' | 'decks')
  const [activeTab, setActiveTab] = useState<'menus' | 'decks'>('menus');

  // 4. Data states
  const [menus, setMenus] = useState<Menu[]>([]);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [loading, setLoading] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [deckSearch, setDeckSearch] = useState('');

  // 5. Menu Modal State
  const [menuModalVisible, setMenuModalVisible] = useState(false);
  const [editingMenu, setEditingMenu] = useState<Menu | null>(null);
  const [menuNameTh, setMenuNameTh] = useState('');
  const [menuNameEn, setMenuNameEn] = useState('');
  const [menuCategory, setMenuCategory] = useState('general');
  const [menuImageUrls, setMenuImageUrls] = useState<string[]>([]);
  const [customImageUrlInput, setCustomImageUrlInput] = useState('');
  const [menuCalories, setMenuCalories] = useState('400');
  const [menuProtein, setMenuProtein] = useState('15');
  const [menuCarbs, setMenuCarbs] = useState('50');
  const [menuFat, setMenuFat] = useState('12');
  const [menuSodium, setMenuSodium] = useState('600');
  const [menuCarbon, setMenuCarbon] = useState('2.5');
  const [menuTags, setMenuTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingMenu, setSavingMenu] = useState(false);

  // 6. Deck Modal State
  const [deckModalVisible, setDeckModalVisible] = useState(false);
  const [editingDeck, setEditingDeck] = useState<Deck | null>(null);
  const [deckTitle, setDeckTitle] = useState('');
  const [deckCode, setDeckCode] = useState('');
  const [deckDesc, setDeckDesc] = useState('');
  const [deckIsPublic, setDeckIsPublic] = useState(true);
  const [selectedDeckMenuIds, setSelectedDeckMenuIds] = useState<string[]>([]);
  const [deckMenuSearch, setDeckMenuSearch] = useState('');
  const [deckMenuCategory, setDeckMenuCategory] = useState<string>('all');
  const [deckMenuFilterTab, setDeckMenuFilterTab] = useState<'all' | 'selected'>('all');
  const [deckMenuPickerModalVisible, setDeckMenuPickerModalVisible] = useState(false);
  const [savingDeck, setSavingDeck] = useState(false);
  const [loadingDeckMenus, setLoadingDeckMenus] = useState(false);

  useEffect(() => {
    getSessionUser().then(setCurrentUser);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setCurrentUser(session?.user ?? null));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    setCheckingAdmin(true);
    setIsAdmin(false);
    if (!currentUser) { setCheckingAdmin(false); return; }
    supabase.from('admin_users').select('user_id').eq('user_id', currentUser.id).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) console.warn('Admin membership check failed:', error.message);
        setIsAdmin(Boolean(data));
        setCheckingAdmin(false);
      });
    return () => { active = false; };
  }, [currentUser?.id]);

  // Fetch initial data only after server-side admin membership is confirmed.
  useEffect(() => {
    if (isAdmin) {
      loadData();
    }
  }, [isAdmin]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [fetchedMenus, fetchedDecks] = await Promise.all([
        fetchAllMenusAdmin(),
        fetchAllDecksAdmin(),
      ]);
      setMenus(fetchedMenus);
      setDecks(fetchedDecks);
    } catch (err: any) {
      console.error('Error loading admin data:', err);
      showAlert('ข้อผิดพลาด', err?.message || 'ไม่สามารถโหลดข้อมูลได้');
    } finally {
      setLoading(false);
    }
  };

  const handleLock = async () => {
    feedback.light();
    await signOutUser();
    setCurrentUser(null);
    setIsAdmin(false);
  };

  // Multi-Image Picker & Upload (up to 6 images)
  const handlePickImages = async () => {
    feedback.selection();
    if (menuImageUrls.length >= 6) {
      showAlert('ครบจำนวนแล้ว', 'สามารถเพิ่มรูปได้สูงสุด 6 รูปต่อหนึ่งเมนู');
      return;
    }

    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        showAlert('สิทธิ์การเข้าถึง', 'กรุณาอนุญาตให้แอปเข้าถึงคลังรูปภาพเพื่อเลือกรูปอาหาร');
        return;
      }

      const remainingSlots = 6 - menuImageUrls.length;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remainingSlots,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setUploadingImage(true);
        const uris = result.assets.map((asset) => asset.uri);
        const uploadedUrls = await uploadDishImages(uris);
        setMenuImageUrls((prev) => [...prev, ...uploadedUrls].slice(0, 6));
        feedback.success();
        showAlert('สำเร็จ', `อัปโหลด ${uploadedUrls.length} รูปภาพเรียบร้อยแล้ว`);
      }
    } catch (err: any) {
      console.error('Upload image error:', err);
      showAlert('ข้อผิดพลาด', `อัปโหลดรูปไม่สำเร็จ: ${err?.message || ''}`);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddCustomImageUrl = () => {
    const trimmed = customImageUrlInput.trim();
    if (!trimmed) return;
    if (menuImageUrls.length >= 6) {
      showAlert('ครบจำนวนแล้ว', 'สามารถเพิ่มรูปได้สูงสุด 6 รูปต่อเมนู');
      return;
    }
    setMenuImageUrls((prev) => [...prev, trimmed]);
    setCustomImageUrlInput('');
    feedback.selection();
  };

  const handleRemoveImage = (indexToRemove: number) => {
    feedback.selection();
    setMenuImageUrls((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSetCoverImage = (indexToMakeCover: number) => {
    feedback.selection();
    setMenuImageUrls((prev) => {
      const target = prev[indexToMakeCover];
      const rest = prev.filter((_, idx) => idx !== indexToMakeCover);
      return [target, ...rest];
    });
  };

  // Menu Form Handlers
  const handleOpenAddMenu = () => {
    feedback.selection();
    setEditingMenu(null);
    setMenuNameTh('');
    setMenuNameEn('');
    setMenuCategory('general');
    setMenuImageUrls([]);
    setCustomImageUrlInput('');
    setMenuCalories('400');
    setMenuProtein('15');
    setMenuCarbs('50');
    setMenuFat('12');
    setMenuSodium('600');
    setMenuCarbon('2.5');
    setMenuTags([]);
    setCustomTagInput('');
    setMenuModalVisible(true);
  };

  const handleOpenEditMenu = (menu: Menu) => {
    feedback.selection();
    setEditingMenu(menu);
    setMenuNameTh(menu.name_th);
    setMenuNameEn(menu.name_en || '');
    setMenuCategory(menu.category || 'general');

    const urls = (menu.image_urls && menu.image_urls.length > 0)
      ? menu.image_urls
      : (menu.image_url ? [menu.image_url] : []);
    setMenuImageUrls(urls);
    setCustomImageUrlInput('');

    setMenuCalories(String(menu.calories || 400));
    setMenuProtein(String(menu.protein_g || 15));
    setMenuCarbs(String(menu.carbs_g || 50));
    setMenuFat(String(menu.fat_g || 12));
    setMenuSodium(String(menu.sodium_mg || 600));
    setMenuCarbon(String(menu.carbon_kg_co2e ?? 2.5));
    setMenuTags(menu.tags || []);
    setCustomTagInput('');
    setMenuModalVisible(true);
  };

  const handleToggleTag = (tag: string) => {
    feedback.selection();
    setMenuTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAddCustomTag = () => {
    const trimmed = customTagInput.trim().toLowerCase();
    if (trimmed && !menuTags.includes(trimmed)) {
      setMenuTags((prev) => [...prev, trimmed]);
      setCustomTagInput('');
    }
  };

  const handleSaveMenu = async () => {
    if (!menuNameTh.trim()) {
      showAlert('กรุณากรอกข้อมูล', 'กรุณาระบุชื่ออาหาร (ภาษาไทย)');
      return;
    }

    setSavingMenu(true);
    feedback.selection();
    try {
      const payload = {
        name_th: menuNameTh.trim(),
        name_en: menuNameEn.trim() || null,
        category: menuCategory.trim() || 'general',
        image_url: menuImageUrls[0] || null,
        image_urls: menuImageUrls,
        tags: menuTags,
        calories: parseInt(menuCalories) || 0,
        protein_g: parseFloat(menuProtein) || 0,
        carbs_g: parseFloat(menuCarbs) || 0,
        fat_g: parseFloat(menuFat) || 0,
        sodium_mg: parseInt(menuSodium) || 0,
        carbon_kg_co2e: parseFloat(menuCarbon) || 2.5,
      };

      if (editingMenu) {
        const updated = await updateMenuAdmin(editingMenu.id, payload);
        setMenus((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
        feedback.success();
        showAlert('สำเร็จ', 'แก้ไขเมนูเรียบร้อยแล้ว');
      } else {
        const created = await createMenuAdmin(payload);
        setMenus((prev) => [created, ...prev]);
        feedback.success();
        showAlert('สำเร็จ', 'เพิ่มเมนูใหม่เรียบร้อยแล้ว');
      }
      setMenuModalVisible(false);
    } catch (err: any) {
      console.error('Save menu error:', err);
      showAlert('ข้อผิดพลาด', err?.message || 'ไม่สามารถบันทึกเมนูอาหารได้');
    } finally {
      setSavingMenu(false);
    }
  };

  const handleDeleteMenu = (menu: Menu) => {
    const doDelete = async () => {
      try {
        setLoading(true);
        await deleteMenuAdmin(menu.id);
        setMenus((prev) => prev.filter((m) => m.id !== menu.id));
        feedback.success();
        showAlert('สำเร็จ', `ลบเมนู "${getMenuName(menu, language)}" เรียบร้อยแล้ว`);
      } catch (err: any) {
        console.error('Delete menu error:', err);
        showAlert('ข้อผิดพลาด', err?.message || 'ไม่สามารถลบเมนูอาหารได้');
      } finally {
        setLoading(false);
      }
    };

    if (Platform.OS === 'web') {
      if (confirmInBrowser(`ยืนยันการลบเมนู "${getMenuName(menu, language)}" หรือไม่?`)) {
        doDelete();
      }
    } else {
      showAlert(
        'ยืนยันการลบ',
        `คุณแน่ใจหรือไม่ว่าต้องการลบเมนู "${getMenuName(menu, language)}"?`,
        [
          { text: 'ยกเลิก', style: 'cancel' },
          { text: 'ลบข้อมูล', style: 'destructive', onPress: doDelete },
        ]
      );
    }
  };

  // Deck Form Handlers
  const handleOpenAddDeck = () => {
    feedback.selection();
    setEditingDeck(null);
    setDeckTitle('');
    setDeckCode('');
    setDeckDesc('');
    setDeckIsPublic(true);
    setSelectedDeckMenuIds([]);
    setDeckMenuSearch('');
    setDeckMenuCategory('all');
    setDeckMenuFilterTab('all');
    setDeckModalVisible(true);
  };

  const handleOpenEditDeck = async (deck: Deck) => {
    feedback.selection();
    setEditingDeck(deck);
    setDeckTitle(deck.title);
    setDeckCode(deck.deck_code);
    setDeckDesc(deck.description || '');
    setDeckIsPublic(deck.is_public);
    setDeckMenuSearch('');
    setDeckMenuCategory('all');
    setDeckMenuFilterTab('all');
    setDeckModalVisible(true);

    // Fetch assigned menu IDs
    setLoadingDeckMenus(true);
    try {
      const menuIds = await getDeckMenuIds(deck.id);
      setSelectedDeckMenuIds(menuIds);
    } catch (err) {
      console.error('Error fetching deck menus:', err);
    } finally {
      setLoadingDeckMenus(false);
    }
  };

  const handleToggleDeckMenu = (menuId: string) => {
    feedback.selection();
    setSelectedDeckMenuIds((prev) =>
      prev.includes(menuId) ? prev.filter((id) => id !== menuId) : [...prev, menuId]
    );
  };

  const handleSelectAllFiltered = () => {
    feedback.selection();
    const idsToAdd = filteredModalMenus.map((m) => m.id);
    setSelectedDeckMenuIds((prev) => Array.from(new Set([...prev, ...idsToAdd])));
  };

  const handleDeselectAllFiltered = () => {
    feedback.selection();
    const idsToRemove = new Set(filteredModalMenus.map((m) => m.id));
    setSelectedDeckMenuIds((prev) => prev.filter((id) => !idsToRemove.has(id)));
  };

  const handleClearAllSelected = () => {
    feedback.selection();
    setSelectedDeckMenuIds([]);
  };

  const handleSaveDeck = async () => {
    if (!deckTitle.trim()) {
      showAlert('กรุณากรอกข้อมูล', 'กรุณาระบุชื่อสำรับอาหาร');
      return;
    }

    setSavingDeck(true);
    feedback.selection();
    try {
      if (editingDeck) {
        await updateDeckAdmin(
          editingDeck.id,
          {
            title: deckTitle.trim(),
            deck_code: deckCode.trim() || editingDeck.deck_code,
            description: deckDesc.trim() || undefined,
            is_public: deckIsPublic,
          },
          selectedDeckMenuIds
        );
        feedback.success();
        showAlert('สำเร็จ', 'อัปเดตสำรับเรียบร้อยแล้ว');
      } else {
        await createDeckAdmin(
          {
            title: deckTitle.trim(),
            deck_code: deckCode.trim() || undefined,
            description: deckDesc.trim() || undefined,
            is_public: deckIsPublic,
          },
          selectedDeckMenuIds
        );
        feedback.success();
        showAlert('สำเร็จ', 'สร้างสำรับใหม่เรียบร้อยแล้ว');
      }
      setDeckModalVisible(false);
      loadData();
    } catch (err: any) {
      console.error('Save deck error:', err);
      showAlert('ข้อผิดพลาด', err?.message || 'ไม่สามารถบันทึกสำรับได้');
    } finally {
      setSavingDeck(false);
    }
  };

  const handleDeleteDeck = (deck: Deck) => {
    const doDelete = async () => {
      try {
        setLoading(true);
        await deleteDeckAdmin(deck.id);
        setDecks((prev) => prev.filter((d) => d.id !== deck.id));
        feedback.success();
        showAlert('สำเร็จ', `ลบสำรับ "${deck.title}" เรียบร้อยแล้ว`);
      } catch (err: any) {
        console.error('Delete deck error:', err);
        showAlert('ข้อผิดพลาด', err?.message || 'ไม่สามารถลบสำรับได้');
      } finally {
        setLoading(false);
      }
    };

    if (Platform.OS === 'web') {
      if (confirmInBrowser(`ยืนยันการลบสำรับ "${deck.title}" หรือไม่?`)) {
        doDelete();
      }
    } else {
      showAlert(
        'ยืนยันการลบสำรับ',
        `คุณแน่ใจหรือไม่ว่าต้องการลบสำรับ "${deck.title}"?`,
        [
          { text: 'ยกเลิก', style: 'cancel' },
          { text: 'ลบสำรับ', style: 'destructive', onPress: doDelete },
        ]
      );
    }
  };

  // Filtered lists
  const filteredMenus = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return menus;
    return menus.filter(
      (m) =>
        m.name_th.toLowerCase().includes(q) ||
        (m.name_en && m.name_en.toLowerCase().includes(q)) ||
        (m.category && m.category.toLowerCase().includes(q)) ||
        m.tags?.some((t) => t.toLowerCase().includes(q))
    );
  }, [menus, menuSearch]);

  const filteredDecks = useMemo(() => {
    const q = deckSearch.trim().toLowerCase();
    if (!q) return decks;
    return decks.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.deck_code.toLowerCase().includes(q) ||
        (d.description && d.description.toLowerCase().includes(q))
    );
  }, [decks, deckSearch]);

  const filteredModalMenus = useMemo(() => {
    let result = menus;

    // 1. Filter by Tab ('all' vs 'selected')
    if (deckMenuFilterTab === 'selected') {
      result = result.filter((m) => selectedDeckMenuIds.includes(m.id));
    }

    // 2. Filter by Category
    if (deckMenuCategory !== 'all') {
      result = result.filter((m) => (m.category || 'general') === deckMenuCategory);
    }

    // 3. Filter by Search Query (TH name, EN name, category, or tags)
    const q = deckMenuSearch.trim().toLowerCase();
    if (q) {
      result = result.filter(
        (m) =>
          m.name_th.toLowerCase().includes(q) ||
          (m.name_en && m.name_en.toLowerCase().includes(q)) ||
          (m.category && m.category.toLowerCase().includes(q)) ||
          m.tags?.some((t) => t.toLowerCase().includes(q))
      );
    }

    return result;
  }, [menus, deckMenuSearch, deckMenuCategory, deckMenuFilterTab, selectedDeckMenuIds]);

  // ====================================================================
  // 1. IF ADMIN IS DISABLED
  // ====================================================================
  if (!isAdminEnabled) {
    return (
      <View style={styles.disabledContainer}>
        <Text style={styles.disabledIcon}>🔒</Text>
        <Text style={styles.disabledTitle}>ระบบ Admin ถูกปิดใช้งานอยู่</Text>
        <Text style={styles.disabledDesc}>
          ระบบจัดการข้อมูลผู้ดูแลระบบถูกปิดอยู่ตามการตั้งค่า เพื่อความปลอดภัยในการใช้งานจริง
        </Text>
        <View style={styles.disabledTipBox}>
          <Text style={styles.disabledTipText}>
            💡 วิธีเปิดใช้งาน: แก้ไขไฟล์{' '}
            <Text style={{ fontWeight: '700', color: Colors.primary }}>
              constants/AdminConfig.ts
            </Text>
            {'\n'}โดยเปลี่ยน <Text style={{ fontWeight: '700' }}>ENABLE_ADMIN: true</Text>
          </Text>
        </View>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.replace('/')}
          activeOpacity={0.8}
        >
          <Text style={styles.backButtonText}>⬅️ กลับสู่หน้าหลัก</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ====================================================================
  // 2. Require authenticated membership from Supabase
  // ====================================================================
  if (checkingAdmin) {
    return <View style={styles.pinContainer}><ActivityIndicator size="large" color={Colors.primary} /><Text style={styles.pinSubtitle}>กำลังตรวจสอบสิทธิ์ผู้ดูแล…</Text></View>;
  }
  if (!isAdmin) {
    return (
      <View style={styles.pinContainer}>
        <View style={styles.pinCard}>
          <Text style={styles.pinIcon}>⚙️</Text>
          <Text style={styles.pinTitle}>{currentUser ? 'บัญชีนี้ยังไม่มีสิทธิ์ Admin' : 'เข้าสู่ระบบผู้ดูแล (Admin)'}</Text>
          <Text style={styles.pinSubtitle}>
            {currentUser ? 'ติดต่อผู้ดูแลระบบเพื่อเพิ่มบัญชีนี้ในรายชื่อ Admin' : 'เข้าสู่ระบบด้วยบัญชีที่ได้รับสิทธิ์ Admin เพื่อจัดการข้อมูล'}
          </Text>
          {!currentUser ? <TouchableOpacity style={styles.pinSubmitButton} onPress={() => setShowAuthModal(true)}><Text style={styles.pinSubmitText}>เข้าสู่ระบบ</Text></TouchableOpacity> : <TouchableOpacity style={styles.pinSubmitButton} onPress={handleLock}><Text style={styles.pinSubmitText}>ออกจากระบบ</Text></TouchableOpacity>}
        </View>
        <AuthModal visible={showAuthModal} onClose={() => setShowAuthModal(false)} title="เข้าสู่ระบบ Admin" subtitle="ใช้บัญชีที่ผู้ดูแลระบบอนุญาตไว้" onSuccess={(user) => { setCurrentUser(user); setShowAuthModal(false); }} />
      </View>
    );
  }

  // ====================================================================
  // 3. ADMIN DASHBOARD (UNLOCKED)
  // ====================================================================
  return (
    <View style={styles.container}>
      {/* Top Banner Bar */}
      <View style={styles.topBar}>
        <View style={{ backgroundColor: 'transparent' }}>
          <Text style={styles.topBarTitle}>⚙️ ระบบจัดการข้อมูล (Admin)</Text>
          <Text style={styles.topBarStatus}>🟢 สถานะ: กำลังเปิดใช้งาน</Text>
        </View>
        <View style={styles.topBarActions}>
          <TouchableOpacity
            style={styles.refreshBtn}
            onPress={loadData}
            activeOpacity={0.7}
          >
            <Text style={styles.refreshBtnText}>🔄 โหลดใหม่</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.lockBtn}
            onPress={handleLock}
            activeOpacity={0.7}
          >
            <Text style={styles.lockBtnText}>🔒 ล็อค</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Sub Tabs: Menus vs Decks */}
      <View style={styles.tabSwitchContainer}>
        <TouchableOpacity
          style={[styles.tabSwitchBtn, activeTab === 'menus' && styles.tabSwitchBtnActive]}
          onPress={() => {
            feedback.selection();
            setActiveTab('menus');
          }}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.tabSwitchText,
              activeTab === 'menus' && styles.tabSwitchTextActive,
            ]}
          >
            🍽️ รายการอาหาร ({menus.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabSwitchBtn, activeTab === 'decks' && styles.tabSwitchBtnActive]}
          onPress={() => {
            feedback.selection();
            setActiveTab('decks');
          }}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.tabSwitchText,
              activeTab === 'decks' && styles.tabSwitchTextActive,
            ]}
          >
            🎴 สำรับอาหาร ({decks.length})
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>กำลังดึงข้อมูล...</Text>
        </View>
      ) : activeTab === 'menus' ? (
        /* ==================== TAB 1: MENUS ==================== */
        <ScrollView style={styles.contentScrollView}>
          <View style={styles.actionHeader}>
            <TextInput
              style={styles.searchInput}
              placeholder="🔍 ค้นหาเมนู (ชื่อ, หมวด, แท็ก)..."
              placeholderTextColor="#999"
              value={menuSearch}
              onChangeText={setMenuSearch}
            />
            <TouchableOpacity
              style={styles.addButton}
              onPress={handleOpenAddMenu}
              activeOpacity={0.8}
            >
              <Text style={styles.addButtonText}>➕ เพิ่มเมนูใหม่</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.listCounter}>
            แสดง {filteredMenus.length} จากทั้งหมด {menus.length} รายการ
          </Text>

          {filteredMenus.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyIcon}>🍽️</Text>
              <Text style={styles.emptyText}>ไม่พบเมนูอาหาร</Text>
            </View>
          ) : (
            filteredMenus.map((menu) => {
              const dishImages = (menu.image_urls && menu.image_urls.length > 0)
                ? menu.image_urls
                : (menu.image_url ? [menu.image_url] : []);
              const displayThumb = dishImages[0];

              return (
                <View key={menu.id} style={styles.itemCard}>
                  <View style={styles.itemCardLeft}>
                    <View style={{ position: 'relative', backgroundColor: 'transparent' }}>
                      {displayThumb ? (
                        <Image source={{ uri: displayThumb }} style={styles.dishImageThumb} />
                      ) : (
                        <View style={styles.dishImagePlaceholder}>
                          <Text style={{ fontSize: 24 }}>🍲</Text>
                        </View>
                      )}
                      {dishImages.length > 1 ? (
                        <View style={styles.multiPhotoBadge}>
                          <Text style={styles.multiPhotoBadgeText}>📷 {dishImages.length}</Text>
                        </View>
                      ) : null}
                    </View>
                    <View style={styles.dishInfo}>
                      <Text style={styles.dishNameTh} translate={false}>{getMenuName(menu, language)}</Text>
                      <View style={styles.tagChipsRow}>
                        <View style={styles.categoryBadge}>
                          <Text style={styles.categoryBadgeText}>{menu.category || 'general'}</Text>
                        </View>
                        {menu.carbon_kg_co2e !== undefined ? (
                          <View style={styles.carbonBadge}>
                            <Text style={styles.carbonBadgeText}>
                              🌱 {menu.carbon_kg_co2e} kg CO₂
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.nutritionSummary}>
                        🔥 {menu.calories} kcal | 🥩 P: {menu.protein_g}g | 🍚 C: {menu.carbs_g}g | 🥑 F: {menu.fat_g}g | 🧂 {menu.sodium_mg}mg
                      </Text>
                    </View>
                  </View>

                {/* Actions */}
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() => handleOpenEditMenu(menu)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.editBtnText}>✏️ แก้ไข</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDeleteMenu(menu)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.deleteBtnText}>🗑️ ลบ</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
          )}
          <View style={{ height: 60, backgroundColor: 'transparent' }} />
        </ScrollView>
      ) : (
        /* ==================== TAB 2: DECKS ==================== */
        <ScrollView style={styles.contentScrollView}>
          <View style={styles.actionHeader}>
            <TextInput
              style={styles.searchInput}
              placeholder="🔍 ค้นหาสำรับ (ชื่อ, รหัส, คำอธิบาย)..."
              placeholderTextColor="#999"
              value={deckSearch}
              onChangeText={setDeckSearch}
            />
            <TouchableOpacity
              style={styles.addButton}
              onPress={handleOpenAddDeck}
              activeOpacity={0.8}
            >
              <Text style={styles.addButtonText}>➕ สร้างสำรับใหม่</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.listCounter}>
            แสดง {filteredDecks.length} จากทั้งหมด {decks.length} สำรับ
          </Text>

          {filteredDecks.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyIcon}>🎴</Text>
              <Text style={styles.emptyText}>ไม่พบสำรับอาหาร</Text>
            </View>
          ) : (
            filteredDecks.map((deck) => (
              <View key={deck.id} style={styles.itemCard}>
                <View style={styles.deckInfoBlock}>
                  <View style={styles.deckHeaderRow}>
                    <Text style={styles.deckTitle} translate={false}>{deck.title}</Text>
                    <View
                      style={[
                        styles.deckPublicBadge,
                        !deck.is_public && styles.deckPrivateBadge,
                      ]}
                    >
                      <Text style={styles.deckPublicBadgeText}>
                        {deck.is_public ? '🌐 สาธารณะ' : '🔒 ส่วนตัว'}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.deckCodeText}>รหัสสำรับ: {deck.deck_code}</Text>
                  {deck.description ? (
                    <Text style={styles.deckDescText} translate={false}>{deck.description}</Text>
                  ) : null}
                  <Text style={styles.deckCountText}>
                    📦 จำนวนอาหารในสำรับ: {deck.dish_count ?? 0} เมนู
                  </Text>
                </View>

                {/* Actions */}
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() => handleOpenEditDeck(deck)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.editBtnText}>✏️ แก้ไขสำรับ</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDeleteDeck(deck)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.deleteBtnText}>🗑️ ลบ</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
          <View style={{ height: 60, backgroundColor: 'transparent' }} />
        </ScrollView>
      )}

      {/* ==================================================================== */}
      {/* 4. MENU CREATE/EDIT MODAL                                           */}
      {/* ==================================================================== */}
      <Modal
        visible={menuModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setMenuModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editingMenu ? '✏️ แก้ไขเมนูอาหาร' : '➕ เพิ่มเมนูอาหารใหม่'}
            </Text>
            <TouchableOpacity
              onPress={() => setMenuModalVisible(false)}
              style={styles.modalCloseBtn}
            >
              <Text style={styles.modalCloseBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalScrollView}>
            {/* Form Fields */}
            <Text style={styles.formLabel}>ชื่ออาหาร (ภาษาไทย) *</Text>
            <TextInput
              style={styles.formInput}
              placeholder="เช่น กะเพราไก่ไข่ดาว"
              value={menuNameTh}
              onChangeText={setMenuNameTh}
            />

            <Text style={styles.formLabel}>ชื่ออาหาร (ภาษาอังกฤษ)</Text>
            <TextInput
              style={styles.formInput}
              placeholder="e.g. Basil Chicken with Fried Egg"
              value={menuNameEn}
              onChangeText={setMenuNameEn}
            />

            <Text style={styles.formLabel}>หมวดหมู่อาหาร (Category)</Text>
            <View style={styles.categoryPillsRow}>
              {COMMON_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.categoryPill,
                    menuCategory === cat && styles.categoryPillActive,
                  ]}
                  onPress={() => setMenuCategory(cat)}
                >
                  <Text
                    style={[
                      styles.categoryPillText,
                      menuCategory === cat && styles.categoryPillTextActive,
                    ]}
                  >
                    {CATEGORY_INFO_MAP[cat]?.icon ? `${CATEGORY_INFO_MAP[cat].icon} ` : ''}
                    {CATEGORY_INFO_MAP[cat]?.label || cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={[styles.formInput, { marginTop: 6 }]}
              placeholder="หรือพิมพ์หมวดหมู่เอง"
              value={menuCategory}
              onChangeText={setMenuCategory}
            />

            {/* Multiple Images Section */}
            <View style={styles.imageHeaderRow}>
              <Text style={styles.formLabel}>
                รูปภาพเมนูอาหาร ({menuImageUrls.length}/6 รูป)
              </Text>
              {menuImageUrls.length > 0 ? (
                <Text style={styles.imageHeaderHint}>
                  ★ รูปแรกสุดคือรูปปก (Cover)
                </Text>
              ) : null}
            </View>

            <View style={styles.imageActionRow}>
              <TouchableOpacity
                style={[
                  styles.pickImageBtn,
                  menuImageUrls.length >= 6 && { opacity: 0.5 },
                ]}
                onPress={handlePickImages}
                disabled={uploadingImage || menuImageUrls.length >= 6}
              >
                {uploadingImage ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.pickImageBtnText}>
                    📸 เลือกรูปจากเครื่อง (เลือกได้หลายรูป)
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Add by URL */}
            <View style={styles.addUrlRow}>
              <TextInput
                style={[styles.formInput, { flex: 1 }]}
                placeholder="หรือวาง Image URL (https://...)"
                value={customImageUrlInput}
                onChangeText={setCustomImageUrlInput}
              />
              <TouchableOpacity
                style={[
                  styles.addUrlBtn,
                  (!customImageUrlInput.trim() || menuImageUrls.length >= 6) && {
                    opacity: 0.5,
                  },
                ]}
                onPress={handleAddCustomImageUrl}
                disabled={!customImageUrlInput.trim() || menuImageUrls.length >= 6}
              >
                <Text style={styles.addUrlBtnText}>➕ เพิ่ม URL</Text>
              </TouchableOpacity>
            </View>

            {/* Image Gallery Grid */}
            {menuImageUrls.length > 0 ? (
              <View style={styles.multiImageGrid}>
                {menuImageUrls.map((url, idx) => (
                  <View key={`${url}-${idx}`} style={styles.multiImageCard}>
                    <Image source={{ uri: url }} style={styles.multiImageThumb} />
                    {idx === 0 ? (
                      <View style={styles.coverBadge}>
                        <Text style={styles.coverBadgeText}>★ รูปปก</Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.setCoverBtn}
                        onPress={() => handleSetCoverImage(idx)}
                      >
                        <Text style={styles.setCoverBtnText}>ตั้งเป็นปก</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={styles.removeImageBtn}
                      onPress={() => handleRemoveImage(idx)}
                    >
                      <Text style={styles.removeImageBtnText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.noImagesNoticeBox}>
                <Text style={styles.noImagesNoticeText}>
                  ยังไม่มีรูปภาพ (สามารถเพิ่มได้สูงสุด 6 รูป)
                </Text>
              </View>
            )}

            {/* Nutrition & Stats */}
            <Text style={styles.sectionDivider}>ข้อมูลโภชนาการและพลังงาน</Text>
            <View style={styles.formGrid}>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>พลังงาน (kcal)</Text>
                <TextInput
                  style={styles.gridInput}
                  keyboardType="numeric"
                  value={menuCalories}
                  onChangeText={setMenuCalories}
                />
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>โปรตีน (g)</Text>
                <TextInput
                  style={styles.gridInput}
                  keyboardType="numeric"
                  value={menuProtein}
                  onChangeText={setMenuProtein}
                />
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>คาร์โบไฮเดรต (g)</Text>
                <TextInput
                  style={styles.gridInput}
                  keyboardType="numeric"
                  value={menuCarbs}
                  onChangeText={setMenuCarbs}
                />
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>ไขมัน (g)</Text>
                <TextInput
                  style={styles.gridInput}
                  keyboardType="numeric"
                  value={menuFat}
                  onChangeText={setMenuFat}
                />
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>โซเดียม (mg)</Text>
                <TextInput
                  style={styles.gridInput}
                  keyboardType="numeric"
                  value={menuSodium}
                  onChangeText={setMenuSodium}
                />
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>CO₂e (kg)</Text>
                <TextInput
                  style={styles.gridInput}
                  keyboardType="numeric"
                  value={menuCarbon}
                  onChangeText={setMenuCarbon}
                />
              </View>
            </View>

            {/* Tags */}
            <Text style={styles.formLabel}>แท็กอาหาร (Tags)</Text>
            <View style={styles.tagsPillContainer}>
              {COMMON_TAGS.map((tag) => {
                const isSelected = menuTags.includes(tag);
                return (
                  <TouchableOpacity
                    key={tag}
                    style={[styles.tagPill, isSelected && styles.tagPillActive]}
                    onPress={() => handleToggleTag(tag)}
                  >
                    <Text
                      style={[
                        styles.tagPillText,
                        isSelected && styles.tagPillTextActive,
                      ]}
                    >
                      {isSelected ? '✓ ' : '+ '}
                      {tag}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.customTagRow}>
              <TextInput
                style={styles.customTagInput}
                placeholder="เพิ่มแท็กเฉพาะ..."
                value={customTagInput}
                onChangeText={setCustomTagInput}
              />
              <TouchableOpacity
                style={styles.addTagBtn}
                onPress={handleAddCustomTag}
              >
                <Text style={styles.addTagBtnText}>เพิ่ม</Text>
              </TouchableOpacity>
            </View>

            {/* Modal Submit Actions */}
            <View style={styles.modalSubmitRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setMenuModalVisible(false)}
              >
                <Text style={styles.modalCancelBtnText}>ยกเลิก</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSaveMenu}
                disabled={savingMenu}
              >
                {savingMenu ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.modalSaveBtnText}>💾 บันทึกข้อมูล</Text>
                )}
              </TouchableOpacity>
            </View>
            <View style={{ height: 60, backgroundColor: 'transparent' }} />
          </ScrollView>
        </View>
      </Modal>

      {/* ==================================================================== */}
      {/* 5. DECK CREATE/EDIT MODAL                                           */}
      {/* ==================================================================== */}
      <Modal
        visible={deckModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setDeckModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editingDeck ? '✏️ แก้ไขสำรับอาหาร' : '➕ สร้างสำรับอาหารใหม่'}
            </Text>
            <TouchableOpacity
              onPress={() => setDeckModalVisible(false)}
              style={styles.modalCloseBtn}
            >
              <Text style={styles.modalCloseBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalScrollView}>
            <Text style={styles.formLabel}>ชื่อสำรับอาหาร *</Text>
            <TextInput
              style={styles.formInput}
              placeholder="เช่น อาหารจานด่วนยอดฮิต"
              value={deckTitle}
              onChangeText={setDeckTitle}
            />

            <Text style={styles.formLabel}>รหัสสำรับ (Deck Code)</Text>
            <TextInput
              style={styles.formInput}
              placeholder="เว้นว่างไว้เพื่อสร้างรหัสอัตโนมัติ (เช่น DECK-XXXX)"
              value={deckCode}
              onChangeText={setDeckCode}
              autoCapitalize="characters"
            />

            <Text style={styles.formLabel}>คำอธิบายสำรับ</Text>
            <TextInput
              style={[styles.formInput, { height: 70, textAlignVertical: 'top' }]}
              multiline
              placeholder="คำอธิบายสั้นๆ ของสำรับนี้..."
              value={deckDesc}
              onChangeText={setDeckDesc}
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>สถานะสาธารณะ (เปิดให้ทุกคนใช้งานได้):</Text>
              <TouchableOpacity
                style={[
                  styles.statusToggleBtn,
                  deckIsPublic ? styles.statusTogglePublic : styles.statusTogglePrivate,
                ]}
                onPress={() => setDeckIsPublic(!deckIsPublic)}
              >
                <Text style={styles.statusToggleText}>
                  {deckIsPublic ? '🌐 Public' : '🔒 Private'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Menu Selection Button & Summary */}
            <Text style={styles.sectionDivider}>
              รายการอาหารในสำรับนี้ ({selectedDeckMenuIds.length} เมนู)
            </Text>

            <TouchableOpacity
              style={styles.openPickerBtn}
              onPress={() => {
                feedback.selection();
                setDeckMenuPickerModalVisible(true);
              }}
              activeOpacity={0.8}
            >
              <View style={styles.openPickerBtnContent}>
                <Text style={{ fontSize: 24 }}>🍽️</Text>
                <View style={{ flex: 1, backgroundColor: 'transparent' }}>
                  <Text style={styles.openPickerBtnTitle}>
                    เลือกเมนูอาหารเข้าสำรับนี้
                  </Text>
                  <Text style={styles.openPickerBtnSub}>
                    เลือกแล้ว{' '}
                    <Text style={{ fontWeight: '800', color: Colors.primary }}>
                      {selectedDeckMenuIds.length}
                    </Text>{' '}
                    เมนู (แตะเพื่อเปิดรายการเลือกแบบเต็มจอ)
                  </Text>
                </View>
              </View>
              <Text style={styles.openPickerChevron}>❯</Text>
            </TouchableOpacity>

            {/* Selected Dishes Preview List */}
            {selectedDeckMenuIds.length > 0 ? (
              <View style={styles.selectedPreviewBox}>
                <View style={styles.selectedPreviewHeader}>
                  <Text style={styles.selectedPreviewTitle}>
                    เมนูที่เลือกไว้แล้ว ({selectedDeckMenuIds.length} รายการ):
                  </Text>
                  <TouchableOpacity
                    style={styles.clearSelectedBtn}
                    onPress={handleClearAllSelected}
                  >
                    <Text style={styles.clearSelectedBtnText}>ล้างทั้งหมด</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.selectedPreviewGrid}>
                  {menus
                    .filter((m) => selectedDeckMenuIds.includes(m.id))
                    .map((menu) => {
                      const thumb = (menu.image_urls && menu.image_urls[0]) || menu.image_url;
                      return (
                        <View key={menu.id} style={styles.selectedPreviewItem}>
                          {thumb ? (
                            <Image source={{ uri: thumb }} style={styles.selectedPreviewThumb} />
                          ) : (
                            <View style={styles.selectedPreviewThumbPlaceholder}>
                              <Text style={{ fontSize: 13 }}>🍲</Text>
                            </View>
                          )}
                          <View style={{ flex: 1, backgroundColor: 'transparent' }}>
                            <Text style={styles.selectedPreviewName} numberOfLines={1}>
                              <Text translate={false}>{getMenuName(menu, language)}</Text>
                            </Text>
                            <Text style={styles.selectedPreviewCategory}>
                              {menu.category || 'general'}
                            </Text>
                          </View>
                          <TouchableOpacity
                            style={styles.selectedPreviewRemoveBtn}
                            onPress={() => handleToggleDeckMenu(menu.id)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <Text style={styles.selectedPreviewRemoveText}>✕</Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                </View>
              </View>
            ) : (
              <View style={styles.selectedPreviewEmptyBox}>
                <Text style={styles.selectedPreviewEmptyText}>
                  ยังไม่มีเมนูในสำรับนี้ (แตะปุ่ม "เลือกเมนูอาหารเข้าสำรับนี้" ด้านบนเพื่อเลือก)
                </Text>
              </View>
            )}

            {/* Deck Submit Row */}
            <View style={styles.modalSubmitRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setDeckModalVisible(false)}
              >
                <Text style={styles.modalCancelBtnText}>ยกเลิก</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSaveDeck}
                disabled={savingDeck}
              >
                {savingDeck ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.modalSaveBtnText}>💾 บันทึกสำรับ</Text>
                )}
              </TouchableOpacity>
            </View>
            <View style={{ height: 60, backgroundColor: 'transparent' }} />
          </ScrollView>
        </View>
      </Modal>

      {/* ==================================================================== */}
      {/* 6. DEDICATED DECK MENU PICKER MODAL (FULLSCREEN / DEDICATED)         */}
      {/* ==================================================================== */}
      <Modal
        visible={deckMenuPickerModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setDeckMenuPickerModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          {/* Picker Header */}
          <View style={styles.pickerModalHeader}>
            <View style={{ flex: 1, backgroundColor: 'transparent' }}>
              <Text style={styles.modalTitle}>🍽️ เลือกเมนูอาหารเข้าสำรับ</Text>
              <Text style={styles.pickerModalSub}>
                เลือกแล้ว <Text style={{ fontWeight: '800', color: Colors.primary }}>{selectedDeckMenuIds.length}</Text> เมนู
              </Text>
            </View>
            <TouchableOpacity
              style={styles.pickerDoneBtn}
              onPress={() => {
                feedback.success();
                setDeckMenuPickerModalVisible(false);
              }}
            >
              <Text style={styles.pickerDoneBtnText}>✓ เสร็จสิ้น</Text>
            </TouchableOpacity>
          </View>

          {/* Filter Tabs: ทั้งหมด vs เฉพาะที่เลือกแล้ว */}
          <View style={styles.pickerTabsRow}>
            <TouchableOpacity
              style={[
                styles.deckFilterTabBtn,
                deckMenuFilterTab === 'all' && styles.deckFilterTabBtnActive,
              ]}
              onPress={() => {
                feedback.selection();
                setDeckMenuFilterTab('all');
              }}
            >
              <Text
                style={[
                  styles.deckFilterTabText,
                  deckMenuFilterTab === 'all' && styles.deckFilterTabTextActive,
                ]}
              >
                ทั้งหมด ({menus.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.deckFilterTabBtn,
                deckMenuFilterTab === 'selected' && styles.deckFilterTabBtnActive,
              ]}
              onPress={() => {
                feedback.selection();
                setDeckMenuFilterTab('selected');
              }}
            >
              <Text
                style={[
                  styles.deckFilterTabText,
                  deckMenuFilterTab === 'selected' && styles.deckFilterTabTextActive,
                ]}
              >
                ✅ ในสำรับนี้ ({selectedDeckMenuIds.length})
              </Text>
            </TouchableOpacity>
          </View>

          {/* Category Filter Horizontal Scroll */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.deckCategoryScrollView}
            contentContainerStyle={styles.deckCategoryScroll}
          >
            {['all', ...COMMON_CATEGORIES].map((cat) => {
              const isCatActive = deckMenuCategory === cat;
              const catInfo = CATEGORY_INFO_MAP[cat] || { label: cat, icon: '🏷️' };
              return (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.deckCategoryChip,
                    isCatActive && styles.deckCategoryChipActive,
                  ]}
                  onPress={() => {
                    feedback.selection();
                    setDeckMenuCategory(cat);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.deckCategoryChipText,
                      isCatActive && styles.deckCategoryChipTextActive,
                    ]}
                  >
                    {catInfo.icon} {catInfo.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Search Input */}
          <View style={styles.pickerSearchRow}>
            <TextInput
              style={styles.deckSearchInput}
              placeholder="🔍 ค้นหาเมนู (ชื่อ, หมวด, แท็ก)..."
              value={deckMenuSearch}
              onChangeText={setDeckMenuSearch}
            />
            {deckMenuSearch ? (
              <TouchableOpacity
                style={styles.clearSearchIconBtn}
                onPress={() => setDeckMenuSearch('')}
              >
                <Text style={{ fontSize: 13, color: '#9A9085' }}>✕</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Quick Bulk Selection Row */}
          <View style={styles.bulkActionRow}>
            <TouchableOpacity
              style={styles.bulkBtn}
              onPress={handleSelectAllFiltered}
            >
              <Text style={styles.bulkBtnText}>
                ✓ เลือกทั้งหมดที่แสดง ({filteredModalMenus.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.bulkBtn, styles.bulkBtnDeselect]}
              onPress={handleDeselectAllFiltered}
            >
              <Text style={styles.bulkBtnDeselectText}>✕ ยกเลิกทั้งหน้านี้</Text>
            </TouchableOpacity>
          </View>

          {/* Dish List */}
          <ScrollView style={styles.pickerScrollView}>
            {filteredModalMenus.length === 0 ? (
              <View style={styles.deckMenuEmptyContainer}>
                <Text style={{ fontSize: 32, marginBottom: 8 }}>
                  {deckMenuFilterTab === 'selected' ? '📭' : '🔍'}
                </Text>
                <Text style={styles.deckMenuEmptyTitle}>
                  {deckMenuFilterTab === 'selected'
                    ? 'ยังไม่ได้เลือกเมนูใดๆ ในสำรับนี้'
                    : 'ไม่พบเมนูอาหารที่ค้นหา'}
                </Text>
                {deckMenuFilterTab === 'selected' ? (
                  <TouchableOpacity
                    style={styles.switchTabHintBtn}
                    onPress={() => setDeckMenuFilterTab('all')}
                  >
                    <Text style={styles.switchTabHintText}>
                      👉 แตะที่นี่เพื่อดูเมนูทั้งหมดและเลือกเข้าสำรับ
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : (
              filteredModalMenus.map((menu) => {
                const isChecked = selectedDeckMenuIds.includes(menu.id);
                const dishThumb = (menu.image_urls && menu.image_urls[0]) || menu.image_url;

                return (
                  <TouchableOpacity
                    key={menu.id}
                    style={[
                      styles.deckMenuItemCard,
                      isChecked && styles.deckMenuItemCardChecked,
                    ]}
                    onPress={() => handleToggleDeckMenu(menu.id)}
                    activeOpacity={0.7}
                  >
                    {/* Food Image */}
                    {dishThumb ? (
                      <Image
                        source={{ uri: dishThumb }}
                        style={styles.deckMenuItemThumb}
                      />
                    ) : (
                      <View style={styles.deckMenuItemPlaceholder}>
                        <Text style={{ fontSize: 18 }}>🍲</Text>
                      </View>
                    )}

                    {/* Food Info */}
                    <View style={styles.deckMenuItemInfo}>
                      <Text
                        style={[
                          styles.deckMenuItemNameTh,
                          isChecked && styles.deckMenuItemNameThChecked,
                        ]}
                        numberOfLines={1}
                      >
                        <Text translate={false}>{getMenuName(menu, language)}</Text>
                      </Text>
                      {menu.name_en ? (
                        <Text style={styles.deckMenuItemNameEn} numberOfLines={1}>
                          {menu.name_en}
                        </Text>
                      ) : null}
                      <View style={styles.deckMenuItemBadgeRow}>
                        <View style={styles.deckMenuCategoryBadge}>
                          <Text style={styles.deckMenuCategoryBadgeText}>
                            {menu.category || 'general'}
                          </Text>
                        </View>
                        <Text style={styles.deckMenuItemCal}>
                          🔥 {menu.calories} kcal
                        </Text>
                      </View>
                    </View>

                    {/* Selection Action Button / Checkmark */}
                    <View
                      style={[
                        styles.deckMenuCheckBadge,
                        isChecked
                          ? styles.deckMenuCheckBadgeChecked
                          : styles.deckMenuCheckBadgeUnchecked,
                      ]}
                    >
                      <Text
                        style={[
                          styles.deckMenuCheckBadgeText,
                          isChecked && styles.deckMenuCheckBadgeTextChecked,
                        ]}
                      >
                        {isChecked ? '✓ ในสำรับ' : '+ เลือก'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
            <View style={{ height: 40, backgroundColor: 'transparent' }} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: Colors.creamBg,
  },
  // Disabled State
  disabledContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#FDFCF7',
  },
  disabledIcon: {
    fontSize: 54,
    marginBottom: 16,
  },
  disabledTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#29251F',
    marginBottom: 12,
    textAlign: 'center',
  },
  disabledDesc: {
    fontSize: 15,
    color: '#82796F',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  disabledTipBox: {
    backgroundColor: '#FFF0E5',
    borderColor: '#FFE0B2',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    width: '100%',
    maxWidth: 420,
    marginBottom: 24,
  },
  disabledTipText: {
    fontSize: 13,
    color: '#663C00',
    lineHeight: 20,
  },
  backButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },

  // PIN Unlock State
  pinContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: Colors.creamBg,
  },
  pinCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFEFC',
    borderRadius: 24,
    padding: 26,
    borderWidth: 1,
    borderColor: Colors.border,
    ...platformShadow('#382718', 0, 4, 0.1, 16),
    elevation: 4,
    alignItems: 'center',
  },
  pinIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  pinTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#29251F',
    marginBottom: 6,
    textAlign: 'center',
  },
  pinSubtitle: {
    fontSize: 14,
    color: '#82796F',
    textAlign: 'center',
    marginBottom: 20,
  },
  pinInput: {
    width: '100%',
    height: 50,
    backgroundColor: '#FFF9F2',
    borderColor: '#E5D9CD',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 16,
    fontSize: 18,
    textAlign: 'center',
    letterSpacing: 4,
    marginBottom: 12,
  },
  pinErrorText: {
    color: Colors.danger,
    fontSize: 13,
    marginBottom: 12,
    fontWeight: '600',
  },
  pinSubmitButton: {
    width: '100%',
    height: 48,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  pinSubmitText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  pinHintBox: {
    backgroundColor: '#F0F4F8',
    borderRadius: 8,
    padding: 12,
    width: '100%',
  },
  pinHintText: {
    fontSize: 12,
    color: '#5D554C',
    textAlign: 'center',
    lineHeight: 18,
  },

  // Admin Top Bar
  topBar: {
    backgroundColor: '#FFFEFC',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E5DD',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#29251F',
  },
  topBarStatus: {
    fontSize: 11,
    color: '#268F83',
    fontWeight: '600',
    marginTop: 2,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    gap: 8,
  },
  refreshBtn: {
    backgroundColor: '#F5EEE6',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  refreshBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#29251F',
  },
  lockBtn: {
    backgroundColor: '#FFEAEA',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  lockBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.danger,
  },

  // Tab Switch
  tabSwitchContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFEFC',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tabSwitchBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: '#F5F4F0',
    marginHorizontal: 4,
  },
  tabSwitchBtnActive: {
    backgroundColor: Colors.primary,
  },
  tabSwitchText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#5D554C',
  },
  tabSwitchTextActive: {
    color: '#fff',
  },

  // Content
  contentScrollView: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 32,
    backgroundColor: 'transparent',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: 'transparent',
  },
  loadingText: {
    marginTop: 12,
    color: '#82796F',
    fontSize: 14,
  },
  actionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    backgroundColor: 'transparent',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    height: 44,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#E5D9CD',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  addButton: {
    backgroundColor: Colors.primary,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  listCounter: {
    fontSize: 12,
    color: '#9A9085',
    marginBottom: 12,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: '#FFFEFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F5EEE6',
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#9A9085',
  },

  // Item Card
  itemCard: {
    backgroundColor: '#FFFEFC',
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    ...platformShadow('#382718', 0, 4, 0.06, 10),
    elevation: 2,
  },
  itemCardLeft: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    gap: 12,
  },
  dishImageThumb: {
    width: 64,
    height: 64,
    borderRadius: 8,
    backgroundColor: '#F5EEE6',
  },
  dishImagePlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 8,
    backgroundColor: '#F5EEE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dishInfo: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  dishNameTh: {
    fontSize: 16,
    fontWeight: '800',
    color: '#29251F',
  },
  dishNameEn: {
    fontSize: 13,
    color: '#82796F',
    marginTop: 2,
  },
  tagChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
    backgroundColor: 'transparent',
  },
  categoryBadge: {
    backgroundColor: '#EBF4FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E6091',
  },
  carbonBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  carbonBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2E7D32',
  },
  nutritionSummary: {
    fontSize: 11,
    color: '#82796F',
    marginTop: 6,
    lineHeight: 16,
  },

  // Deck Card Info
  deckInfoBlock: {
    backgroundColor: 'transparent',
  },
  deckHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  deckTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#29251F',
    flex: 1,
  },
  deckPublicBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  deckPrivateBadge: {
    backgroundColor: '#FFF3E0',
  },
  deckPublicBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#29251F',
  },
  deckCodeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
    marginTop: 4,
  },
  deckDescText: {
    fontSize: 13,
    color: '#82796F',
    marginTop: 4,
    lineHeight: 18,
  },
  deckCountText: {
    fontSize: 12,
    color: '#444',
    fontWeight: '600',
    marginTop: 6,
  },

  // Card Actions
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
    gap: 8,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F5EEE6',
    paddingTop: 8,
  },
  editBtn: {
    backgroundColor: '#F5EEE6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#29251F',
  },
  deleteBtn: {
    backgroundColor: '#FFEAEA',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  deleteBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.danger,
  },

  // Modal
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFF9F2',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E5DD',
    backgroundColor: '#FFFEFC',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#29251F',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F5EEE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseBtnText: {
    fontSize: 16,
    color: '#5D554C',
    fontWeight: '700',
  },
  modalScrollView: {
    flex: 1,
    padding: 16,
    backgroundColor: 'transparent',
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#29251F',
    marginBottom: 6,
    marginTop: 12,
  },
  formInput: {
    height: 44,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#E5D9CD',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#29251F',
  },
  categoryPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    backgroundColor: 'transparent',
    marginBottom: 4,
  },
  categoryPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#F5EEE6',
  },
  categoryPillActive: {
    backgroundColor: Colors.primary,
  },
  categoryPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#5D554C',
  },
  categoryPillTextActive: {
    color: '#fff',
  },
  multiPhotoBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  multiPhotoBadgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700',
  },
  imageHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: 12,
    marginBottom: 6,
    backgroundColor: 'transparent',
  },
  imageHeaderHint: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: '600',
  },
  imageActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    gap: 8,
    marginBottom: 8,
  },
  pickImageBtn: {
    backgroundColor: '#268F83',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    flex: 1,
  },
  pickImageBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  addUrlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'transparent',
    marginBottom: 10,
  },
  addUrlBtn: {
    backgroundColor: '#5D554C',
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addUrlBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  multiImageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: 'transparent',
    marginVertical: 6,
  },
  multiImageCard: {
    width: 96,
    height: 108,
    borderRadius: 8,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#E5D9CD',
    overflow: 'hidden',
    position: 'relative',
  },
  multiImageThumb: {
    width: '100%',
    height: 76,
    backgroundColor: '#F5EEE6',
  },
  coverBadge: {
    position: 'absolute',
    top: 3,
    left: 3,
    backgroundColor: '#E96A35',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  coverBadgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
  },
  setCoverBtn: {
    height: 28,
    backgroundColor: '#F5EEE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  setCoverBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#5D554C',
  },
  removeImageBtn: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(231, 29, 54, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeImageBtnText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
  },
  noImagesNoticeBox: {
    backgroundColor: '#F7F6F2',
    borderWidth: 1,
    borderColor: '#E8E5DD',
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginVertical: 6,
  },
  noImagesNoticeText: {
    fontSize: 12,
    color: '#9A9085',
  },
  sectionDivider: {
    fontSize: 14,
    fontWeight: '800',
    color: '#29251F',
    marginTop: 20,
    marginBottom: 10,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E5DD',
  },
  formGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: 'transparent',
  },
  gridItem: {
    width: (SCREEN_WIDTH - 48) / 3,
    backgroundColor: 'transparent',
  },
  gridLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#82796F',
    marginBottom: 4,
  },
  gridInput: {
    height: 40,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#E5D9CD',
    borderRadius: 8,
    paddingHorizontal: 8,
    fontSize: 13,
    textAlign: 'center',
    color: '#29251F',
  },
  tagsPillContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    backgroundColor: 'transparent',
    marginBottom: 8,
  },
  tagPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#F5EEE6',
  },
  tagPillActive: {
    backgroundColor: Colors.secondary,
  },
  tagPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#5D554C',
  },
  tagPillTextActive: {
    color: '#fff',
  },
  customTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'transparent',
  },
  customTagInput: {
    flex: 1,
    height: 40,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#E5D9CD',
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 13,
  },
  addTagBtn: {
    backgroundColor: '#5D554C',
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTagBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    backgroundColor: 'transparent',
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#29251F',
    flex: 1,
  },
  statusToggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusTogglePublic: {
    backgroundColor: '#E8F5E9',
  },
  statusTogglePrivate: {
    backgroundColor: '#FFF3E0',
  },
  statusToggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#29251F',
  },
  // Deck Menu Selection Button & Preview Styles
  openPickerBtn: {
    backgroundColor: '#FFFEFC',
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: 12,
    padding: 14,
    marginVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...platformShadow(Colors.primary, 0, 2, 0.08, 6),
    elevation: 2,
  },
  openPickerBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    backgroundColor: 'transparent',
  },
  openPickerBtnTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primary,
  },
  openPickerBtnSub: {
    fontSize: 12,
    color: '#82796F',
    marginTop: 2,
  },
  openPickerChevron: {
    fontSize: 16,
    color: Colors.primary,
    fontWeight: '800',
    marginLeft: 8,
  },

  // Selected Dishes Preview List on Deck Form
  selectedPreviewBox: {
    backgroundColor: '#F9F9F7',
    borderWidth: 1,
    borderColor: '#E2E0D8',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  selectedPreviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    backgroundColor: 'transparent',
  },
  selectedPreviewTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#29251F',
  },
  clearSelectedBtn: {
    backgroundColor: '#FFEAEA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  clearSelectedBtnText: {
    color: Colors.danger,
    fontSize: 11,
    fontWeight: '700',
  },
  selectedPreviewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: 'transparent',
  },
  selectedPreviewItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#E8E5DD',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 8,
    width: '48.5%',
    minWidth: 140,
    flexGrow: 1,
  },
  selectedPreviewThumb: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#F5EEE6',
  },
  selectedPreviewThumbPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#F5EEE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedPreviewName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#29251F',
  },
  selectedPreviewCategory: {
    fontSize: 10,
    color: '#9A9085',
  },
  selectedPreviewRemoveBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedPreviewRemoveText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#EF4444',
    lineHeight: 12,
  },
  selectedPreviewEmptyBox: {
    backgroundColor: '#F9F9F7',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#E5D9CD',
    borderRadius: 10,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedPreviewEmptyText: {
    fontSize: 12,
    color: '#9A9085',
    textAlign: 'center',
    lineHeight: 18,
  },

  // Dedicated Picker Modal Styles
  pickerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E5DD',
    backgroundColor: '#FFFEFC',
  },
  pickerModalSub: {
    fontSize: 12,
    color: '#82796F',
    marginTop: 2,
  },
  pickerDoneBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  pickerDoneBtnText: {
    color: '#FFFEFC',
    fontSize: 13,
    fontWeight: '800',
  },
  pickerTabsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    backgroundColor: 'transparent',
  },
  pickerSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginVertical: 6,
    position: 'relative',
    backgroundColor: 'transparent',
  },
  pickerScrollView: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  deckFilterTabBtn: {
    flex: 1,
    paddingVertical: 8,
    backgroundColor: '#F5EEE6',
    borderRadius: 8,
    alignItems: 'center',
  },
  deckFilterTabBtnActive: {
    backgroundColor: Colors.primary,
  },
  deckFilterTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#5D554C',
  },
  deckFilterTabTextActive: {
    color: '#fff',
  },
  deckCategoryScrollView: {
    flexGrow: 0,
    height: 44,
    maxHeight: 44,
    marginVertical: 4,
  },
  deckCategoryScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 4,
    gap: 8,
    backgroundColor: 'transparent',
  },
  deckCategoryChip: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#E5D9CD',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  deckCategoryChipActive: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  deckCategoryChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#5D554C',
  },
  deckCategoryChipTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  deckSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 6,
    position: 'relative',
    backgroundColor: 'transparent',
  },
  deckSearchInput: {
    flex: 1,
    height: 40,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#E5D9CD',
    borderRadius: 8,
    paddingLeft: 12,
    paddingRight: 32,
    fontSize: 13,
  },
  clearSearchIconBtn: {
    position: 'absolute',
    right: 10,
    padding: 4,
  },
  bulkActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
    backgroundColor: 'transparent',
  },
  bulkBtn: {
    flex: 1,
    backgroundColor: '#E8F5E9',
    paddingVertical: 7,
    borderRadius: 6,
    alignItems: 'center',
  },
  bulkBtnText: {
    color: '#2E7D32',
    fontSize: 11,
    fontWeight: '700',
  },
  bulkBtnDeselect: {
    backgroundColor: '#F5EEE6',
  },
  bulkBtnDeselectText: {
    color: '#82796F',
    fontSize: 11,
    fontWeight: '600',
  },
  deckMenuSelectBox: {
    backgroundColor: '#F9F9F7',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E0D8',
    maxHeight: 380,
    padding: 6,
    marginTop: 4,
  },
  deckMenuEmptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    backgroundColor: 'transparent',
  },
  deckMenuEmptyTitle: {
    fontSize: 13,
    color: '#82796F',
    textAlign: 'center',
  },
  switchTabHintBtn: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#FFFEFC',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  switchTabHintText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  deckMenuItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    marginBottom: 6,
    borderRadius: 13,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  deckMenuItemCardChecked: {
    borderColor: Colors.secondary,
    backgroundColor: '#F0F9F8',
  },
  deckMenuItemThumb: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: '#F5EEE6',
  },
  deckMenuItemPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: '#F5EEE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deckMenuItemInfo: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  deckMenuItemNameTh: {
    fontSize: 14,
    fontWeight: '700',
    color: '#29251F',
  },
  deckMenuItemNameThChecked: {
    color: '#22796F',
  },
  deckMenuItemNameEn: {
    fontSize: 11,
    color: '#9A9085',
    marginTop: 1,
  },
  deckMenuItemBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    backgroundColor: 'transparent',
  },
  deckMenuCategoryBadge: {
    backgroundColor: '#F5EEE6',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  deckMenuCategoryBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#5D554C',
  },
  deckMenuItemCal: {
    fontSize: 10,
    color: '#82796F',
  },
  deckMenuCheckBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  deckMenuCheckBadgeChecked: {
    backgroundColor: '#268F83',
    borderColor: '#268F83',
  },
  deckMenuCheckBadgeUnchecked: {
    backgroundColor: '#FFFEFC',
    borderColor: '#E5D9CD',
  },
  deckMenuCheckBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#82796F',
  },
  deckMenuCheckBadgeTextChecked: {
    color: '#FFFEFC',
  },
  modalSubmitRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 24,
    backgroundColor: 'transparent',
  },
  modalCancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CCC',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFEFC',
  },
  modalCancelBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#82796F',
  },
  modalSaveBtn: {
    flex: 2,
    height: 48,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
});
