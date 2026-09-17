/**
 * KinRaiDee Color Palette (Warm Appetite Theme)
 */
const tintColorLight = '#FF6B35'; // Tangerine Orange
const tintColorDark = '#FF8C5A';

export default {
  primary: '#FF6B35',      // Tangerine Orange
  secondary: '#2EC4B6',    // Mint Teal / Like
  superLike: '#FF9F1C',    // Golden Fire / Super Like
  danger: '#E71D36',       // Coral Red / Pass
  creamBg: '#FFFDF9',      // Warm Milk
  cardBg: '#FFFFFF',
  textDark: '#2B2D42',     // Dark Charcoal
  textMuted: '#8D99AE',    // Slate Grey
  border: '#F0E6DF',
  
  light: {
    text: '#2B2D42',
    background: '#FFFDF9',
    tint: tintColorLight,
    tabIconDefault: '#C5CCD6',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#FFFFFF',
    background: '#1F1E24',
    tint: tintColorDark,
    tabIconDefault: '#62687A',
    tabIconSelected: tintColorDark,
  },
};
