import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, Text, View } from 'react-native';
import * as E from '../../logic/engine';
import { useStore } from '../../store/store';
import { colors, fonts, ui } from '../../theme';
import { Critter, Mascot, MascotKind } from '../../ui/art';
import { tap } from '../../ui/kit';

/** The tab icons are the mascots themselves. The active one wakes up and bounces. */
function TabIcon({ kind, focused, label }: { kind: MascotKind | 'crew'; focused: boolean; label: string }) {
  return (
    <View
      style={{
        width: 74,
        height: 62,
        marginTop: 2,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1,
        borderRadius: 24,
        backgroundColor: focused ? (ui.name === 'pop' ? colors.flame2 : colors.flameSoft) : 'transparent',
        borderWidth: focused && ui.outline > 0 ? 2.5 : 0,
        borderColor: colors.ink,
      }}
    >
      {kind === 'crew' ? (
        <View style={{ opacity: focused ? 1 : 0.55, height: 36, justifyContent: 'center' }}>
          <Critter m={{ id: 'tab-crew', color: colors.mint }} size={34} />
        </View>
      ) : (
        <Mascot kind={kind} mood={focused ? 'excited' : 'happy'} size={36} bob={focused} dim={!focused} />
      )}
      <Text style={{ fontFamily: fonts.bold, fontSize: 11, color: focused ? colors.ink : colors.ink2 }}>{label}</Text>
    </View>
  );
}

export default function TabsLayout() {
  const { state } = useStore();
  const owed = E.myTab(state).iOwe.length;
  return (
    <Tabs
      screenListeners={{ tabPress: () => tap() }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.ink3,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: ui.outline > 0 ? colors.ink : colors.line,
          borderTopWidth: ui.outline > 0 ? 2.5 : 1,
          height: Platform.OS === 'ios' ? 98 : 80,
          paddingTop: 6,
        },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Streaks', tabBarIcon: ({ focused }) => <TabIcon kind="ember" label="Streaks" focused={focused} /> }} />
      <Tabs.Screen
        name="bets"
        options={{
          title: 'Bets',
          tabBarBadge: owed > 0 ? owed : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.rose, color: colors.white, fontFamily: fonts.bold, fontSize: 10, borderWidth: ui.outline > 0 ? 2 : 0, borderColor: colors.ink },
          tabBarIcon: ({ focused }) => <TabIcon kind="boba" label="Bets" focused={focused} />,
        }}
      />
      <Tabs.Screen name="drops" options={{ title: 'Drops', tabBarIcon: ({ focused }) => <TabIcon kind="snap" label="Drops" focused={focused} /> }} />
      <Tabs.Screen name="crew" options={{ title: 'Crew', tabBarIcon: ({ focused }) => <TabIcon kind="crew" label="Crew" focused={focused} /> }} />
    </Tabs>
  );
}
