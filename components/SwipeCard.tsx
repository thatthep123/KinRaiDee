import React, { useRef, useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Animated,
  PanResponder,
  Image,
  TouchableOpacity,
  Easing,
  useWindowDimensions,
} from 'react-native';
import { platformShadow } from '@/lib/platformShadow';
import { Text, View } from '@/components/Themed';
import { Menu } from '@/lib/types';
import { feedback } from '@/lib/feedback';
import { getEcoTier } from '@/lib/sustainability';
import { getMenuName, useLanguage } from '@/lib/language';

const SWIPE_UP_THRESHOLD = -90;

interface SwipeCardProps {
  menu: Menu;
  onSwipe: (action: 'pass' | 'like' | 'super_like') => Promise<boolean>;
  onOpenNutrition: (menu: Menu) => void;
}

export default function SwipeCard({ menu, onSwipe, onOpenNutrition }: SwipeCardProps) {
  const { width, height } = useWindowDimensions();
  const cardHeight = Math.min(470, Math.max(400, height * 0.61));
  const widthRef = useRef(width);
  widthRef.current = width;
  const { language } = useLanguage();
  const ecoTier = getEcoTier(menu.carbon_kg_co2e ?? 2.5);
  const pan = useRef(new Animated.ValueXY()).current;

  const submitAnimatedSwipe = async (action: 'pass' | 'like' | 'super_like') => {
    const saved = await onSwipe(action);
    if (!saved) {
      Animated.spring(pan, {
        toValue: { x: 0, y: 0 },
        friction: 6,
        tension: 40,
        useNativeDriver: false,
      }).start();
    }
  };

  // Multi-image state & helpers
  const [imageIndex, setImageIndex] = useState(0);

  useEffect(() => {
    setImageIndex(0);
  }, [menu.id]);

  const images = useMemo(() => {
    if (menu.image_urls && menu.image_urls.length > 0) {
      return menu.image_urls;
    }
    if (menu.image_url) {
      return [menu.image_url];
    }
    return ['https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600'];
  }, [menu.image_urls, menu.image_url]);

  const activeImage = images[imageIndex] || images[0];

  const handlePrevImage = (e: any) => {
    e.stopPropagation?.();
    if (imageIndex > 0) {
      feedback.light();
      setImageIndex((prev) => prev - 1);
    }
  };

  const handleNextImage = (e: any) => {
    e.stopPropagation?.();
    if (imageIndex < images.length - 1) {
      feedback.light();
      setImageIndex((prev) => prev + 1);
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 8 || Math.abs(gestureState.dy) > 8;
      },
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
            duration: 280,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
          }).start(() => { void submitAnimatedSwipe('super_like'); });
        }
        // Swipe Right (Like)
        else if (gestureState.dx > widthRef.current * 0.28) {
          feedback.medium();
          Animated.timing(pan, {
            toValue: { x: widthRef.current + 120, y: gestureState.dy },
            duration: 280,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
          }).start(() => { void submitAnimatedSwipe('like'); });
        }
        // Swipe Left (Pass)
        else if (gestureState.dx < -widthRef.current * 0.28) {
          feedback.light();
          Animated.timing(pan, {
            toValue: { x: -widthRef.current - 120, y: gestureState.dy },
            duration: 280,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
          }).start(() => { void submitAnimatedSwipe('pass'); });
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
    inputRange: [-width, 0, width],
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  return (
    <Animated.View
      style={[
        styles.cardContainer,
        { width: Math.min(width - 36, 420), minHeight: cardHeight },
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
      {/* Dish Image */}
      <View style={[styles.imageWrapper, { height: Math.round(cardHeight * 0.6) }]}>
        <Image
          source={{
            uri: activeImage,
          }}
          style={styles.image}
          resizeMode="cover"
        />

        {/* Tinder-style pagination bars at top of image */}
        {images.length > 1 ? (
          <View style={styles.paginationRow}>
            {images.map((_, idx) => (
              <View
                key={idx}
                style={[
                  styles.paginationBar,
                  idx === imageIndex ? styles.paginationBarActive : styles.paginationBarInactive,
                ]}
              />
            ))}
          </View>
        ) : null}

        {/* Tap areas for left (prev) and right (next) image navigation */}
        {images.length > 1 ? (
          <View style={[styles.tapNavigationOverlay, { pointerEvents: 'box-none' }]}>
            <TouchableOpacity
              style={styles.tapAreaLeft}
              onPress={handlePrevImage}
              activeOpacity={1}
            />
            <TouchableOpacity
              style={styles.tapAreaRight}
              onPress={handleNextImage}
              activeOpacity={1}
            />
          </View>
        ) : null}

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
        <View style={[styles.titleRow, width < 360 && { flexDirection: 'column', gap: 8 }]}>
          <View style={styles.titleCol}>
            <Text style={styles.nameTh} numberOfLines={2} translate={false}>
              {getMenuName(menu, language)}
            </Text>
            {language === 'en' && menu.name_th ? (
              <Text style={styles.nameEn} numberOfLines={1} translate={false}>
                {menu.name_th}
              </Text>
            ) : language === 'th' && menu.name_en ? (
              <Text style={styles.nameEn} numberOfLines={1} translate={false}>
                {menu.name_en}
              </Text>
            ) : null}
          </View>
          <TouchableOpacity
            style={[styles.infoButton, { alignSelf: 'flex-start' }]}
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
    maxWidth: 420,
    backgroundColor: '#FFFEFC',
    borderRadius: 26,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#F1E3D6',
    overflow: 'hidden',
    alignSelf: 'center',
    ...platformShadow('#382718', 0, 10, 0.16, 18),
  },
  imageWrapper: {
    width: '100%',
    backgroundColor: '#F5EEE6',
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
    right: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    backgroundColor: 'transparent',
  },
  calBadge: {
    backgroundColor: 'rgba(26, 28, 36, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  calBadgeText: {
    color: '#FFFEFC',
    fontWeight: '700',
    fontSize: 11,
  },
  proteinBadge: {
    backgroundColor: 'rgba(15, 118, 110, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  proteinBadgeText: {
    color: '#FFFEFC',
    fontWeight: '700',
    fontSize: 11,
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
    padding: 18,
    backgroundColor: '#FFFEFC',
    flex: 1,
    gap: 12,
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
    fontSize: 21,
    fontWeight: '700',
    color: '#29251F',
    letterSpacing: -0.2,
  },
  nameEn: {
    fontSize: 13,
    color: '#82796F',
    marginTop: 2,
  },
  infoButton: {
    backgroundColor: '#F5EEE6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#EDE2D7',
  },
  infoButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#49433C',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    backgroundColor: 'transparent',
  },
  tagPill: {
    backgroundColor: '#F5EEE6',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagPillText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#655D54',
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
  paginationRow: {
    position: 'absolute',
    top: 10,
    left: 12,
    right: 12,
    flexDirection: 'row',
    gap: 4,
    zIndex: 10,
    backgroundColor: 'transparent',
  },
  paginationBar: {
    flex: 1,
    height: 3,
    borderRadius: 2,
  },
  paginationBarActive: {
    backgroundColor: '#FFFEFC',
    ...platformShadow('#000', 0, 1, 0.5, 1),
  },
  paginationBarInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  tapNavigationOverlay: {
    position: 'absolute',
    top: 24,
    bottom: 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    zIndex: 5,
    backgroundColor: 'transparent',
  },
  tapAreaLeft: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  tapAreaRight: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
