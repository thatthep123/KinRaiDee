import React, { useEffect, useState, useRef } from 'react';
import { StyleSheet, Animated, Dimensions, Platform } from 'react-native';
import { platformShadow } from '@/lib/platformShadow';
import { Text, View } from '@/components/Themed';
import { useLanguage } from '@/lib/language';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface HypeEvent {
  id: string;
  user: string;
  dish: string;
}

interface FriendLikeNotice {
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
  currentFriendLike: FriendLikeNotice | null;
  floatingEmojis: FloatingEmoji[];
}

export default function LiveInteractionOverlay({
  currentHype,
  currentFriendLike,
  floatingEmojis,
}: LiveInteractionOverlayProps) {
  const { language } = useLanguage();
  const bannerScale = useRef(new Animated.Value(0)).current;
  const friendLikeScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (currentHype) {
      Animated.sequence([
        Animated.spring(bannerScale, {
          toValue: 1,
          friction: 4,
          tension: 40,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.delay(2600),
        Animated.timing(bannerScale, {
          toValue: 0,
          duration: 300,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start();
    }
  }, [currentHype]);

  useEffect(() => {
    if (!currentFriendLike) {
      friendLikeScale.setValue(0);
      return;
    }

    friendLikeScale.setValue(0);
    Animated.spring(friendLikeScale, {
      toValue: 1,
      friction: 7,
      tension: 55,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [currentFriendLike?.id]);

  return (
    <View style={styles.overlay}>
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
              top: currentFriendLike ? 154 : 60,
              transform: [{ scale: bannerScale }],
            },
          ]}
        >
          <Text style={styles.hypeFire}>🔥🔥🔥</Text>
          <Text style={styles.hypeTitle}>HYPE ALERT!</Text>
          <Text style={styles.hypeText}>
            <Text style={styles.hypeBold} translate={false}>{currentHype.user}</Text> {language === 'en' ? 'wants' : 'อยากกิน'}{' '}
            <Text style={styles.hypeBold} translate={false}>{currentHype.dish}</Text> {language === 'en' ? 'a lot!' : 'มากเป็นพิเศษ!'}
          </Text>
        </Animated.View>
      )}

      {currentFriendLike && (
        <Animated.View
          style={[
            styles.friendLikeBanner,
            { transform: [{ scale: friendLikeScale }] },
          ]}
        >
          <Text style={styles.friendLikeIcon}>
            ❤️
          </Text>
          <View style={styles.friendLikeCopy}>
            <Text style={styles.friendLikeTitle}>
              <Text translate={false}>{currentFriendLike.user}</Text>{language === 'en' ? ' likes this dish' : ' ชอบเมนูนี้'}
            </Text>
            <Text style={styles.friendLikeDish} numberOfLines={1}>
              <Text translate={false}>{currentFriendLike.dish}</Text>
            </Text>
          </View>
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
    pointerEvents: 'none',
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
    backgroundColor: '#E96A35',
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    ...platformShadow('#E96A35', 0, 8, 0.5, 18),
    elevation: 10,
    borderWidth: 2,
    borderColor: '#FFE3D1',
  },
  friendLikeBanner: {
    position: 'absolute',
    top: 60,
    alignSelf: 'center',
    width: SCREEN_WIDTH - 40,
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFEFC',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F1C9B3',
    ...platformShadow('#382718', 0, 7, 0.17, 16),
    elevation: 8,
  },
  friendLikeIcon: {
    fontSize: 25,
    marginRight: 12,
  },
  friendLikeCopy: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  friendLikeTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#29251F',
  },
  friendLikeDish: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '600',
    color: '#82796F',
  },
  hypeFire: {
    fontSize: 28,
  },
  hypeTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFEFC',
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
