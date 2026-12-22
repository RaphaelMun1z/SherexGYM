import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export const silentNotificationChannel = 'gymapp-silent';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(silentNotificationChannel, {
      name: 'Avisos silenciosos do Sherex GYM',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [],
      enableVibrate: false,
      sound: null,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  const status = current.granted ? current.status : (await Notifications.requestPermissionsAsync()).status;
  return status === 'granted';
}

export async function scheduleRestEnd(seconds: number): Promise<string | null> {
  const permitted = await requestNotificationPermission();
  if (!permitted) return null;
  return Notifications.scheduleNotificationAsync({
    content: { title: 'Descanso finalizado', body: 'Hora de voltar ao treino.', sound: false },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(1, seconds),
      channelId: silentNotificationChannel,
    },
  });
}

export async function cancelScheduledNotification(id: string | null): Promise<void> {
  if (id) await Notifications.cancelScheduledNotificationAsync(id);
}

export async function cancelAllScheduledNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function schedulePeriodicReminder(
  identifier: string,
  title: string,
  body: string,
  seconds: number,
  enabled: boolean,
): Promise<boolean> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  if (scheduled.some((item) => item.identifier === identifier)) {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  }
  if (enabled) {
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: { title, body, sound: false },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
        repeats: true,
        channelId: silentNotificationChannel,
      },
    });
  }
  return true;
}
