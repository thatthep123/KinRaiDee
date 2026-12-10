import React from 'react';
import { Tabs } from 'expo-router';
import { Platform, Text, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { platformShadow } from '@/lib/platformShadow';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { useClientOnlyValue } from '@/components/useClientOnlyValue';
import { ADMIN_CONFIG } from '@/constants/AdminConfig';
import { useLanguage } from '@/lib/language';
import LanguageSwitcher from '@/components/LanguageSwitcher';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { language } = useLanguage();
  const isEnglish = language === 'en';
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);
  const headerTitle = (title: string) => () => (
    <Text accessibilityRole="header" numberOfLines={1} style={{
      maxWidth: Math.max(120, width - 128), fontSize: 16,
      fontFamily: 'IBM Plex Sans Thai Bold', color: Colors.textDark,
    }}>{title}</Text>
  );

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: {
          backgroundColor: Colors.cardBg,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          width: '100%',
          maxWidth: Platform.OS === 'web' ? 680 : 480,
          alignSelf: 'center',
          height: 70 + bottomPadding,
          paddingBottom: bottomPadding,
          paddingTop: 4,
          ...(Platform.OS === 'web'
            ? { boxShadow: '0px -4px 12px rgba(41, 37, 31, 0.06)' }
            : {
                elevation: 12,
                ...platformShadow('#29251F', 0, -4, 0.06, 12),
              }),
        },
        tabBarLabelStyle: { fontSize: 11, lineHeight: 18, fontFamily: 'IBM Plex Sans Thai Bold', marginTop: 2 },
        tabBarIconStyle: { marginTop: 1 },
        tabBarItemStyle: { paddingVertical: 1 },
        headerStyle: {
          backgroundColor: Colors.creamBg,
        },
        headerTitleStyle: {
          fontFamily: 'IBM Plex Sans Thai Bold',
          color: Colors.textDark,
        },
        headerShown: useClientOnlyValue(false, true),
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: isEnglish ? 'Find a Meal' : 'สุ่มอาหาร (Match)',
          tabBarLabel: isEnglish ? 'Match' : 'จับคู่',
          headerTitle: headerTitle('🍽️ KinRaiDee'),
          headerRight: () => <LanguageSwitcher />,
          tabBarIcon: ({ color, focused }) => (
            <Text style={{ fontSize: focused ? 22 : 20, opacity: focused ? 1 : 0.72 }}>🍜</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="decks"
        options={{
          title: isEnglish ? 'Decks' : 'สำรับ (Decks)',
          tabBarLabel: isEnglish ? 'Decks' : 'สำรับ',
          headerTitle: headerTitle(isEnglish ? '🎴 Food Decks' : '🎴 จัดการสำรับอาหาร'),
          headerRight: () => <LanguageSwitcher />,
          tabBarIcon: ({ color, focused }) => (
            <Text style={{ fontSize: focused ? 22 : 20, opacity: focused ? 1 : 0.72 }}>🥘</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="two"
        options={{
          title: isEnglish ? 'Health' : 'สุขภาพ (Health)',
          tabBarLabel: isEnglish ? 'Health' : 'สุขภาพ',
          headerTitle: headerTitle(isEnglish ? '🥗 Today’s Nutrition' : '🥗 สรุปโภชนาการวันนี้'),
          headerRight: () => <LanguageSwitcher />,
          tabBarIcon: ({ color, focused }) => (
            <Text style={{ fontSize: focused ? 22 : 20, opacity: focused ? 1 : 0.72 }}>🥗</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          href: ADMIN_CONFIG.ENABLE_ADMIN ? undefined : null,
          title: 'Admin ⚙️',
          tabBarLabel: isEnglish ? 'Admin' : 'จัดการ',
          headerTitle: headerTitle(isEnglish ? '⚙️ Admin' : '⚙️ จัดการข้อมูล'),
          headerRight: () => <LanguageSwitcher />,
          tabBarIcon: ({ color, focused }) => (
            <Text style={{ fontSize: focused ? 22 : 20, opacity: focused ? 1 : 0.72 }}>⚙️</Text>
          ),
        }}
      />
    </Tabs>
  );
}
