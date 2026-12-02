import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import * as E from '../../logic/engine';
import { useNow, useStore } from '../../store/store';
import { colors, radius } from '../../theme';
import type { Drop } from '../../types';
import { Doodle } from '../../ui/doodles';
import { SealedArt } from '../../ui/SealedArt';
import { Avatar, Button, Card, Empty, Header, IconButton, Pill, Screen, Section, Surface } from '../../ui/kit';
import { Photo } from '../../ui/Photo';
import { T } from '../../ui/Text';

export default function Drops() {
  const { state } = useStore();
  const now = useNow(30000);
  const live = state.drops.filter((d) => !E.isRevealed(d, now));
  const done = state.drops.filter((d) => E.isRevealed(d, now));

  return (
    <Screen>
      <Header kicker="Sealed until the reveal" title="Drops" right={<IconButton icon="add" dark onPress={() => router.push('/new-drop')} />} />

      {live.length === 0 ? (
        <Card>
          <Empty mascot="snap" mood="sleepy" title="No drop running" body="Start one before your next trip or night out." />
          <Button label="Start a drop" icon="lock-closed" full onPress={() => router.push('/new-drop')} />
        </Card>
      ) : (
        live.map((d) => <LiveCard key={d.id} drop={d} now={now} />)
      )}

      <Section title="Revealed">
        {done.length === 0 ? (
          <Empty mascot="snap" mood="happy" title="Nothing revealed yet" body="Finished drops land here as collages." />
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16 }}>
            {done.map((d) => (
              <PastCard key={d.id} drop={d} />
            ))}
          </View>
        )}
      </Section>
    </Screen>
  );
}

function LiveCard({ drop, now }: { drop: Drop; now: number }) {
  const { state } = useStore();
  const people = new Set(drop.photos.map((p) => p.memberId));
  const remaining = drop.revealAt ? E.countdown(drop.revealAt - now) : null;
  return (
    <Surface onPress={() => router.push({ pathname: '/drop/[id]', params: { id: drop.id } })} corner={radius.lg} offset={5} style={{ padding: 0, overflow: 'hidden' }}>
      <SealedArt />
      <View style={{ padding: 16, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Doodle name={drop.icon} size={40} />
          <View style={{ flex: 1 }}>
            <T variant="h2">{drop.title}</T>
            <T variant="small" color={colors.ink2}>
              {drop.photos.length} photos from {people.size} of {state.members.length} friends
            </T>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pill label={remaining ? `Reveals in ${remaining}` : 'Manual reveal'} icon="time" bg={colors.lime} fg={colors.limeInk} />
          <View style={{ flexDirection: 'row', gap: 3 }}>
            {state.members.map((m) => (
              <View key={m.id} style={{ opacity: people.has(m.id) ? 1 : 0.35 }}>
                <Avatar m={m} size={28} />
              </View>
            ))}
          </View>
        </View>
      </View>
    </Surface>
  );
}

function PastCard({ drop }: { drop: Drop }) {
  const tiles = drop.photos.slice(0, 4);
  return (
    <View style={{ width: '47%' }}>
    <Surface onPress={() => router.push({ pathname: '/drop/[id]', params: { id: drop.id } })} corner={radius.md} offset={4} style={{ padding: 8, gap: 10 }}>
      <View style={{ aspectRatio: 1, borderRadius: radius.sm, overflow: 'hidden', gap: 2, backgroundColor: colors.soft }}>
        {[tiles.slice(0, 2), tiles.slice(2, 4)].map((row, i) => (
          <View key={i} style={{ flex: 1, flexDirection: 'row', gap: 2 }}>
            {row.map((p) => (
              <Photo key={p.id} uri={p.uri} style={{ flex: 1 }} />
            ))}
          </View>
        ))}
      </View>
      <View style={{ paddingHorizontal: 4, paddingBottom: 4, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Doodle name={drop.icon} size={24} />
          <T variant="h3" numberOfLines={1} style={{ flex: 1 }}>
            {drop.title}
          </T>
        </View>
        <T variant="caption" color={colors.ink3}>
          {drop.photos.length} photos
        </T>
      </View>
    </Surface>
    </View>
  );
}
