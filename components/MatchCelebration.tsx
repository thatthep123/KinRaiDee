import { showAlert } from '@/lib/alerts';
import { getMenuName, useLanguage } from '@/lib/language';
import React, { useState, useEffect } from 'react';
import { StyleSheet, TouchableOpacity, Image, ScrollView, Linking, ActivityIndicator } from 'react-native';
import { platformShadow } from '@/lib/platformShadow';
import { Text, View } from '@/components/Themed';
import { Menu } from '@/lib/types';
import * as Location from 'expo-location';
import { logDailyMeal, getSessionUser } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { feedback } from '@/lib/feedback';
import { getEcoTier, estimateAvoidedFoodWaste } from '@/lib/sustainability';
import AuthModal from '@/components/AuthModal';

interface MatchCelebrationProps {
  menu: Menu;
  roomId: string;
  userNickname: string;
  onReroll: () => Promise<void>;
  onExit: () => void;
  onLoggedSuccess?: () => void;
}

const TOPPINGS = [
  { id: 'egg', label: 'ไข่ดาว', calories: 70, protein: 6 },
  { id: 'extra_meat', label: 'พิเศษกับข้าว', calories: 120, protein: 12 },
  { id: 'boba', label: 'ชานม', calories: 280, protein: 1 },
  { id: 'soup', label: 'น้ำซุป', calories: 50, protein: 4 },
];

export default function MatchCelebration({
  menu,
  roomId,
  userNickname,
  onReroll,
  onExit,
  onLoggedSuccess,
}: MatchCelebrationProps) {
  const { language } = useLanguage();
  const dishName = getMenuName(menu, language);
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [portionSize, setPortionSize] = useState<'regular' | 'small'>('regular');
  const [isZeroWaste, setIsZeroWaste] = useState<boolean>(true);
  const [isLogged, setIsLogged] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isSearchingNearby, setIsSearchingNearby] = useState(false);

  useEffect(() => {
    getSessionUser().then((u) => {
      if (u) setCurrentUser(u);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user || null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const toggleTopping = (id: string) => {
    feedback.light();
    setSelectedToppings(prev =>
      prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]
    );
  };

  const extraCalories = selectedToppings.reduce((sum, tid) => {
    const topping = TOPPINGS.find(t => t.id === tid);
    return sum + (topping?.calories || 0);
  }, 0);

  const extraProtein = selectedToppings.reduce((sum, tid) => {
    const topping = TOPPINGS.find(t => t.id === tid);
    return sum + (topping?.protein || 0);
  }, 0);

  const portionCalorieDelta = portionSize === 'small' ? -80 : 0;
  const totalCalories = Math.max(100, menu.calories + extraCalories + portionCalorieDelta);
  const totalProtein = Number(menu.protein_g) + extraProtein;
  const carbonVal = menu.carbon_kg_co2e !== undefined ? Number(menu.carbon_kg_co2e) : 2.5;
  const ecoTier = getEcoTier(carbonVal);
  const savedFoodWasteG = estimateAvoidedFoodWaste(isZeroWaste, portionSize);

  const executeSaveMeal = async () => {
    setIsSubmitting(true);
    feedback.success();
    try {
      await logDailyMeal(
        userNickname || 'Anonymous',
        menu.id,
        extraCalories + portionCalorieDelta,
        menu.calories,
        totalProtein,
        {
          isZeroWaste,
          portionSize,
          savedFoodWasteG,
          carbonKgCo2e: carbonVal,
        }
      );
      setIsLogged(true);
      if (onLoggedSuccess) onLoggedSuccess();
      showAlert(
        'บันทึกสุขภาพเรียบร้อย 🎉',
        `บันทึก "${dishName}" (${totalCalories} kcal) ${isZeroWaste ? 'พร้อมสถิติรักษ์โลก 🌿' : ''} ลงในประวัติส่วนตัวของคุณแล้ว`
      );
    } catch (err: any) {
      showAlert('ผิดพลาด', err?.message || 'ไม่สามารถบันทึกได้');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogMeal = async () => {
    const user = currentUser || (await getSessionUser());
    if (!user) {
      feedback.selection();
      setShowAuthModal(true);
      return;
    }
    await executeSaveMeal();
  };

  const handleReroll = async () => {
    feedback.medium();
    try {
      await onReroll();
    } catch {
      // The parent displays the error and keeps the current result available.
    }
  };

  const openMapsSearch = async (location?: Location.LocationObject) => {
    const dishSearch = `${dishName} ${language === 'en' ? 'restaurants' : 'ร้านอาหาร'}`;
    const query = location
      ? `${dishSearch} ${language === 'en' ? 'near' : 'ใกล้'} ${location.coords.latitude},${location.coords.longitude}`
      : `${dishSearch} ${language === 'en' ? 'near me' : 'ใกล้ฉัน'}`;
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
    await Linking.openURL(mapsUrl);
  };

  const handleFindNearbyRestaurants = async () => {
    if (isSearchingNearby) return;

    setIsSearchingNearby(true);
    feedback.light();
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        await openMapsSearch();
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      await openMapsSearch(location);
    } catch (error) {
      try {
        // Keep the search useful if location services are unavailable or fail.
        await openMapsSearch();
      } catch {
        showAlert('เปิด Google Maps ไม่สำเร็จ', 'กรุณาลองเปิด Google Maps แล้วค้นหาชื่อเมนูนี้ใกล้ฉัน');
      }
    } finally {
      setIsSearchingNearby(false);
    }
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      {/* Celebration Header */}
      <View style={styles.celebrationHeader}>
        <View style={styles.tagBadge}>
          <Text style={styles.tagBadgeText}>MATCHED</Text>
        </View>
        <Text style={styles.celebrationTitle}>มื้อที่ลงตัวที่สุด!</Text>
        <Text style={styles.celebrationSubtitle}>
          เมนูที่ได้คะแนนสูงสุดในรอบนี้
        </Text>
      </View>

      {/* Winning Dish Card */}
      <View style={styles.dishCard}>
        {menu.image_url && (
          <Image source={{ uri: menu.image_url }} style={styles.dishImage} resizeMode="cover" />
        )}
        <View style={styles.dishInfo}>
          <Text style={styles.dishNameTh} translate={false}>{dishName}</Text>

          {/* Quick Nutritional & Eco Badges */}
          <View style={styles.nutritionRow}>
            <View style={styles.calBadge}>
              <Text style={styles.calBadgeText}>{totalCalories} kcal</Text>
            </View>
            <View style={styles.proteinBadge}>
              <Text style={styles.proteinBadgeText}>โปรตีน {totalProtein}g</Text>
            </View>
            <View style={styles.carbsBadge}>
              <Text style={styles.carbsBadgeText}>คาร์บ {menu.carbs_g}g</Text>
            </View>
            <View style={[styles.ecoBadge, { backgroundColor: ecoTier.bg, borderColor: ecoTier.color }]}>
              <Text style={[styles.ecoBadgeText, { color: ecoTier.color }]}>
                {ecoTier.emoji} {carbonVal.toFixed(1)}kg CO₂
              </Text>
            </View>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.mapsButton, isSearchingNearby && styles.mapsButtonDisabled]}
        onPress={handleFindNearbyRestaurants}
        disabled={isSearchingNearby}
        activeOpacity={0.82}
        accessibilityRole="button"
        accessibilityLabel={language === 'en'
          ? `Find restaurants serving ${dishName} nearby in Google Maps`
          : `ค้นหาร้านอาหารเมนู${dishName}ใกล้ฉันใน Google Maps`}
      >
        {isSearchingNearby ? (
          <ActivityIndicator color="#FFFEFC" />
        ) : (
          <Text style={styles.mapsButtonIcon}>⌖</Text>
        )}
        <View style={styles.mapsButtonCopy}>
          <Text style={styles.mapsButtonTitle}>
            {isSearchingNearby ? 'กำลังเปิดแผนที่…' : 'หาร้านเมนูนี้ใกล้ฉัน'}
          </Text>
          <Text style={styles.mapsButtonSubtitle}>ค้นหาต่อใน Google Maps · ใช้ตำแหน่งชั่วคราว</Text>
        </View>
        <Text style={styles.mapsButtonArrow}>↗</Text>
      </TouchableOpacity>

      {/* Smart Portion & Zero Waste Pledge Section */}
      <View style={styles.sustainabilitySection}>
        <Text style={styles.sectionTitle}>🌱 มื้ออาหารรักษ์โลก (Eco & Zero Waste)</Text>

        {/* Smart Portion Sizing */}
        <Text style={styles.subSectionTitle}>ขนาดปริมาณอาหาร (Smart Portion):</Text>
        <View style={styles.portionRow}>
          <TouchableOpacity
            style={[styles.portionBtn, portionSize === 'regular' && styles.portionBtnSelected]}
            onPress={() => {
              feedback.light();
              setPortionSize('regular');
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.portionBtnText, portionSize === 'regular' && styles.portionBtnTextSelected]}>
              🍚 ขนาดปกติ
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.portionBtn, portionSize === 'small' && styles.portionBtnSelected]}
            onPress={() => {
              feedback.light();
              setPortionSize('small');
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.portionBtnText, portionSize === 'small' && styles.portionBtnTextSelected]}>
              🥗 ลดข้าว (-80 kcal / เลี่ยงเศษข้าวเหลือ)
            </Text>
          </TouchableOpacity>
        </View>

        {/* Zero Waste Pledge */}
        <TouchableOpacity
          style={[styles.zeroWastePledgeBox, isZeroWaste && styles.zeroWastePledgeBoxActive]}
          onPress={() => {
            feedback.medium();
            setIsZeroWaste(!isZeroWaste);
          }}
          activeOpacity={0.8}
        >
          <View style={[styles.checkbox, isZeroWaste && styles.checkboxActive]}>
            <Text style={styles.checkboxCheck}>{isZeroWaste ? '✓' : ''}</Text>
          </View>
          <View style={styles.zeroWasteTextCol}>
            <Text style={styles.zeroWasteTitle}>🍽️ สัญญาทานหมดเกลี้ยง (Zero Waste Plate)</Text>
            <Text style={styles.zeroWasteDesc}>
              {isZeroWaste
                ? `ประมาณขยะอาหารที่ป้องกันได้ ~${savedFoodWasteG}g 🌍`
                : 'ติ๊กเพื่อตั้งใจทานหมดจานและสะสมสถิติรักษ์โลก'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Topping Options */}
      <View style={styles.toppingSection}>
        <Text style={styles.sectionTitle}>ท็อปปิ้งเพิ่มเติม</Text>
        <View style={styles.toppingChips}>
          {TOPPINGS.map(topping => {
            const isSelected = selectedToppings.includes(topping.id);
            return (
              <TouchableOpacity
                key={topping.id}
                style={[styles.toppingChip, isSelected && styles.toppingChipSelected]}
                onPress={() => toggleTopping(topping.id)}
                activeOpacity={0.7}
              >
                <Text style={[styles.toppingChipText, isSelected && styles.toppingChipTextSelected]}>
                  +{topping.label} ({topping.calories} kcal)
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* One-Tap Log Meal Button */}
      <TouchableOpacity
        style={[styles.logButton, isLogged && styles.logButtonDisabled]}
        onPress={handleLogMeal}
        disabled={isLogged || isSubmitting}
        activeOpacity={0.8}
      >
        <Text style={styles.logButtonText}>
          {isLogged
            ? 'บันทึกเข้าสมุดสุขภาพแล้ว'
            : `ฉันกินจานนี้ (${totalCalories} kcal)`}
        </Text>
      </TouchableOpacity>

      {/* Action Buttons: Re-roll or Exit */}
      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.rerollButton} onPress={handleReroll} activeOpacity={0.7}>
          <Text style={styles.rerollButtonText}>สุ่มรอบใหม่ (Re-roll)</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.exitButton} onPress={onExit} activeOpacity={0.7}>
          <Text style={styles.exitButtonText}>กลับหน้าหลัก</Text>
        </TouchableOpacity>
      </View>

      {/* Action Gating Auth Modal */}
      <AuthModal
        visible={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        title="เข้าสู่ระบบเพื่อบันทึกมื้ออาหาร"
        subtitle={`สร้างบัญชีหรือเข้าสู่ระบบเพื่อบันทึก ${dishName} (${totalCalories} kcal) เข้าสู่ประวัติสุขภาพส่วนตัวของคุณ`}
        onSuccess={async (user) => {
          setShowAuthModal(false);
          setCurrentUser(user);
          await executeSaveMeal();
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: '#FFF9F2',
  },
  container: {
    padding: 20,
    paddingBottom: 48,
  },
  celebrationHeader: {
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 22,
    backgroundColor: 'transparent',
  },
  tagBadge: {
    backgroundColor: '#FFF0E5',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#F1C9B3',
    marginBottom: 8,
  },
  tagBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#E96A35',
    letterSpacing: 1.5,
  },
  celebrationTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#29251F',
    letterSpacing: -0.5,
  },
  celebrationSubtitle: {
    fontSize: 14,
    color: '#82796F',
    textAlign: 'center',
    marginTop: 4,
  },
  dishCard: {
    backgroundColor: '#FFFEFC',
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EDE2D7',
    marginBottom: 16,
    elevation: 4,
    ...platformShadow('#382718', 0, 8, 0.1, 16),
  },
  dishImage: {
    width: '100%',
    height: 220,
    backgroundColor: '#F5EEE6',
  },
  dishInfo: {
    padding: 19,
    backgroundColor: '#FFFEFC',
  },
  mapsButton: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 16,
    marginBottom: 16,
    backgroundColor: '#E96A35',
    elevation: 3,
    ...platformShadow('#8A3E1F', 0, 5, 0.16, 10),
  },
  mapsButtonDisabled: {
    opacity: 0.75,
  },
  mapsButtonIcon: {
    width: 38,
    color: '#FFFEFC',
    fontSize: 30,
    textAlign: 'center',
    marginRight: 10,
  },
  mapsButtonCopy: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  mapsButtonTitle: {
    color: '#FFFEFC',
    fontSize: 16,
    fontWeight: '800',
  },
  mapsButtonSubtitle: {
    color: '#FFF0E5',
    fontSize: 11,
    marginTop: 3,
  },
  mapsButtonArrow: {
    color: '#FFFEFC',
    fontSize: 22,
    fontWeight: '700',
    marginLeft: 10,
  },
  dishNameTh: {
    fontSize: 21,
    fontWeight: '700',
    color: '#29251F',
  },
  dishNameEn: {
    fontSize: 13,
    color: '#82796F',
    marginTop: 2,
  },
  nutritionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    backgroundColor: 'transparent',
  },
  calBadge: {
    backgroundColor: '#FFF0E5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  calBadgeText: {
    color: '#E96A35',
    fontWeight: '700',
    fontSize: 13,
  },
  proteinBadge: {
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  proteinBadgeText: {
    color: '#22796F',
    fontWeight: '700',
    fontSize: 13,
  },
  carbsBadge: {
    backgroundColor: '#FEFCE8',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  carbsBadgeText: {
    color: '#A16207',
    fontWeight: '700',
    fontSize: 13,
  },
  ecoBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    alignSelf: 'center',
  },
  ecoBadgeText: {
    fontWeight: '700',
    fontSize: 12,
  },
  sustainabilitySection: {
    backgroundColor: '#F0FDF4',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#86EFAC',
  },
  subSectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#166534',
    marginBottom: 8,
  },
  portionRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
    backgroundColor: 'transparent',
  },
  portionBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  portionBtnSelected: {
    backgroundColor: '#DCFCE7',
    borderColor: '#16A34A',
  },
  portionBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#49433C',
    textAlign: 'center',
  },
  portionBtnTextSelected: {
    color: '#15803D',
    fontWeight: '700',
  },
  zeroWastePledgeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFEFC',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
  },
  zeroWastePledgeBoxActive: {
    backgroundColor: '#DCFCE7',
    borderColor: '#16A34A',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#9A9085',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    backgroundColor: '#FFFEFC',
  },
  checkboxActive: {
    backgroundColor: '#16A34A',
    borderColor: '#16A34A',
  },
  checkboxCheck: {
    color: '#FFFEFC',
    fontSize: 14,
    fontWeight: '800',
  },
  zeroWasteTextCol: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  zeroWasteTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#14532D',
    marginBottom: 2,
  },
  zeroWasteDesc: {
    fontSize: 12,
    color: '#166534',
    lineHeight: 16,
  },
  toppingSection: {
    backgroundColor: '#FFFEFC',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EDE2D7',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#29251F',
    marginBottom: 10,
  },
  toppingChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: 'transparent',
  },
  toppingChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F7F6F4',
    borderWidth: 1,
    borderColor: '#EDE2D7',
  },
  toppingChipSelected: {
    backgroundColor: '#FFF0E5',
    borderColor: '#E96A35',
  },
  toppingChipText: {
    fontSize: 13,
    color: '#49433C',
    fontWeight: '500',
  },
  toppingChipTextSelected: {
    color: '#E96A35',
    fontWeight: '700',
  },
  logButton: {
    backgroundColor: '#22796F',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  logButtonDisabled: {
    backgroundColor: '#94A3B8',
  },
  logButtonText: {
    color: '#FFFEFC',
    fontSize: 16,
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'transparent',
  },
  rerollButton: {
    flex: 1,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#E96A35',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  rerollButtonText: {
    color: '#E96A35',
    fontSize: 14,
    fontWeight: '600',
  },
  exitButton: {
    flex: 1,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#EDE2D7',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  exitButtonText: {
    color: '#5D554C',
    fontSize: 14,
    fontWeight: '600',
  },
});
