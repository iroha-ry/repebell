import { useCallback, useEffect, useState } from 'react';
import {
  getFirebaseConfigErrorMessage,
  isFirebaseConfigured,
} from '../../../firebase/firebaseApp';
import {
  signInWithEmail,
  signOutAuthUser,
  signUpWithEmail,
  subscribeAuthUser,
  type AuthUserProfile,
} from '../repositories/authRepository';

type AuthActionStatus = 'idle' | 'loading' | 'error';

export type AuthUserState =
  | {
      status: 'missing-config';
      user: null;
      errorMessage: string;
    }
  | {
      status: 'loading';
      user: null;
      errorMessage: null;
    }
  | {
      status: 'signed-out';
      user: null;
      errorMessage: null;
    }
  | {
      status: 'signed-in';
      user: AuthUserProfile;
      errorMessage: null;
    }
  | {
      status: 'error';
      user: null;
      errorMessage: string;
    };

export type AuthController = {
  userState: AuthUserState;
  actionStatus: AuthActionStatus;
  actionMessage: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

export function useAuthUser(): AuthController {
  const [userState, setUserState] = useState<AuthUserState>(() => {
    const configErrorMessage = getFirebaseConfigErrorMessage();

    if (!isFirebaseConfigured() && configErrorMessage) {
      return {
        status: 'missing-config',
        user: null,
        errorMessage: configErrorMessage,
      };
    }

    return {
      status: 'loading',
      user: null,
      errorMessage: null,
    };
  });
  const [actionStatus, setActionStatus] = useState<AuthActionStatus>('idle');
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    const configErrorMessage = getFirebaseConfigErrorMessage();

    if (!isFirebaseConfigured() && configErrorMessage) {
      setUserState({
        status: 'missing-config',
        user: null,
        errorMessage: configErrorMessage,
      });
      return undefined;
    }

    return subscribeAuthUser(
      (user) => {
        setUserState(
          user
            ? {
                status: 'signed-in',
                user,
                errorMessage: null,
              }
            : {
                status: 'signed-out',
                user: null,
                errorMessage: null,
              },
        );
      },
      (error) => {
        setUserState({
          status: 'error',
          user: null,
          errorMessage: error.message,
        });
      },
    );
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await runAuthAction(
      () => signInWithEmail(email, password),
      'ログインしました',
      setActionStatus,
      setActionMessage,
    );
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    await runAuthAction(
      () => signUpWithEmail(email, password),
      'アカウントを作成しました',
      setActionStatus,
      setActionMessage,
    );
  }, []);

  const signOut = useCallback(async () => {
    await runAuthAction(signOutAuthUser, 'ログアウトしました', setActionStatus, setActionMessage);
  }, []);

  return {
    userState,
    actionStatus,
    actionMessage,
    signIn,
    signUp,
    signOut,
  };
}

async function runAuthAction(
  action: () => Promise<unknown>,
  successMessage: string,
  setActionStatus: (status: AuthActionStatus) => void,
  setActionMessage: (message: string | null) => void,
) {
  try {
    setActionStatus('loading');
    setActionMessage(null);
    await action();
    setActionStatus('idle');
    setActionMessage(successMessage);
  } catch (error) {
    setActionStatus('error');
    setActionMessage(toAuthErrorMessage(error));
  }
}

function toAuthErrorMessage(error: unknown) {
  if (!(error instanceof Error)) {
    return '認証に失敗しました';
  }

  if (error.message.includes('auth/email-already-in-use')) {
    return 'このメールアドレスは既に登録されています';
  }

  if (error.message.includes('auth/invalid-credential')) {
    return 'メールアドレスまたはパスワードが正しくありません';
  }

  if (error.message.includes('auth/weak-password')) {
    return 'パスワードは6文字以上で入力してください';
  }

  if (error.message.includes('auth/invalid-email')) {
    return 'メールアドレスの形式を確認してください';
  }

  return error.message;
}
