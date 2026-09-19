import React from 'react';
import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { useClientOnlyValue } from '@/components/useClientOnlyValue';

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#F0E6DF',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        headerStyle: {
          backgroundColor: '#FFFDF9',
        },
        headerTitleStyle: {
          fontWeight: '800',
          color: Colors.textDark,
        },
        headerShown: useClientOnlyValue(false, true),
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'สุ่มอาหาร (Match)',
          headerTitle: '🍽️ KinRaiDee',
          tabBarIcon: ({ color }) => (
            <Text style={{ fontSize: 20 }}>🎲</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="decks"
        options={{
          title: 'สำรับ (Decks)',
          headerTitle: '🎴 จัดการสำรับอาหาร',
          tabBarIcon: ({ color }) => (
            <Text style={{ fontSize: 20 }}>🎴</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="two"
        options={{
          title: 'สุขภาพ (Health)',
          headerTitle: '🥗 สรุปโภชนาการวันนี้',
          tabBarIcon: ({ color }) => (
            <Text style={{ fontSize: 20 }}>🥗</Text>
          ),
        }}
      />
    </Tabs>
  );
}
