export const silentNotificationChannel = 'sherex-gym-web';

const activeTimers = new Map<string, number>();
let nextTimerId = 0;

export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  const permission = Notification.permission === 'default'
    ? await Notification.requestPermission()
    : Notification.permission;
  return permission === 'granted';
}

async function showNotification(title: string, body: string): Promise<void> {
  const options: NotificationOptions = { body, silent: true };
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    const registration = await navigator.serviceWorker.ready;
    await registration.showNotification(title, options);
    return;
  }
  const notification = new Notification(title, options);
  window.setTimeout(() => notification.close(), 10_000);
}

export async function scheduleRestEnd(seconds: number): Promise<string | null> {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return null;
  const id = `rest-${++nextTimerId}`;
  const timer = window.setTimeout(() => {
    activeTimers.delete(id);
    void showNotification('Descanso finalizado', 'Hora de voltar ao treino.').catch((error: unknown) => {
      console.warn('Não foi possível exibir o aviso do descanso.', error);
    });
  }, Math.max(1, seconds) * 1000);
  activeTimers.set(id, timer);
  return id;
}

export async function cancelScheduledNotification(id: string | null): Promise<void> {
  if (!id) return;
  const timer = activeTimers.get(id);
  if (timer !== undefined) window.clearTimeout(timer);
  activeTimers.delete(id);
}

export async function cancelAllScheduledNotifications(): Promise<void> {
  for (const timer of activeTimers.values()) window.clearTimeout(timer);
  activeTimers.clear();
}

export async function schedulePeriodicReminder(
  _identifier: string,
  _title: string,
  _body: string,
  _seconds: number,
  _enabled: boolean,
): Promise<boolean> {
  return false;
}
