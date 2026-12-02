import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as E from '../../logic/engine';
import { useNow, useStore } from '../../store/store';
import { MAX_W, colors, radius, ui } from '../../theme';
import type { Drop, Photo as PhotoT } from '../../types';
import { Doodle } from '../../ui/doodles';
import { Mascot } from '../../ui/art';
import { Avatar, Button, Card, IconButton, Pill, Section, Surface, tap } from '../../ui/kit';
import { Photo } from '../../ui/Photo';
import { PaperBg } from '../../ui/art';
import { SealedArt } from '../../ui/SealedArt';
import { T } from '../../ui/Text';
import { useToast } from '../../ui/Toast';

export default function DropScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useStore();
  const now = useNow(1000);
  const insets = useSafeAreaInsets();
  const drop = state.drops.find((d) => d.id === id);

  useEffect(() => {
    if (drop && drop.status === 'live' && drop.revealAt !== null && now >= drop.revealAt) dispatch({ t: 'reveal', dropId: drop.id });
  }, [drop, now, dispatch]);

  if (!drop) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <T variant="h3">Drop not found</T>
        <Button label="Back" variant="soft" onPress={() => router.back()} style={{ marginTop: 12 }} />
      </View>
    );
  }

  const revealed = E.isRevealed(drop, now);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center' }}>
      <PaperBg />
      <View style={{ width: '100%', maxWidth: MAX_W, flex: 1 }}>
        <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 20, paddingBottom: 6, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton icon="chevron-back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}>
            <T variant="label" color={colors.ink3}>
              {revealed ? 'Revealed' : 'Sealed'}
            </T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Doodle name={drop.icon} size={28} />
              <T variant="h2" numberOfLines={1} style={{ flex: 1 }}>
                {drop.title}
              </T>
            </View>
          </View>
        </View>
        {revealed ? <Revealed drop={drop} /> : <Locked drop={drop} now={now} />}
      </View>
    </View>
  );
}

/* --------------------------------- locked -------------------------------- */

function Locked({ drop, now }: { drop: Drop; now: number }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const counts = state.members.map((m) => ({ m, n: drop.photos.filter((p) => p.memberId === m.id).length }));
  const max = Math.max(1, ...counts.map((c) => c.n));
  const mine = counts.find((c) => c.m.id === state.me)?.n ?? 0;
  const silent = counts.filter((c) => c.n === 0).map((c) => c.m.name);

  async function add(source: 'camera' | 'library') {
    try {
      let res: ImagePicker.ImagePickerResult;
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          toast('Camera access is off');
          return;
        }
        res = await ImagePicker.launchCameraAsync({ quality: 0.6 });
      } else {
        res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, quality: 0.6 });
      }
      if (res.canceled) return;
      const items = res.assets.map((a) => ({ uri: a.uri, ratio: Math.min(1.6, Math.max(0.6, (a.width || 3) / (a.height || 4))) }));
      dispatch({ t: 'addPhotos', dropId: drop.id, items });
      tap('success');
      toast(`${items.length} photo${items.length === 1 ? '' : 's'} sealed in`);
    } catch {
      toast('Could not add photos here');
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40, gap: 18 }} showsVerticalScrollIndicator={false}>
      <Surface corner={radius.lg} offset={5} style={{ padding: 0, overflow: 'hidden' }}>
        <SealedArt height={196} />
        <View style={{ padding: 18, gap: 4 }}>
          <T variant="label" color={colors.ink3}>
            {drop.revealAt ? 'Reveals in' : 'Reveal'}
          </T>
          <T variant="title">{drop.revealAt ? E.countdown(drop.revealAt - now) : 'When the host says so'}</T>
          <T variant="small" color={colors.ink2}>
            {drop.photos.length} photos sealed. Nobody can peek, not even you. {drop.revealLabel !== 'Manual reveal' ? drop.revealLabel : ''}
          </T>
        </View>
      </Surface>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label="Take photo" icon="camera" size="lg" variant="ink" style={{ flex: 1 }} onPress={() => add('camera')} />
        <Button label="Library" icon="images" size="lg" variant="soft" style={{ flex: 1 }} onPress={() => add('library')} />
      </View>
      <T variant="small" color={colors.ink2} align="center">
        You've added {mine} photo{mine === 1 ? '' : 's'}.
      </T>

      <Section title="Who's contributing">
        <Card style={{ gap: 12 }}>
          {counts.map(({ m, n }) => (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar m={m} size={32} />
              <T variant="small" weight="bold" style={{ width: 52 }}>
                {m.id === state.me ? 'You' : m.name}
              </T>
              <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.soft, overflow: 'hidden', borderWidth: ui.outline > 0 ? 2 : 0, borderColor: colors.ink }}>
                <View style={{ width: `${(n / max) * 100}%`, height: '100%', backgroundColor: n === 0 ? 'transparent' : colors.flame, borderRadius: 4 }} />
              </View>
              <T variant="small" weight="bold" color={colors.ink2} style={{ width: 22, textAlign: 'right' }}>
                {n}
              </T>
            </View>
          ))}
        </Card>
        {silent.length > 0 ? (
          <T variant="caption" color={colors.ink3}>
            {silent.join(' and ')} {silent.length === 1 ? "hasn't" : "haven't"} added anything yet.
          </T>
        ) : null}
      </Section>

      <Button
        label="Reveal now"
        icon="sparkles"
        variant="ghost"
        full
        onPress={() => {
          dispatch({ t: 'reveal', dropId: drop.id });
          tap('success');
        }}
      />
    </ScrollView>
  );
}

/* -------------------------------- revealed ------------------------------- */

function Pop({ index, children, style }: { index: number; children: React.ReactNode; style?: object }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 420, delay: Math.min(index, 14) * 80, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
  }, [v, index]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }]}>{children}</Animated.View>
  );
}

function Revealed({ drop }: { drop: Drop }) {
  const { state, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState<PhotoT | null>(null);
  const gate = !state.seenReveal[drop.id];

  const W = Math.min(width, MAX_W) - 40;
  const gap = 10;
  const colW = (W - gap) / 2;

  const sorted = [...drop.photos].sort((a, b) => b.hearts.length - a.hearts.length || a.at - b.at);
  const hero = sorted[0];
  const rest = drop.photos.filter((p) => p.id !== hero?.id);
  const cols: PhotoT[][] = [[], []];
  const heights = [0, 0];
  for (const p of rest) {
    const i = heights[0] <= heights[1] ? 0 : 1;
    cols[i].push(p);
    heights[i] += colW / p.ratio + gap;
  }
  const people = new Set(drop.photos.map((p) => p.memberId)).size;
  const live = open ? drop.photos.find((p) => p.id === open.id) ?? open : null;

  if (gate) {
    return (
      <View style={{ flex: 1, padding: 20, paddingBottom: insets.bottom + 30, justifyContent: 'center' }}>
        <Surface corner={radius.xl} offset={5} style={{ alignItems: 'center', gap: 12, paddingVertical: 34 }}>
          <Mascot kind="snap" mood="excited" size={128} />
          <Doodle name={drop.icon} size={44} />
          <T variant="title" align="center">
            {drop.title}
          </T>
          <T variant="body" color={colors.ink2} align="center">
            {drop.photos.length} photos from {people} friends are about to land.
          </T>
          <Button
            label="Open the drop"
            icon="sparkles"
            size="lg"
            variant="lime"
            onPress={() => {
              tap('success');
              dispatch({ t: 'seen', dropId: drop.id });
            }}
            style={{ marginTop: 10 }}
          />
        </Surface>
      </View>
    );
  }

  return (
    <>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40, gap: 12 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Pill label={`${drop.photos.length} photos`} icon="images" />
          <Pill label={`${people} friends`} icon="people" />
          <Pill label={`${drop.photos.reduce((a, p) => a + p.hearts.length, 0)} hearts`} icon="heart" bg={colors.roseSoft} fg={colors.rose} />
        </View>

        {hero ? (
          <Pop index={0}>
            <Pressable onPress={() => setOpen(hero)} style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: ui.outline, borderColor: colors.ink }}>
              <Photo uri={hero.uri} style={{ width: W, height: W * 0.78 }} />
              <Tag p={hero} crown />
            </Pressable>
          </Pop>
        ) : null}

        <View style={{ flexDirection: 'row', gap }}>
          {cols.map((col, ci) => (
            <View key={ci} style={{ width: colW, gap }}>
              {col.map((p, i) => (
                <Pop key={p.id} index={i * 2 + ci + 1}>
                  <Pressable onPress={() => setOpen(p)} style={{ borderRadius: radius.md, overflow: 'hidden', borderWidth: ui.outline, borderColor: colors.ink }}>
                    <Photo uri={p.uri} style={{ width: colW, height: colW / p.ratio }} />
                    <Tag p={p} />
                  </Pressable>
                </Pop>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>

      <Modal visible={!!live} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        {live ? (
          <View style={{ flex: 1, backgroundColor: 'rgba(10,10,14,0.96)', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <Pressable style={{ position: 'absolute', top: insets.top + 12, right: 18, zIndex: 5 }} onPress={() => setOpen(null)} hitSlop={12}>
              <Ionicons name="close-circle" size={34} color="rgba(255,255,255,0.85)" />
            </Pressable>
            <View style={{ width: Math.min(width - 32, 480), aspectRatio: live.ratio, maxHeight: '72%' }}>
              <Image source={{ uri: live.uri }} style={{ width: '100%', height: '100%', borderRadius: radius.lg }} contentFit="cover" />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20 }}>
              <Avatar m={E.member(state, live.memberId)!} size={36} />
              <T variant="h3" color={colors.white}>
                {E.firstName(state, live.memberId)}
              </T>
              <Pressable
                onPress={() => {
                  tap('medium');
                  dispatch({ t: 'heart', dropId: drop.id, photoId: live.id });
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 16, height: 44, borderRadius: 22 }}
              >
                <Ionicons name={live.hearts.includes(state.me) ? 'heart' : 'heart-outline'} size={22} color={live.hearts.includes(state.me) ? '#FF5A7A' : colors.white} />
                <T variant="h3" color={colors.white}>
                  {live.hearts.length}
                </T>
              </Pressable>
            </View>
          </View>
        ) : null}
      </Modal>
    </>
  );
}

function Tag({ p, crown }: { p: PhotoT; crown?: boolean }) {
  const { state } = useStore();
  const m = E.member(state, p.memberId);
  return (
    <View style={{ position: 'absolute', left: 8, bottom: 8, right: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      {m ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.45)', paddingRight: 10, borderRadius: 16 }}>
          <Avatar m={m} size={24} />
          <T variant="caption" color={colors.white} weight="bold">
            {m.id === state.me ? 'You' : m.name}
          </T>
        </View>
      ) : null}
      {p.hearts.length > 0 || crown ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 8, height: 24, borderRadius: 12 }}>
          {crown ? <Ionicons name="trophy" size={11} color={colors.lime} /> : null}
          <Ionicons name="heart" size={11} color="#FF7A94" />
          <T variant="caption" color={colors.white} weight="bold">
            {p.hearts.length}
          </T>
        </View>
      ) : null}
    </View>
  );
}
