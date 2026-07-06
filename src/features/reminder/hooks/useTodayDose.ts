import { useEffect, useState } from 'react';
import {
  fetchDoseRecord,
  fetchNotificationRun,
  formatDateKey,
  formatRunDate,
  markDoseTaken,
  snoozeNotificationRun,
} from '../repositories/doseRecordRepository';
import { fetchNotificationSettingsWithToken } from '../repositories/notificationSettingsRepository';
import type { DoseRecord, DoseStatus, NotificationRun } from '../types/doseTypes';
import type { NotificationSettings } from '../types/notificationTypes';

export type TodayDoseView = {
  status: DoseStatus;
  statusLabel: string;
  description: string;
  scheduledTime: string;
  takenTime: string | null;
  nextNotifyTime: string | null;
  retryCount: number | null;
  streakDays: number;
};

type TodayDoseState =
  | {
      status: 'idle' | 'loading';
      data: TodayDoseView;
      errorMessage: null;
    }
  | {
      status: 'ready';
      data: TodayDoseView;
      errorMessage: null;
    }
  | {
      status: 'error';
      data: TodayDoseView;
      errorMessage: string;
    };

type TodayDoseActionState = 'idle' | 'saving' | 'saved' | 'error';

type UseTodayDoseResult = TodayDoseState & {
  actionStatus: TodayDoseActionState;
  actionMessage: string | null;
  markTaken: () => Promise<void>;
  snooze: () => Promise<void>;
};

const fallbackTodayDose: TodayDoseView = {
  status: 'pending',
  statusLabel: '未服用',
  description: 'まだ記録されていません',
  scheduledTime: '21:00',
  takenTime: null,
  nextNotifyTime: null,
  retryCount: null,
  streakDays: 0,
};

export function useTodayDose(uid: string | null): UseTodayDoseResult {
  const [state, setState] = useState<TodayDoseState>({
    status: uid ? 'loading' : 'idle',
    data: fallbackTodayDose,
    errorMessage: null,
  });
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings | null>(null);
  const [actionStatus, setActionStatus] = useState<TodayDoseActionState>('idle');
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    if (!uid) {
      setNotificationSettings(null);
      setActionStatus('idle');
      setActionMessage(null);
      setState({
        status: 'idle',
        data: fallbackTodayDose,
        errorMessage: null,
      });
      return undefined;
    }

    const today = new Date();
    setState((current) => ({
      ...current,
      status: 'loading',
      errorMessage: null,
    }));

    Promise.all([
      fetchDoseRecord(uid, formatDateKey(today)),
      fetchNotificationRun(uid),
      fetchNotificationSettingsWithToken(uid),
    ])
      .then(([doseRecord, notificationRun, notificationSettings]) => {
        if (!isActive) {
          return;
        }

        setNotificationSettings(notificationSettings);
        setState({
          status: 'ready',
          data: buildTodayDoseView(doseRecord, notificationRun, notificationSettings, today),
          errorMessage: null,
        });
      })
      .catch((error: unknown) => {
        if (!isActive) {
          return;
        }

        setState({
          status: 'error',
          data: fallbackTodayDose,
          errorMessage: error instanceof Error ? error.message : '今日の状態を取得できませんでした',
        });
      });

    return () => {
      isActive = false;
    };
  }, [uid]);

  async function handleMarkTaken() {
    if (!uid) {
      setActionStatus('error');
      setActionMessage('ログイン後に記録できます');
      return;
    }

    if (!notificationSettings) {
      setActionStatus('error');
      setActionMessage('通知設定の読み込み後に記録できます');
      return;
    }

    try {
      setActionStatus('saving');
      setActionMessage(null);
      await markDoseTaken(uid, notificationSettings);
      const today = new Date();
      const [doseRecord, notificationRun, latestNotificationSettings] = await Promise.all([
        fetchDoseRecord(uid, formatDateKey(today)),
        fetchNotificationRun(uid),
        fetchNotificationSettingsWithToken(uid),
      ]);

      setNotificationSettings(latestNotificationSettings);
      setState({
        status: 'ready',
        data: buildTodayDoseView(doseRecord, notificationRun, latestNotificationSettings, today),
        errorMessage: null,
      });
      setActionStatus('saved');
      setActionMessage('服用済みにしました');
    } catch (error) {
      setActionStatus('error');
      setActionMessage(error instanceof Error ? error.message : '服用記録の保存に失敗しました');
    }
  }

  async function handleSnooze() {
    if (!uid) {
      setActionStatus('error');
      setActionMessage('ログイン後にあとで通知できます');
      return;
    }

    if (!notificationSettings) {
      setActionStatus('error');
      setActionMessage('通知設定の読み込み後にあとで通知できます');
      return;
    }

    if (state.data.status !== 'notifying') {
      setActionStatus('error');
      setActionMessage('通知中のみあとで通知できます');
      return;
    }

    try {
      setActionStatus('saving');
      setActionMessage(null);
      await snoozeNotificationRun(uid, notificationSettings.intervalMinutes);
      const today = new Date();
      const [doseRecord, notificationRun, latestNotificationSettings] = await Promise.all([
        fetchDoseRecord(uid, formatDateKey(today)),
        fetchNotificationRun(uid),
        fetchNotificationSettingsWithToken(uid),
      ]);

      setNotificationSettings(latestNotificationSettings);
      setState({
        status: 'ready',
        data: buildTodayDoseView(doseRecord, notificationRun, latestNotificationSettings, today),
        errorMessage: null,
      });
      setActionStatus('saved');
      setActionMessage('次回通知を更新しました');
    } catch (error) {
      setActionStatus('error');
      setActionMessage(error instanceof Error ? error.message : 'あとで通知の保存に失敗しました');
    }
  }

  return {
    ...state,
    actionStatus,
    actionMessage,
    markTaken: handleMarkTaken,
    snooze: handleSnooze,
  };
}

function buildTodayDoseView(
  doseRecord: DoseRecord | null,
  notificationRun: NotificationRun | null,
  notificationSettings: NotificationSettings,
  today: Date,
  streakDays = 0,
): TodayDoseView {
  const status = doseRecord?.status ?? 'pending';
  const scheduledTime =
    formatTime(doseRecord?.scheduledAt) ??
    formatHourMinute(notificationSettings.hour, notificationSettings.minute);
  const isTodayRun = notificationRun?.runDate === formatRunDate(today);

  return {
    status,
    statusLabel: getStatusLabel(status),
    description: getDescription(status, Boolean(notificationSettings.enabled)),
    scheduledTime,
    takenTime: formatTime(doseRecord?.takenAt),
    nextNotifyTime: isTodayRun ? formatTime(notificationRun?.nextNotifyAt) : null,
    retryCount: isTodayRun ? notificationRun?.retryCount ?? null : null,
    streakDays,
  };
}

function getStatusLabel(status: DoseStatus) {
  switch (status) {
    case 'pending':
      return '未服用';
    case 'notifying':
      return '通知中';
    case 'taken':
      return '服用済み';
    case 'missed':
      return '飲み忘れ';
    case 'skipped':
      return '対象外';
  }
}

function getDescription(status: DoseStatus, notificationEnabled: boolean) {
  switch (status) {
    case 'pending':
      return notificationEnabled ? 'まだ記録されていません' : '通知はOFFです';
    case 'notifying':
      return 'まだ飲んだ記録がありません';
    case 'taken':
      return '今日の記録が完了しています';
    case 'missed':
      return '飲み忘れとして記録されています';
    case 'skipped':
      return '今日は対象外です';
  }
}

function formatHourMinute(hour: number, minute: number) {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function formatTime(date: Date | null | undefined) {
  if (!date) {
    return null;
  }

  return formatHourMinute(date.getHours(), date.getMinutes());
}
