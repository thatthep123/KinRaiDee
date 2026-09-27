import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Share,
  Animated,
  Dimensions,
} from 'react-native';
import { Text, View } from '@/components/Themed';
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
} from '@/lib/api';
import { feedback } from '@/lib/feedback';
import SwipeCard from '@/components/SwipeCard';
import NutritionModal from '@/components/NutritionModal';
import LiveInteractionOverlay from '@/components/LiveInteractionOverlay';
import MatchCelebration from '@/components/MatchCelebration';
import { useLocalSearchParams } from 'expo-router';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const REACTION_EMOJIS = ['🤤', '🌶️', '😋', '🍗', '🍻'];

export default function MatchScreen() {
  // Onboarding UI State
  const [activeTab, setActiveTab] = useState<'create' | 'join'>('create');
  const [nickname, setNickname] = useState('นักชิมสายลุย');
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
    });
  }, [localParams.deckId]);

  // Active Room State
  const [room, setRoom] = useState<Room | null>(null);
  const [myParticipant, setMyParticipant] = useState<Participant | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [deckMenus, setDeckMenus] = useState<Menu[]>([]);
  const [currentMenuIndex, setCurrentMenuIndex] = useState(0);
  const [matchedMenu, setMatchedMenu] = useState<Menu | null>(null);

  // Nutrition Modal
  const [inspectMenu, setInspectMenu] = useState<Menu | null>(null);

  // Live Interaction & Hype Alert
  const [currentHype, setCurrentHype] = useState<{ id: string; user: string; dish: string } | null>(null);
  const [floatingEmojis, setFloatingEmojis] = useState<
    Array<{ id: string; emoji: string; x: number; animY: Animated.Value; animOpacity: Animated.Value }>
  >([]);

  const channelRef = useRef<any>(null);

  // -------------------------------------------------------------
  // Realtime Subscriptions
  // -------------------------------------------------------------
  useEffect(() => {
    if (!room) return;

    const channel = supabase.channel(`room_${room.id}`, {
      config: { broadcast: { self: true } },
    });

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
        setRoom(updatedRoom);

        if (updatedRoom.status === 'swiping' && deckMenus.length === 0) {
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
      setCurrentHype({
        id: Date.now().toString(),
        user: payload.user,
        dish: payload.dish,
      });
      setTimeout(() => setCurrentHype(null), 3000);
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
        useNativeDriver: true,
      }),
      Animated.timing(animOpacity, {
        toValue: 0,
        duration: 1600,
        useNativeDriver: true,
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
      const menus = await getFilteredMenusForRoom(roomId, deckId);
      setDeckMenus(menus);
      setCurrentMenuIndex(0);
    } catch (err: any) {
      Alert.alert('ผิดพลาด', err?.message || 'ไม่สามารถโหลดสำรับอาหารได้');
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
      Alert.alert('กรุณาระบุชื่อผู้เล่น');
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
      setMyParticipant(participant);
      setParticipants([participant]);

      if (isSolo) {
        await startSwiping(newRoom.id);
        const updated = { ...newRoom, status: 'swiping' as const };
        setRoom(updated);
        await loadDeckMenus(newRoom.id, newRoom.deck_id);
      }
    } catch (err: any) {
      Alert.alert('เกิดข้อผิดพลาด', err?.message || 'ไม่สามารถสร้างห้องได้');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!inputRoomCode.trim()) {
      Alert.alert('กรุณากรอกรหัสห้อง 6 หลัก');
      return;
    }
    if (!nickname.trim()) {
      Alert.alert('กรุณาระบุชื่อผู้เล่น');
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
      Alert.alert('เกิดข้อผิดพลาด', err?.message || 'ไม่สามารถเข้าร่วมห้องได้');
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
      Alert.alert('เกิดข้อผิดพลาด', err?.message || 'ไม่สามารถเริ่มได้');
    } finally {
      setLoading(false);
    }
  };

  const handleShareRoom = () => {
    if (!room) return;
    Share.share({
      message: `เข้าร่วมห้องเลือกอาหารใน KinRaiDee! รหัสห้อง: ${room.room_code}`,
    });
  };

  const handleCopyCode = () => {
    if (!room) return;
    feedback.light();
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
    handleShareRoom();
  };

  const handleSwipe = async (action: 'pass' | 'like' | 'super_like') => {
    if (!room || !myParticipant || currentMenuIndex >= deckMenus.length) return;

    const currentDish = deckMenus[currentMenuIndex];

    if (action === 'super_like' && channelRef.current) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'hype_alert',
        payload: {
          user: myParticipant.nickname,
          dish: currentDish.name_th,
        },
      });
    }

    await submitSwipe(room.id, myParticipant.id, currentDish.id, action);

    if (participants.length <= 1 && (action === 'like' || action === 'super_like')) {
      const updatedRoom = {
        ...room,
        status: 'matched' as const,
        matched_menu_id: currentDish.id,
      };
      setRoom(updatedRoom);
      setMatchedMenu(currentDish);
      return;
    }

    const nextIndex = currentMenuIndex + 1;
    if (nextIndex < deckMenus.length) {
      setCurrentMenuIndex(nextIndex);
    } else {
      const fallbackDish = deckMenus[0];
      const updatedRoom = {
        ...room,
        status: 'matched' as const,
        matched_menu_id: fallbackDish.id,
      };
      setRoom(updatedRoom);
      setMatchedMenu(fallbackDish);
    }
  };

  const handleExitRoom = () => {
    setRoom(null);
    setMyParticipant(null);
    setParticipants([]);
    setDeckMenus([]);
    setCurrentMenuIndex(0);
    setMatchedMenu(null);
  };

  const handleReroll = () => {
    if (!room) return;
    setMatchedMenu(null);
    const updated = { ...room, status: 'swiping' as const, matched_menu_id: null };
    setRoom(updated);
    loadDeckMenus(room.id, room.deck_id);
  };

  // -------------------------------------------------------------
  // VIEW: MATCHED CELEBRATION
  // -------------------------------------------------------------
  if (room && room.status === 'matched' && matchedMenu) {
    return (
      <View style={styles.fullscreen}>
        <LiveInteractionOverlay currentHype={currentHype} floatingEmojis={floatingEmojis} />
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
        <LiveInteractionOverlay currentHype={currentHype} floatingEmojis={floatingEmojis} />

        {/* Header Bar */}
        <View style={styles.swipingHeader}>
          <TouchableOpacity style={styles.roomTag} onPress={handleCopyCode} activeOpacity={0.7}>
            <Text style={styles.roomTagText}>ห้อง {room.room_code}</Text>
          </TouchableOpacity>
          <Text style={styles.deckCounter}>
            {currentMenuIndex + 1} จาก {deckMenus.length || 1}
          </Text>
          <TouchableOpacity style={styles.exitBtn} onPress={handleExitRoom} activeOpacity={0.7}>
            <Text style={styles.exitBtnText}>ออก</Text>
          </TouchableOpacity>
        </View>

        {/* Card Arena */}
        <View style={styles.cardArea}>
          {loading ? (
            <ActivityIndicator size="large" color="#FF6B35" />
          ) : currentMenu ? (
            <SwipeCard
              key={currentMenu.id}
              menu={currentMenu}
              onSwipe={handleSwipe}
              onOpenNutrition={(m) => setInspectMenu(m)}
            />
          ) : (
            <View style={styles.emptyDeck}>
              <Text style={styles.emptyDeckTitle}>ประมวลผลเมนูเรียบร้อย</Text>
            </View>
          )}
        </View>

        {/* Actions Bar */}
        <View style={styles.actionsBar}>
          <TouchableOpacity
            style={[styles.actionButton, styles.passButton]}
            onPress={() => handleSwipe('pass')}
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
            activeOpacity={0.8}
          >
            <Text style={styles.actionIconLike}>♡</Text>
            <Text style={styles.actionLabel}>ชอบ (+1)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.cravingButton]}
            onPress={() => handleSwipe('super_like')}
            activeOpacity={0.8}
          >
            <Text style={styles.actionIconCraving}>★</Text>
            <Text style={styles.actionLabelCraving}>อยากกิน (+2)</Text>
          </TouchableOpacity>
        </View>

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
                  <Text style={styles.memberName}>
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
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryActionButtonText}>เริ่มโหวตอาหาร</Text>
              )}
            </TouchableOpacity>
          ) : (
            <View style={styles.waitingBanner}>
              <ActivityIndicator size="small" color="#FF6B35" />
              <Text style={styles.waitingBannerText}>
                รอ {room.host_nickname} กดเริ่มโหวต...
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
        <Text style={styles.brandTitle}>KinRaiDee</Text>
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
          placeholderTextColor="#9CA3AF"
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
                      <Text style={[styles.dietaryChipText, isSelected && styles.dietaryChipTextSelected]}>
                        {isSelected ? '✓ ' : ''}{d.title} ({d.dish_count ?? 0} เมนู)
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
              <ActivityIndicator color="#FFFFFF" />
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
              placeholderTextColor="#9CA3AF"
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
                <ActivityIndicator color="#FFFFFF" />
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
    backgroundColor: '#FAFAF8',
  },
  scroll: {
    flex: 1,
    backgroundColor: '#FAFAF8',
  },
  container: {
    padding: 18,
    paddingBottom: 40,
    backgroundColor: 'transparent',
  },
  header: {
    alignItems: 'center',
    marginVertical: 14,
    backgroundColor: 'transparent',
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FF6B35',
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
    textAlign: 'center',
  },
  tabSelector: {
    flexDirection: 'row',
    backgroundColor: '#EEEEEF',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tabSegment: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 9,
  },
  tabSegmentActive: {
    backgroundColor: '#FFFFFF',
    elevation: 2,
  },
  tabSegmentText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  tabSegmentTextActive: {
    color: '#111827',
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E8E5E1',
    elevation: 1,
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
    color: '#111827',
  },
  cardDesc: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
    marginBottom: 12,
  },
  cardCountBadge: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FF6B35',
    backgroundColor: '#FFF2EB',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  subLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginTop: 14,
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#FAFAF8',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: '#111827',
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
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  avatarButtonSelected: {
    backgroundColor: '#FFF2EB',
    borderColor: '#FF6B35',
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
    backgroundColor: '#F4F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  dietaryChipSelected: {
    backgroundColor: '#FFF2EB',
    borderColor: '#FF6B35',
  },
  dietaryChipText: {
    fontSize: 13,
    color: '#4B5563',
    fontWeight: '500',
  },
  dietaryChipTextSelected: {
    color: '#FF6B35',
    fontWeight: '700',
  },
  primaryActionButton: {
    backgroundColor: '#FF6B35',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryActionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  soloActionButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  soloActionButtonText: {
    color: '#4B5563',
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
    backgroundColor: '#0D9488',
    paddingHorizontal: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  joinActionButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  guideCard: {
    backgroundColor: '#F3F4F6',
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
  },
  guideTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4B5563',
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
    color: '#9CA3AF',
    marginRight: 6,
  },
  guideText: {
    fontSize: 13,
    color: '#4B5563',
  },

  // HERO ROOM CARD IN LOBBY
  heroRoomCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#FFD4C2',
    elevation: 3,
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
    backgroundColor: '#FFF2EB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FF6B35',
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
    backgroundColor: '#10B981',
  },
  statusDotText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
  },
  heroPrompt: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
  },
  roomCodeBox: {
    marginVertical: 10,
    alignItems: 'center',
    backgroundColor: '#FAFAF8',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  roomCodeDisplay: {
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: 4,
    color: '#111827',
  },
  heroButtonRow: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'transparent',
    marginTop: 6,
  },
  copyCodeBtn: {
    flex: 1,
    backgroundColor: '#FF6B35',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  copyCodeBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  shareCodeBtn: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  shareCodeBtnText: {
    color: '#374151',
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
    borderBottomColor: '#F3F4F6',
    backgroundColor: 'transparent',
  },
  memberAvatarBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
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
    color: '#111827',
  },
  memberDietary: {
    fontSize: 12,
    color: '#6B7280',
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
    color: '#10B981',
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
    color: '#B91C1C',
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
    backgroundColor: '#FFF2EB',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFD4C2',
    gap: 10,
  },
  waitingBannerText: {
    fontSize: 14,
    color: '#FF6B35',
    fontWeight: '600',
  },
  leaveRoomButton: {
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  leaveRoomButtonText: {
    color: '#9CA3AF',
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
    backgroundColor: '#FFF2EB',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFD4C2',
  },
  roomTagText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FF6B35',
  },
  deckCounter: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  exitBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  exitBtnText: {
    fontSize: 13,
    color: '#4B5563',
    fontWeight: '600',
  },
  cardArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    minHeight: 480,
  },
  emptyDeck: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  emptyDeckTitle: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '600',
  },
  actionsBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 12,
    backgroundColor: 'transparent',
  },
  actionButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    elevation: 2,
  },
  passButton: {
    borderColor: '#FCA5A5',
  },
  infoButton: {
    borderColor: '#E5E7EB',
  },
  likeButton: {
    borderColor: '#99F6E4',
  },
  cravingButton: {
    borderColor: '#FFD4C2',
    backgroundColor: '#FFF2EB',
  },
  actionIconPass: {
    fontSize: 20,
    color: '#DC2626',
    fontWeight: '700',
  },
  actionIconInfo: {
    fontSize: 18,
    color: '#6B7280',
    fontWeight: '700',
  },
  actionIconLike: {
    fontSize: 22,
    color: '#0D9488',
    fontWeight: '700',
  },
  actionIconCraving: {
    fontSize: 22,
    color: '#FF6B35',
    fontWeight: '700',
  },
  actionLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 2,
  },
  actionLabelCraving: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FF6B35',
    marginTop: 2,
  },
  reactionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    backgroundColor: 'transparent',
    gap: 10,
  },
  reactionLabel: {
    fontSize: 12,
    color: '#9CA3AF',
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
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  reactionEmoji: {
    fontSize: 18,
  },
});
