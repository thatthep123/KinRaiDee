import React, { useState, useMemo } from 'react';
import { Modal, StyleSheet, TouchableOpacity, ScrollView, Image, Dimensions } from 'react-native';
import { platformShadow } from '@/lib/platformShadow';
import { Text, View } from '@/components/Themed';
import { Menu } from '@/lib/types';
import { getEcoTier, calculateCarbonKmEquivalent } from '@/lib/sustainability';
import { getMenuName, useLanguage } from '@/lib/language';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface NutritionModalProps {
  visible: boolean;
  menu: Menu | null;
  onClose: () => void;
}

export default function NutritionModal({ visible, menu, onClose }: NutritionModalProps) {
  const { language } = useLanguage();
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const allImages = useMemo(() => {
    if (!menu) return [];
    if (menu.image_urls && menu.image_urls.length > 0) {
      return menu.image_urls;
    }
    if (menu.image_url) {
      return [menu.image_url];
    }
    return [];
  }, [menu?.image_urls, menu?.image_url]);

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
            {/* Dish Photos Gallery */}
            {allImages.length > 1 ? (
              <View style={styles.modalGalleryWrapper}>
                <ScrollView
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onScroll={(e) => {
                    const width = e.nativeEvent.layoutMeasurement.width;
                    if (width > 0) {
                      const slide = Math.round(e.nativeEvent.contentOffset.x / width);
                      setActivePhotoIndex(slide);
                    }
                  }}
                  scrollEventThrottle={16}
                  style={styles.modalGalleryScroll}
                >
                  {allImages.map((uri, idx) => (
                    <Image
                      key={idx}
                      source={{ uri }}
                      style={styles.modalGalleryImage}
                      resizeMode="cover"
                    />
                  ))}
                </ScrollView>
                {/* Dots indicator */}
                <View style={styles.modalGalleryDots}>
                  {allImages.map((_, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.modalGalleryDot,
                        idx === activePhotoIndex && styles.modalGalleryDotActive,
                      ]}
                    />
                  ))}
                </View>
              </View>
            ) : allImages.length === 1 ? (
              <Image source={{ uri: allImages[0] }} style={styles.image} resizeMode="cover" />
            ) : null}

            <View style={styles.header}>
              <Text style={styles.title} translate={false}>{getMenuName(menu, language)}</Text>
            </View>

            {/* Calories Highlight Card */}
            <View style={styles.caloriesCard}>
              <View style={styles.calRow}>
                <Text style={styles.calValue}>{menu.calories}</Text>
                <Text style={styles.calUnit}>kcal</Text>
              </View>
              <Text style={styles.calSub}>คิดเป็น {caloriePercent}% ของเป้าหมาย 2,000 kcal ต่อวัน</Text>
              <View style={styles.barBg}>
                <View style={[styles.barFill, { width: `${caloriePercent}%`, backgroundColor: '#E96A35' }]} />
              </View>
            </View>

            {/* Detailed Macros */}
            <Text style={styles.sectionTitle}>ข้อมูลโภชนาการและสารอาหาร</Text>
            <Text style={styles.subtitle}>ค่าต่อเมนูเป็นค่าประมาณ อาจเปลี่ยนตามสูตรและปริมาณจริง</Text>

            {/* Protein */}
            <View style={styles.macroItem}>
              <View style={styles.macroInfo}>
                <Text style={styles.macroName}>โปรตีน (Protein)</Text>
                <Text style={styles.macroValue}>{menu.protein_g} กรัม ({proteinPercent}%)</Text>
              </View>
              <View style={styles.barBg}>
                <View style={[styles.barFill, { width: `${proteinPercent}%`, backgroundColor: '#268F83' }]} />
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
              <Text style={styles.subtitle}>ค่าคาร์บอนเป็นค่าประมาณจากประเภทอาหาร</Text>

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
    backgroundColor: '#FFFEFC',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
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
    color: '#29251F',
  },
  subtitle: {
    fontSize: 14,
    color: '#82796F',
    marginTop: 2,
  },
  caloriesCard: {
    backgroundColor: '#FFF8F0',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#F1C9B3',
    marginBottom: 16,
    ...platformShadow('#8A4B2A', 0, 4, 0.06, 10),
    elevation: 2,
  },
  calRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: 'transparent',
  },
  calValue: {
    fontSize: 36,
    fontWeight: '900',
    color: '#E96A35',
  },
  calUnit: {
    fontSize: 16,
    fontWeight: '700',
    color: '#E96A35',
    marginLeft: 6,
  },
  calSub: {
    fontSize: 13,
    color: '#82796F',
    marginVertical: 6,
  },
  barBg: {
    height: 8,
    backgroundColor: '#EDE2D7',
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
    color: '#29251F',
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
    color: '#29251F',
  },
  macroValue: {
    fontSize: 13,
    color: '#82796F',
    fontWeight: '500',
  },
  ecoCard: {
    backgroundColor: '#F5F1E9',
    borderRadius: 18,
    padding: 16,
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
    color: '#82796F',
  },
  ecoDesc: {
    fontSize: 13,
    color: '#5D554C',
    lineHeight: 18,
    marginBottom: 8,
  },
  ecoComparisonBox: {
    backgroundColor: '#FFFEFC',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#EDE2D7',
  },
  ecoComparisonText: {
    fontSize: 12,
    color: '#5D554C',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    backgroundColor: 'transparent',
  },
  tagBadge: {
    backgroundColor: '#F5EEE6',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 12,
    color: '#5D554C',
    fontWeight: '600',
  },
  closeButton: {
    backgroundColor: '#29251F',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  closeButtonText: {
    color: '#FFFEFC',
    fontSize: 15,
    fontWeight: '700',
  },
  modalGalleryWrapper: {
    marginBottom: 14,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F5EEE6',
  },
  modalGalleryScroll: {
    width: '100%',
    height: 190,
  },
  modalGalleryImage: {
    width: SCREEN_WIDTH - 40,
    height: 190,
    borderRadius: 16,
  },
  modalGalleryDots: {
    position: 'absolute',
    bottom: 8,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  modalGalleryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  modalGalleryDotActive: {
    backgroundColor: '#FFFEFC',
    width: 14,
  },
});
