import { FieldValue, Timestamp, type DocumentData } from 'firebase-admin/firestore';
import { firestore } from '../shared/firebaseAdmin';
import {
  addMinutes,
  buildScheduledAt,
  clampInteger,
  formatDateKey,
  formatRunDate,
  formatYearMonth,
} from '../shared/time';
import { sendPushNotification } from './sendPushNotification';

type NotificationSettings = {
  uid: string;
  enabled: boolean;
  hour: number;
  minute: number;
  intervalMinutes: number;
  maxRetryCount: number;
  message: string;
  timezone: string;
  fcmToken: string;
};

type NotificationRun = {
  active: boolean;
  runDate: string;
  nextNotifyAt: Date | null;
  retryCount: number;
};

type NotificationAction =
  | 'sent'
  | 'skipped_missing_token'
  | 'skipped_not_due'
  | 'skipped_already_processed'
  | 'skipped_retry_waiting'
  | 'missed';

type ProcessResult = {
  checked: number;
  sent: number;
  skipped: number;
  missed: number;
  errors: number;
};

export async function processScheduledNotifications(now = new Date()): Promise<ProcessResult> {
  const settingsSnapshot = await firestore
    .collection('notification_settings')
    .where('enabled', '==', true)
    .get();

  const result: ProcessResult = {
    checked: settingsSnapshot.size,
    sent: 0,
    skipped: 0,
    missed: 0,
    errors: 0,
  };

  for (const settingsDoc of settingsSnapshot.docs) {
    try {
      const settings = toNotificationSettings(settingsDoc.id, settingsDoc.data());
      const action = await processUserNotification(settings, now);

      if (action === 'sent') {
        result.sent += 1;
      } else if (action === 'missed') {
        result.missed += 1;
      } else {
        result.skipped += 1;
      }
    } catch (error) {
      result.errors += 1;
      console.error('scheduled notification failed', settingsDoc.id, error);
    }
  }

  return result;
}

async function processUserNotification(
  settings: NotificationSettings,
  now: Date,
): Promise<NotificationAction> {
  if (!settings.fcmToken) {
    logSkipped(settings.uid, 'missing_token', now);
    return 'skipped_missing_token';
  }

  const todayRunDate = formatRunDate(now);
  const runRef = firestore.collection('notification_runs').doc(settings.uid);
  const runSnapshot = await runRef.get();
  const run = runSnapshot.exists ? toNotificationRun(runSnapshot.data()) : null;

  if (run?.active && run.runDate === todayRunDate) {
    return processRetryNotification(settings, run, now);
  }

  const scheduledAt = buildScheduledAt(now, settings.hour, settings.minute);
  if (now < scheduledAt) {
    logSkipped(settings.uid, 'not_due', now, scheduledAt);
    return 'skipped_not_due';
  }

  if (run?.runDate === todayRunDate) {
    logSkipped(settings.uid, 'already_processed', now, scheduledAt);
    return 'skipped_already_processed';
  }

  return processInitialNotification(settings, now, scheduledAt);
}

async function processInitialNotification(
  settings: NotificationSettings,
  now: Date,
  scheduledAt: Date,
): Promise<'sent' | 'skipped_missing_token'> {
  const pushResult = await sendPushNotification({
    token: settings.fcmToken,
    title: 'リピベル',
    body: settings.message || 'ピルを飲む時間です',
  });

  if (!pushResult.ok) {
    logSkipped(settings.uid, pushResult.reason, now, scheduledAt);
    return 'skipped_missing_token';
  }

  const batch = firestore.batch();
  const nowTimestamp = Timestamp.fromDate(now);
  const dateKey = formatDateKey(now);

  batch.set(
    firestore.collection('notification_runs').doc(settings.uid),
    {
      active: true,
      runDate: formatRunDate(now),
      startedAt: nowTimestamp,
      lastNotifiedAt: nowTimestamp,
      nextNotifyAt: Timestamp.fromDate(addMinutes(now, settings.intervalMinutes)),
      retryCount: 0,
      stoppedAt: FieldValue.delete(),
      stopReason: FieldValue.delete(),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  batch.set(
    firestore.collection('dose_records').doc(`${settings.uid}_${dateKey}`),
    {
      uid: settings.uid,
      dateKey,
      yearMonth: formatYearMonth(now),
      scheduledAt: Timestamp.fromDate(scheduledAt),
      status: 'notifying',
      stamp: '⏰',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  await batch.commit();
  return 'sent';
}

async function processRetryNotification(
  settings: NotificationSettings,
  run: NotificationRun,
  now: Date,
): Promise<'sent' | 'skipped_retry_waiting' | 'skipped_missing_token' | 'missed'> {
  if (!run.nextNotifyAt || now < run.nextNotifyAt) {
    logSkipped(settings.uid, 'retry_waiting', now, run.nextNotifyAt ?? undefined);
    return 'skipped_retry_waiting';
  }

  if (run.retryCount >= settings.maxRetryCount) {
    await markMissed(settings.uid, now);
    return 'missed';
  }

  const pushResult = await sendPushNotification({
    token: settings.fcmToken,
    title: 'リピベル',
    body: 'まだ飲んだ記録がありません',
  });

  if (!pushResult.ok) {
    logSkipped(settings.uid, pushResult.reason, now, run.nextNotifyAt);
    return 'skipped_missing_token';
  }

  await firestore.collection('notification_runs').doc(settings.uid).set(
    {
      lastNotifiedAt: Timestamp.fromDate(now),
      nextNotifyAt: Timestamp.fromDate(addMinutes(now, settings.intervalMinutes)),
      retryCount: run.retryCount + 1,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  return 'sent';
}

function logSkipped(uid: string, reason: string, now: Date, targetAt?: Date) {
  console.info('scheduled notification skipped', {
    uid: maskUid(uid),
    reason,
    now: now.toISOString(),
    targetAt: targetAt?.toISOString() ?? null,
    runDate: formatRunDate(now),
  });
}

function maskUid(uid: string) {
  if (uid.length <= 8) {
    return '***';
  }

  return `${uid.slice(0, 4)}...${uid.slice(-4)}`;
}

async function markMissed(uid: string, now: Date) {
  const batch = firestore.batch();
  const dateKey = formatDateKey(now);

  batch.set(
    firestore.collection('notification_runs').doc(uid),
    {
      active: false,
      stoppedAt: Timestamp.fromDate(now),
      stopReason: 'max_retry_reached',
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  batch.set(
    firestore.collection('dose_records').doc(`${uid}_${dateKey}`),
    {
      uid,
      dateKey,
      yearMonth: formatYearMonth(now),
      status: 'missed',
      stamp: '⚠️',
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  await batch.commit();
}

function toNotificationSettings(uid: string, data: DocumentData): NotificationSettings {
  return {
    uid,
    enabled: Boolean(data.enabled),
    hour: clampInteger(data.hour, 0, 23),
    minute: clampInteger(data.minute, 0, 59),
    intervalMinutes: clampInteger(data.intervalMinutes, 1, 1440),
    maxRetryCount: clampInteger(data.maxRetryCount, 1, 288),
    message: typeof data.message === 'string' ? data.message : 'ピルを飲む時間です',
    timezone: typeof data.timezone === 'string' ? data.timezone : 'Asia/Tokyo',
    fcmToken: typeof data.fcmToken === 'string' ? data.fcmToken : '',
  };
}

function toNotificationRun(data: DocumentData | undefined): NotificationRun {
  return {
    active: Boolean(data?.active),
    runDate: typeof data?.runDate === 'string' ? data.runDate : '',
    nextNotifyAt: data?.nextNotifyAt instanceof Timestamp ? data.nextNotifyAt.toDate() : null,
    retryCount: typeof data?.retryCount === 'number' ? data.retryCount : 0,
  };
}
