import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const KEY = 'tally:reminder';
const HOUR = 20;
const MINUTE = 30;

/** Local notifications only: no server push needed, and they work in Expo Go. Not available on web. */
export const remindersSupported = Platform.OS === 'ios' || Platform.OS === 'android';

async function mod() {
  return import('expo-notifications');
}

export async function remindersOn(): Promise<boolean> {
  if (!remindersSupported) return false;
  return (await AsyncStorage.getItem(KEY)) === 'on';
}

/** Turns the 8:30pm "check in before midnight" nudge on or off. Returns the state that actually took effect. */
export async function setReminders(on: boolean): Promise<boolean> {
  if (!remindersSupported) return false;
  const N = await mod();
  await N.cancelAllScheduledNotificationsAsync();
  if (!on) {
    await AsyncStorage.setItem(KEY, 'off');
    return false;
  }
  const perm = await N.requestPermissionsAsync();
  if (!perm.granted) {
    await AsyncStorage.setItem(KEY, 'off');
    return false;
  }
  N.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
  await N.scheduleNotificationAsync({
    content: { title: 'Your streak closes at midnight', body: 'Take 10 seconds and check in before the day ends.' },
    trigger: { type: N.SchedulableTriggerInputTypes.DAILY, hour: HOUR, minute: MINUTE },
  });
  await AsyncStorage.setItem(KEY, 'on');
  return true;
}
