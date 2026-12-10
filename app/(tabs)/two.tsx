import { showAlert } from '@/lib/alerts';
import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Platform,
  AppState,
} from 'react-native';
import { platformShadow } from '@/lib/platformShadow';
import { Text, TextInput, View } from '@/components/Themed';
import { DailyLog, Menu } from '@/lib/types';
import { getDailyLogs, logDailyMeal, getSessionUser, signOutUser } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { getMenuName, useLanguage } from '@/lib/language';
import { feedback } from '@/lib/feedback';
import { getEcoTier, calculateCarbonKmEquivalent } from '@/lib/sustainability';
import AuthModal from '@/components/AuthModal';

export default function NutritionScreen() {
  const { language } = useLanguage();
  const numberLocale = language === 'en' ? 'en-US' : 'th-TH';
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [logLoadError, setLogLoadError] = useState(false);

  // Supabase Auth State
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Quick Add Meal Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [availableMenus, setAvailableMenus] = useState<Menu[]>([]);
  const [selectedMenuId, setSelectedMenuId] = useState<string>('');
  const [extraKcal, setExtraKcal] = useState('0');

  const fetchLogs = useCallback(async (userId?: string) => {
    if (!userId) {
      setLogs([]);
      setLogLoadError(false);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      setRefreshing(true);
      setLogLoadError(false);
      const data = await getDailyLogs(userId);
      setLogs(data);
    } catch (err) {
      console.error(err);
      setLogLoadError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    getSessionUser().then((user) => {
      if (isMounted) setCurrentUser(user);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user || null);
    });

    fetchMenus();

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    void fetchLogs(currentUser?.id);
  }, [currentUser?.id, fetchLogs]);

  useEffect(() => {
    if (!currentUser?.id) return;
    // Refresh after midnight or when returning to the app after a lost connection.
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const now = new Date();
      const nextDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(() => { void fetchLogs(currentUser.id); schedule(); }, nextDay.getTime() - now.getTime() + 1000);
    };
    schedule();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void fetchLogs(currentUser.id);
    });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, [currentUser?.id, fetchLogs]);

  const fetchMenus = async () => {
    const { data } = await supabase.from('menus').select('*').limit(15);
    if (data) {
      setAvailableMenus(data);
      if (data.length > 0) setSelectedMenuId(data[0].id);
    }
  };

  const totalCalories = logs.reduce((sum, item) => sum + (item.total_calories || 0), 0);
  const totalProtein = logs.reduce((sum, item) => sum + Number(item.total_protein_g || 0), 0);
  const totalCarbs = logs.reduce((sum, item) => sum + Number(item.menus?.carbs_g ?? 0), 0);
  const totalFat = logs.reduce((sum, item) => sum + Number(item.menus?.fat_g ?? 0), 0);

  // Global Sustainability Metrics
  const totalCarbonKg = logs.reduce(
    (sum, item) => sum + Number(item.carbon_kg_co2e ?? item.menus?.carbon_kg_co2e ?? 0),
    0
  );
  const totalSavedWasteG = logs.reduce((sum, item) => sum + Number(item.saved_food_waste_g || 0), 0);
  const zeroWasteMealsCount = logs.filter(item => item.is_zero_waste).length;
  const kmDrivingEquiv = calculateCarbonKmEquivalent(totalCarbonKg);
  const avgCarbon = logs.length > 0 ? totalCarbonKg / logs.length : 0;
  const ecoTier = getEcoTier(avgCarbon);

  const TARGET_CALORIES = 2000;
  const progressPercent = Math.min(100, Math.round((totalCalories / TARGET_CALORIES) * 100));

  const handlePressAddMeal = async () => {
    feedback.selection();
    const user = currentUser || (await getSessionUser());
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    setShowAddModal(true);
  };

  const handleSignOut = async () => {
    feedback.selection();
    try {
      await signOutUser();
      setCurrentUser(null);
      showAlert('ออกจากระบบแล้ว', 'คุณกลับสู่โหมดผู้ใช้งานทั่วไป (Guest)');
    } catch (err: any) {
      showAlert('ผิดพลาด', err?.message || 'ไม่สามารถออกจากระบบได้');
    }
  };

  const handleQuickAdd = async () => {
    const chosen = availableMenus.find(m => m.id === selectedMenuId);
    if (!chosen) return;

    feedback.success();
    try {
      const addedKcal = parseInt(extraKcal, 10) || 0;
      const chosenCarbon = chosen.carbon_kg_co2e !== undefined ? Number(chosen.carbon_kg_co2e) : 2.5;
      await logDailyMeal(
        currentUser.id,
        chosen.id,
        addedKcal,
        chosen.calories,
        Number(chosen.protein_g),
        {
          isZeroWaste: false,
          portionSize: 'regular',
          savedFoodWasteG: 0,
          carbonKgCo2e: chosenCarbon,
        }
      );
      setShowAddModal(false);
      setExtraKcal('0');
      await fetchLogs(currentUser.id);
      showAlert('บันทึกเรียบร้อย', `เพิ่ม "${getMenuName(chosen, language)}" เรียบร้อยแล้ว`);
    } catch (err: any) {
      showAlert('ผิดพลาด', err?.message || 'ไม่สามารถบันทึกได้');
    }
  };

  return (
    <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTitles}>
          <Text style={styles.title}>สมุดบันทึกโภชนาการ</Text>
          <Text style={styles.subtitle}>สรุปสารอาหารสะสมจากมื้อที่คุณเลือกทาน</Text>
        </View>
        <TouchableOpacity style={styles.refreshBtn} onPress={() => fetchLogs(currentUser?.id)} activeOpacity={0.7}>
          <Text style={styles.refreshBtnText}>{refreshing ? 'กำลังโหลด...' : 'รีเฟรช'}</Text>
        </TouchableOpacity>
      </View>

      {/* User Profile / Auth Status Card */}
      {currentUser ? (
        <View style={styles.profileCard}>
          <View style={styles.profileAvatarBox}>
            <Text style={{ fontSize: 22 }}>👤</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileStatusBadge}>✓ บัญชีที่เชื่อมต่อแล้ว</Text>
            <Text style={styles.profileEmail} numberOfLines={1}>{currentUser.email}</Text>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleSignOut} activeOpacity={0.7}>
            <Text style={styles.logoutBtnText}>ออก</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.guestBannerCard}>
          <View style={styles.guestBannerTextCol}>
            <Text style={styles.guestBannerTitle}>💡 ใช้งานแบบ Guest</Text>
            <Text style={styles.guestBannerSub}>
              เข้าสู่ระบบเพื่อบันทึกประวัติโภชนาการของคุณอย่างถาวร
            </Text>
          </View>
          <TouchableOpacity
            style={styles.guestLoginBtn}
            onPress={() => {
              feedback.selection();
              setShowAuthModal(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.guestLoginBtnText}>เข้าสู่ระบบ</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Daily Progress Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>พลังงานรวมวันนี้</Text>
          <Text style={styles.dateBadge}>
            {new Date().toLocaleDateString(numberLocale, { day: 'numeric', month: 'short' })}
          </Text>
        </View>

        <View style={styles.calorieStats}>
          <View style={styles.calorieBox}>
            <Text style={styles.calorieValue}>{totalCalories.toLocaleString(numberLocale)}</Text>
            <Text style={styles.calorieLabel}>รับประทานไปแล้ว (kcal)</Text>
          </View>
          <Text style={styles.calorieSlash}>/</Text>
          <View style={styles.calorieBox}>
            <Text style={styles.calorieTarget}>{TARGET_CALORIES.toLocaleString(numberLocale)}</Text>
          <Text style={styles.calorieLabel}>เป้าหมายทั่วไป (kcal)</Text>
          </View>
        </View>

        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
        </View>
        <Text style={styles.progressSubtext}>
          ได้รับพลังงานไปแล้ว {progressPercent}% ของเป้าหมายประจำวัน
        </Text>
      </View>

      {/* Macronutrient Distribution */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>สัดส่วนสารอาหารหลัก</Text>
        <Text style={styles.ecoDashboardSubtitle}>ตัวเลขเป็นค่าประมาณจากเมนูที่บันทึกและอาจต่างตามสูตรหรือปริมาณจริง</Text>

        <View style={styles.macroRow}>
          <View style={styles.macroItem}>
            <Text style={[styles.macroVal, { color: '#22796F' }]}>
              {totalProtein.toFixed(1)}g
            </Text>
            <Text style={styles.macroName}>โปรตีน</Text>
            <Text style={styles.macroTarget}>เป้าหมาย ~50g</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={[styles.macroVal, { color: '#D97706' }]}>
              {totalCarbs.toFixed(1)}g
            </Text>
            <Text style={styles.macroName}>คาร์โบไฮเดรต</Text>
            <Text style={styles.macroTarget}>เป้าหมาย ~300g</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={[styles.macroVal, { color: '#E11D48' }]}>
              {totalFat.toFixed(1)}g
            </Text>
            <Text style={styles.macroName}>ไขมันรวม</Text>
            <Text style={styles.macroTarget}>เป้าหมาย ~65g</Text>
          </View>
        </View>
      </View>

      {/* Global Sustainability & Eco Impact Card */}
      <View style={[styles.card, styles.ecoDashboardCard]}>
        <View style={styles.cardHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1, gap: 6, backgroundColor: 'transparent' }}>
            <Text style={{ fontSize: 18 }}>🌍</Text>
            <Text style={[styles.cardTitle, { color: '#166534', marginBottom: 0, flexShrink: 1 }]}>
              ผลกระทบสิ่งแวดล้อมวันนี้
            </Text>
          </View>
          <View style={[styles.ecoTierSmallBadge, { backgroundColor: logs.length ? ecoTier.bg : '#F5EEE6' }]}>
            <Text style={[styles.ecoTierSmallBadgeText, { color: logs.length ? ecoTier.color : '#82796F' }]}>
              {logs.length ? `${ecoTier.emoji} ${ecoTier.badgeLabel}` : 'ยังไม่มีข้อมูล'}
            </Text>
          </View>
        </View>

        <Text style={styles.ecoDashboardSubtitle}>
          ค่าคาร์บอนสะสมและประมาณขยะอาหารที่ป้องกันได้จากมื้อที่บันทึก
        </Text>
        <Text style={styles.ecoDashboardSubtitle}>ค่าคาร์บอนและขยะอาหารเป็นค่าประมาณ</Text>

        {/* 3 Metric Columns */}
        <View style={styles.ecoMetricRow}>
          {/* Carbon Footprint */}
          <View style={styles.ecoMetricBox}>
            <Text style={[styles.ecoMetricVal, { color: '#047857' }]}>
              {totalCarbonKg.toFixed(1)}
            </Text>
            <Text style={styles.ecoMetricUnit}>kg CO₂e</Text>
            <Text style={styles.ecoMetricLabel}>คาร์บอนสะสม</Text>
          </View>

          {/* Food Waste Prevented */}
          <View style={styles.ecoMetricBox}>
            <Text style={[styles.ecoMetricVal, { color: '#15803D' }]}>
              {totalSavedWasteG > 0 ? `${totalSavedWasteG}` : '0'}
            </Text>
            <Text style={styles.ecoMetricUnit}>กรัม (g)</Text>
            <Text style={styles.ecoMetricLabel}>ขยะอาหารป้องกันได้</Text>
          </View>

          {/* Zero Waste Clean Plate Streak */}
          <View style={styles.ecoMetricBox}>
            <Text style={[styles.ecoMetricVal, { color: '#D97706' }]}>
              {zeroWasteMealsCount}
            </Text>
            <Text style={styles.ecoMetricUnit}>มื้อ</Text>
            <Text style={styles.ecoMetricLabel}>จานสะอาด Zero Waste</Text>
          </View>
        </View>

        {/* Real-world context comparison banner */}
        <View style={styles.ecoComparisonBanner}>
          <Text style={styles.ecoComparisonBannerText}>
            🚗 ปล่อยก๊าซเทียบเท่าขับรถยนต์: <Text style={{ fontWeight: '700' }}>~{kmDrivingEquiv} กม.</Text>
            {totalSavedWasteG > 0 && <Text>{language === 'en' ? `  •  🌱 Estimated food waste prevented: ${totalSavedWasteG}g` : `  •  🌱 ประมาณขยะอาหารที่ป้องกันได้ ${totalSavedWasteG}g`}</Text>}
          </Text>
        </View>
      </View>

      {/* Meal History */}
      <View style={styles.card}>
        <View style={styles.mealHeader}>
          <Text style={styles.cardTitle}>มื้อที่บันทึกวันนี้ ({logs.length})</Text>
          <TouchableOpacity
            style={styles.addSmallBtn}
            onPress={handlePressAddMeal}
            activeOpacity={0.7}
          >
            <Text style={styles.addSmallBtnText}>+ บันทึกมื้อเพิ่ม</Text>
          </TouchableOpacity>
        </View>

        {logLoadError ? (
          <View style={styles.emptyLog}>
            <Text style={styles.emptyLogText}>{language === 'en' ? 'Could not load meal history' : 'โหลดประวัติมื้ออาหารไม่สำเร็จ'}</Text>
            <TouchableOpacity style={styles.addSmallBtn} onPress={() => fetchLogs(currentUser?.id)} accessibilityRole="button">
              <Text>{language === 'en' ? 'Try again' : 'ลองอีกครั้ง'}</Text>
            </TouchableOpacity>
          </View>
        ) : loading ? (
          <ActivityIndicator color="#E96A35" style={{ marginVertical: 24 }} />
        ) : logs.length === 0 ? (
          <View style={styles.emptyLog}>
            <Text style={styles.emptyLogText}>ยังไม่มีรายการที่บันทึกในวันนี้</Text>
            <Text style={styles.emptyLogSub}>
              เมื่อคุณกด "ฉันกินจานนี้" จากผลโหวต รายการจะถูกบันทึกที่นี่โดยอัตโนมัติ
            </Text>
          </View>
        ) : (
          logs.map((item) => {
            const itemCarbon = item.carbon_kg_co2e ?? item.menus?.carbon_kg_co2e;
            return (
              <View key={item.id} style={styles.mealItem}>
                <View style={styles.mealInfo}>
                  <Text style={styles.mealName} translate={false}>
                    {item.menus ? getMenuName(item.menus, language) : 'มื้ออาหาร'}
                  </Text>
                  <Text style={styles.mealTime}>
                    {new Date(item.logged_at).toLocaleTimeString(numberLocale, {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    • โปรตีน {item.total_protein_g}g
                    {item.extra_calories > 0 && ` (+ท็อปปิ้ง ${item.extra_calories} kcal)`}
                  </Text>
                  <View style={styles.mealEcoPillsRow}>
                    {item.is_zero_waste && (
                      <View style={styles.zeroWasteMealPill}>
                        <Text style={styles.zeroWasteMealPillText}>🍽️ Zero Waste ({item.saved_food_waste_g || 160}g)</Text>
                      </View>
                    )}
                    {itemCarbon !== undefined && itemCarbon !== null && (
                      <View style={styles.carbonMealPill}>
                        <Text style={styles.carbonMealPillText}>🌱 {Number(itemCarbon).toFixed(1)} kg CO₂</Text>
                      </View>
                    )}
                  </View>
                </View>
                <View style={styles.mealCalorie}>
                  <Text style={styles.mealKcal}>{item.total_calories}</Text>
                  <Text style={styles.mealUnit}>kcal</Text>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* Quick Add Modal */}
      <Modal visible={showAddModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>บันทึกมื้ออาหารเพิ่มเติม</Text>
            <Text style={styles.modalSub}>เลือกเมนูที่รับประทานเพื่อบันทึกคุณค่าทางโภชนาการ</Text>

            <ScrollView style={{ maxHeight: 220, marginVertical: 12 }}>
              {availableMenus.map(m => (
                <TouchableOpacity
                  key={m.id}
                  style={[
                    styles.menuChoice,
                    selectedMenuId === m.id && styles.menuChoiceSelected,
                  ]}
                  onPress={() => setSelectedMenuId(m.id)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.menuChoiceText,
                      selectedMenuId === m.id && styles.menuChoiceTextSelected,
                    ]}
                  >
                    <Text translate={false}>{getMenuName(m, language)}</Text> ({m.calories} kcal)
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.inputLabel}>ท็อปปิ้งเพิ่มเติม (kcal):</Text>
            <TextInput
              style={styles.modalInput}
              keyboardType="number-pad"
              value={extraKcal}
              onChangeText={setExtraKcal}
              placeholder="0"
              placeholderTextColor="#9A9085"
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowAddModal(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.modalCancelBtnText}>ยกเลิก</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleQuickAdd}
                activeOpacity={0.8}
              >
                <Text style={styles.modalConfirmBtnText}>บันทึกข้อมูล</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Action Gating Auth Modal */}
      <AuthModal
        visible={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        title="เข้าสู่ระบบเพื่อบันทึกมื้ออาหาร"
        subtitle="เข้าสู่ระบบหรือสร้างบัญชีใหม่เพื่อเริ่มบันทึกสารอาหารและประวัติสุขภาพของคุณ"
        onSuccess={(user) => {
          setShowAuthModal(false);
          setCurrentUser(user);
          // Auto-resume: open the quick add meal modal immediately
          setShowAddModal(true);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 680 : 480,
    alignSelf: 'center',
    backgroundColor: '#FFF9F2',
  },
  container: {
    padding: 18,
    paddingBottom: 40,
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
    backgroundColor: 'transparent',
  },
  headerTitles: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#29251F',
  },
  subtitle: {
    fontSize: 13,
    color: '#82796F',
    marginTop: 2,
  },
  refreshBtn: {
    backgroundColor: '#FFFEFC',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#EDE2D7',
  },
  refreshBtnText: {
    color: '#49433C',
    fontWeight: '600',
    fontSize: 12,
  },
  userBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFEFC',
    borderRadius: 17,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EDE2D7',
    gap: 8,
  },
  userBarLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#82796F',
  },
  userInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#E96A35',
  },
  card: {
    backgroundColor: '#FFFEFC',
    borderRadius: 22,
    padding: 19,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EDE2D7',
    elevation: 3,
    ...platformShadow('#654932', 0, 5, 0.06, 12),
  },
  cardHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    backgroundColor: 'transparent',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#29251F',
  },
  dateBadge: {
    fontSize: 12,
    color: '#82796F',
    fontWeight: '600',
  },
  calorieStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
    backgroundColor: 'transparent',
  },
  calorieBox: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  calorieValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#E96A35',
  },
  calorieTarget: {
    fontSize: 32,
    fontWeight: '800',
    color: '#29251F',
  },
  calorieLabel: {
    fontSize: 12,
    color: '#82796F',
    marginTop: 2,
  },
  calorieSlash: {
    fontSize: 26,
    color: '#D1D5DB',
    marginHorizontal: 16,
    fontWeight: '300',
  },
  progressBarBg: {
    height: 10,
    backgroundColor: '#F5EEE6',
    borderRadius: 5,
    overflow: 'hidden',
    marginVertical: 6,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#E96A35',
    borderRadius: 5,
  },
  progressSubtext: {
    fontSize: 12,
    color: '#82796F',
    textAlign: 'center',
    marginTop: 4,
  },
  macroRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
    backgroundColor: 'transparent',
  },
  macroItem: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  macroVal: {
    fontSize: 20,
    fontWeight: '800',
  },
  macroName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#29251F',
    marginTop: 2,
  },
  macroTarget: {
    fontSize: 11,
    color: '#9A9085',
    marginTop: 2,
  },
  ecoDashboardCard: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
  },
  ecoDashboardSubtitle: {
    fontSize: 12,
    color: '#166534',
    marginBottom: 12,
  },
  ecoTierSmallBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  ecoTierSmallBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  ecoMetricRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#FFFEFC',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: '#DCFCE7',
    marginBottom: 10,
  },
  ecoMetricBox: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    flex: 1,
  },
  ecoMetricVal: {
    fontSize: 20,
    fontWeight: '800',
  },
  ecoMetricUnit: {
    fontSize: 10,
    color: '#82796F',
    fontWeight: '600',
    marginTop: 1,
  },
  ecoMetricLabel: {
    fontSize: 11,
    color: '#49433C',
    marginTop: 2,
    textAlign: 'center',
  },
  ecoComparisonBanner: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  ecoComparisonBannerText: {
    fontSize: 12,
    color: '#15803D',
    textAlign: 'center',
  },
  mealEcoPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
    backgroundColor: 'transparent',
  },
  zeroWasteMealPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  zeroWasteMealPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
  },
  carbonMealPill: {
    backgroundColor: '#F5EEE6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#EDE2D7',
  },
  carbonMealPillText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#5D554C',
  },
  mealHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    backgroundColor: 'transparent',
  },
  addSmallBtn: {
    backgroundColor: '#FFF0E5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F1C9B3',
  },
  addSmallBtnText: {
    color: '#E96A35',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyLog: {
    alignItems: 'center',
    paddingVertical: 24,
    backgroundColor: 'transparent',
  },
  emptyLogText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#49433C',
    marginTop: 4,
  },
  emptyLogSub: {
    fontSize: 12,
    color: '#9A9085',
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 12,
  },
  mealItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5EEE6',
    backgroundColor: 'transparent',
  },
  mealInfo: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  mealName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#29251F',
  },
  mealTime: {
    fontSize: 12,
    color: '#82796F',
    marginTop: 2,
  },
  mealCalorie: {
    alignItems: 'flex-end',
    backgroundColor: 'transparent',
  },
  mealKcal: {
    fontSize: 17,
    fontWeight: '700',
    color: '#E96A35',
  },
  mealUnit: {
    fontSize: 11,
    color: '#9A9085',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFEFC',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#29251F',
  },
  modalSub: {
    fontSize: 13,
    color: '#82796F',
    marginTop: 2,
  },
  menuChoice: {
    padding: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#EDE2D7',
    marginBottom: 6,
    backgroundColor: '#FFF9F2',
  },
  menuChoiceSelected: {
    backgroundColor: '#FFF0E5',
    borderColor: '#E96A35',
  },
  menuChoiceText: {
    fontSize: 14,
    color: '#49433C',
    fontWeight: '500',
  },
  menuChoiceTextSelected: {
    fontWeight: '700',
    color: '#E96A35',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#49433C',
    marginTop: 8,
    marginBottom: 4,
  },
  modalInput: {
    backgroundColor: '#FFF9F2',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 15,
    color: '#29251F',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
    backgroundColor: 'transparent',
  },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: '#F5EEE6',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalCancelBtnText: {
    color: '#5D554C',
    fontWeight: '600',
  },
  modalConfirmBtn: {
    flex: 1,
    backgroundColor: '#E96A35',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalConfirmBtnText: {
    color: '#FFFEFC',
    fontWeight: '700',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFEFC',
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#EDE2D7',
    ...platformShadow('#000', 0, 1, 0.04, 4),
    elevation: 1,
  },
  profileAvatarBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF0E5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  profileInfo: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  profileStatusBadge: {
    fontSize: 10,
    color: '#22796F',
    fontWeight: '700',
    marginBottom: 2,
  },
  profileEmail: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  logoutBtn: {
    backgroundColor: '#F5EEE6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  logoutBtnText: {
    fontSize: 12,
    color: '#82796F',
    fontWeight: '600',
  },
  guestBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF8F0',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  guestBannerTextCol: {
    flex: 1,
    backgroundColor: 'transparent',
    marginRight: 8,
  },
  guestBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#EA580C',
    marginBottom: 2,
  },
  guestBannerSub: {
    fontSize: 11,
    color: '#78716C',
    lineHeight: 16,
  },
  guestLoginBtn: {
    backgroundColor: '#E96A35',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  guestLoginBtnText: {
    color: '#FFFEFC',
    fontSize: 12,
    fontWeight: '700',
  },
});
