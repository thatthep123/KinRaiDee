// ====================================================================
// KinRaiDee Global Sustainability Utility
// Metrics for Carbon Footprint (kg CO₂e) and Food Waste Prevention
// ====================================================================

export interface EcoTierInfo {
  tier: 'A' | 'B' | 'C';
  label: string;
  badgeLabel: string;
  color: string;
  bg: string;
  emoji: string;
  description: string;
}

/**
 * ประเมินเกรดความยั่งยืนทางสิ่งแวดล้อม (Eco-Tier) จากค่า kg CO₂e
 * มาตรฐานอ้างอิง:
 * เกรด A (<= 1.8 kg CO₂e): วัตถุดิบจากพืช, ธัญพืช, สัตว์ปีกปริมาณน้อย
 * เกรด B (1.9 - 4.5 kg CO₂e): เนื้อหมู, สัตว์ปีก, อาหารทะเลส่วนใหญ่
 * เกรด C (> 4.5 kg CO₂e): เนื้อวัว, อาหารแปรรูปเข้มข้น, ของทอดน้ำมันลึก
 */
export function getEcoTier(carbonKg: number = 2.5): EcoTierInfo {
  const rounded = Number(carbonKg);
  if (rounded <= 1.8) {
    return {
      tier: 'A',
      label: 'เกรด A (คาร์บอนต่ำมาก)',
      badgeLabel: 'Low Carbon',
      color: '#16A34A', // Green
      bg: '#DCFCE7',
      emoji: '🌱',
      description: 'ปล่อยก๊าซเรือนกระจกต่ำมาก ดีต่อโลกสูงสุด',
    };
  } else if (rounded <= 4.5) {
    return {
      tier: 'B',
      label: 'เกรด B (คาร์บอนปานกลาง)',
      badgeLabel: 'Med Carbon',
      color: '#D97706', // Amber
      bg: '#FEF3C7',
      emoji: '🌾',
      description: 'ปล่อยก๊าซเรือนกระจกระดับมาตรฐานของมื้ออาหารทั่วไป',
    };
  } else {
    return {
      tier: 'C',
      label: 'เกรด C (คาร์บอนสูง)',
      badgeLabel: 'High Carbon',
      color: '#DC2626', // Red
      bg: '#FEE2E2',
      emoji: '🥩',
      description: 'วัตถุดิบปล่อยคาร์บอนสูง (เช่น เนื้อวัว) แนะนำสลับทานเมนูอื่น',
    };
  }
}

/**
 * คำนวณระยะทางขับรถยนต์ส่วนบุคคล (กม.) ที่เทียบเท่ากับการปล่อยก๊าซ CO₂e
 * อ้างอิงมาตรฐาน EPA: รถยนต์เฉลี่ยปล่อยประมาณ 0.24 kg CO₂ ต่อ 1 กม. (~4.17 กม./kg CO₂e)
 */
export function calculateCarbonKmEquivalent(carbonKg: number): number {
  if (!carbonKg || carbonKg <= 0) return 0;
  return Number((carbonKg * 4.17).toFixed(1));
}

/**
 * คำนวณปริมาณขยะอาหาร (Food Waste) ที่ช่วยป้องกันได้เป็นกรัม
 * - ผู้ที่ให้สัญญาใจ "ทานหมดเกลี้ยง (Zero Waste Plate)" ป้องกันขยะเฉลี่ย 160g ต่อมื้อ
 * - หากเลือก "ลดข้าว/พอดีอิ่ม (Smart Portion)" ป้องกันเพิ่มเป็น 220g ต่อมื้อ
 */
export function estimateAvoidedFoodWaste(
  isZeroWaste: boolean,
  portion: 'regular' | 'small' | 'large' = 'regular'
): number {
  if (!isZeroWaste) return 0;
  if (portion === 'small') return 220;
  if (portion === 'large') return 140;
  return 160;
}

/**
 * ประเมินค่า Carbon Footprint (kg CO₂e) อัตโนมัติตามแท็กและหมวดหมู่เนื้อสัตว์
 */
export function estimateDishCarbon(tags: string[] = [], category: string = ''): number {
  const lowerTags = tags.map((t) => t.toLowerCase());
  const lowerCategory = category.toLowerCase();

  if (lowerTags.includes('beef') || lowerCategory.includes('beef')) {
    return 16.5;
  }
  if (lowerTags.includes('pork') || lowerCategory.includes('pork')) {
    return 3.8;
  }
  if (
    lowerTags.includes('seafood') ||
    lowerTags.includes('prawn') ||
    lowerTags.includes('fish') ||
    lowerCategory.includes('seafood')
  ) {
    return 2.2;
  }
  if (lowerTags.includes('chicken') || lowerCategory.includes('chicken')) {
    return 1.8;
  }
  if (
    lowerTags.includes('vegan') ||
    lowerTags.includes('vegetarian') ||
    lowerCategory.includes('vegan')
  ) {
    return 0.6;
  }
  return 2.5;
}
