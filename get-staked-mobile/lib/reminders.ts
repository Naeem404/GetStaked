import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const KEY = 'remind-at-6pm';
const CHANNEL = 'daily';
const HOUR = 18;
const DAYS_AHEAD = 14;

/** Loaded only when needed: the web preview has no notifications. */
const load = async () => (Platform.OS === 'web' ? null : import('expo-notifications'));

export const wantsReminder = async () => (await AsyncStorage.getItem(KEY)) === 'on';

/** Saves the choice. Returns false when the phone's own settings block notifications. */
export async function setReminder(on: boolean): Promise<boolean> {
  await AsyncStorage.setItem(KEY, on ? 'on' : 'off');
  const notifications = await load();
  if (!notifications) return true;
  if (on && !(await notifications.requestPermissionsAsync()).granted) return false;
  await planReminders(false);
  return true;
}

/** For logging out. The choice itself stays on the phone. */
export async function cancelReminders() {
  await (await load())?.cancelAllScheduledNotificationsAsync();
}

/**
 * Lines up one reminder a day. Call it again whenever today's square turns green, so
 * a day that is already done never gets one.
 */
export async function planReminders(todayDone: boolean) {
  const notifications = await load();
  if (!notifications) return;
  await notifications.cancelAllScheduledNotificationsAsync();
  if (!(await wantsReminder()) || !(await notifications.getPermissionsAsync()).granted) return;

  if (Platform.OS === 'android') {
    await notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Daily reminder',
      importance: notifications.AndroidImportance.DEFAULT,
    });
  }
  for (let day = todayDone ? 1 : 0; day < DAYS_AHEAD; day++) {
    const date = new Date();
    date.setDate(date.getDate() + day);
    date.setHours(HOUR, 0, 0, 0);
    if (date.getTime() <= Date.now()) continue;
    await notifications.scheduleNotificationAsync({
      content: { title: 'Today’s square is still dark.', body: 'Take your photo before midnight.' },
      trigger: { type: notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
    });
  }
}
