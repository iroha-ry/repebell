import { useEffect, useMemo, useState } from 'react';
import {
  fetchDoseRecord,
  fetchNotificationRun,
  formatRunDate,
} from '../repositories/doseRecordRepository';
import { fetchNotificationSettings } from '../repositories/notificationSettingsRepository';
import type { DoseStatus } from '../types/doseTypes';

export type DoseRecordDetailView = {
  dateLabel: string;
  status: DoseStatus;
  statusLabel: string;
  scheduledTime: string;
  takenTime: string;
  notificationCount: string;
  memo: string;
};

type DoseRecordDetailState =
  | {
      status: 'idle' | 'loading';
      data: DoseRecordDetailView;
      errorMessage: null;
    }
  | {
      status: 'ready';
      data: DoseRecordDetailView;
      errorMessage: null;
    }
  | {
      status: 'error';
      data: DoseRecordDetailView;
      errorMessage: string;
    };

export function useDoseRecordDetail(
  uid: string | null,
  dateKey: string,
): DoseRecordDetailState {
  const fallbackDetail = useMemo(() => buildFallbackDetail(dateKey), [dateKey]);
  const [state, setState] = useState<DoseRecordDetailState>({
    status: uid ? 'loading' : 'idle',
    data: fallbackDetail,
    errorMessage: null,
  });

  useEffect(() => {
    let isActive = true;

    if (!uid) {
      setState({
        status: 'idle',
        data: fallbackDetail,
        errorMessage: null,
      });
      return undefined;
    }

    setState({
      status: 'loading',
      data: fallbackDetail,
      errorMessage: null,
    });

    Promise.all([
      fetchDoseRecord(uid, dateKey),
      fetchNotificationRun(uid),
      fetchNotificationSettings(uid),
    ])
      .then(([doseRecord, notificationRun, notificationSettings]) => {
        if (!isActive) {
          return;
        }

        setState({
          status: 'ready',
          data: {
            dateLabel: formatDateLabel(dateKey),
            status: doseRecord?.status ?? 'pending',
            statusLabel: getStatusLabel(doseRecord?.status ?? 'pending'),
            scheduledTime:
              formatTime(doseRecord?.scheduledAt) ??
              (notificationSettings.enabled
                ? formatHourMinute(notificationSettings.hour, notificationSettings.minute)
                : '-'),
            takenTime: formatTime(doseRecord?.takenAt) ?? '-',
            notificationCount: getNotificationCount(dateKey, notificationRun),
            memo: getMemo(doseRecord?.status ?? 'pending'),
          },
          errorMessage: null,
        });
      })
      .catch((error: unknown) => {
        if (!isActive) {
          return;
        }

        setState({
          status: 'error',
          data: fallbackDetail,
          errorMessage: error instanceof Error ? error.message : '記録詳細を取得できませんでした',
        });
      });

    return () => {
      isActive = false;
    };
  }, [dateKey, fallbackDetail, uid]);

  return state;
}

function buildFallbackDetail(dateKey: string): DoseRecordDetailView {
  return {
    dateLabel: formatDateLabel(dateKey),
    status: 'pending',
    statusLabel: getStatusLabel('pending'),
    scheduledTime: '-',
    takenTime: '-',
    notificationCount: '-',
    memo: getMemo('pending'),
  };
}

function getNotificationCount(
  dateKey: string,
  notificationRun: Awaited<ReturnType<typeof fetchNotificationRun>>,
) {
  const date = parseDateKey(dateKey);

  if (!date || !notificationRun || notificationRun.runDate !== formatRunDate(date)) {
    return '-';
  }

  return `${Math.max(notificationRun.retryCount + 1, 1)}回`;
}

function parseDateKey(dateKey: string) {
  if (!/^\d{8}$/.test(dateKey)) {
    return null;
  }

  const year = Number(dateKey.slice(0, 4));
  const month = Number(dateKey.slice(4, 6));
  const day = Number(dateKey.slice(6, 8));
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function formatDateLabel(dateKey: string) {
  const date = parseDateKey(dateKey);

  if (!date) {
    return '日付未選択';
  }

  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

function formatTime(date: Date | null | undefined) {
  if (!date) {
    return null;
  }

  return formatHourMinute(date.getHours(), date.getMinutes());
}

function formatHourMinute(hour: number, minute: number) {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function getStatusLabel(status: DoseStatus) {
  switch (status) {
    case 'taken':
      return '服用済み';
    case 'notifying':
      return '通知中';
    case 'missed':
      return '飲み忘れ';
    case 'skipped':
      return '対象外';
    case 'pending':
      return '通知前';
  }
}

function getMemo(status: DoseStatus) {
  switch (status) {
    case 'taken':
      return 'この日は服用済みとして記録されています。';
    case 'notifying':
      return '通知中です。服用したらホーム画面で「飲んだ」を押してください。';
    case 'missed':
      return '飲み忘れ時の対応は、薬の説明書または医師・薬剤師の指示を確認してください。';
    case 'skipped':
      return 'この日は通知対象外として記録されています。';
    case 'pending':
      return 'この日の服用記録はまだありません。';
  }
}
