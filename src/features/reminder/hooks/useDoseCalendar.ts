import { useEffect, useMemo, useState } from 'react';
import {
  fetchDoseRecordsByYearMonth,
  formatCalendarYearMonth,
  formatDateKey,
} from '../repositories/doseRecordRepository';
import type { DoseRecord, DoseStatus } from '../types/doseTypes';

export type DoseCalendarDayView = {
  key: string;
  day: number | null;
  dateKey: string | null;
  status: DoseStatus | 'empty';
  stamp: string;
  label: string;
};

type DoseCalendarState =
  | {
      status: 'idle' | 'loading';
      yearMonthLabel: string;
      days: DoseCalendarDayView[];
      errorMessage: null;
    }
  | {
      status: 'ready';
      yearMonthLabel: string;
      days: DoseCalendarDayView[];
      errorMessage: null;
    }
  | {
      status: 'error';
      yearMonthLabel: string;
      days: DoseCalendarDayView[];
      errorMessage: string;
    };

export function useDoseCalendar(uid: string | null, baseDate?: Date): DoseCalendarState {
  const calendarBaseDate = useMemo(() => baseDate ?? new Date(), [baseDate]);
  const yearMonth = useMemo(() => formatCalendarYearMonth(calendarBaseDate), [calendarBaseDate]);
  const yearMonthLabel = useMemo(() => formatYearMonthLabel(calendarBaseDate), [calendarBaseDate]);
  const emptyDays = useMemo(() => buildCalendarDays(calendarBaseDate, []), [calendarBaseDate]);
  const [state, setState] = useState<DoseCalendarState>({
    status: uid ? 'loading' : 'idle',
    yearMonthLabel,
    days: emptyDays,
    errorMessage: null,
  });

  useEffect(() => {
    let isActive = true;

    if (!uid) {
      setState({
        status: 'idle',
        yearMonthLabel,
        days: emptyDays,
        errorMessage: null,
      });
      return undefined;
    }

    setState({
      status: 'loading',
      yearMonthLabel,
      days: emptyDays,
      errorMessage: null,
    });

    fetchDoseRecordsByYearMonth(uid, yearMonth)
      .then((records) => {
        if (!isActive) {
          return;
        }

        setState({
          status: 'ready',
          yearMonthLabel,
          days: buildCalendarDays(calendarBaseDate, records),
          errorMessage: null,
        });
      })
      .catch((error: unknown) => {
        if (!isActive) {
          return;
        }

        setState({
          status: 'error',
          yearMonthLabel,
          days: emptyDays,
          errorMessage: error instanceof Error ? error.message : 'カレンダーを取得できませんでした',
        });
      });

    return () => {
      isActive = false;
    };
  }, [calendarBaseDate, emptyDays, uid, yearMonth, yearMonthLabel]);

  return state;
}

function buildCalendarDays(baseDate: Date, records: DoseRecord[]): DoseCalendarDayView[] {
  const year = baseDate.getFullYear();
  const month = baseDate.getMonth();
  const firstDate = new Date(year, month, 1);
  const lastDate = new Date(year, month + 1, 0);
  const recordsByDateKey = new Map(records.map((record) => [record.dateKey, record]));
  const days: DoseCalendarDayView[] = [];

  for (let index = 0; index < firstDate.getDay(); index += 1) {
    days.push({
      key: `empty-start-${index}`,
      day: null,
      dateKey: null,
      status: 'empty',
      stamp: '',
      label: '',
    });
  }

  for (let day = 1; day <= lastDate.getDate(); day += 1) {
    const date = new Date(year, month, day);
    const dateKey = formatDateKey(date);
    const record = recordsByDateKey.get(dateKey);
    const status = record?.status ?? 'pending';

    days.push({
      key: dateKey,
      day,
      dateKey,
      status,
      stamp: getDisplayStamp(status, record?.stamp),
      label: getStatusLabel(status),
    });
  }

  while (days.length % 7 !== 0) {
    days.push({
      key: `empty-end-${days.length}`,
      day: null,
      dateKey: null,
      status: 'empty',
      stamp: '',
      label: '',
    });
  }

  return days;
}

function formatYearMonthLabel(date: Date) {
  return `${date.getFullYear()}年${date.getMonth() + 1}月`;
}

function getStamp(status: DoseStatus) {
  switch (status) {
    case 'taken':
      return '💯';
    case 'notifying':
      return '!';
    case 'missed':
      return '忘';
    case 'skipped':
      return '-';
    case 'pending':
      return '';
  }
}

function getDisplayStamp(status: DoseStatus, savedStamp?: string) {
  if (status === 'taken') {
    return '💯';
  }

  return savedStamp || getStamp(status);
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
