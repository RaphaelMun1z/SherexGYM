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
