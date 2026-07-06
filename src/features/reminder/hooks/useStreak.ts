import { useEffect, useMemo, useState } from 'react';
import {
  fetchRecentDoseRecords,
  formatDateKey,
} from '../repositories/doseRecordRepository';

type StreakState =
  | {
      status: 'idle' | 'loading';
      streakDays: number;
      errorMessage: null;
    }
  | {
      status: 'ready';
      streakDays: number;
      errorMessage: null;
    }
  | {
      status: 'error';
      streakDays: number;
      errorMessage: string;
    };

export function useStreak(uid: string | null, baseDate?: Date): StreakState {
  const streakBaseDate = useMemo(() => baseDate ?? new Date(), [baseDate]);
  const [state, setState] = useState<StreakState>({
    status: uid ? 'loading' : 'idle',
    streakDays: 0,
    errorMessage: null,
  });

  useEffect(() => {
    let isActive = true;

    if (!uid) {
      setState({
        status: 'idle',
        streakDays: 0,
        errorMessage: null,
      });
      return undefined;
    }

    setState({
      status: 'loading',
      streakDays: 0,
      errorMessage: null,
    });

    fetchRecentDoseRecords(uid, streakBaseDate)
      .then((records) => {
        if (!isActive) {
          return;
        }

        setState({
          status: 'ready',
          streakDays: calculateStreakDays(records, streakBaseDate),
          errorMessage: null,
        });
      })
      .catch((error: unknown) => {
        if (!isActive) {
          return;
        }

        setState({
          status: 'error',
          streakDays: 0,
          errorMessage: error instanceof Error ? error.message : '連続服用日数を取得できませんでした',
        });
      });

    return () => {
      isActive = false;
    };
  }, [streakBaseDate, uid]);

  return state;
}

function calculateStreakDays(records: Awaited<ReturnType<typeof fetchRecentDoseRecords>>, baseDate: Date) {
  const recordsByDateKey = new Map(records.map((record) => [record.dateKey, record]));
  let streakDays = 0;

  for (let offset = 0; offset < 90; offset += 1) {
    const date = new Date(baseDate);
    date.setDate(date.getDate() - offset);

    const record = recordsByDateKey.get(formatDateKey(date));
    if (record?.status !== 'taken') {
      if (offset === 0) {
        continue;
      }

      break;
    }

    streakDays += 1;
  }

  return streakDays;
}
