export type DoseStatus = 'pending' | 'notifying' | 'taken' | 'missed' | 'skipped';

export type DoseRecord = {
  uid: string;
  dateKey: string;
  yearMonth: string;
  scheduledAt: Date | null;
  takenAt: Date | null;
  status: DoseStatus;
  stamp: string;
};

export type NotificationRun = {
  active: boolean;
  runDate: string;
  startedAt: Date | null;
  lastNotifiedAt: Date | null;
  nextNotifyAt: Date | null;
  retryCount: number;
  stoppedAt: Date | null;
  stopReason: 'taken' | 'max_retry_reached' | 'notification_disabled' | null;
};
