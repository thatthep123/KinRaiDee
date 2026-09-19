import React, { useState, useEffect } from 'react';
import { StyleSheet, TouchableOpacity, Image, ScrollView, Alert } from 'react-native';
import { Text, View } from '@/components/Themed';
import { Menu } from '@/lib/types';
import { logDailyMeal, rerollRoom, getSessionUser } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { feedback } from '@/lib/feedback';
import AuthModal from '@/components/AuthModal';

interface MatchCelebrationProps {
  menu: Menu;
  roomId: string;
  userNickname: string;
  onReroll: () => void;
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
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [isLogged, setIsLogged] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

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

  const totalCalories = menu.calories + extraCalories;
  const totalProtein = Number(menu.protein_g) + extraProtein;

  const executeSaveMeal = async () => {
    setIsSubmitting(true);
    feedback.success();
    try {
      await logDailyMeal(
        userNickname || 'Anonymous',
        menu.id,
        extraCalories,
        menu.calories,
        totalProtein
      );
      setIsLogged(true);
      if (onLoggedSuccess) onLoggedSuccess();
      Alert.alert(
        'บันทึกสุขภาพเรียบร้อย 🎉',
        `บันทึก "${menu.name_th}" (${totalCalories} kcal) ลงในประวัติส่วนตัวของคุณแล้ว`
      );
    } catch (err: any) {
      Alert.alert('ผิดพลาด', err?.message || 'ไม่สามารถบันทึกได้');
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
      await rerollRoom(roomId);
      onReroll();
    } catch (err: any) {
      Alert.alert('ผิดพลาด', err?.message || 'ไม่สามารถสุ่มใหม่ได้');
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
          ทุกคนในห้องโหวตตรงกันเรียบร้อยแล้ว
        </Text>
      </View>

      {/* Winning Dish Card */}
      <View style={styles.dishCard}>
        {menu.image_url && (
          <Image source={{ uri: menu.image_url }} style={styles.dishImage} resizeMode="cover" />
        )}
        <View style={styles.dishInfo}>
          <Text style={styles.dishNameTh}>{menu.name_th}</Text>
          {menu.name_en ? <Text style={styles.dishNameEn}>{menu.name_en}</Text> : null}

          {/* Quick Nutritional Badges */}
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
          </View>
        </View>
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
        subtitle={`สร้างบัญชีหรือเข้าสู่ระบบเพื่อบันทึก ${menu.name_th} (${totalCalories} kcal) เข้าสู่ประวัติสุขภาพส่วนตัวของคุณ`}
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
    backgroundColor: '#FAFAF8',
  },
  container: {
    padding: 20,
    paddingBottom: 48,
  },
  celebrationHeader: {
    alignItems: 'center',
    marginVertical: 14,
    backgroundColor: 'transparent',
  },
  tagBadge: {
    backgroundColor: '#FFF2EB',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FFD4C2',
    marginBottom: 8,
  },
  tagBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FF6B35',
    letterSpacing: 1.5,
  },
  celebrationTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1A1C24',
    letterSpacing: -0.5,
  },
  celebrationSubtitle: {
    fontSize: 14,
    color: '#717684',
    textAlign: 'center',
    marginTop: 4,
  },
  dishCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E8E5E1',
    marginBottom: 16,
    elevation: 2,
  },
  dishImage: {
    width: '100%',
    height: 220,
    backgroundColor: '#F3F3F5',
  },
  dishInfo: {
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  dishNameTh: {
    fontSize: 21,
    fontWeight: '700',
    color: '#1A1C24',
  },
  dishNameEn: {
    fontSize: 13,
    color: '#717684',
    marginTop: 2,
  },
  nutritionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    backgroundColor: 'transparent',
  },
  calBadge: {
    backgroundColor: '#FFF2EB',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  calBadgeText: {
    color: '#FF6B35',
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
    color: '#0F766E',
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
  toppingSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E8E5E1',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1C24',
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
    borderColor: '#E8E5E1',
  },
  toppingChipSelected: {
    backgroundColor: '#FFF2EB',
    borderColor: '#FF6B35',
  },
  toppingChipText: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '500',
  },
  toppingChipTextSelected: {
    color: '#FF6B35',
    fontWeight: '700',
  },
  logButton: {
    backgroundColor: '#0F766E',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  logButtonDisabled: {
    backgroundColor: '#94A3B8',
  },
  logButtonText: {
    color: '#FFFFFF',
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
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FF6B35',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  rerollButtonText: {
    color: '#FF6B35',
    fontSize: 14,
    fontWeight: '600',
  },
  exitButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E5E1',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  exitButtonText: {
    color: '#4B5563',
    fontSize: 14,
    fontWeight: '600',
  },
});
