import React, { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { anonymousEnabled, liveConfigured } from '../backend/client';
import { useStore } from '../store/store';
import { colors, fonts, radius, ui } from '../theme';
import { Mascot } from './art';
import { Doodle, type IconName } from './doodles';
import { Button, Pill, Screen, Section, Segmented, tap } from './kit';
import { T } from './Text';

const field = {
  backgroundColor: colors.white,
  borderRadius: radius.md,
  paddingHorizontal: 16,
  height: 54,
  fontFamily: fonts.semibold,
  fontSize: 16,
  color: colors.ink,
  borderWidth: ui.outline || 1,
  borderColor: ui.outline ? colors.ink : colors.line,
  outlineStyle: 'none',
} as object;

const CREW_ICONS: IconName[] = ['house', 'star', 'pizza', 'mountain', 'game', 'disco'];

function Notice({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <View style={{ backgroundColor: colors.roseSoft, borderRadius: radius.md, padding: 12 }}>
      <T variant="small" color={colors.rose} weight="semibold">
        {text}
      </T>
    </View>
  );
}

function useAttempt() {
  const [err, setErr] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  async function run(fn: () => Promise<void>) {
    setErr(null);
    setWorking(true);
    try {
      await fn();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setWorking(false);
    }
  }
  return { err, setErr, working, run };
}

/* --------------------------------- welcome -------------------------------- */

function Welcome() {
  const { auth } = useStore();
  const a = useAttempt();
  return (
    <Screen bottomPad={40}>
      <View style={{ alignItems: 'center', gap: 6, paddingTop: 24 }}>
        <Mascot kind="ember" mood="excited" size={128} bob />
        <T variant="display" align="center">
          Tally
        </T>
        <T variant="body" color={colors.ink2} align="center">
          Streaks, pledges, and photos you only see together. IOUs are treats, never cash.
        </T>
      </View>

      <View style={{ gap: 12, paddingTop: 12 }}>
        <Button label="Try the demo crew" icon="play" size="lg" full onPress={() => auth.useDemo()} />
        {liveConfigured ? (
          <Button label="Start with my real friends" icon="people" size="lg" variant="soft" full disabled={a.working} onPress={() => a.run(() => auth.startLive())} />
        ) : null}
        <Notice text={a.err} />
        <T variant="caption" color={colors.ink3} align="center">
          {liveConfigured ? 'The demo lives on this phone. A real crew syncs through the cloud.' : 'Cloud sync is not set up in this build, so only the demo is available.'}
        </T>
      </View>
    </Screen>
  );
}

/* ----------------------------------- auth ---------------------------------- */

function Auth() {
  const { auth } = useStore();
  const [kind, setKind] = useState<'in' | 'up'>('up');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [guest, setGuest] = useState(false);
  const [sent, setSent] = useState(false);
  const a = useAttempt();
  const valid = /.+@.+\..+/.test(email) && password.length >= 6;

  useEffect(() => {
    anonymousEnabled().then(setGuest);
  }, []);

  if (sent) {
    return (
      <Screen bottomPad={40}>
        <View style={{ alignItems: 'center', gap: 10, paddingTop: 30 }}>
          <Mascot kind="boba" mood="happy" size={110} bob />
          <T variant="title" align="center">
            Check your email
          </T>
          <T variant="body" color={colors.ink2} align="center">
            We sent a confirmation link to {email.trim()}. Tap it, then come back and sign in.
          </T>
        </View>
        <Button
          label="I confirmed it, sign in"
          icon="log-in"
          size="lg"
          full
          onPress={() => {
            setSent(false);
            setKind('in');
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen bottomPad={40}>
      <View style={{ alignItems: 'center', gap: 4, paddingTop: 12 }}>
        <Mascot kind="snap" mood="happy" size={96} />
        <T variant="title" align="center">
          {kind === 'up' ? 'Make your account' : 'Welcome back'}
        </T>
      </View>

      <Segmented
        value={kind}
        onChange={(k) => {
          a.setErr(null);
          setKind(k);
        }}
        options={[
          { key: 'up', label: 'New here' },
          { key: 'in', label: 'I have one' },
        ]}
      />

      <View style={{ gap: 10 }}>
        <TextInput value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={colors.ink3} autoCapitalize="none" keyboardType="email-address" autoComplete="email" style={field} />
        <TextInput value={password} onChangeText={setPassword} placeholder="Password (6+ characters)" placeholderTextColor={colors.ink3} secureTextEntry autoCapitalize="none" style={field} />
      </View>

      <Notice text={a.err} />

      <Button
        label={kind === 'up' ? 'Create account' : 'Sign in'}
        icon="arrow-forward"
        size="lg"
        full
        disabled={!valid || a.working}
        onPress={() =>
          a.run(async () => {
            if (kind === 'up') {
              const r = await auth.signUp(email, password);
              if (r === 'confirm') setSent(true);
            } else await auth.signIn(email, password);
          })
        }
      />
      {guest ? <Button label="Just look around as a guest" icon="eye" variant="soft" full disabled={a.working} onPress={() => a.run(() => auth.guest())} /> : null}
      <Button label="Back" icon="chevron-back" variant="ghost" full onPress={() => auth.backToWelcome()} />
    </Screen>
  );
}

/* ----------------------------------- crew ---------------------------------- */

function CrewStep() {
  const { auth } = useStore();
  const [me, setMe] = useState('');
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<IconName>('house');
  const [code, setCode] = useState('');
  const [demoClock, setDemoClock] = useState(false);
  const a = useAttempt();
  const valid = me.trim().length >= 2 && (mode === 'create' ? name.trim().length >= 2 : code.trim().length >= 4);

  return (
    <Screen bottomPad={40}>
      <View style={{ alignItems: 'center', gap: 4, paddingTop: 8 }}>
        <Mascot kind="ember" mood="happy" size={96} />
        <T variant="title" align="center">
          Find your crew
        </T>
      </View>

      <Section title="What should friends call you?">
        <TextInput value={me} onChangeText={setMe} placeholder="Your name" placeholderTextColor={colors.ink3} maxLength={20} style={field} />
      </Section>

      <Segmented
        value={mode}
        onChange={(k) => {
          a.setErr(null);
          setMode(k);
        }}
        options={[
          { key: 'create', label: 'Start a crew' },
          { key: 'join', label: 'Join with a code' },
        ]}
      />

      {mode === 'create' ? (
        <>
          <Section title="Name your crew">
            <TextInput value={name} onChangeText={setName} placeholder="Dorm 4B" placeholderTextColor={colors.ink3} maxLength={28} style={field} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {CREW_ICONS.map((i) => (
                <Pressable
                  key={i}
                  onPress={() => {
                    tap();
                    setIcon(i);
                  }}
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 27,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: i === icon ? colors.lime : colors.white,
                    borderWidth: ui.outline || 1,
                    borderColor: ui.outline ? colors.ink : i === icon ? colors.lime : colors.line,
                  }}
                >
                  <Doodle name={i} size={34} />
                </Pressable>
              ))}
            </View>
          </Section>
          <Pressable
            onPress={() => {
              tap();
              setDemoClock((v) => !v);
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
          >
            <Pill label={demoClock ? 'Demo clock on' : 'Demo clock off'} icon={demoClock ? 'checkmark-circle' : 'ellipse-outline'} bg={demoClock ? colors.lime : colors.soft} fg={demoClock ? colors.limeInk : colors.ink2} />
            <T variant="caption" color={colors.ink3} style={{ flex: 1 }}>
              Lets you skip days to see streaks settle. Leave it off for real use.
            </T>
          </Pressable>
        </>
      ) : (
        <Section title="Invite code">
          <TextInput value={code} onChangeText={(t) => setCode(t.toUpperCase())} placeholder="ABC123" placeholderTextColor={colors.ink3} autoCapitalize="characters" maxLength={10} style={field} />
        </Section>
      )}

      <Notice text={a.err} />

      <Button
        label={mode === 'create' ? 'Start the crew' : 'Join the crew'}
        icon="arrow-forward"
        size="lg"
        full
        disabled={!valid || a.working}
        onPress={() => a.run(() => (mode === 'create' ? auth.createCrew(name, me, icon, demoClock) : auth.joinCrew(code, me)))}
      />
      <Button label="Sign out" icon="log-out-outline" variant="ghost" full onPress={() => auth.signOut()} />
    </Screen>
  );
}

export function Onboarding() {
  const { phase } = useStore();
  if (phase === 'auth') return <Auth />;
  if (phase === 'crew') return <CrewStep />;
  return <Welcome />;
}
