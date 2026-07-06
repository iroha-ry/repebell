import { useCallback, useEffect, useState } from 'react';
import {
  getFirebaseConfigErrorMessage,
  isFirebaseConfigured,
} from '../../../firebase/firebaseApp';
import {
  getGrantedFirebaseMessagingToken,
  requestFirebaseMessagingToken,
} from '../../../firebase/firebaseMessaging';
import { saveFcmToken } from '../repositories/notificationSettingsRepository';

type FcmTokenState = {
  status: 'idle' | 'requesting' | 'saved' | 'error';
  tokenPreview: string | null;
  errorMessage: string | null;
  requestToken: () => Promise<void>;
};

export function useFcmToken(uid: string | null): FcmTokenState {
  const [status, setStatus] = useState<FcmTokenState['status']>('idle');
  const [tokenPreview, setTokenPreview] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    if (!uid) {
      setStatus('idle');
      setTokenPreview(null);
      setErrorMessage(null);
      return undefined;
    }

    const configErrorMessage = getFirebaseConfigErrorMessage();
    if (!isFirebaseConfigured() && configErrorMessage) {
      setStatus('error');
      setErrorMessage(configErrorMessage);
      return undefined;
    }

    getGrantedFirebaseMessagingToken()
      .then(async (token) => {
        if (!isActive || !token) {
          return;
        }

        await saveFcmToken(uid, token);

        if (!isActive) {
          return;
        }

        setTokenPreview(formatTokenPreview(token));
        setStatus('saved');
        setErrorMessage(null);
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

  const requestToken = useCallback(async () => {
    const configErrorMessage = getFirebaseConfigErrorMessage();

    if (!isFirebaseConfigured() && configErrorMessage) {
      setStatus('error');
      setErrorMessage(configErrorMessage);
      return;
    }

    if (!uid) {
      setStatus('error');
      setErrorMessage('ログイン後に通知を許可できます');
      return;
    }

    try {
      setStatus('requesting');
      setErrorMessage(null);
      const token = await requestFirebaseMessagingToken();
      if (!token) {
        throw new Error('FCM tokenを取得できませんでした');
      }
      await saveFcmToken(uid, token);
      setTokenPreview(formatTokenPreview(token));
      setStatus('saved');
    } catch (error) {
      setStatus('error');
      setErrorMessage(toErrorMessage(error));
    }
  }, [uid]);

  return {
    status,
    tokenPreview,
    errorMessage,
    requestToken,
  };
}

function formatTokenPreview(token: string) {
  if (token.length <= 16) {
    return token;
  }

  return `${token.slice(0, 8)}...${token.slice(-8)}`;
}

function toErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'FCM token取得に失敗しました';
}
