import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { Text, View } from '@/components/Themed';
import Colors from '@/constants/Colors';
import * as Haptics from 'expo-haptics';

export default function HomeScreen() {
  const [roomCode, setRoomCode] = useState('');
  const [nickname, setNickname] = useState('');
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]);

  const filters = [
    { id: 'no_spicy', label: '🌶️ ไม่เผ็ด' },
    { id: 'no_beef', label: '🚫 ไม่กินเนื้อ' },
    { id: 'no_seafood', label: '🦐 แพ้อาหารทะเล' },
    { id: 'halal', label: '🌙 ฮาลาล' },
    { id: 'vegetarian', label: '🥗 มังสวิรัติ' },
    { id: 'budget', label: '💰 งบประหยัด (<70฿)' },
  ];

  const toggleFilter = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSelectedFilters(prev => 
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  const handleCreateRoom = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    alert('🎉 สร้างห้องสำเร็จ! รหัสห้องของคุณคือ: KIN' + Math.floor(100 + Math.random() * 900));
  };

  const handleJoinRoom = () => {
    if (!roomCode.trim()) {
      alert('กรุณากรอกรหัสห้อง 6 หลัก');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    alert(`กำลังเชื่อมต่อห้อง ${roomCode.toUpperCase()} ผ่าน Supabase Realtime...`);
  };

  return (
    <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.container}>
      {/* App Header */}
      <View style={styles.header}>
        <Text style={styles.appTitle}>🍽️ KinRaiDee</Text>
        <Text style={styles.appSubtitle}>เลิกเถียงกันว่ากินอะไร ปัดให้ตรงกัน จบมื้อทันใจ!</Text>
      </View>

      {/* Profile & Nickname Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>👤 ข้อมูลผู้เล่น (Guest Profile)</Text>
        <TextInput
          style={styles.input}
          placeholder="พิมพ์ชื่อเล่นของคุณ (เช่น น้องบี, พี่ท็อป)"
          placeholderTextColor="#8D99AE"
          value={nickname}
          onChangeText={setNickname}
        />
      </View>

      {/* Collaborative Veto Filter */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🚫 ตัวกรองรวมใจ (Collaborative Veto)</Text>
        <Text style={styles.cardDesc}>ติ๊กสิ่งที่คุณไม่กิน ระบบจะตัดเมนูนี้ออกจากสำรับของทุกคน</Text>
        <View style={styles.chipContainer}>
          {filters.map(filter => {
            const isSelected = selectedFilters.includes(filter.id);
            return (
              <TouchableOpacity
                key={filter.id}
                style={[styles.chip, isSelected && styles.chipSelected]}
                onPress={() => toggleFilter(filter.id)}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                  {filter.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🚀 เริ่มต้นปัดเลือกอาหาร</Text>
        
        <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateRoom}>
          <Text style={styles.primaryBtnText}>🎲 เปิดห้องใหม่ ชวนเพื่อนมาปัด</Text>
        </TouchableOpacity>

        <View style={styles.divider}>
          <Text style={styles.dividerText}>หรือ</Text>
        </View>

        <View style={styles.joinRow}>
          <TextInput
            style={[styles.input, styles.joinInput]}
            placeholder="รหัสห้อง 6 หลัก"
            placeholderTextColor="#8D99AE"
            maxLength={6}
            autoCapitalize="characters"
            value={roomCode}
            onChangeText={setRoomCode}
          />
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleJoinRoom}>
            <Text style={styles.secondaryBtnText}>เข้าร่วม</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Swipe Mechanics Tutorial */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>💡 กฎการปัดการ์ด (Swipe Rules)</Text>
        <View style={styles.ruleRow}>
          <Text style={styles.ruleIcon}>⬅️</Text>
          <Text style={styles.ruleText}>ปัดซ้าย (Pass): ไม่ค่อยอยากกิน</Text>
        </View>
        <View style={styles.ruleRow}>
          <Text style={styles.ruleIcon}>➡️</Text>
          <Text style={styles.ruleText}>ปัดขวา (Like): กินได้ สบายมาก (+1 แต้ม)</Text>
        </View>
        <View style={styles.ruleRow}>
          <Text style={styles.ruleIcon}>⬆️</Text>
          <Text style={styles.ruleText}>ปัดขึ้น (Craving 🔥): อยากกินมาก! (+2 แต้ม + ไฟลุก Realtime)</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flex: 1,
    backgroundColor: '#FFFDF9',
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginVertical: 16,
    backgroundColor: 'transparent',
  },
  appTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FF6B35',
  },
  appSubtitle: {
    fontSize: 14,
    color: '#8D99AE',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#2B2D42',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F0E6DF',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2B2D42',
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 13,
    color: '#8D99AE',
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#FFFDF9',
    borderWidth: 1,
    borderColor: '#E2D5CC',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#2B2D42',
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: 'transparent',
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F8F4F0',
    borderWidth: 1,
    borderColor: '#EADFD7',
  },
  chipSelected: {
    backgroundColor: '#FF6B35',
    borderColor: '#FF6B35',
  },
  chipText: {
    fontSize: 13,
    color: '#2B2D42',
    fontWeight: '500',
  },
  chipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  primaryBtn: {
    backgroundColor: '#FF6B35',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  divider: {
    alignItems: 'center',
    marginVertical: 12,
    backgroundColor: 'transparent',
  },
  dividerText: {
    color: '#8D99AE',
    fontSize: 13,
  },
  joinRow: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'transparent',
  },
  joinInput: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '700',
    letterSpacing: 2,
  },
  secondaryBtn: {
    backgroundColor: '#2EC4B6',
    paddingHorizontal: 20,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    backgroundColor: 'transparent',
  },
  ruleIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  ruleText: {
    fontSize: 14,
    color: '#2B2D42',
  },
});
