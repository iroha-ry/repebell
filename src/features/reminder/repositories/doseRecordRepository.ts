import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getFirebaseFirestore } from '../../../firebase/firebaseFirestore';
import type { NotificationSettings } from '../types/notificationTypes';
import type { DoseRecord, DoseStatus, NotificationRun } from '../types/doseTypes';

export async function fetchDoseRecord(uid: string, dateKey: string): Promise<DoseRecord | null> {
  const firestore = getFirebaseFirestore();
  const snapshot = await getDoc(doc(firestore, 'dose_records', `${uid}_${dateKey}`));

  if (!snapshot.exists()) {
    return null;
  }

  const data = snapshot.data();

  return {
    uid: typeof data.uid === 'string' ? data.uid : uid,
    dateKey: typeof data.dateKey === 'string' ? data.dateKey : dateKey,
    yearMonth: typeof data.yearMonth === 'string' ? data.yearMonth : formatYearMonth(new Date()),
    scheduledAt: toDate(data.scheduledAt),
    takenAt: toDate(data.takenAt),
    status: toDoseStatus(data.status),
    stamp: typeof data.stamp === 'string' ? data.stamp : '',
  };
}

export async function fetchDoseRecordsByYearMonth(
  uid: string,
  yearMonth: string,
): Promise<DoseRecord[]> {
  const firestore = getFirebaseFirestore();
  const snapshot = await getDocs(
    query(
      collection(firestore, 'dose_records'),
      where('uid', '==', uid),
      where('yearMonth', '==', yearMonth),
    ),
  );

  return snapshot.docs.map((recordSnapshot) => {
    const data = recordSnapshot.data();
    const fallbackDateKey = recordSnapshot.id.replace(`${uid}_`, '');

    return {
      uid: typeof data.uid === 'string' ? data.uid : uid,
      dateKey: typeof data.dateKey === 'string' ? data.dateKey : fallbackDateKey,
      yearMonth: typeof data.yearMonth === 'string' ? data.yearMonth : yearMonth,
      scheduledAt: toDate(data.scheduledAt),
      takenAt: toDate(data.takenAt),
      status: toDoseStatus(data.status),
      stamp: typeof data.stamp === 'string' ? data.stamp : '',
    };
  });
}

export async function fetchRecentDoseRecords(uid: string, baseDate = new Date()): Promise<DoseRecord[]> {
  const yearMonths = buildRecentYearMonths(baseDate, 4);
  const recordsByDateKey = new Map<string, DoseRecord>();

  const monthlyRecords = await Promise.all(
    yearMonths.map((yearMonth) => fetchDoseRecordsByYearMonth(uid, yearMonth)),
  );

  for (const record of monthlyRecords.flat()) {
    recordsByDateKey.set(record.dateKey, record);
  }

  return Array.from(recordsByDateKey.values());
}

export async function fetchNotificationRun(uid: string): Promise<NotificationRun | null> {
  const firestore = getFirebaseFirestore();
  const snapshot = await getDoc(doc(firestore, 'notification_runs', uid));

  if (!snapshot.exists()) {
    return null;
  }

  const data = snapshot.data();

  return {
    active: Boolean(data.active),
    runDate: typeof data.runDate === 'string' ? data.runDate : '',
    startedAt: toDate(data.startedAt),
    lastNotifiedAt: toDate(data.lastNotifiedAt),
    nextNotifyAt: toDate(data.nextNotifyAt),
    retryCount: typeof data.retryCount === 'number' ? data.retryCount : 0,
    stoppedAt: toDate(data.stoppedAt),
    stopReason: toStopReason(data.stopReason),
  };
}

export async function markDoseTaken(uid: string, notificationSettings: NotificationSettings) {
  const firestore = getFirebaseFirestore();
  const now = new Date();
  const dateKey = formatDateKey(now);
  const yearMonth = formatYearMonth(now);
  const scheduledAt = buildScheduledAt(now, notificationSettings.hour, notificationSettings.minute);
  const doseRecordRef = doc(firestore, 'dose_records', `${uid}_${dateKey}`);
  const notificationRunRef = doc(firestore, 'notification_runs', uid);
  const [doseRecordSnapshot, notificationRunSnapshot] = await Promise.all([
    getDoc(doseRecordRef),
    getDoc(notificationRunRef),
  ]);

  const batch = writeBatch(firestore);

  batch.set(
    doseRecordRef,
    {
      uid,
      dateKey,
      yearMonth,
      scheduledAt: Timestamp.fromDate(scheduledAt),
      takenAt: Timestamp.fromDate(now),
      status: 'taken',
      stamp: '💯',
      ...(doseRecordSnapshot.exists() ? {} : { createdAt: serverTimestamp() }),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  if (notificationRunSnapshot.exists()) {
    batch.set(
      notificationRunRef,
      {
        active: false,
        runDate: formatRunDate(now),
        stoppedAt: serverTimestamp(),
        stopReason: 'taken',
      },
      { merge: true },
    );
  }

  await batch.commit();
}

export async function snoozeNotificationRun(uid: string, intervalMinutes: number) {
  const firestore = getFirebaseFirestore();
  const now = new Date();
  const notificationRunRef = doc(firestore, 'notification_runs', uid);
  const notificationRunSnapshot = await getDoc(notificationRunRef);

  if (!notificationRunSnapshot.exists()) {
    throw new Error('通知中の記録がありません');
  }

  const notificationRun = notificationRunSnapshot.data();
  if (!notificationRun.active || notificationRun.runDate !== formatRunDate(now)) {
    throw new Error('現在はあとで通知できる状態ではありません');
  }

  const nextNotifyAt = new Date(now);
  nextNotifyAt.setMinutes(nextNotifyAt.getMinutes() + clampIntervalMinutes(intervalMinutes));

  await setDoc(
    notificationRunRef,
    {
      nextNotifyAt: Timestamp.fromDate(nextNotifyAt),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export function formatDateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('');
}

export function formatRunDate(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function formatYearMonth(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function formatCalendarYearMonth(date: Date) {
  return formatYearMonth(date);
}

function buildRecentYearMonths(baseDate: Date, monthCount: number) {
  return Array.from({ length: monthCount }, (_, index) => {
    const date = new Date(baseDate.getFullYear(), baseDate.getMonth() - index, 1);
    return formatYearMonth(date);
  });
}

function buildScheduledAt(date: Date, hour: number, minute: number) {
  const scheduledAt = new Date(date);
  scheduledAt.setHours(hour, minute, 0, 0);
  return scheduledAt;
}

function clampIntervalMinutes(intervalMinutes: number) {
  if (!Number.isFinite(intervalMinutes)) {
    return 10;
  }

  return Math.min(Math.max(Math.trunc(intervalMinutes), 1), 1440);
}

function toDate(value: unknown) {
  if (value instanceof Timestamp) {
    return value.toDate();
  }

  if (value instanceof Date) {
    return value;
  }

  return null;
}

function toDoseStatus(value: unknown): DoseStatus {
  if (
    value === 'pending' ||
    value === 'notifying' ||
    value === 'taken' ||
    value === 'missed' ||
    value === 'skipped'
  ) {
    return value;
  }

  return 'pending';
}

function toStopReason(value: unknown): NotificationRun['stopReason'] {
  if (value === 'taken' || value === 'max_retry_reached' || value === 'notification_disabled') {
    return value;
  }

  return null;
}
