import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getFirebaseFirestore } from '../../../firebase/firebaseFirestore';
import {
  defaultNotificationSettings,
  type NotificationSettings,
  type NotificationSettingsFormValues,
} from '../types/notificationTypes';

const collectionName = 'notification_settings';

export async function fetchNotificationSettings(uid: string): Promise<NotificationSettingsFormValues> {
  const firestore = getFirebaseFirestore();
  const snapshot = await getDoc(doc(firestore, collectionName, uid));

  if (!snapshot.exists()) {
    return defaultNotificationSettings;
  }

  const data = snapshot.data() as Partial<NotificationSettings>;

  return {
    enabled: data.enabled ?? defaultNotificationSettings.enabled,
    hour: data.hour ?? defaultNotificationSettings.hour,
    minute: data.minute ?? defaultNotificationSettings.minute,
    intervalMinutes: data.intervalMinutes ?? defaultNotificationSettings.intervalMinutes,
    maxRetryCount: data.maxRetryCount ?? defaultNotificationSettings.maxRetryCount,
    message: data.message ?? defaultNotificationSettings.message,
  };
}

export async function fetchNotificationSettingsWithToken(uid: string): Promise<NotificationSettings> {
  const firestore = getFirebaseFirestore();
  const snapshot = await getDoc(doc(firestore, collectionName, uid));

  if (!snapshot.exists()) {
    return {
      ...defaultNotificationSettings,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Tokyo',
      fcmToken: '',
    };
  }

  const data = snapshot.data() as Partial<NotificationSettings>;

  return {
    enabled: data.enabled ?? defaultNotificationSettings.enabled,
    hour: data.hour ?? defaultNotificationSettings.hour,
    minute: data.minute ?? defaultNotificationSettings.minute,
    intervalMinutes: data.intervalMinutes ?? defaultNotificationSettings.intervalMinutes,
    maxRetryCount: data.maxRetryCount ?? defaultNotificationSettings.maxRetryCount,
    message: data.message ?? defaultNotificationSettings.message,
    timezone: data.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'Asia/Tokyo',
    fcmToken: data.fcmToken ?? '',
  };
}

export async function saveNotificationSettings(
  uid: string,
  values: NotificationSettingsFormValues,
) {
  const firestore = getFirebaseFirestore();
  const settingsRef = doc(firestore, collectionName, uid);
  const snapshot = await getDoc(settingsRef);
  const now = serverTimestamp();

  await setDoc(
    settingsRef,
    {
      ...values,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Tokyo',
      ...(snapshot.exists() ? {} : { createdAt: now, fcmToken: '' }),
      updatedAt: now,
    },
    { merge: true },
  );
}

export async function saveFcmToken(uid: string, fcmToken: string) {
  const firestore = getFirebaseFirestore();
  const settingsRef = doc(firestore, collectionName, uid);
  const snapshot = await getDoc(settingsRef);
  const now = serverTimestamp();

  await setDoc(
    settingsRef,
    {
      ...(snapshot.exists() ? {} : { createdAt: now, ...defaultNotificationSettings }),
      fcmToken,
      updatedAt: now,
    },
    { merge: true },
  );
}
