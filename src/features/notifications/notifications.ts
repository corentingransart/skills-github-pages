import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { morningPlan, RECAP, recapContent } from './plan';

/** Notifications locales seulement (pas de serveur) : disponibles sur iPhone, pas sur le web. */
export const notificationsSupported = Platform.OS !== 'web';

export type NotificationPrefs = { weeklyRecap: boolean; morning: boolean };
const KEY = 'fokaly.notifications';
const DEFAULT: NotificationPrefs = { weeklyRecap: false, morning: false };

if (notificationsSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

async function readPrefs(): Promise<NotificationPrefs> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...DEFAULT, ...(JSON.parse(raw) as Partial<NotificationPrefs>) } : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  return asked.granted;
}

export type MorningContext = { timeZone: string; focusTitle: string | null; priorities: number };

/** Annule puis reprogramme tout, selon les préférences et les données du moment. */
export async function reschedule(prefs: NotificationPrefs, ctx: MorningContext): Promise<void> {
  if (!notificationsSupported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (prefs.weeklyRecap) {
    const c = recapContent();
    await Notifications.scheduleNotificationAsync({
      content: { title: c.title, body: c.body, data: { url: c.url } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: RECAP.weekday, hour: RECAP.hour, minute: RECAP.minute },
    });
  }
  if (prefs.morning) {
    for (const n of morningPlan(new Date(), ctx.timeZone, ctx.focusTitle, ctx.priorities)) {
      await Notifications.scheduleNotificationAsync({
        content: { title: n.title, body: n.body, data: { url: n.url } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.date },
      });
    }
  }
}

/** Préférences + bascule (demande l'autorisation iOS à la première activation). */
export function useNotificationPrefs(ctx: MorningContext) {
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    void readPrefs().then(setPrefs);
  }, []);

  const toggle = useCallback(
    async (key: keyof NotificationPrefs) => {
      if (!notificationsSupported) return;
      const next = { ...prefs, [key]: !prefs[key] };
      if (next[key] && !(await ensurePermission())) {
        setDenied(true);
        return;
      }
      setDenied(false);
      setPrefs(next);
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
      await reschedule(next, ctx);
    },
    [prefs, ctx],
  );

  return { prefs, toggle, denied };
}

/**
 * À monter une fois (racine de l'app) : reprogramme les rappels quand les priorités changent,
 * et ouvre le bon écran quand on touche une notification.
 */
export function useNotificationsRuntime(ctx: MorningContext, enabled: boolean) {
  const key = `${ctx.focusTitle ?? ''}|${ctx.priorities}|${ctx.timeZone}`;
  useEffect(() => {
    if (!notificationsSupported || !enabled) return;
    void readPrefs().then((p) => (p.morning || p.weeklyRecap ? reschedule(p, ctx) : undefined)).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);

  useEffect(() => {
    if (!notificationsSupported) return;
    const open = (n: Notifications.Notification) => {
      const url = n.request.content.data?.url;
      if (typeof url === 'string') router.push(url as never);
    };
    // Ouverture à froid depuis une notification : on la traite une seule fois (Expo la garde sinon).
    const last = Notifications.getLastNotificationResponse();
    if (last) {
      open(last.notification);
      Notifications.clearLastNotificationResponse();
    }
    const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification));
    return () => sub.remove();
  }, []);
}
