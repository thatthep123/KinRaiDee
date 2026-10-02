import React from 'react';
import { Tabs } from 'expo-router';
import { Platform, Text } from 'react-native';
import { platformShadow } from '@/lib/platformShadow';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { useClientOnlyValue } from '@/components/useClientOnlyValue';
import { ADMIN_CONFIG } from '@/constants/AdminConfig';

export default function TabLayout() {
  const colorScheme = useColorScheme();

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
          height: 68,
          paddingBottom: 9,
          paddingTop: 8,
          ...(Platform.OS === 'web'
            ? { boxShadow: '0px -4px 12px rgba(41, 37, 31, 0.06)' }
            : {
                elevation: 12,
                ...platformShadow('#29251F', 0, -4, 0.06, 12),
              }),
        },
        tabBarLabelStyle: { fontSize: 10, fontFamily: 'IBM Plex Sans Thai Bold', marginTop: 2 },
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
          title: 'สุ่มอาหาร (Match)',
          tabBarLabel: 'จับคู่',
          headerTitle: '🍽️ KinRaiDee',
          tabBarIcon: ({ color, focused }) => (
            <Text style={{ fontSize: focused ? 22 : 20, opacity: focused ? 1 : 0.72 }}>🍜</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="decks"
        options={{
          title: 'สำรับ (Decks)',
          tabBarLabel: 'สำรับ',
          headerTitle: '🎴 จัดการสำรับอาหาร',
          tabBarIcon: ({ color, focused }) => (
            <Text style={{ fontSize: focused ? 22 : 20, opacity: focused ? 1 : 0.72 }}>🥘</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="two"
        options={{
          title: 'สุขภาพ (Health)',
          tabBarLabel: 'สุขภาพ',
          headerTitle: '🥗 สรุปโภชนาการวันนี้',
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
          tabBarLabel: 'จัดการ',
          headerTitle: '⚙️ ระบบจัดการข้อมูล (Admin)',
          tabBarIcon: ({ color, focused }) => (
            <Text style={{ fontSize: focused ? 22 : 20, opacity: focused ? 1 : 0.72 }}>⚙️</Text>
          ),
        }}
      />
    </Tabs>
  );
}
