import React, { useRef } from 'react';
import {
  StyleSheet,
  Animated,
  PanResponder,
  Dimensions,
  Image,
  TouchableOpacity,
} from 'react-native';
import { Text, View } from '@/components/Themed';
import { Menu } from '@/lib/types';
import { feedback } from '@/lib/feedback';
import { getEcoTier } from '@/lib/sustainability';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.28;
const SWIPE_UP_THRESHOLD = -90;

interface SwipeCardProps {
  menu: Menu;
  onSwipe: (action: 'pass' | 'like' | 'super_like') => void;
  onOpenNutrition: (menu: Menu) => void;
}

export default function SwipeCard({ menu, onSwipe, onOpenNutrition }: SwipeCardProps) {
  const ecoTier = getEcoTier(menu.carbon_kg_co2e ?? 2.5);
  const pan = useRef(new Animated.ValueXY()).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 8 || Math.abs(gestureState.dy) > 8;
      },
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: (_, gestureState) => {
        // Swipe Up (Craving)
        if (gestureState.dy < SWIPE_UP_THRESHOLD && Math.abs(gestureState.dx) < 120) {
          feedback.heavy();
          Animated.timing(pan, {
            toValue: { x: 0, y: -650 },
            duration: 220,
            useNativeDriver: false,
          }).start(() => onSwipe('super_like'));
        }
        // Swipe Right (Like)
        else if (gestureState.dx > SWIPE_THRESHOLD) {
          feedback.medium();
          Animated.timing(pan, {
            toValue: { x: SCREEN_WIDTH + 120, y: gestureState.dy },
            duration: 220,
            useNativeDriver: false,
          }).start(() => onSwipe('like'));
        }
        // Swipe Left (Pass)
        else if (gestureState.dx < -SWIPE_THRESHOLD) {
          feedback.light();
          Animated.timing(pan, {
            toValue: { x: -SCREEN_WIDTH - 120, y: gestureState.dy },
            duration: 220,
            useNativeDriver: false,
          }).start(() => onSwipe('pass'));
        }
        // Return to center
        else {
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            friction: 6,
            tension: 40,
            useNativeDriver: false,
          }).start();
        }
      },
    })
  ).current;

  const rotate = pan.x.interpolate({
    inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  const likeOpacity = pan.x.interpolate({
    inputRange: [15, SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const passOpacity = pan.x.interpolate({
    inputRange: [-SWIPE_THRESHOLD, -15],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const cravingOpacity = pan.y.interpolate({
    inputRange: [SWIPE_UP_THRESHOLD, -20],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  return (
    <Animated.View
      style={[
        styles.cardContainer,
        {
          transform: [
            { translateX: pan.x },
            { translateY: pan.y },
            { rotate },
          ],
        },
      ]}
      {...panResponder.panHandlers}
    >
      {/* LIKE STAMP */}
      <Animated.View style={[styles.stamp, styles.likeStamp, { opacity: likeOpacity }]}>
        <Text style={styles.likeStampText}>LIKE</Text>
      </Animated.View>

      {/* PASS STAMP */}
      <Animated.View style={[styles.stamp, styles.passStamp, { opacity: passOpacity }]}>
        <Text style={styles.passStampText}>PASS</Text>
      </Animated.View>

      {/* CRAVING STAMP */}
      <Animated.View style={[styles.stamp, styles.cravingStamp, { opacity: cravingOpacity }]}>
        <Text style={styles.cravingStampText}>CRAVING</Text>
      </Animated.View>

      {/* Dish Image */}
      <View style={styles.imageWrapper}>
        <Image
          source={{
            uri:
              menu.image_url ||
              'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600',
          }}
          style={styles.image}
          resizeMode="cover"
        />
        {/* Quick Nutrition & Eco Badges */}
        <View style={styles.badgeOverlay}>
          <View style={styles.calBadge}>
            <Text style={styles.calBadgeText}>{menu.calories} kcal</Text>
          </View>
          <View style={styles.proteinBadge}>
            <Text style={styles.proteinBadgeText}>โปรตีน {menu.protein_g}g</Text>
          </View>
          <View style={[styles.ecoBadge, { backgroundColor: ecoTier.bg, borderColor: ecoTier.color }]}>
            <Text style={[styles.ecoBadgeText, { color: ecoTier.color }]}>
              {ecoTier.emoji} {menu.carbon_kg_co2e !== undefined ? `${menu.carbon_kg_co2e}kg CO₂` : ecoTier.badgeLabel}
            </Text>
          </View>
        </View>
      </View>

      {/* Dish Info */}
      <View style={styles.infoWrapper}>
        <View style={styles.titleRow}>
          <View style={styles.titleCol}>
            <Text style={styles.nameTh} numberOfLines={1}>
              {menu.name_th}
            </Text>
            {menu.name_en ? (
              <Text style={styles.nameEn} numberOfLines={1}>
                {menu.name_en}
              </Text>
            ) : null}
          </View>
          <TouchableOpacity
            style={styles.infoButton}
            onPress={() => onOpenNutrition(menu)}
            activeOpacity={0.7}
          >
            <Text style={styles.infoButtonText}>ดูสารอาหาร</Text>
          </TouchableOpacity>
        </View>

        {/* Tags */}
        <View style={styles.tagsRow}>
          {(menu.tags?.includes('low_carbon') || ecoTier.tier === 'A') && (
            <View style={[styles.tagPill, styles.greenEcoTagPill]}>
              <Text style={styles.greenEcoTagText}>🌱 Low CO₂</Text>
            </View>
          )}
          {menu.tags?.slice(0, 3).map((t, idx) => (
            <View key={idx} style={styles.tagPill}>
              <Text style={styles.tagPillText}>{t}</Text>
            </View>
          ))}
          {menu.is_neutral_dish && (
            <View style={[styles.tagPill, styles.neutralTagPill]}>
              <Text style={styles.neutralTagText}>เมนูกลาง</Text>
            </View>
          )}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    width: SCREEN_WIDTH - 36,
    maxWidth: 420,
    height: 470,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#E8E5E1',
    overflow: 'hidden',
    alignSelf: 'center',
  },
  imageWrapper: {
    width: '100%',
    height: 330,
    backgroundColor: '#F3F3F5',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  badgeOverlay: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    gap: 8,
    backgroundColor: 'transparent',
  },
  calBadge: {
    backgroundColor: 'rgba(26, 28, 36, 0.85)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  calBadgeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  proteinBadge: {
    backgroundColor: 'rgba(15, 118, 110, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  proteinBadgeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  ecoBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  ecoBadgeText: {
    fontWeight: '700',
    fontSize: 12,
  },
  infoWrapper: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    flex: 1,
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    backgroundColor: 'transparent',
  },
  titleCol: {
    flex: 1,
    marginRight: 10,
    backgroundColor: 'transparent',
  },
  nameTh: {
    fontSize: 19,
    fontWeight: '700',
    color: '#1A1C24',
    letterSpacing: -0.2,
  },
  nameEn: {
    fontSize: 13,
    color: '#717684',
    marginTop: 2,
  },
  infoButton: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  infoButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    backgroundColor: 'transparent',
  },
  tagPill: {
    backgroundColor: '#F4F4F6',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagPillText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#525866',
  },
  neutralTagPill: {
    backgroundColor: '#ECFDF5',
  },
  neutralTagText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#047857',
  },
  greenEcoTagPill: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  greenEcoTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#16A34A',
  },
  stamp: {
    position: 'absolute',
    zIndex: 10,
    borderWidth: 3,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  likeStamp: {
    top: 24,
    right: 20,
    borderColor: '#059669',
    transform: [{ rotate: '12deg' }],
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
  },
  likeStampText: {
    color: '#059669',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1,
  },
  passStamp: {
    top: 24,
    left: 20,
    borderColor: '#DC2626',
    transform: [{ rotate: '-12deg' }],
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
  },
  passStampText: {
    color: '#DC2626',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1,
  },
  cravingStamp: {
    bottom: 140,
    alignSelf: 'center',
    borderColor: '#EA580C',
    backgroundColor: 'rgba(234, 88, 12, 0.95)',
  },
  cravingStampText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 1,
  },
});
