import { showAlert } from '@/lib/alerts';
import { getCurrentLanguage, getMenuName, useLanguage, translateText } from '@/lib/language';
import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Share,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { platformShadow } from '@/lib/platformShadow';
import { Text, TextInput, View } from '@/components/Themed';
import { supabase } from '@/lib/supabase';
import {
  Menu,
  Room,
  Participant,
  VETO_FILTERS,
  AVATAR_EMOJIS,
  Deck,
} from '@/lib/types';
import {
  createRoom,
  joinRoom,
  getRoomParticipants,
  startSwiping,
  getFilteredMenusForRoom,
  submitSwipe,
  getMatchedMenu,
  getPublicDecks,
  resolveRoomRound,
  rerollRoom,
} from '@/lib/api';
import { feedback } from '@/lib/feedback';
import SwipeCard from '@/components/SwipeCard';
import NutritionModal from '@/components/NutritionModal';
import LiveInteractionOverlay from '@/components/LiveInteractionOverlay';
import MatchCelebration from '@/components/MatchCelebration';
import { useLocalSearchParams } from 'expo-router';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const MATCH_CARD_HEIGHT = Math.min(470, Math.max(400, SCREEN_HEIGHT * 0.61));
const ACTION_BUTTON_SIZE = Math.min(68, Math.max(58, (SCREEN_WIDTH - 88) / 4));
const REACTION_EMOJIS = ['🤤', '🌶️', '😋', '🍗', '🍻'];

export default function MatchScreen() {
  const { language } = useLanguage();
  // Onboarding UI State
  const [activeTab, setActiveTab] = useState<'create' | 'join'>('create');
  const [nickname, setNickname] = useState(language === 'en' ? 'Foodie' : 'นักชิมสายลุย');
  const [selectedEmoji, setSelectedEmoji] = useState('🦊');
  const [selectedVetos, setSelectedVetos] = useState<string[]>([]);
  const [inputRoomCode, setInputRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Custom Decks Selection
  const localParams = useLocalSearchParams<{ deckId?: string }>();
  const [availableDecks, setAvailableDecks] = useState<Deck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);

  useEffect(() => {
    getPublicDecks().then((decksList) => {
      setAvailableDecks(decksList);
      if (localParams.deckId) {
        setSelectedDeckId(localParams.deckId);
      } else if (decksList.length > 0 && !selectedDeckId) {
        setSelectedDeckId(decksList[0].id);
      }
    }).catch(() => showAlert('โหลดสำรับไม่สำเร็จ', 'ลองอีกครั้ง'));
  }, [localParams.deckId]);

  // Active Room State
  const [room, setRoom] = useState<Room | null>(null);
  const [myParticipant, setMyParticipant] = useState<Participant | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [deckMenus, setDeckMenus] = useState<Menu[]>([]);
  const [currentMenuIndex, setCurrentMenuIndex] = useState(0);
  const [matchedMenu, setMatchedMenu] = useState<Menu | null>(null);
  const [hasFinishedSwiping, setHasFinishedSwiping] = useState(false);
  const [menuLoadError, setMenuLoadError] = useState(false);
  const [isSwipeSaving, setIsSwipeSaving] = useState(false);
  const swipeInProgressRef = useRef(false);

  // Nutrition Modal
  const [inspectMenu, setInspectMenu] = useState<Menu | null>(null);

  // Live Interaction & Hype Alert
  const [currentHype, setCurrentHype] = useState<{ id: string; user: string; dish: string } | null>(null);
  const [friendLikeNotices, setFriendLikeNotices] = useState<
    Array<{ id: string; user: string; dish: string }>
  >([]);
  const [floatingEmojis, setFloatingEmojis] = useState<
    Array<{ id: string; emoji: string; x: number; animY: Animated.Value; animOpacity: Animated.Value }>
  >([]);

  const channelRef = useRef<any>(null);
  const myParticipantRef = useRef<Participant | null>(null);
  const currentFriendLike = friendLikeNotices[0] ?? null;

  useEffect(() => {
    if (!currentFriendLike) return;

    const timeout = setTimeout(() => {
      setFriendLikeNotices((notices) =>
        notices[0]?.id === currentFriendLike.id ? notices.slice(1) : notices
      );
    }, 2800);

    return () => clearTimeout(timeout);
  }, [currentFriendLike?.id]);

  // -------------------------------------------------------------
  // Realtime Subscriptions
  // -------------------------------------------------------------
  useEffect(() => {
    if (!room) return;

    const channel = supabase.channel(`room_${room.id}`, {
      config: { broadcast: { self: true } },
    });
    let previousRoomStatus = room.status;

    channel.on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'rooms',
        filter: `id=eq.${room.id}`,
      },
      async (payload) => {
        const updatedRoom = payload.new as Room;
        const restarted = updatedRoom.status === 'swiping' &&
          (previousRoomStatus === 'matched' || previousRoomStatus === 'finished');
        previousRoomStatus = updatedRoom.status;
        setRoom(updatedRoom);

        if (restarted) {
          setMatchedMenu(null);
          setHasFinishedSwiping(false);
          setCurrentMenuIndex(0);
          setFriendLikeNotices([]);
        }
        if (restarted || (updatedRoom.status === 'swiping' && deckMenus.length === 0)) {
          loadDeckMenus(updatedRoom.id, updatedRoom.deck_id);
        }

        if (updatedRoom.status === 'matched' && updatedRoom.matched_menu_id) {
          feedback.success();
          const menu = await getMatchedMenu(updatedRoom.matched_menu_id);
          setMatchedMenu(menu);
        }
      }
    );

    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'participants',
        filter: `room_id=eq.${room.id}`,
      },
      async () => {
        const list = await getRoomParticipants(room.id);
        setParticipants(list);
      }
    );

    channel.on('broadcast', { event: 'hype_alert' }, ({ payload }) => {
      feedback.heavy();
      const eventDish = payload.name_th
        ? getMenuName({ name_th: payload.name_th, name_en: payload.name_en }, getCurrentLanguage())
        : payload.dish;
      setCurrentHype({
        id: Date.now().toString(),
        user: payload.user,
        dish: eventDish,
      });
      setTimeout(() => setCurrentHype(null), 3000);
    });

    channel.on('broadcast', { event: 'friend_liked_dish' }, ({ payload }) => {
      if (
        !payload ||
        payload.participantId === myParticipantRef.current?.id ||
        typeof payload.user !== 'string' ||
        (typeof payload.name_th !== 'string' && typeof payload.dish !== 'string') ||
        payload.action !== 'like'
      ) {
        return;
      }

      setFriendLikeNotices((notices) => [
        ...notices.slice(-2),
        {
          id: `${Date.now()}-${Math.random()}`,
          user: payload.user,
          dish: typeof payload.name_th === 'string'
            ? getMenuName({ name_th: payload.name_th, name_en: payload.name_en }, getCurrentLanguage())
            : payload.dish,
        },
      ]);
    });

    channel.on('broadcast', { event: 'reaction' }, ({ payload }) => {
      triggerFloatingEmoji(payload.emoji);
    });

    channel.subscribe();
    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
  }, [room?.id]);

  const triggerFloatingEmoji = (emoji: string) => {
    const id = Date.now().toString() + Math.random().toString();
    const animY = new Animated.Value(0);
    const animOpacity = new Animated.Value(1);
    const randomX = 30 + Math.random() * (SCREEN_WIDTH - 100);

    const newEmoji = { id, emoji, x: randomX, animY, animOpacity };
    setFloatingEmojis(prev => [...prev, newEmoji]);

    Animated.parallel([
      Animated.timing(animY, {
        toValue: -340,
        duration: 1600,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(animOpacity, {
        toValue: 0,
        duration: 1600,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start(() => {
      setFloatingEmojis(prev => prev.filter(e => e.id !== id));
    });
  };

  const handleSendReaction = (emoji: string) => {
    feedback.light();
    if (channelRef.current) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'reaction',
        payload: { emoji },
      });
    }
  };

  const loadDeckMenus = async (roomId: string, deckId?: string | null) => {
    try {
      setLoading(true);
      setMenuLoadError(false);
      setDeckMenus([]);
      const menus = await getFilteredMenusForRoom(roomId, deckId);
      setDeckMenus(menus);
      setCurrentMenuIndex(0);
    } catch (err: any) {
      setMenuLoadError(true);
      showAlert('ผิดพลาด', err?.message || 'ไม่สามารถโหลดสำรับอาหารได้');
    } finally {
      setLoading(false);
    }
  };

  const toggleVeto = (id: string) => {
    feedback.light();
    setSelectedVetos(prev =>
      prev.includes(id) ? prev.filter(v => v !== id) : [...prev, id]
    );
  };

  const handleCreateRoom = async (isSolo: boolean = false) => {
    if (!nickname.trim()) {
      showAlert('กรุณาระบุชื่อผู้เล่น');
      return;
    }
    setLoading(true);
    feedback.medium();
    try {
      const { room: newRoom, participant } = await createRoom(
        nickname.trim(),
        selectedEmoji,
        selectedVetos,
        selectedDeckId
      );
      setRoom(newRoom);
      myParticipantRef.current = participant;
      setMyParticipant(participant);
      setParticipants([participant]);

      if (isSolo) {
        await startSwiping(newRoom.id);
        const updated = { ...newRoom, status: 'swiping' as const };
        setRoom(updated);
        await loadDeckMenus(newRoom.id, newRoom.deck_id);
      }
    } catch (err: any) {
      showAlert('เกิดข้อผิดพลาด', err?.message || 'ไม่สามารถสร้างห้องได้');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!inputRoomCode.trim()) {
      showAlert('กรุณากรอกรหัสห้อง 6 หลัก');
      return;
    }
    if (!nickname.trim()) {
      showAlert('กรุณาระบุชื่อผู้เล่น');
      return;
    }
    setLoading(true);
    feedback.medium();
    try {
      const { room: joinedRoom, participant } = await joinRoom(
        inputRoomCode,
        nickname.trim(),
        selectedEmoji,
        selectedVetos
      );
      setRoom(joinedRoom);
      myParticipantRef.current = participant;
      setMyParticipant(participant);
      const allP = await getRoomParticipants(joinedRoom.id);
      setParticipants(allP);

      if (joinedRoom.status === 'swiping') {
        await loadDeckMenus(joinedRoom.id, joinedRoom.deck_id);
      } else if (joinedRoom.status === 'matched' && joinedRoom.matched_menu_id) {
        const menu = await getMatchedMenu(joinedRoom.matched_menu_id);
        setMatchedMenu(menu);
      }
    } catch (err: any) {
      showAlert('เกิดข้อผิดพลาด', err?.message || 'ไม่สามารถเข้าร่วมห้องได้');
    } finally {
      setLoading(false);
    }
  };

  const handleStartGame = async () => {
    if (!room) return;
    setLoading(true);
    feedback.success();
    try {
      await startSwiping(room.id);
      const updated = { ...room, status: 'swiping' as const };
      setRoom(updated);
      await loadDeckMenus(room.id, room.deck_id);
    } catch (err: any) {
      showAlert('เกิดข้อผิดพลาด', err?.message || 'ไม่สามารถเริ่มได้');
    } finally {
      setLoading(false);
    }
  };

  const handleShareRoom = () => {
    if (!room) return;
    Share.share({
      message: translateText(`เข้าร่วมห้องเลือกอาหารใน KinRaiDee! รหัสห้อง: ${room.room_code}`),
    });
  };

  const handleCopyCode = () => {
    if (!room) return;
    feedback.light();
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
    handleShareRoom();
  };

  const handleSwipe = async (action: 'pass' | 'like' | 'super_like'): Promise<boolean> => {
    if (swipeInProgressRef.current || !room || !myParticipant || currentMenuIndex >= deckMenus.length) return false;

    swipeInProgressRef.current = true;
    setIsSwipeSaving(true);

    try {
      const currentDish = deckMenus[currentMenuIndex];
      const swipeSaved = await submitSwipe(room.id, myParticipant.id, currentDish.id, action);

      if (!swipeSaved) {
        showAlert('บันทึกการโหวตไม่สำเร็จ', 'ลองอีกครั้งได้เลย เมนูนี้ยังไม่ถูกข้าม');
        return false;
      }

      if (action === 'super_like' && channelRef.current) {
        void channelRef.current.send({
          type: 'broadcast',
          event: 'hype_alert',
          payload: {
            user: myParticipant.nickname,
            dish: getMenuName(currentDish, language),
            name_th: currentDish.name_th,
            name_en: currentDish.name_en,
          },
        }).catch((error: unknown) => console.warn('Unable to send hype notice:', error));
      }

      if (action === 'like' && channelRef.current) {
        void channelRef.current.send({
          type: 'broadcast',
          event: 'friend_liked_dish',
          payload: {
            participantId: myParticipant.id,
            user: myParticipant.nickname,
            dish: getMenuName(currentDish, language),
            name_th: currentDish.name_th,
            name_en: currentDish.name_en,
            action: 'like',
          },
        }).catch((error: unknown) => console.warn('Unable to send friend-like notice:', error));
      }

      if (participants.length <= 1 && (action === 'like' || action === 'super_like')) {
        setRoom((current) => current?.id === room.id
          ? { ...current, status: 'matched', matched_menu_id: currentDish.id }
          : current);
        setMatchedMenu(currentDish);
        return true;
      }

      const nextIndex = currentMenuIndex + 1;
      setCurrentMenuIndex(nextIndex);
      if (nextIndex < deckMenus.length) return true;

      setHasFinishedSwiping(true);
      try {
        const outcome = await resolveRoomRound(room.id, deckMenus.length);
        setRoom((current) => current?.id === room.id
          ? { ...current, status: outcome.status, matched_menu_id: outcome.matched_menu_id }
          : current);
        if (outcome.status === 'matched' && outcome.matched_menu_id) {
          setMatchedMenu(await getMatchedMenu(outcome.matched_menu_id));
        }
      } catch (error) {
        console.warn('Unable to resolve group swipes yet:', error);
        showAlert('ส่งโหวตแล้ว', 'ระบบกำลังรอสรุปผล โปรดรอสักครู่หรือกลับเข้าห้องอีกครั้ง');
      }
      return true;
    } catch (error) {
      console.error('Unable to save swipe:', error);
      showAlert('บันทึกการโหวตไม่สำเร็จ', 'ตรวจสอบอินเทอร์เน็ตแล้วลองปัดเมนูนี้อีกครั้ง');
      return false;
    } finally {
      swipeInProgressRef.current = false;
      setIsSwipeSaving(false);
    }
  };

  const handleExitRoom = () => {
    setRoom(null);
    myParticipantRef.current = null;
    setMyParticipant(null);
    setParticipants([]);
    setFriendLikeNotices([]);
    setDeckMenus([]);
    setCurrentMenuIndex(0);
    setMatchedMenu(null);
    setHasFinishedSwiping(false);
  };

  const handleReroll = async () => {
    if (!room || swipeInProgressRef.current) return;
    swipeInProgressRef.current = true;
    setLoading(true);
    try {
      await rerollRoom(room.id);
      setMatchedMenu(null);
      setHasFinishedSwiping(false);
      setCurrentMenuIndex(0);
      setFriendLikeNotices([]);
      setRoom(current => current?.id === room.id ? { ...current, status: 'swiping', matched_menu_id: null } : current);
      await loadDeckMenus(room.id, room.deck_id);
    } catch (error: any) {
      showAlert('ผิดพลาด', error?.message || 'ไม่สามารถสุ่มใหม่ได้');
      throw error;
    } finally {
      swipeInProgressRef.current = false;
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!room || room.status !== 'swiping' || !hasFinishedSwiping || deckMenus.length === 0) return;
    const channel = supabase.channel(`resolve_swipes_${room.id}`);
    channel.on('postgres_changes', { event: '*', schema: 'public', table: 'swipes', filter: `room_id=eq.${room.id}` }, async () => {
      try {
        const outcome = await resolveRoomRound(room.id, deckMenus.length);
        if (outcome.status === 'swiping') return;
        setRoom(current => current?.id === room.id ? { ...current, status: outcome.status, matched_menu_id: outcome.matched_menu_id } : current);
        if (outcome.status === 'matched' && outcome.matched_menu_id) setMatchedMenu(await getMatchedMenu(outcome.matched_menu_id));
      } catch (error) { console.warn('Unable to refresh round result:', error); }
    }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [room?.id, room?.status, hasFinishedSwiping, deckMenus.length]);

  if (room && room.status === 'finished') {
    return <View style={styles.fullscreen}><View style={styles.emptyDeck}><Text style={styles.emptyDeckTitle}>ยังไม่มีเมนูที่กลุ่มชอบร่วมกัน</Text><Text style={styles.emptyDeckSubtitle}>ลองเริ่มรอบใหม่ หรือเปลี่ยนสำรับอาหาร</Text><TouchableOpacity style={styles.finishButton} onPress={() => { void handleReroll().catch(() => undefined); }} disabled={loading}><Text style={styles.finishButtonText}>เริ่มรอบใหม่</Text></TouchableOpacity><TouchableOpacity onPress={handleExitRoom}><Text style={styles.finishExit}>ออกจากห้อง</Text></TouchableOpacity></View></View>;
  }

  // -------------------------------------------------------------
  // VIEW: MATCHED CELEBRATION
  // -------------------------------------------------------------
  if (room?.status === 'matched' && !matchedMenu) {
    return <View style={styles.fullscreen}><View style={styles.emptyDeck}><ActivityIndicator color="#E96A35" /><Text style={styles.emptyDeckTitle}>{language === 'en' ? 'Loading match result…' : 'กำลังโหลดผลจับคู่…'}</Text></View></View>;
  }
  if (room && room.status === 'matched' && matchedMenu) {
    return (
      <View style={styles.fullscreen}>
        <LiveInteractionOverlay currentHype={currentHype} currentFriendLike={currentFriendLike} floatingEmojis={floatingEmojis} />
        <MatchCelebration
          menu={matchedMenu}
          roomId={room.id}
          userNickname={myParticipant?.nickname || nickname}
          onReroll={handleReroll}
          onExit={handleExitRoom}
        />
      </View>
    );
  }

  // -------------------------------------------------------------
  // VIEW: SWIPING SCREEN
  // -------------------------------------------------------------
  if (room && room.status === 'swiping') {
    const currentMenu = deckMenus[currentMenuIndex];

    return (
      <View style={styles.fullscreen}>
        <LiveInteractionOverlay currentHype={currentHype} currentFriendLike={currentFriendLike} floatingEmojis={floatingEmojis} />

        {/* Header Bar */}
        <View style={styles.swipingHeader}>
          <TouchableOpacity style={styles.roomTag} onPress={handleCopyCode} activeOpacity={0.7}>
            <Text style={styles.roomTagText}>ห้อง {room.room_code}</Text>
          </TouchableOpacity>
          <Text style={styles.deckCounter}>
            {hasFinishedSwiping ? 'รอเพื่อน…' : `${Math.min(currentMenuIndex + 1, deckMenus.length)} ${language === 'en' ? 'of' : 'จาก'} ${deckMenus.length}`}
          </Text>
          <TouchableOpacity style={styles.exitBtn} onPress={handleExitRoom} activeOpacity={0.7}>
            <Text style={styles.exitBtnText}>ออก</Text>
          </TouchableOpacity>
        </View>

        {/* Card Arena */}
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.cardArea}>
          {!loading && currentMenu ? (
            <>
              <View style={[styles.cardStackBack, { width: '82%', pointerEvents: 'none' }]} />
              <View style={[styles.cardStackMiddle, { width: '86%', pointerEvents: 'none' }]} />
            </>
          ) : null}
          {loading ? (
            <ActivityIndicator size="large" color="#E96A35" />
          ) : currentMenu ? (
            <SwipeCard
              key={currentMenu.id}
              menu={currentMenu}
              onSwipe={handleSwipe}
              onOpenNutrition={(m) => setInspectMenu(m)}
            />
          ) : hasFinishedSwiping ? (
            <View style={styles.emptyDeck}><ActivityIndicator color="#E96A35" /><Text style={styles.emptyDeckTitle}>โหวตครบแล้ว</Text><Text style={styles.emptyDeckSubtitle}>กำลังรอเพื่อนในกลุ่มปัดให้ครบ…</Text></View>
          ) : (
            <View style={styles.emptyDeck}>
              <Text style={styles.emptyDeckTitle}>{menuLoadError ? 'โหลดเมนูไม่สำเร็จ' : 'ไม่มีเมนูที่ตรงกับเงื่อนไข'}</Text>
              <Text style={styles.emptyDeckSubtitle}>ลองเปลี่ยนสำรับหรือปรับเงื่อนไขอาหารแล้วเริ่มใหม่</Text>
              {menuLoadError && <TouchableOpacity style={styles.finishButton} onPress={() => loadDeckMenus(room.id, room.deck_id)}><Text style={styles.finishButtonText}>ลองอีกครั้ง</Text></TouchableOpacity>}
              <TouchableOpacity onPress={handleExitRoom}><Text style={styles.finishExit}>ออกจากห้อง</Text></TouchableOpacity>
            </View>
          )}
        </ScrollView>

        {/* Actions Bar */}
        {!hasFinishedSwiping && !!currentMenu && !loading && <View style={styles.actionsBar}>
          <TouchableOpacity
            style={[styles.actionButton, styles.passButton]}
            onPress={() => handleSwipe('pass')}
            disabled={isSwipeSaving}
            activeOpacity={0.8}
          >
            <Text style={styles.actionIconPass}>✕</Text>
            <Text style={styles.actionLabel}>ข้าม</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.infoButton]}
            onPress={() => currentMenu && setInspectMenu(currentMenu)}
            activeOpacity={0.8}
          >
            <Text style={styles.actionIconInfo}>i</Text>
            <Text style={styles.actionLabel}>โภชนาการ</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.likeButton]}
            onPress={() => handleSwipe('like')}
            disabled={isSwipeSaving}
            activeOpacity={0.8}
          >
            <Text style={styles.actionIconLike}>♡</Text>
            <Text style={styles.actionLabel}>ชอบ (+1)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.cravingButton]}
            onPress={() => handleSwipe('super_like')}
            disabled={isSwipeSaving}
            activeOpacity={0.8}
          >
            <Text style={styles.actionIconCraving}>★</Text>
            <Text style={styles.actionLabelCraving}>อยากกิน (+2)</Text>
          </TouchableOpacity>
        </View>}

        {/* Live Reaction Bar */}
        <View style={styles.reactionBar}>
          <Text style={styles.reactionLabel}>ส่งความรู้สึกสด:</Text>
          <View style={styles.reactionRow}>
            {REACTION_EMOJIS.map(emoji => (
              <TouchableOpacity
                key={emoji}
                style={styles.reactionChip}
                onPress={() => handleSendReaction(emoji)}
                activeOpacity={0.7}
              >
                <Text style={styles.reactionEmoji}>{emoji}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <NutritionModal
          visible={!!inspectMenu}
          menu={inspectMenu}
          onClose={() => setInspectMenu(null)}
        />
      </View>
    );
  }

  // -------------------------------------------------------------
  // VIEW: LOBBY (HOST / PARTICIPANT)
  // -------------------------------------------------------------
  if (room && room.status === 'lobby') {
    const isHost = myParticipant?.nickname === room.host_nickname;
    const activeVetoTags = Array.from(
      new Set(participants.flatMap(p => p.veto_restrictions || []))
    );

    return (
      <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
        {/* HERO ROOM CODE CARD (ผู้สร้างห้องแสดงเลขห้องชัดเจน) */}
        <View style={styles.heroRoomCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>
                {isHost ? 'หัวหน้าห้อง (Host)' : 'ผู้เข้าร่วม (Guest)'}
              </Text>
            </View>
            <View style={styles.statusDotRow}>
              <View style={styles.greenDot} />
              <Text style={styles.statusDotText}>รอเริ่มเกม</Text>
            </View>
          </View>

          <Text style={styles.heroPrompt}>รหัสห้องสำหรับชวนเพื่อน</Text>
          
          {/* Big Prominent Room Code */}
          <View style={styles.roomCodeBox}>
            <Text style={styles.roomCodeDisplay}>{room.room_code}</Text>
          </View>

          {/* Copy & Share Buttons */}
          <View style={styles.heroButtonRow}>
            <TouchableOpacity
              style={styles.copyCodeBtn}
              onPress={handleCopyCode}
              activeOpacity={0.8}
            >
              <Text style={styles.copyCodeBtnText}>
                {copiedCode ? 'คัดลอกเรียบร้อย!' : 'คัดลอกรหัสห้อง'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.shareCodeBtn}
              onPress={handleShareRoom}
              activeOpacity={0.8}
            >
              <Text style={styles.shareCodeBtnText}>แชร์ให้เพื่อน</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Participants in Lobby */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>สมาชิกในห้อง</Text>
            <Text style={styles.cardCountBadge}>{participants.length} คน</Text>
          </View>

          <View style={styles.memberList}>
            {participants.map(p => (
              <View key={p.id} style={styles.memberItem}>
                <View style={styles.memberAvatarBox}>
                  <Text style={styles.memberAvatarText}>{p.avatar_emoji || '🦊'}</Text>
                </View>
                <View style={styles.memberDetails}>
                  <Text style={styles.memberName} translate={false}>
                    {p.nickname} {p.nickname === room.host_nickname ? '(Host)' : ''}
                  </Text>
                  <Text style={styles.memberDietary}>
                    {p.veto_restrictions?.length
                      ? p.veto_restrictions
                          .map(v => {
                            const found = VETO_FILTERS.find(f => f.id === v || f.tag === v);
                            return found ? `${found.emoji} ${found.label}` : v;
                          })
                          .join(', ')
                      : 'ทานได้ทุกเมนู'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Aggregated Veto Restrictions */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>เงื่อนไขที่ทุกคนตกลงกัน</Text>
          <Text style={styles.cardDesc}>
            ระบบคัดกรองเมนูที่ไม่ตรงกับเงื่อนไขของทุกคนออกให้อัตโนมัติ
          </Text>
          <View style={styles.tagRow}>
            {activeVetoTags.length === 0 ? (
              <Text style={styles.emptyTagNotice}>ไม่มีข้อจำกัด ทานได้ทุกเมนู</Text>
            ) : (
              activeVetoTags.map(tag => {
                const found = VETO_FILTERS.find(f => f.id === tag || f.tag === tag);
                return (
                  <View key={tag} style={styles.activeTagPill}>
                    <Text style={styles.activeTagPillText}>
                      {found ? `${found.emoji} ${found.label}` : tag}
                    </Text>
                  </View>
                );
              })
            )}
          </View>
        </View>

        {/* Launch Game Action */}
        <View style={styles.bottomActionArea}>
          {isHost ? (
            <TouchableOpacity
              style={styles.primaryActionButton}
              onPress={handleStartGame}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#FFFEFC" />
              ) : (
                <Text style={styles.primaryActionButtonText}>เริ่มโหวตอาหาร</Text>
              )}
            </TouchableOpacity>
          ) : (
            <View style={styles.waitingBanner}>
              <ActivityIndicator size="small" color="#E96A35" />
              <Text style={styles.waitingBannerText}>
                {language === 'en' ? 'Waiting for ' : 'รอ '}
                <Text translate={false}>{room.host_nickname}</Text>
                {language === 'en' ? ' to start swiping…' : ' กดเริ่มโหวต...'}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.leaveRoomButton}
            onPress={handleExitRoom}
            activeOpacity={0.7}
          >
            <Text style={styles.leaveRoomButtonText}>ออกจากห้อง</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // -------------------------------------------------------------
  // VIEW: HOME ONBOARDING & ENTRY
  // -------------------------------------------------------------
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      {/* Brand Header */}
      <View style={styles.header}>
        <Image
          source={require('../../assets/images/kinraidee-wordmark.png')}
          style={styles.brandLogo}
          resizeMode="contain"
          accessibilityLabel="KinRaiDee"
        />
        <Text style={styles.brandSubtitle}>
          เลิกเถียงกันว่ากินอะไร ปัดให้ตรงกัน จบมื้อทันใจ
        </Text>
      </View>

      {/* Mode Selector Segmented Tabs */}
      <View style={styles.tabSelector}>
        <TouchableOpacity
          style={[styles.tabSegment, activeTab === 'create' && styles.tabSegmentActive]}
          onPress={() => setActiveTab('create')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabSegmentText, activeTab === 'create' && styles.tabSegmentTextActive]}>
            เปิดห้องใหม่
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabSegment, activeTab === 'join' && styles.tabSegmentActive]}
          onPress={() => setActiveTab('join')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabSegmentText, activeTab === 'join' && styles.tabSegmentTextActive]}>
            เข้าร่วมห้อง
          </Text>
        </TouchableOpacity>
      </View>

      {/* Profile Details Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>ชื่อผู้เล่น</Text>
        <TextInput
          style={styles.textInput}
          placeholder="ระบุชื่อเล่นของคุณ"
          placeholderTextColor="#9A9085"
          value={nickname}
          onChangeText={setNickname}
        />

        <Text style={styles.subLabel}>เลือกไอคอนโปรไฟล์</Text>
        <View style={styles.avatarList}>
          {AVATAR_EMOJIS.map(emoji => {
            const isSelected = selectedEmoji === emoji;
            return (
              <TouchableOpacity
                key={emoji}
                style={[styles.avatarButton, isSelected && styles.avatarButtonSelected]}
                onPress={() => setSelectedEmoji(emoji)}
                activeOpacity={0.7}
              >
                <Text style={styles.avatarText}>{emoji}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Dietary Preferences Card (Veto) */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>ข้อจำกัดด้านอาหาร</Text>
        <Text style={styles.cardDesc}>
          เลือกสิ่งที่ไม่รับประทาน ระบบจะคัดกรองออกจากสำรับทุกคน
        </Text>

        <View style={styles.chipGrid}>
          {VETO_FILTERS.map(filter => {
            const isSelected = selectedVetos.includes(filter.id);
            return (
              <TouchableOpacity
                key={filter.id}
                style={[styles.dietaryChip, isSelected && styles.dietaryChipSelected]}
                onPress={() => toggleVeto(filter.id)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.dietaryChipText,
                    isSelected && styles.dietaryChipTextSelected,
                  ]}
                >
                  {filter.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Action execution based on tab */}
      {activeTab === 'create' ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>สร้างห้องใหม่</Text>
          <Text style={styles.cardDesc}>
            ระบบจะสุ่มรหัสห้องให้คุณนำไปแชร์ให้เพื่อนๆ เข้ามาร่วมโหวต
          </Text>

          {/* Deck Selector for Host */}
          {availableDecks.length > 0 && (
            <View style={{ marginTop: 8, marginBottom: 12, backgroundColor: 'transparent' }}>
              <Text style={styles.subLabel}>🎴 เลือกสำรับอาหารที่จะใช้เล่น</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                {availableDecks.map((d) => {
                  const isSelected = selectedDeckId === d.id;
                  return (
                    <TouchableOpacity
                      key={d.id}
                      style={[styles.dietaryChip, isSelected && styles.dietaryChipSelected]}
                      onPress={() => {
                        feedback.selection();
                        setSelectedDeckId(d.id);
                      }}
                      activeOpacity={0.7}
                    >
                      <Text translate={false} style={[styles.dietaryChipText, isSelected && styles.dietaryChipTextSelected]}>
                        {`${isSelected ? '✓ ' : ''}${d.title} (${d.dish_count ?? 0} ${language === 'en' ? 'dishes' : 'เมนู'})`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <TouchableOpacity
            style={styles.primaryActionButton}
            onPress={() => handleCreateRoom(false)}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#FFFEFC" />
            ) : (
              <Text style={styles.primaryActionButtonText}>สร้างห้องโหวต</Text>
            )}
          </TouchableOpacity>

          {/* Quick Solo Mode */}
          <TouchableOpacity
            style={styles.soloActionButton}
            onPress={() => handleCreateRoom(true)}
            disabled={loading}
            activeOpacity={0.7}
          >
            <Text style={styles.soloActionButtonText}>สุ่มคนเดียวทันใจ (Solo Mode)</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>เข้าร่วมห้องที่มีอยู่</Text>
          <Text style={styles.cardDesc}>
            กรอกรหัสห้อง 6 หลักที่ได้รับจากเพื่อน
          </Text>

          <View style={styles.joinInputRow}>
            <TextInput
              style={[styles.textInput, styles.joinInputBox]}
              placeholder="รหัสห้อง เช่น KIN123"
              placeholderTextColor="#9A9085"
              maxLength={6}
              autoCapitalize="characters"
              value={inputRoomCode}
              onChangeText={setInputRoomCode}
            />
            <TouchableOpacity
              style={styles.joinActionButton}
              onPress={handleJoinRoom}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#FFFEFC" />
              ) : (
                <Text style={styles.joinActionButtonText}>เข้าร่วม</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Guide Info */}
      <View style={styles.guideCard}>
        <Text style={styles.guideTitle}>วิธีการโหวต</Text>
        <View style={styles.guideItem}>
          <Text style={styles.guideBullet}>•</Text>
          <Text style={styles.guideText}>ปัดซ้าย: ข้ามเมนูนี้ไป</Text>
        </View>
        <View style={styles.guideItem}>
          <Text style={styles.guideBullet}>•</Text>
          <Text style={styles.guideText}>ปัดขวา: รับประทานได้ (+1 คะแนน)</Text>
        </View>
        <View style={styles.guideItem}>
          <Text style={styles.guideBullet}>•</Text>
          <Text style={styles.guideText}>ปัดขึ้น: อยากรับประทานเป็นพิเศษ (+2 คะแนน)</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fullscreen: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 680 : 480,
    alignSelf: 'center',
    backgroundColor: '#FFF9F2',
  },
  scroll: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 680 : 480,
    alignSelf: 'center',
    backgroundColor: '#FFF9F2',
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 44,
    backgroundColor: 'transparent',
  },
  header: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 22,
    paddingVertical: 22,
    borderRadius: 24,
    backgroundColor: '#FFF0E5',
    borderWidth: 1,
    borderColor: '#F1C9B3',
  },
  brandLogo: {
    width: '90%',
    maxWidth: 330,
    height: 96,
  },
  brandSubtitle: {
    fontSize: 14,
    color: '#655D54',
    marginTop: 7,
    textAlign: 'center',
    paddingHorizontal: 16,
    lineHeight: 21,
  },
  tabSelector: {
    flexDirection: 'row',
    backgroundColor: '#F0E8DF',
    borderRadius: 16,
    padding: 5,
    marginBottom: 18,
  },
  tabSegment: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 9,
  },
  tabSegmentActive: {
    backgroundColor: '#FFFEFC',
    elevation: 3,
    ...platformShadow('#6E4934', 0, 2, 0.1, 5),
  },
  tabSegmentText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#82796F',
  },
  tabSegmentTextActive: {
    color: '#29251F',
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#FFFEFC',
    borderRadius: 22,
    padding: 19,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EDE2D7',
    elevation: 2,
    ...platformShadow('#654932', 0, 4, 0.055, 12),
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    backgroundColor: 'transparent',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#29251F',
  },
  cardDesc: {
    fontSize: 13,
    color: '#82796F',
    marginTop: 2,
    marginBottom: 12,
  },
  cardCountBadge: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E96A35',
    backgroundColor: '#FFF0E5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  subLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#49433C',
    marginTop: 14,
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#FFF9F2',
    borderWidth: 1,
    borderColor: '#E5D9CD',
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: '#29251F',
  },
  avatarList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: 'transparent',
  },
  avatarButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F5EEE6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EDE2D7',
  },
  avatarButtonSelected: {
    backgroundColor: '#FFF0E5',
    borderColor: '#E96A35',
    borderWidth: 2,
  },
  avatarText: {
    fontSize: 20,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: 'transparent',
  },
  dietaryChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F5EEE6',
    borderWidth: 1,
    borderColor: '#EDE2D7',
  },
  dietaryChipSelected: {
    backgroundColor: '#FFF0E5',
    borderColor: '#E96A35',
  },
  dietaryChipText: {
    fontSize: 13,
    color: '#5D554C',
    fontWeight: '500',
  },
  dietaryChipTextSelected: {
    color: '#A2431F',
    fontWeight: '700',
  },
  primaryActionButton: {
    backgroundColor: '#E96A35',
    paddingVertical: 16,
    borderRadius: 15,
    alignItems: 'center',
    ...platformShadow('#D35F30', 0, 5, 0.22, 10),
    elevation: 4,
  },
  primaryActionButtonText: {
    color: '#FFFEFC',
    fontSize: 16,
    fontWeight: '700',
  },
  soloActionButton: {
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#EDE2D7',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  soloActionButtonText: {
    color: '#5D554C',
    fontSize: 14,
    fontWeight: '600',
  },
  joinInputRow: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'transparent',
  },
  joinInputBox: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '700',
    letterSpacing: 2,
  },
  joinActionButton: {
    backgroundColor: '#268F83',
    paddingHorizontal: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  joinActionButtonText: {
    color: '#FFFEFC',
    fontSize: 15,
    fontWeight: '700',
  },
  guideCard: {
    backgroundColor: '#F5EEE6',
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
  },
  guideTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#5D554C',
    marginBottom: 6,
  },
  guideItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
    backgroundColor: 'transparent',
  },
  guideBullet: {
    fontSize: 14,
    color: '#9A9085',
    marginRight: 6,
  },
  guideText: {
    fontSize: 13,
    color: '#5D554C',
  },

  // HERO ROOM CARD IN LOBBY
  heroRoomCard: {
    backgroundColor: '#FFFEFC',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: '#F1C9B3',
    elevation: 4,
    ...platformShadow('#B74E26', 0, 7, 0.09, 15),
    marginBottom: 16,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'transparent',
    marginBottom: 12,
  },
  roleBadge: {
    backgroundColor: '#FFF0E5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E96A35',
  },
  statusDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'transparent',
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#268F83',
  },
  statusDotText: {
    fontSize: 12,
    color: '#268F83',
    fontWeight: '600',
  },
  heroPrompt: {
    fontSize: 13,
    color: '#82796F',
    textAlign: 'center',
  },
  roomCodeBox: {
    marginVertical: 10,
    alignItems: 'center',
    backgroundColor: '#FFF7EF',
    paddingVertical: 16,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#EDE2D7',
  },
  roomCodeDisplay: {
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: 4,
    color: '#29251F',
  },
  heroButtonRow: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'transparent',
    marginTop: 6,
  },
  copyCodeBtn: {
    flex: 1,
    backgroundColor: '#E96A35',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  copyCodeBtnText: {
    color: '#FFFEFC',
    fontSize: 14,
    fontWeight: '700',
  },
  shareCodeBtn: {
    flex: 1,
    backgroundColor: '#F5EEE6',
    borderWidth: 1,
    borderColor: '#EDE2D7',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  shareCodeBtnText: {
    color: '#49433C',
    fontSize: 14,
    fontWeight: '600',
  },

  // Member List in Lobby
  memberList: {
    backgroundColor: 'transparent',
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5EEE6',
    backgroundColor: 'transparent',
  },
  memberAvatarBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5EEE6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  memberAvatarText: {
    fontSize: 18,
  },
  memberDetails: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  memberName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#29251F',
  },
  memberDietary: {
    fontSize: 12,
    color: '#82796F',
    marginTop: 2,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    backgroundColor: 'transparent',
  },
  emptyTagNotice: {
    fontSize: 13,
    color: '#268F83',
    fontWeight: '500',
  },
  activeTagPill: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  activeTagPillText: {
    fontSize: 12,
    color: '#A34339',
    fontWeight: '600',
  },
  bottomActionArea: {
    backgroundColor: 'transparent',
    marginTop: 8,
  },
  waitingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF0E5',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F1C9B3',
    gap: 10,
  },
  waitingBannerText: {
    fontSize: 14,
    color: '#E96A35',
    fontWeight: '600',
  },
  leaveRoomButton: {
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  leaveRoomButtonText: {
    color: '#9A9085',
    fontSize: 14,
    fontWeight: '600',
  },

  // Swiping view styles
  swipingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 6,
    backgroundColor: 'transparent',
  },
  roomTag: {
    backgroundColor: '#FFF0E5',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F1C9B3',
  },
  roomTagText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#E96A35',
  },
  deckCounter: {
    fontSize: 14,
    fontWeight: '600',
    color: '#82796F',
  },
  exitBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#F5EEE6',
  },
  exitBtnText: {
    fontSize: 13,
    color: '#5D554C',
    fontWeight: '600',
  },
  cardArea: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 14,
  },
  cardStackBack: {
    position: 'absolute',
    width: SCREEN_WIDTH - 58,
    maxWidth: 396,
    height: MATCH_CARD_HEIGHT - 30,
    borderRadius: 26,
    backgroundColor: '#F1E5D8',
    borderWidth: 1,
    borderColor: '#E9D8C8',
    transform: [{ rotate: '4deg' }, { translateY: 12 }],
  },
  cardStackMiddle: {
    position: 'absolute',
    width: SCREEN_WIDTH - 48,
    maxWidth: 406,
    height: MATCH_CARD_HEIGHT - 18,
    borderRadius: 25,
    backgroundColor: '#F8F0E8',
    borderWidth: 1,
    borderColor: '#E9D8C8',
    transform: [{ rotate: '-2deg' }, { translateY: 6 }],
  },
  emptyDeck: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  emptyDeckTitle: {
    fontSize: 16,
    color: '#82796F',
    fontWeight: '600',
  },
  emptyDeckSubtitle: { fontSize: 14, color: '#82796F', marginTop: 8, textAlign: 'center' },
  finishButton: { backgroundColor: '#E96A35', paddingHorizontal: 22, paddingVertical: 13, borderRadius: 14, marginTop: 20 },
  finishButtonText: { color: '#FFFEFC', fontWeight: '800' },
  finishExit: { color: '#82796F', padding: 16, fontWeight: '600' },
  actionsBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    backgroundColor: 'transparent',
  },
  actionButton: {
    width: ACTION_BUTTON_SIZE,
    height: ACTION_BUTTON_SIZE,
    borderRadius: ACTION_BUTTON_SIZE / 2,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    elevation: 3,
    ...platformShadow('#29251F', 0, 4, 0.08, 8),
  },
  passButton: {
    borderColor: '#FCA5A5',
  },
  infoButton: {
    borderColor: '#EDE2D7',
  },
  likeButton: {
    borderColor: '#99F6E4',
  },
  cravingButton: {
    borderColor: '#F1C9B3',
    backgroundColor: '#FFF0E5',
  },
  actionIconPass: {
    fontSize: 20,
    color: '#C95145',
    fontWeight: '700',
  },
  actionIconInfo: {
    fontSize: 18,
    color: '#82796F',
    fontWeight: '700',
  },
  actionIconLike: {
    fontSize: 22,
    color: '#268F83',
    fontWeight: '700',
  },
  actionIconCraving: {
    fontSize: 22,
    color: '#E96A35',
    fontWeight: '700',
  },
  actionLabel: {
    fontSize: 10,
    lineHeight: 13,
    textAlign: 'center',
    fontWeight: '600',
    color: '#82796F',
    marginTop: 2,
  },
  actionLabelCraving: {
    fontSize: 10,
    lineHeight: 13,
    textAlign: 'center',
    fontWeight: '700',
    color: '#E96A35',
    marginTop: 2,
  },
  reactionBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    backgroundColor: 'transparent',
    gap: 10,
  },
  reactionLabel: {
    fontSize: 12,
    color: '#9A9085',
    fontWeight: '500',
  },
  reactionRow: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: 'transparent',
  },
  reactionChip: {
    padding: 6,
    borderRadius: 10,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#EDE2D7',
  },
  reactionEmoji: {
    fontSize: 18,
  },
});
