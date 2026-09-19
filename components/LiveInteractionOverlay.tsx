import React, { useEffect, useState, useRef } from 'react';
import { StyleSheet, Animated, Dimensions } from 'react-native';
import { Text, View } from '@/components/Themed';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface HypeEvent {
  id: string;
  user: string;
  dish: string;
}

interface FloatingEmoji {
  id: string;
  emoji: string;
  x: number;
  animY: Animated.Value;
  animOpacity: Animated.Value;
}

interface LiveInteractionOverlayProps {
  currentHype: HypeEvent | null;
  floatingEmojis: FloatingEmoji[];
}

export default function LiveInteractionOverlay({
  currentHype,
  floatingEmojis,
}: LiveInteractionOverlayProps) {
  const bannerScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (currentHype) {
      Animated.sequence([
        Animated.spring(bannerScale, {
          toValue: 1,
          friction: 4,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.delay(2600),
        Animated.timing(bannerScale, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [currentHype]);

  return (
    <View style={[styles.overlay, { pointerEvents: 'none' as const }]}>
      {/* Floating Reactions */}
      {floatingEmojis.map(item => (
        <Animated.View
          key={item.id}
          style={[
            styles.floatingEmojiWrapper,
            {
              left: item.x,
              transform: [{ translateY: item.animY }],
              opacity: item.animOpacity,
            },
          ]}
        >
          <Text style={styles.floatingEmojiText}>{item.emoji}</Text>
        </Animated.View>
      ))}

      {/* Realtime Hype Alert Banner */}
      {currentHype && (
        <Animated.View
          style={[
            styles.hypeBanner,
            {
              transform: [{ scale: bannerScale }],
            },
          ]}
        >
          <Text style={styles.hypeFire}>🔥🔥🔥</Text>
          <Text style={styles.hypeTitle}>HYPE ALERT!</Text>
          <Text style={styles.hypeText}>
            <Text style={styles.hypeBold}>{currentHype.user}</Text> อยากกิน{' '}
            <Text style={styles.hypeBold}>{currentHype.dish}</Text> มากเป็นพิเศษ!
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  floatingEmojiWrapper: {
    position: 'absolute',
    bottom: 40,
    backgroundColor: 'transparent',
  },
  floatingEmojiText: {
    fontSize: 40,
  },
  hypeBanner: {
    position: 'absolute',
    top: 60,
    alignSelf: 'center',
    width: SCREEN_WIDTH - 40,
    backgroundColor: '#FF6B35',
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 10,
    borderWidth: 2,
    borderColor: '#FFE3D1',
  },
  hypeFire: {
    fontSize: 28,
  },
  hypeTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1.5,
    marginTop: 2,
  },
  hypeText: {
    fontSize: 14,
    color: '#FFF8F0',
    textAlign: 'center',
    marginTop: 4,
  },
  hypeBold: {
    fontWeight: '800',
    color: '#FFDE59',
  },
});
