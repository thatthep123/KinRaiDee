import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/Themed';
import { Language, useLanguage } from '@/lib/language';
import Colors from '@/constants/Colors';

export default function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  const choose = (next: Language) => {
    if (next !== language) void setLanguage(next);
  };

  return (
    <View style={styles.container} accessibilityLabel="Language">
      {(['th', 'en'] as const).map((option) => {
        const selected = language === option;
        return (
          <TouchableOpacity
            key={option}
            onPress={() => choose(option)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={option === 'th' ? 'ภาษาไทย' : 'English'}
            style={[styles.option, selected && styles.selected]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>{option.toUpperCase()}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 2,
    marginRight: 8,
    backgroundColor: Colors.cardBg,
  },
  option: { minWidth: 36, alignItems: 'center', paddingVertical: 5, paddingHorizontal: 6, borderRadius: 9 },
  selected: { backgroundColor: Colors.primary },
  label: { fontSize: 11, fontWeight: '700', color: Colors.textMuted },
  selectedLabel: { color: '#FFFFFF' },
});
