import { useCallback, useEffect, useState } from 'react';
import {
  fetchNotificationSettings,
  saveNotificationSettings,
} from '../repositories/notificationSettingsRepository';
import {
  defaultNotificationSettings,
  type NotificationSettingsFormValues,
} from '../types/notificationTypes';

type NotificationSettingsState = {
  values: NotificationSettingsFormValues;
  status: 'idle' | 'loading' | 'ready' | 'saving' | 'saved' | 'error';
  errorMessage: string | null;
  updateValue: <Key extends keyof NotificationSettingsFormValues>(
    key: Key,
    value: NotificationSettingsFormValues[Key],
  ) => void;
  save: () => Promise<void>;
};

export function useNotificationSettings(uid: string | null): NotificationSettingsState {
  const [values, setValues] = useState<NotificationSettingsFormValues>(defaultNotificationSettings);
  const [status, setStatus] = useState<NotificationSettingsState['status']>(uid ? 'loading' : 'idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    if (!uid) {
      setValues(defaultNotificationSettings);
      setStatus('idle');
      setErrorMessage(null);
      return undefined;
    }

    setStatus('loading');
    setErrorMessage(null);

    fetchNotificationSettings(uid)
      .then((settings) => {
        if (!isActive) {
          return;
        }

        setValues(settings);
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (!isActive) {
          return;
        }

        setStatus('error');
        setErrorMessage(toErrorMessage(error));
      });

    return () => {
      isActive = false;
    };
  }, [uid]);

  const updateValue = useCallback<NotificationSettingsState['updateValue']>((key, value) => {
    setValues((current) => ({
      ...current,
      [key]: value,
    }));
  }, []);

  const save = useCallback(async () => {
    if (!uid) {
      setStatus('error');
      setErrorMessage('ログイン後に保存できます');
      return;
    }

    try {
      setStatus('saving');
      setErrorMessage(null);
      await saveNotificationSettings(uid, normalizeValues(values));
      setStatus('saved');
    } catch (error) {
      setStatus('error');
      setErrorMessage(toErrorMessage(error));
    }
  }, [uid, values]);

  return {
    values,
    status,
    errorMessage,
    updateValue,
    save,
  };
}

function normalizeValues(values: NotificationSettingsFormValues): NotificationSettingsFormValues {
  return {
    enabled: values.enabled,
    hour: clampInteger(values.hour, 0, 23),
    minute: clampInteger(values.minute, 0, 59),
    intervalMinutes: clampInteger(values.intervalMinutes, 5, 1440),
    maxRetryCount: clampInteger(values.maxRetryCount, 1, 288),
    message: values.message.trim() || defaultNotificationSettings.message,
  };
}

function clampInteger(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) {
    return min;
  }

  return Math.min(Math.max(Math.trunc(value), min), max);
}

function toErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : '通知設定の保存に失敗しました';
}
