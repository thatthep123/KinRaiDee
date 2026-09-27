import React from 'react';
import { Modal, StyleSheet, TouchableOpacity, ScrollView, Image } from 'react-native';
import { Text, View } from '@/components/Themed';
import { Menu } from '@/lib/types';
import { getEcoTier, calculateCarbonKmEquivalent } from '@/lib/sustainability';

interface NutritionModalProps {
  visible: boolean;
  menu: Menu | null;
  onClose: () => void;
}

export default function NutritionModal({ visible, menu, onClose }: NutritionModalProps) {
  if (!menu) return null;

  const carbonVal = menu.carbon_kg_co2e !== undefined ? Number(menu.carbon_kg_co2e) : 2.5;
  const ecoTier = getEcoTier(carbonVal);
  const kmEquivalent = calculateCarbonKmEquivalent(carbonVal);

  // Daily standard 2,000 kcal reference
  const caloriePercent = Math.min(100, Math.round((menu.calories / 2000) * 100));
  const proteinPercent = Math.min(100, Math.round((menu.protein_g / 50) * 100));
  const carbsPercent = Math.min(100, Math.round((menu.carbs_g / 300) * 100));
  const fatPercent = Math.min(100, Math.round((menu.fat_g / 65) * 100));
  const sodiumPercent = Math.min(100, Math.round((menu.sodium_mg / 2000) * 100));

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {/* Handle bar */}
          <View style={styles.handleBar} />

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Header */}
            {menu.image_url && (
              <Image source={{ uri: menu.image_url }} style={styles.image} resizeMode="cover" />
            )}

            <View style={styles.header}>
              <Text style={styles.title}>{menu.name_th}</Text>
              {menu.name_en && <Text style={styles.subtitle}>{menu.name_en}</Text>}
            </View>

            {/* Calories Highlight Card */}
            <View style={styles.caloriesCard}>
              <View style={styles.calRow}>
                <Text style={styles.calValue}>{menu.calories}</Text>
                <Text style={styles.calUnit}>kcal</Text>
              </View>
              <Text style={styles.calSub}>คิดเป็น {caloriePercent}% ของเป้าหมาย 2,000 kcal ต่อวัน</Text>
              <View style={styles.barBg}>
                <View style={[styles.barFill, { width: `${caloriePercent}%`, backgroundColor: '#FF6B35' }]} />
              </View>
            </View>

            {/* Detailed Macros */}
            <Text style={styles.sectionTitle}>ข้อมูลโภชนาการและสารอาหาร</Text>

            {/* Protein */}
            <View style={styles.macroItem}>
              <View style={styles.macroInfo}>
                <Text style={styles.macroName}>โปรตีน (Protein)</Text>
                <Text style={styles.macroValue}>{menu.protein_g} กรัม ({proteinPercent}%)</Text>
              </View>
              <View style={styles.barBg}>
                <View style={[styles.barFill, { width: `${proteinPercent}%`, backgroundColor: '#0D9488' }]} />
              </View>
            </View>

            {/* Carbs */}
            <View style={styles.macroItem}>
              <View style={styles.macroInfo}>
                <Text style={styles.macroName}>คาร์โบไฮเดรต (Carbohydrates)</Text>
                <Text style={styles.macroValue}>{menu.carbs_g} กรัม ({carbsPercent}%)</Text>
              </View>
              <View style={styles.barBg}>
                <View style={[styles.barFill, { width: `${carbsPercent}%`, backgroundColor: '#D97706' }]} />
              </View>
            </View>

            {/* Fat */}
            <View style={styles.macroItem}>
              <View style={styles.macroInfo}>
                <Text style={styles.macroName}>ไขมันรวม (Total Fat)</Text>
                <Text style={styles.macroValue}>{menu.fat_g} กรัม ({fatPercent}%)</Text>
              </View>
              <View style={styles.barBg}>
                <View style={[styles.barFill, { width: `${fatPercent}%`, backgroundColor: '#E11D48' }]} />
              </View>
            </View>

            {/* Sodium */}
            <View style={styles.macroItem}>
              <View style={styles.macroInfo}>
                <Text style={styles.macroName}>โซเดียม (Sodium)</Text>
                <Text style={styles.macroValue}>{menu.sodium_mg} มก. ({sodiumPercent}%)</Text>
              </View>
              <View style={styles.barBg}>
                <View style={[styles.barFill, { width: `${sodiumPercent}%`, backgroundColor: '#64748B' }]} />
              </View>
            </View>

            {/* Sustainability Impact Card */}
            <Text style={styles.sectionTitle}>🌍 ความยั่งยืนและคาร์บอนฟุตพริ้นท์</Text>
            <View style={[styles.ecoCard, { borderColor: ecoTier.color }]}>
              <View style={styles.ecoCardHeader}>
                <View style={[styles.ecoTierPill, { backgroundColor: ecoTier.bg }]}>
                  <Text style={[styles.ecoTierText, { color: ecoTier.color }]}>
                    {ecoTier.emoji} {ecoTier.label}
                  </Text>
                </View>
                <Text style={styles.ecoCarbonValue}>
                  {carbonVal.toFixed(1)} <Text style={styles.ecoCarbonUnit}>kg CO₂e</Text>
                </Text>
              </View>

              <Text style={styles.ecoDesc}>{ecoTier.description}</Text>

              <View style={styles.ecoComparisonBox}>
                <Text style={styles.ecoComparisonText}>
                  🚗 เทียบเท่าการปล่อยก๊าซจากการขับรถยนต์ประมาณ{' '}
                  <Text style={{ fontWeight: '700', color: '#1F2937' }}>
                    {kmEquivalent} กม.
                  </Text>
                </Text>
              </View>
            </View>

            {/* Tags */}
            <View style={styles.tagsContainer}>
              {menu.tags?.map((t, idx) => (
                <View key={idx} style={styles.tagBadge}>
                  <Text style={styles.tagText}>{t}</Text>
                </View>
              ))}
              {menu.is_neutral_dish && (
                <View style={[styles.tagBadge, { backgroundColor: '#ECFDF5' }]}>
                  <Text style={[styles.tagText, { color: '#047857' }]}>เมนูกลาง (ทานง่าย)</Text>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Close button */}
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>ปิดหน้านี้</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 30,
    maxHeight: '85%',
  },
  handleBar: {
    width: 44,
    height: 5,
    backgroundColor: '#D1D5DB',
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 12,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  image: {
    width: '100%',
    height: 180,
    borderRadius: 16,
    marginBottom: 14,
  },
  header: {
    marginBottom: 14,
    backgroundColor: 'transparent',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#2B2D42',
  },
  subtitle: {
    fontSize: 14,
    color: '#8D99AE',
    marginTop: 2,
  },
  caloriesCard: {
    backgroundColor: '#FFF8F0',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FFE3D1',
    marginBottom: 16,
  },
  calRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: 'transparent',
  },
  calValue: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FF6B35',
  },
  calUnit: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FF6B35',
    marginLeft: 6,
  },
  calSub: {
    fontSize: 13,
    color: '#8D99AE',
    marginVertical: 6,
  },
  barBg: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 6,
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2B2D42',
    marginBottom: 12,
  },
  macroItem: {
    marginBottom: 12,
    backgroundColor: 'transparent',
  },
  macroInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  macroName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2B2D42',
  },
  macroValue: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  ecoCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1.5,
  },
  ecoCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    backgroundColor: 'transparent',
  },
  ecoTierPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  ecoTierText: {
    fontSize: 13,
    fontWeight: '700',
  },
  ecoCarbonValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1F2937',
  },
  ecoCarbonUnit: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  ecoDesc: {
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 18,
    marginBottom: 8,
  },
  ecoComparisonBox: {
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  ecoComparisonText: {
    fontSize: 12,
    color: '#4B5563',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    backgroundColor: 'transparent',
  },
  tagBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '600',
  },
  closeButton: {
    backgroundColor: '#2B2D42',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
