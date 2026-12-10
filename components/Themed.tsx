/**
 * Learn more about Light and Dark modes:
 * https://docs.expo.io/guides/color-schemes/
 */
import React from 'react';
import { StyleSheet, Text as DefaultText, TextInput as DefaultTextInput, View as DefaultView } from 'react-native';

import { useColorScheme } from './useColorScheme';

import Colors from '@/constants/Colors';
import { translateText } from '@/lib/language';

type ThemeProps = {
  lightColor?: string;
  darkColor?: string;
};

export type TextProps = ThemeProps & DefaultText['props'] & { translate?: boolean };
export type ViewProps = ThemeProps & DefaultView['props'];
export type TextInputProps = DefaultTextInput['props'];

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
  const { style, lightColor, darkColor, translate = true, ...otherProps } = props;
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

  const children = React.Children.map(otherProps.children, (child) =>
    typeof child === 'string' && translate ? translateText(child) : child
  );
  const accessibilityLabel = translate && typeof otherProps.accessibilityLabel === 'string'
    ? translateText(otherProps.accessibilityLabel)
    : otherProps.accessibilityLabel;

  return <DefaultText style={[{ color }, style, { fontFamily, fontWeight: 'normal' }]} {...otherProps} accessibilityLabel={accessibilityLabel}>
    {children}
  </DefaultText>;
}

export function TextInput(props: TextInputProps) {
  const placeholder = typeof props.placeholder === 'string' ? translateText(props.placeholder) : props.placeholder;
  const accessibilityLabel = typeof props.accessibilityLabel === 'string'
    ? translateText(props.accessibilityLabel)
    : props.accessibilityLabel;
  return <DefaultTextInput {...props} style={[{ color: Colors.textDark }, props.style]} placeholderTextColor={props.placeholderTextColor ?? Colors.textMuted} placeholder={placeholder} accessibilityLabel={accessibilityLabel} />;
}

export function View(props: ViewProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, 'background');

  return <DefaultView style={[{ backgroundColor }, style]} {...otherProps} />;
}
