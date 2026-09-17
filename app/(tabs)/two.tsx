import React from 'react';
import { StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, View } from '@/components/Themed';
import * as Haptics from 'expo-haptics';

export default function NutritionScreen() {
  const handleAddExtra = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    alert('บันทึกไข่ดาว (+70 kcal) เรียบร้อยแล้ว!');
  };

  return (
    <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>🥗 สมุดสุขภาพประจำวัน</Text>
        <Text style={styles.subtitle}>คำนวณสารอาหารและแคลอรี่อัตโนมัติจากมื้อที่คุณกิน</Text>
      </View>

      {/* Daily Progress Calorie Ring Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🔥 แคลอรี่วันนี้ (Daily Intake)</Text>
        
        <View style={styles.calorieStats}>
          <View style={styles.calorieBox}>
            <Text style={styles.calorieValue}>1,180</Text>
            <Text style={styles.calorieLabel}>กินไปแล้ว (kcal)</Text>
          </View>
          <Text style={styles.calorieSlash}>/</Text>
          <View style={styles.calorieBox}>
            <Text style={styles.calorieTarget}>2,000</Text>
            <Text style={styles.calorieLabel}>เป้าหมาย (kcal)</Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: '59%' }]} />
        </View>
        <Text style={styles.progressSubtext}>คุณได้รับพลังงานไปแล้ว 59% ของเป้าหมายวันนี้</Text>
      </View>

      {/* Macronutrient Distribution */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>💪 สัดส่วนสารอาหารหลัก (Macronutrients)</Text>
        
        <View style={styles.macroRow}>
          <View style={styles.macroItem}>
            <Text style={[styles.macroVal, { color: '#2EC4B6' }]}>56g</Text>
            <Text style={styles.macroName}>โปรตีน (Protein)</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={[styles.macroVal, { color: '#FF9F1C' }]}>142g</Text>
            <Text style={styles.macroName}>คาร์บ (Carbs)</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={[styles.macroVal, { color: '#E71D36' }]}>38g</Text>
            <Text style={styles.macroName}>ไขมัน (Fat)</Text>
          </View>
        </View>
      </View>

      {/* Recent Meal History */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🍽️ มื้อที่บันทึกล่าสุดจากห้อง KinRaiDee</Text>

        <View style={styles.mealItem}>
          <View style={styles.mealInfo}>
            <Text style={styles.mealName}>ข้าวกะเพราหมูสับไข่ดาว</Text>
            <Text style={styles.mealTime}>มื้อเที่ยง • โหวตชนะจากห้อง KIN482</Text>
          </View>
          <View style={styles.mealCalorie}>
            <Text style={styles.mealKcal}>630</Text>
            <Text style={styles.mealUnit}>kcal</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.extraBtn} onPress={handleAddExtra}>
          <Text style={styles.extraBtnText}>+ เพิ่มท็อปปิ้ง (เช่น ไข่ดาว / ชานม)</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flex: 1,
    backgroundColor: '#FFFDF9',
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginVertical: 12,
    backgroundColor: 'transparent',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#2B2D42',
  },
  subtitle: {
    fontSize: 13,
    color: '#8D99AE',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#2B2D42',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F0E6DF',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2B2D42',
    marginBottom: 12,
  },
  calorieStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginVertical: 8,
    backgroundColor: 'transparent',
  },
  calorieBox: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  calorieValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FF6B35',
  },
  calorieTarget: {
    fontSize: 32,
    fontWeight: '800',
    color: '#8D99AE',
  },
  calorieSlash: {
    fontSize: 28,
    color: '#E2D5CC',
    fontWeight: '300',
  },
  calorieLabel: {
    fontSize: 12,
    color: '#8D99AE',
    marginTop: 2,
  },
  progressBarBg: {
    height: 12,
    borderRadius: 6,
    backgroundColor: '#F0E6DF',
    overflow: 'hidden',
    marginTop: 12,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#FF6B35',
    borderRadius: 6,
  },
  progressSubtext: {
    fontSize: 12,
    color: '#8D99AE',
    textAlign: 'center',
    marginTop: 8,
  },
  macroRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'transparent',
  },
  macroItem: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  macroVal: {
    fontSize: 22,
    fontWeight: '800',
  },
  macroName: {
    fontSize: 12,
    color: '#8D99AE',
    marginTop: 4,
  },
  mealItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F4ECE6',
    backgroundColor: 'transparent',
  },
  mealInfo: {
    backgroundColor: 'transparent',
  },
  mealName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2B2D42',
  },
  mealTime: {
    fontSize: 12,
    color: '#8D99AE',
    marginTop: 2,
  },
  mealCalorie: {
    alignItems: 'flex-end',
    backgroundColor: 'transparent',
  },
  mealKcal: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FF6B35',
  },
  mealUnit: {
    fontSize: 11,
    color: '#8D99AE',
  },
  extraBtn: {
    marginTop: 12,
    paddingVertical: 10,
    backgroundColor: '#FFF5EE',
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFD9C6',
  },
  extraBtnText: {
    color: '#FF6B35',
    fontSize: 13,
    fontWeight: '700',
  },
});
