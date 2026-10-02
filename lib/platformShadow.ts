import { Platform, ViewStyle } from 'react-native';

/** Keep native elevation while using the supported CSS shadow on Expo Web. */
export function platformShadow(
  color: string,
  x: number,
  y: number,
  opacity: number,
  blur: number,
): ViewStyle {
  if (Platform.OS === 'web') {
    const hex = color.startsWith('#') ? color.slice(1) : '';
    const expanded = hex.length === 3 ? hex.split('').map((part) => part + part).join('') : hex;
    const rgb = expanded.length >= 6
      ? [0, 2, 4].map((index) => parseInt(expanded.slice(index, index + 2), 16)).join(', ')
      : '0, 0, 0';
    return { boxShadow: `${x}px ${y}px ${blur}px rgba(${rgb}, ${opacity})` } as ViewStyle;
  }
  return {
    shadowColor: color,
    shadowOffset: { width: x, height: y },
    shadowOpacity: opacity,
    shadowRadius: blur,
    elevation: Math.ceil(blur * opacity),
  };
}
