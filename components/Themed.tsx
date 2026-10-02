/**
 * Learn more about Light and Dark modes:
 * https://docs.expo.io/guides/color-schemes/
 */
import { StyleSheet, Text as DefaultText, View as DefaultView } from 'react-native';

import { useColorScheme } from './useColorScheme';

import Colors from '@/constants/Colors';

type ThemeProps = {
  lightColor?: string;
  darkColor?: string;
};

export type TextProps = ThemeProps & DefaultText['props'];
export type ViewProps = ThemeProps & DefaultView['props'];

export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof typeof Colors.light & keyof typeof Colors.dark
) {
  const theme = useColorScheme();
  const colorFromProps = props[theme];

  if (colorFromProps) {
    return colorFromProps;
  } else {
    return Colors[theme][colorName];
  }
}

export function Text(props: TextProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');
  const flatStyle = StyleSheet.flatten(style);
  const requestedWeight = flatStyle?.fontWeight ?? '400';
  const numericWeight = typeof requestedWeight === 'number'
    ? requestedWeight
    : requestedWeight === 'bold' ? 700 : Number.parseInt(requestedWeight, 10) || 400;
  const fontFamily = numericWeight >= 700
    ? 'IBM Plex Sans Thai Bold'
    : numericWeight >= 600
      ? 'IBM Plex Sans Thai SemiBold'
      : numericWeight >= 500
        ? 'IBM Plex Sans Thai Medium'
        : 'IBM Plex Sans Thai Regular';

  return <DefaultText style={[{ color }, style, { fontFamily, fontWeight: 'normal' }]} {...otherProps} />;
}

export function View(props: ViewProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, 'background');

  return <DefaultView style={[{ backgroundColor }, style]} {...otherProps} />;
}
