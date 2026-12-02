import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import * as E from '../logic/engine';
import { useStore } from '../store/store';
import { colors, fonts, radius, ui } from '../theme';
import { Mascot } from '../ui/art';
import { Doodle } from '../ui/doodles';
import { Button, ModalBar, Pill, Screen, tap } from '../ui/kit';
import { Photo } from '../ui/Photo';
import { T } from '../ui/Text';
import { useConfetti } from '../ui/Confetti';
import { useToast } from '../ui/Toast';

export default function CheckIn() {
  const { goalId } = useLocalSearchParams<{ goalId: string }>();
  const { state, dispatch } = useStore();
  const toast = useToast();
  const confetti = useConfetti();
  const goal = state.goals.find((g) => g.id === goalId) ?? state.goals[0];
  const [uri, setUri] = useState<string | undefined>();
  const [note, setNote] = useState('');

  async function snap() {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return pick();
      const r = await ImagePicker.launchCameraAsync({ quality: 0.6 });
      if (!r.canceled) setUri(r.assets[0].uri);
    } catch {
      pick();
    }
  }

  async function pick() {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
      if (!r.canceled) setUri(r.assets[0].uri);
    } catch {
      toast('Could not open photos');
    }
  }

  function submit() {
    dispatch({ t: 'checkIn', goalId: goal.id, uri, note: note.trim() || undefined });
    tap('success');
    // Save the big celebration for the moment the whole crew is in, like Duolingo saves it for milestones.
    const waiting = E.participants(state, goal).filter((id) => !goal.done[id]);
    if (waiting.length === 1 && waiting[0] === state.me) {
      confetti();
      toast(`Everyone's in. The ${goal.title} streak is safe`);
    } else {
      toast(waiting.length > 1 ? `Checked in. ${waiting.length - 1} to go` : 'Checked in');
    }
    router.back();
  }

  return (
    <Screen modal bg={colors.bg} bottomPad={40}>
      <ModalBar title="Check in" onClose={() => router.back()} />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Doodle name={goal.icon} size={44} />
        <View style={{ flex: 1 }}>
          <T variant="h3">{goal.kind === 'personal' ? goal.tasks[state.me] ?? goal.title : goal.title}</T>
          <T variant="small" color={colors.ink2}>
            {goal.kind === 'personal' ? `${goal.title} · ` : ''}
            {E.streakLabel(goal)} · {E.participants(state, goal).filter((id) => goal.done[id]).length}/{E.participants(state, goal).length} in
          </T>
        </View>
      </View>

      <Pressable
        onPress={snap}
        style={{
          height: 300,
          borderRadius: radius.xl,
          overflow: 'hidden',
          backgroundColor: colors.white,
          borderWidth: uri ? ui.outline : 2.5,
          borderStyle: uri ? 'solid' : 'dashed',
          borderColor: uri ? colors.ink : colors.dash,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
        }}
      >
        {uri ? (
          <Photo uri={uri} style={{ width: '100%', height: '100%' }} />
        ) : (
          <>
            <Mascot kind="snap" mood="excited" size={112} bob />
            <T variant="h3">Snap your proof</T>
            <T variant="small" color={colors.ink3}>
              Friends can call it out if it looks off
            </T>
          </>
        )}
      </Pressable>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label={uri ? 'Retake' : 'Camera'} icon="camera-outline" variant="soft" onPress={snap} style={{ flex: 1 }} />
        <Button label="Library" icon="images-outline" variant="soft" onPress={pick} style={{ flex: 1 }} />
      </View>

      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Add a note (optional)"
        placeholderTextColor={colors.ink3}
        style={{
          backgroundColor: colors.white,
          borderRadius: radius.md,
          paddingHorizontal: 16,
          height: 52,
          fontFamily: fonts.medium,
          fontSize: 15,
          color: colors.ink,
          borderWidth: ui.outline || 1,
          borderColor: ui.outline ? colors.ink : colors.line,
        }}
      />

      <Button label={uri ? 'Check in with proof' : 'Check in (honor system)'} icon="checkmark-circle" size="lg" full onPress={submit} />
      {!uri ? <Pill label="Photo proof earns extra respect" icon="sparkles" bg={colors.violetSoft} fg={colors.violet} style={{ alignSelf: 'center' }} /> : null}
    </Screen>
  );
}
