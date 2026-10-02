export interface Menu {
  id: string;
  name_th: string;
  name_en?: string | null;
  category?: string;
  image_url?: string | null;
  image_urls?: string[];
  tags: string[];
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  sodium_mg: number;
  is_neutral_dish: boolean;
  carbon_kg_co2e?: number;
}

export interface Deck {
  id: string;
  title: string;
  deck_code: string;
  description?: string | null;
  is_public: boolean;
  owner_id?: string | null;
  dish_count?: number;
  created_at?: string;
}

export interface CustomDishInput {
  name_th: string;
  name_en?: string;
  category?: string;
  image_url?: string | null;
  image_urls?: string[];
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  sodium_mg: number;
  tags: string[];
  is_neutral_dish?: boolean;
  carbon_kg_co2e?: number;
}

export type RoomStatus = 'lobby' | 'swiping' | 'matched' | 'finished';

export interface Room {
  id: string;
  room_code: string;
  host_nickname: string;
  deck_id?: string | null;
  status: RoomStatus;
  matched_menu_id?: string | null;
  created_at: string;
  updated_at: string;
  matched_menu?: Menu | null;
}

export interface Participant {
  id: string;
  room_id: string;
  nickname: string;
  avatar_emoji: string;
  veto_restrictions: string[];
  is_ready: boolean;
  joined_at: string;
}

export interface Swipe {
  id?: string;
  room_id: string;
  participant_id: string;
  menu_id: string;
  action: 'pass' | 'like' | 'super_like';
  score_weight: number;
}

export interface DailyLog {
  id: string;
  user_identifier?: string;
  user_id?: string;
  log_date: string;
  menu_id: string;
  extra_calories: number;
  total_calories: number;
  total_protein_g: number;
  is_zero_waste?: boolean;
  portion_size?: string;
  saved_food_waste_g?: number;
  carbon_kg_co2e?: number;
  logged_at: string;
  menus?: Menu;
}

export interface VetoFilterOption {
  id: string;
  label: string;
  tag: string;
  emoji: string;
}

export const VETO_FILTERS: VetoFilterOption[] = [
  { id: 'no_spicy', label: 'ไม่เผ็ด', tag: 'spicy', emoji: '🌶️' },
  { id: 'no_beef', label: 'ไม่กินเนื้อวัว', tag: 'beef', emoji: '🚫' },
  { id: 'no_pork', label: 'ไม่กินหมู', tag: 'pork', emoji: '🥓' },
  { id: 'no_seafood', label: 'แพ้อาหารทะเล', tag: 'seafood', emoji: '🦐' },
  { id: 'halal', label: 'ฮาลาล (Halal)', tag: 'halal', emoji: '🌙' },
  { id: 'vegetarian', label: 'มังสวิรัติ (Veggie)', tag: 'vegetarian', emoji: '🥗' },
  { id: 'low_carbon', label: 'รักษ์โลก (Low CO₂)', tag: 'low_carbon', emoji: '🌱' },
  { id: 'budget_friendly', label: 'งบประหยัด (<70฿)', tag: 'budget_friendly', emoji: '💰' },
];

export const AVATAR_EMOJIS = ['🦊', '🐱', '🐼', '🐯', '🐰', '🦁', '🐻', '🐨', '🐸', '🦄'];
