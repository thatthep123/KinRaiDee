import { showAlert } from '@/lib/alerts';
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Share,
  Image,
  Dimensions,
  Platform,
} from 'react-native';
import { platformShadow } from '@/lib/platformShadow';
import { Text, TextInput, View } from '@/components/Themed';
import { Deck, Menu, CustomDishInput, VETO_FILTERS } from '@/lib/types';
import {
  getPublicDecks,
  getDeckByCode,
  getDeckMenus,
  createCustomDeck,
  uploadDishImage,
  getSessionUser,
} from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { getMenuName, useLanguage, translateText } from '@/lib/language';
import { feedback } from '@/lib/feedback';
import { estimateDishCarbon, getEcoTier } from '@/lib/sustainability';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import AuthModal from '@/components/AuthModal';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function DecksScreen() {
  const { language } = useLanguage();
  const [decks, setDecks] = useState<Deck[]>([]);
  const [loading, setLoading] = useState(true);
  const [deckLoadError, setDeckLoadError] = useState(false);
  const [searchCode, setSearchCode] = useState('');
  const [searching, setSearching] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Deck Detail Preview Modal
  const [selectedDeck, setSelectedDeck] = useState<Deck | null>(null);
  const [deckMenus, setDeckMenus] = useState<Menu[]>([]);
  const [loadingMenus, setLoadingMenus] = useState(false);

  // Create Deck Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deckTitle, setDeckTitle] = useState('');
  const [deckDesc, setDeckDesc] = useState('');
  const [availableSystemMenus, setAvailableSystemMenus] = useState<Menu[]>([]);
  const [selectedMenuIds, setSelectedMenuIds] = useState<string[]>([]);

  // New Dish Creator Form inside Deck Modal
  const [newDishName, setNewDishName] = useState('');
  const [newDishCalories, setNewDishCalories] = useState('450');
  const [newDishProtein, setNewDishProtein] = useState('18');
  const [newDishCarbon, setNewDishCarbon] = useState('2.5');
  const [newDishImageUri, setNewDishImageUri] = useState<string | null>(null);
  const [newDishTags, setNewDishTags] = useState<string[]>([]);
  const [addedCustomDishes, setAddedCustomDishes] = useState<CustomDishInput[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Success Created Deck Modal
  const [createdDeck, setCreatedDeck] = useState<Deck | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    loadDecks();
    loadSystemMenus();
    getSessionUser().then(setCurrentUser);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setCurrentUser(session?.user ?? null));
    return () => subscription.unsubscribe();
  }, []);

  const loadDecks = async () => {
    try {
      setLoading(true);
      setDeckLoadError(false);
      const data = await getPublicDecks();
      setDecks(data);
    } catch (err) {
      setDeckLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const loadSystemMenus = async () => {
    const { data } = await supabase.from('menus').select('*').limit(30);
    if (data) setAvailableSystemMenus(data);
  };

  const handleSearchDeck = async () => {
    if (!searchCode.trim()) {
      loadDecks();
      return;
    }
    setSearching(true);
    feedback.selection();
    try {
      const found = await getDeckByCode(searchCode.trim());
      if (found) {
        setDecks([found]);
      } else {
        showAlert('ไม่พบสำรับ', `ไม่พบสำรับที่มีรหัส "${searchCode.trim().toUpperCase()}"`);
      }
    } catch (err) {
      showAlert('เกิดข้อผิดพลาด', 'ไม่สามารถค้นหาสำรับได้');
    } finally {
      setSearching(false);
    }
  };

  const handleViewDeckDetail = async (deck: Deck) => {
    feedback.selection();
    setSelectedDeck(deck);
    setLoadingMenus(true);
    try {
      const menus = await getDeckMenus(deck.id);
      setDeckMenus(menus);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMenus(false);
    }
  };

  const handleShareDeck = async (deck: Deck) => {
    feedback.selection();
    try {
      await Share.share({
        title: translateText(`สำรับอาหาร: ${deck.title}`),
        message: translateText(`🍽️ มาสุ่มอาหารด้วยสำรับ "${deck.title}" บนแอป KinRaiDee กัน!\nใส่รหัสสำรับ: ${deck.deck_code}`),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handlePickImage = async () => {
    feedback.selection();
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        showAlert('ต้องการสิทธิ์', 'กรุณาอนุญาตให้เข้าถึงรูปภาพเพื่อเลือกรูปอาหาร');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });

      if (!result.canceled && result.assets[0]?.uri) {
        setNewDishImageUri(result.assets[0].uri);
      }
    } catch (err) {
      console.error('Image picker error:', err);
      showAlert('ข้อผิดพลาด', 'ไม่สามารถเปิดคลังรูปภาพได้');
    }
  };

  const handleToggleSystemMenu = (menuId: string) => {
    feedback.selection();
    setSelectedMenuIds(prev =>
      prev.includes(menuId) ? prev.filter(id => id !== menuId) : [...prev, menuId]
    );
  };

  const handleToggleTag = (tag: string) => {
    feedback.selection();
    setNewDishTags(prev => {
      const updated = prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag];
      const est = estimateDishCarbon(updated);
      setNewDishCarbon(est.toString());
      return updated;
    });
  };

  const handleAddCustomDishToList = async () => {
    if (!newDishName.trim()) {
      showAlert('แจ้งเตือน', 'กรุณาระบุชื่ออาหาร');
      return;
    }

    feedback.selection();
    let uploadedUrl: string | null = null;

    if (newDishImageUri) {
      try {
        setUploadingImage(true);
        uploadedUrl = await uploadDishImage(newDishImageUri);
      } catch (err: any) {
        console.error('Upload error:', err);
        showAlert('แจ้งเตือน', 'อัปโหลดรูปไม่สำเร็จ แต่จะเพิ่มเมนูโดยไม่มีรูปแทน');
      } finally {
        setUploadingImage(false);
      }
    }

    const dish: CustomDishInput = {
      name_th: newDishName.trim(),
      calories: parseInt(newDishCalories) || 450,
      protein_g: parseFloat(newDishProtein) || 18,
      carbs_g: 50,
      fat_g: 15,
      sodium_mg: 650,
      tags: newDishTags,
      image_url: uploadedUrl,
      is_neutral_dish: false,
      carbon_kg_co2e: parseFloat(newDishCarbon) || 2.5,
    };

    setAddedCustomDishes(prev => [...prev, dish]);
    setNewDishName('');
    setNewDishCalories('450');
    setNewDishProtein('18');
    setNewDishCarbon('2.5');
    setNewDishImageUri(null);
    setNewDishTags([]);
    feedback.success();
  };

  const handleCreateDeckSubmit = async () => {
    if (!deckTitle.trim()) {
      showAlert('กรุณากรอกข้อมูล', 'กรุณาระบุชื่อสำรับอาหาร');
      return;
    }

    const totalDishes = selectedMenuIds.length + addedCustomDishes.length;
    if (totalDishes < 2) {
      showAlert('เมนูน้อยเกินไป', 'กรุณาเลือกหรือเพิ่มเมนูอาหารอย่างน้อย 2 รายการสำหรับสำรับนี้');
      return;
    }

    setIsSubmitting(true);
    try {
      const newDeck = await createCustomDeck({
        title: deckTitle.trim(),
        description: deckDesc.trim() || undefined,
        isPublic: true,
        selectedMenuIds,
        newDishes: addedCustomDishes,
      });

      feedback.success();
      setShowCreateModal(false);
      setCreatedDeck(newDeck);
      loadDecks();

      // Reset Form
      setDeckTitle('');
      setDeckDesc('');
      setSelectedMenuIds([]);
      setAddedCustomDishes([]);
    } catch (err: any) {
      showAlert('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถสร้างสำรับได้');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUseDeckInRoom = (deckId: string) => {
    feedback.selection();
    // Navigate to Match tab with selected deck
    router.replace({
      pathname: '/(tabs)',
      params: { deckId },
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Banner Card */}
        <View style={styles.bannerCard}>
          <Text style={styles.bannerEmoji}>🎴</Text>
          <View style={styles.bannerTextCol}>
            <Text style={styles.bannerTitle}>สำรับอาหารเฉพาะกลุ่ม</Text>
            <Text style={styles.bannerSubtitle}>
              สร้างชุดเมนูของแก๊งเพื่อน ปรับแต่งรายการอาหาร และแชร์รหัสสำรับนำไปสุ่มปัดด้วยกัน
            </Text>
          </View>
        </View>

        {/* Search & Actions Row */}
        <View style={styles.actionRow}>
          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="ค้นหารหัสสำรับ เช่น LUNCH-TOP"
              placeholderTextColor="#9A9085"
              value={searchCode}
              onChangeText={setSearchCode}
              autoCapitalize="characters"
            />
            {searchCode.length > 0 && (
              <TouchableOpacity onPress={() => { setSearchCode(''); loadDecks(); }}>
                <Text style={styles.clearText}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            style={styles.searchBtn}
            onPress={handleSearchDeck}
            disabled={searching}>
            {searching ? (
              <ActivityIndicator color="#FFFEFC" size="small" />
            ) : (
              <Text style={styles.searchBtnText}>ค้นหา</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Create Deck Button */}
        <TouchableOpacity
          style={styles.createDeckBtn}
          onPress={() => {
            feedback.selection();
            if (currentUser) setShowCreateModal(true);
            else setShowAuthModal(true);
          }}>
          <Text style={styles.createDeckBtnIcon}>✨</Text>
          <Text style={styles.createDeckBtnText}>+ สร้างสำรับอาหารใหม่ของกลุ่มคุณ</Text>
        </TouchableOpacity>

        {/* Decks Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>สำรับอาหารทั้งหมด ({decks.length})</Text>
          <TouchableOpacity onPress={loadDecks}>
            <Text style={styles.refreshText}>🔄 รีเฟรช</Text>
          </TouchableOpacity>
        </View>

        {/* Loading State */}
        {loading && (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#E96A35" />
            <Text style={styles.loadingText}>กำลังโหลดสำรับอาหาร...</Text>
          </View>
        )}

        {/* Empty State */}
        {!loading && deckLoadError && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>โหลดสำรับไม่สำเร็จ</Text>
            <TouchableOpacity onPress={loadDecks}><Text style={styles.refreshText}>ลองอีกครั้ง</Text></TouchableOpacity>
          </View>
        )}
        {!loading && !deckLoadError && decks.length === 0 && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyEmoji}>📭</Text>
            <Text style={styles.emptyTitle}>ไม่พบสำรับอาหาร</Text>
            <Text style={styles.emptySub}>กดปุ่ม "+ สร้างสำรับใหม่" เพื่อเริ่มสร้างสำรับแรกของคุณ</Text>
          </View>
        )}

        {/* Deck List Cards */}
        {!loading &&
          decks.map((deck) => (
            <TouchableOpacity
              key={deck.id}
              style={styles.deckCard}
              activeOpacity={0.85}
              onPress={() => handleViewDeckDetail(deck)}>
              <View style={styles.deckCardHeader}>
                <View style={styles.deckCardHeaderLeft}>
                  <Text style={styles.deckBadge}>
                    {deck.deck_code === 'LUNCH-TOP'
                      ? '🌟 ยอดฮิต'
                      : deck.deck_code === 'DECK-CLEAN'
                      ? '🥗 สายคลีน'
                      : deck.deck_code === 'DECK-ECO'
                      ? '🌱 รักษ์โลก'
                      : deck.deck_code === 'DECK-CNX'
                      ? '🏔️ เชียงใหม่ Wongnai'
                      : '👥 ของผู้ใช้'}
                  </Text>
                  <Text style={styles.deckCodeTag}>#{deck.deck_code}</Text>
                </View>
                <View style={styles.deckDishCount}>
                  <Text style={styles.deckDishCountText}>
                    🍽️ {deck.dish_count ?? 0} เมนู
                  </Text>
                </View>
              </View>

              <Text style={styles.deckTitle} translate={false}>{deck.title}</Text>
              {deck.description && (
                <Text style={styles.deckDesc} numberOfLines={2}>
                  <Text translate={false}>{deck.description}</Text>
                </Text>
              )}

              <View style={styles.deckFooter}>
                <TouchableOpacity
                  style={styles.deckActionBtn}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleShareDeck(deck);
                  }}>
                  <Text style={styles.deckActionText}>📤 แชร์รหัส</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.deckActionBtn, styles.playDeckBtn]}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleUseDeckInRoom(deck.id);
                  }}>
                  <Text style={styles.playDeckBtnText}>🎲 สุ่มด้วยสำรับนี้</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))}
      </ScrollView>

      {/* ================= MODAL: DECK PREVIEW & DISHES ================= */}
      <Modal visible={!!selectedDeck} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.detailModalSheet}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalDeckCode}>#{selectedDeck?.deck_code}</Text>
                <Text style={styles.modalDeckTitle} translate={false}>{selectedDeck?.title}</Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setSelectedDeck(null)}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedDeck?.description && (
              <Text style={styles.modalDeckDesc} translate={false}>{selectedDeck.description}</Text>
            )}

            <View style={styles.detailDishHeader}>
              <Text style={styles.detailDishTitle}>
                รายการอาหารในสำรับ ({deckMenus.length} เมนู)
              </Text>
            </View>

            {loadingMenus ? (
              <View style={styles.centerBox}>
                <ActivityIndicator color="#E96A35" />
              </View>
            ) : (
              <ScrollView style={styles.modalMenuList} showsVerticalScrollIndicator={false}>
                {deckMenus.map((menu) => (
                  <View key={menu.id} style={styles.detailMenuItem}>
                    {menu.image_url ? (
                      <Image source={{ uri: menu.image_url }} style={styles.detailMenuThumb} />
                    ) : (
                      <View style={styles.detailMenuThumbPlaceholder}>
                        <Text style={{ fontSize: 22 }}>🍛</Text>
                      </View>
                    )}
                    <View style={styles.detailMenuInfo}>
                      <Text style={styles.detailMenuName} translate={false}>{getMenuName(menu, language)}</Text>
                      <View style={styles.detailNutriRow}>
                        <Text style={styles.detailCalBadge}>🔥 {menu.calories} kcal</Text>
                        <Text style={styles.detailProteinBadge}>💪 โปรตีน {menu.protein_g}g</Text>
                      </View>
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}

            <View style={styles.modalBottomActions}>
              <TouchableOpacity
                style={styles.modalPlayBtn}
                onPress={() => {
                  if (selectedDeck) {
                    const dId = selectedDeck.id;
                    setSelectedDeck(null);
                    handleUseDeckInRoom(dId);
                  }
                }}>
                <Text style={styles.modalPlayBtnText}>🎲 สุ่มอาหารด้วยสำรับนี้เลย</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ================= MODAL: CREATE CUSTOM DECK ================= */}
      <Modal visible={showCreateModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.createModalSheet}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.createModalTitle}>✨ สร้างสำรับอาหารใหม่</Text>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setShowCreateModal(false)}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.createFormScroll} showsVerticalScrollIndicator={false}>
              {/* Deck Info */}
              <Text style={styles.inputLabel}>ชื่อสำรับอาหาร *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="เช่น ร้านเด็ดรอบออฟฟิศ, เมนูคลีนสายฟิต"
                placeholderTextColor="#9A9085"
                value={deckTitle}
                onChangeText={setDeckTitle}
              />

              <Text style={styles.inputLabel}>คำอธิบายสั้นๆ (ทางเลือก)</Text>
              <TextInput
                style={[styles.formInput, { height: 60, textAlignVertical: 'top' }]}
                placeholder="บอกเพื่อนว่าสำรับนี้เหมาะกับมื้อไหน..."
                placeholderTextColor="#9A9085"
                multiline
                value={deckDesc}
                onChangeText={setDeckDesc}
              />

              {/* Section: Select existing menus */}
              <View style={styles.subSectionHeader}>
                <Text style={styles.subSectionTitle}>
                  1. เลือกจากเมนูที่มีในระบบ ({selectedMenuIds.length} เลือกแล้ว)
                </Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                {availableSystemMenus.map((m) => {
                  const isSelected = selectedMenuIds.includes(m.id);
                  return (
                    <TouchableOpacity
                      key={m.id}
                      style={[styles.menuSelectChip, isSelected && styles.menuSelectChipActive]}
                      onPress={() => handleToggleSystemMenu(m.id)}>
                      <Text style={[styles.menuSelectChipText, isSelected && styles.menuSelectChipTextActive]}>
                        {isSelected ? '✓ ' : '+ '}
                        <Text translate={false}>{getMenuName(m, language)}</Text>
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Section: Add Custom Dish */}
              <View style={styles.subSectionHeader}>
                <Text style={styles.subSectionTitle}>
                  2. หรือเพิ่มเมนูใหม่พร้อมรูปภาพอาหาร ({addedCustomDishes.length} เมนูที่เพิ่ม)
                </Text>
              </View>

              <View style={styles.customDishBox}>
                <Text style={styles.inputLabel}>ชื่อเมนูอาหารใหม่ *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="เช่น ข้าวหมูกรอบหน้า ม., ก๋วยเตี๋ยวต้มยำพิเศษ"
                  placeholderTextColor="#9A9085"
                  value={newDishName}
                  onChangeText={setNewDishName}
                />

                <View style={styles.macroInputRow}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.inputLabel}>แคลอรี่ (kcal)</Text>
                    <TextInput
                      style={styles.formInput}
                      keyboardType="numeric"
                      value={newDishCalories}
                      onChangeText={setNewDishCalories}
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text style={styles.inputLabel}>โปรตีน (g)</Text>
                    <TextInput
                      style={styles.formInput}
                      keyboardType="numeric"
                      value={newDishProtein}
                      onChangeText={setNewDishProtein}
                    />
                  </View>
                </View>

                {/* Dietary Tags */}
                <Text style={styles.inputLabel}>ป้ายกำกับข้อจำกัดอาหาร (Tags)</Text>
                <View style={styles.tagsWrapRow}>
                  {VETO_FILTERS.map((f) => {
                    const isSelected = newDishTags.includes(f.tag);
                    return (
                      <TouchableOpacity
                        key={f.id}
                        style={[styles.tagBadge, isSelected && styles.tagBadgeActive]}
                        onPress={() => handleToggleTag(f.tag)}>
                        <Text style={[styles.tagBadgeText, isSelected && styles.tagBadgeTextActive]}>
                          {f.emoji} {f.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Carbon Footprint & Eco Preview */}
                <View style={styles.carbonPreviewCard}>
                  <View style={styles.carbonPreviewHeader}>
                    <Text style={styles.inputLabel}>🌍 คาร์บอนฟุตพริ้นท์ (kg CO₂e)</Text>
                    <View style={[styles.ecoTierBadge, { backgroundColor: getEcoTier(Number(newDishCarbon) || 2.5).bg }]}>
                      <Text style={[styles.ecoTierBadgeText, { color: getEcoTier(Number(newDishCarbon) || 2.5).color }]}>
                        {getEcoTier(Number(newDishCarbon) || 2.5).emoji} {getEcoTier(Number(newDishCarbon) || 2.5).badgeLabel}
                      </Text>
                    </View>
                  </View>
                  <TextInput
                    style={styles.formInput}
                    keyboardType="numeric"
                    value={newDishCarbon}
                    onChangeText={setNewDishCarbon}
                    placeholder="2.5"
                  />
                  <Text style={styles.carbonHintText}>
                    💡 ระบบประเมินค่าตามประเภทอาหารอัตโนมัติ (แก้ไขได้ตามต้องการ)
                  </Text>
                </View>

                {/* Image Picker */}
                <Text style={styles.inputLabel}>รูปภาพเมนูอาหาร (Supabase Storage)</Text>
                <View style={styles.imagePickerRow}>
                  <TouchableOpacity
                    style={styles.imagePickerBtn}
                    onPress={handlePickImage}
                    disabled={uploadingImage}>
                    <Text style={styles.imagePickerBtnText}>
                      📷 {newDishImageUri ? 'เปลี่ยนรูปภาพ' : 'เลือกรูปจากเครื่อง / ถ่ายภาพ'}
                    </Text>
                  </TouchableOpacity>

                  {newDishImageUri && (
                    <Image source={{ uri: newDishImageUri }} style={styles.previewImageThumb} />
                  )}
                </View>

                <TouchableOpacity
                  style={styles.addDishToListBtn}
                  onPress={handleAddCustomDishToList}
                  disabled={uploadingImage}>
                  {uploadingImage ? (
                    <ActivityIndicator color="#FFFEFC" size="small" />
                  ) : (
                    <Text style={styles.addDishToListBtnText}>+ บันทึกเมนูนี้ลงในสำรับ</Text>
                  )}
                </TouchableOpacity>
              </View>

              {/* Added Custom Dishes Preview */}
              {addedCustomDishes.length > 0 && (
                <View style={styles.addedDishesList}>
                  <Text style={styles.addedDishesTitle}>เมนูใหม่ที่เพิ่มแล้ว:</Text>
                  {addedCustomDishes.map((dish, idx) => (
                    <View key={idx} style={styles.addedDishRow}>
                      <Text style={styles.addedDishName} translate={false}>🍴 {getMenuName(dish, language)}</Text>
                      <View style={{ flexDirection: 'row', gap: 6, backgroundColor: 'transparent' }}>
                        <Text style={styles.addedDishCal}>🔥 {dish.calories} kcal</Text>
                        {dish.carbon_kg_co2e !== undefined && (
                          <Text style={styles.addedDishCarbon}>🌱 {dish.carbon_kg_co2e}kg CO₂</Text>
                        )}
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>

            <View style={styles.createModalFooter}>
              <TouchableOpacity
                style={[styles.submitCreateBtn, isSubmitting && { opacity: 0.6 }]}
                onPress={handleCreateDeckSubmit}
                disabled={isSubmitting}>
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFEFC" />
                ) : (
                  <Text style={styles.submitCreateBtnText}>
                    🎉 บันทึกและสร้างสำรับ (
                    {selectedMenuIds.length + addedCustomDishes.length} เมนู)
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ================= MODAL: DECK CREATED SUCCESS ================= */}
      <Modal visible={!!createdDeck} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.successModalCard}>
            <Text style={styles.successEmoji}>🎉</Text>
            <Text style={styles.successTitle}>สร้างสำรับอาหารสำเร็จ!</Text>
            <Text style={styles.successDeckName} translate={false}>{createdDeck?.title}</Text>

            <View style={styles.codeShareCard}>
              <Text style={styles.codeShareLabel}>รหัสสำรับของคุณ (Deck Code):</Text>
              <Text style={styles.codeShareValue}>{createdDeck?.deck_code}</Text>
            </View>

            <View style={styles.successBtnRow}>
              <TouchableOpacity
                style={styles.successShareBtn}
                onPress={() => {
                  if (createdDeck) handleShareDeck(createdDeck);
                }}>
                <Text style={styles.successShareBtnText}>📤 แชร์รหัสให้เพื่อน</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.successPlayBtn}
                onPress={() => {
                  if (createdDeck) {
                    const dId = createdDeck.id;
                    setCreatedDeck(null);
                    handleUseDeckInRoom(dId);
                  }
                }}>
                <Text style={styles.successPlayBtnText}>🎲 สุ่มอาหารทันที</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.successDismissBtn}
              onPress={() => setCreatedDeck(null)}>
              <Text style={styles.successDismissText}>ปิดหน้าต่างนี้</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <AuthModal
        visible={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        title="เข้าสู่ระบบเพื่อสร้างสำรับ"
        subtitle="สำรับและเมนูที่คุณสร้างจะผูกกับบัญชี เพื่อให้จัดการและแก้ไขได้อย่างปลอดภัย"
        onSuccess={(user) => { setCurrentUser(user); setShowAuthModal(false); setShowCreateModal(true); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 680 : 480,
    alignSelf: 'center',
    backgroundColor: '#FFF9F2',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 44,
  },
  bannerCard: {
    flexDirection: 'row',
    backgroundColor: '#FFF0E5',
    borderRadius: 22,
    padding: 19,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F1C9B3',
    ...platformShadow('#8A4B2A', 0, 5, 0.07, 12),
    elevation: 2,
  },
  bannerEmoji: {
    fontSize: 34,
    marginRight: 12,
  },
  bannerTextCol: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#E96A35',
    marginBottom: 4,
  },
  bannerSubtitle: {
    fontSize: 12,
    color: '#82796F',
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
    backgroundColor: 'transparent',
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFEFC',
    borderRadius: 15,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#EDE2D7',
    height: 50,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#29251F',
    fontWeight: '600',
  },
  clearText: {
    color: '#9A9085',
    fontSize: 16,
    padding: 4,
  },
  searchBtn: {
    backgroundColor: '#29251F',
    paddingHorizontal: 18,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    height: 46,
  },
  searchBtnText: {
    color: '#FFFEFC',
    fontWeight: '700',
    fontSize: 14,
  },
  createDeckBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E96A35',
    borderRadius: 17,
    paddingVertical: 16,
    marginBottom: 20,
    ...platformShadow('#E96A35', 0, 4, 0.22, 12),
    elevation: 5,
  },
  createDeckBtnIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  createDeckBtnText: {
    color: '#FFFEFC',
    fontWeight: '800',
    fontSize: 15,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: 'transparent',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#29251F',
  },
  refreshText: {
    fontSize: 13,
    color: '#E96A35',
    fontWeight: '600',
  },
  centerBox: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  loadingText: {
    marginTop: 12,
    color: '#82796F',
    fontSize: 14,
  },
  emptyBox: {
    padding: 40,
    alignItems: 'center',
    backgroundColor: '#FFFEFC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F5EEE6',
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#29251F',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 13,
    color: '#9A9085',
    textAlign: 'center',
  },
  deckCard: {
    backgroundColor: '#FFFEFC',
    borderRadius: 22,
    padding: 19,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#EDE2D7',
    ...platformShadow('#000000', 0, 2, 0.07, 12),
    elevation: 3,
  },
  deckCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    backgroundColor: 'transparent',
  },
  deckCardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'transparent',
  },
  deckBadge: {
    backgroundColor: '#FFF0E5',
    color: '#E96A35',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  deckCodeTag: {
    color: '#82796F',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  deckDishCount: {
    backgroundColor: '#F5EEE6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  deckDishCountText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#5D554C',
  },
  deckTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#29251F',
    marginBottom: 4,
  },
  deckDesc: {
    fontSize: 13,
    color: '#82796F',
    lineHeight: 18,
    marginBottom: 12,
  },
  deckFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#F5EEE6',
    paddingTop: 10,
    backgroundColor: 'transparent',
  },
  deckActionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F5EEE6',
  },
  deckActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#5D554C',
  },
  playDeckBtn: {
    backgroundColor: '#E96A35',
  },
  playDeckBtnText: {
    color: '#FFFEFC',
    fontWeight: '700',
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  detailModalSheet: {
    backgroundColor: '#FFFEFC',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
  },
  createModalSheet: {
    backgroundColor: '#FFFEFC',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    backgroundColor: 'transparent',
  },
  modalDeckCode: {
    fontSize: 13,
    color: '#E96A35',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  modalDeckTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#29251F',
    marginTop: 2,
  },
  createModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#29251F',
  },
  closeBtn: {
    padding: 6,
    backgroundColor: '#F5EEE6',
    borderRadius: 20,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#82796F',
  },
  modalDeckDesc: {
    fontSize: 13,
    color: '#82796F',
    marginBottom: 12,
    lineHeight: 18,
  },
  detailDishHeader: {
    backgroundColor: 'transparent',
    marginBottom: 8,
  },
  detailDishTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#5D554C',
  },
  modalMenuList: {
    maxHeight: 320,
    marginBottom: 14,
  },
  detailMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F5EEE6',
    backgroundColor: 'transparent',
  },
  detailMenuThumb: {
    width: 48,
    height: 48,
    borderRadius: 8,
    marginRight: 12,
  },
  detailMenuThumbPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#FFF0E5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  detailMenuInfo: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  detailMenuName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#29251F',
    marginBottom: 4,
  },
  detailNutriRow: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: 'transparent',
  },
  detailCalBadge: {
    fontSize: 11,
    color: '#E96A35',
    fontWeight: '600',
  },
  detailProteinBadge: {
    fontSize: 11,
    color: '#268F83',
    fontWeight: '600',
  },
  modalBottomActions: {
    backgroundColor: 'transparent',
    paddingTop: 8,
  },
  modalPlayBtn: {
    backgroundColor: '#E96A35',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalPlayBtnText: {
    color: '#FFFEFC',
    fontWeight: '800',
    fontSize: 15,
  },
  createFormScroll: {
    maxHeight: 460,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#49433C',
    marginBottom: 6,
    marginTop: 10,
  },
  formInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#EDE2D7',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1F2937',
  },
  subSectionHeader: {
    marginTop: 16,
    marginBottom: 8,
    backgroundColor: 'transparent',
  },
  subSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#E96A35',
  },
  chipScroll: {
    marginVertical: 6,
  },
  menuSelectChip: {
    backgroundColor: '#F5EEE6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#EDE2D7',
  },
  menuSelectChipActive: {
    backgroundColor: '#FFF0E5',
    borderColor: '#E96A35',
  },
  menuSelectChipText: {
    fontSize: 13,
    color: '#5D554C',
    fontWeight: '600',
  },
  menuSelectChipTextActive: {
    color: '#E96A35',
    fontWeight: '700',
  },
  customDishBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EDE2D7',
    marginTop: 6,
  },
  macroInputRow: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
  },
  tagsWrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: 4,
    backgroundColor: 'transparent',
  },
  tagBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#EDE2D7',
  },
  tagBadgeActive: {
    backgroundColor: '#E96A35',
    borderColor: '#E96A35',
  },
  tagBadgeText: {
    fontSize: 11,
    color: '#5D554C',
    fontWeight: '600',
  },
  tagBadgeTextActive: {
    color: '#FFFEFC',
  },
  imagePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 6,
    backgroundColor: 'transparent',
  },
  imagePickerBtn: {
    flex: 1,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  imagePickerBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#49433C',
  },
  previewImageThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
  },
  addDishToListBtn: {
    backgroundColor: '#29251F',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  addDishToListBtnText: {
    color: '#FFFEFC',
    fontSize: 13,
    fontWeight: '700',
  },
  addedDishesList: {
    marginTop: 12,
    padding: 10,
    backgroundColor: '#FFF0E5',
    borderRadius: 10,
  },
  addedDishesTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E96A35',
    marginBottom: 6,
  },
  addedDishRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
    paddingVertical: 2,
  },
  addedDishName: {
    fontSize: 12,
    color: '#29251F',
    fontWeight: '600',
  },
  addedDishCal: {
    fontSize: 12,
    color: '#E96A35',
    fontWeight: '700',
  },
  addedDishCarbon: {
    fontSize: 11,
    color: '#15803D',
    fontWeight: '600',
  },
  carbonPreviewCard: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 10,
    padding: 10,
    marginVertical: 6,
  },
  carbonPreviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    backgroundColor: 'transparent',
  },
  ecoTierBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  ecoTierBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  carbonHintText: {
    fontSize: 11,
    color: '#166534',
    marginTop: 2,
  },
  createModalFooter: {
    backgroundColor: 'transparent',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F5EEE6',
  },
  submitCreateBtn: {
    backgroundColor: '#E96A35',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  submitCreateBtnText: {
    color: '#FFFEFC',
    fontWeight: '800',
    fontSize: 15,
  },
  successModalCard: {
    backgroundColor: '#FFFEFC',
    marginHorizontal: 24,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    alignSelf: 'center',
    width: SCREEN_WIDTH - 48,
    ...platformShadow('#000', 0, 0, 0.15, 16),
  },
  successEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#29251F',
    marginBottom: 4,
  },
  successDeckName: {
    fontSize: 14,
    color: '#82796F',
    marginBottom: 16,
    textAlign: 'center',
  },
  codeShareCard: {
    backgroundColor: '#FFF0E5',
    borderRadius: 14,
    padding: 16,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1C9B3',
    marginBottom: 16,
  },
  codeShareLabel: {
    fontSize: 12,
    color: '#82796F',
    marginBottom: 4,
  },
  codeShareValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#E96A35',
    letterSpacing: 2,
  },
  successBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginBottom: 10,
    backgroundColor: 'transparent',
  },
  successShareBtn: {
    flex: 1,
    backgroundColor: '#F5EEE6',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  successShareBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#49433C',
  },
  successPlayBtn: {
    flex: 1,
    backgroundColor: '#E96A35',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  successPlayBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFEFC',
  },
  successDismissBtn: {
    paddingVertical: 8,
  },
  successDismissText: {
    fontSize: 13,
    color: '#9A9085',
    fontWeight: '600',
  },
});
