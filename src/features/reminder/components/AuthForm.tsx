import { useState } from 'react';

type AuthMode = 'sign-in' | 'sign-up';

type AuthFormProps = {
  actionStatus: 'idle' | 'loading' | 'error';
  actionMessage: string | null;
  disabledReason: string | null;
  onSignIn: (email: string, password: string) => void;
  onSignUp: (email: string, password: string) => void;
};

export function AuthForm({
  actionStatus,
  actionMessage,
  disabledReason,
  onSignIn,
  onSignUp,
}: AuthFormProps) {
  const [mode, setMode] = useState<AuthMode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const isDisabled = Boolean(disabledReason) || actionStatus === 'loading';

  return (
    <form
      className="auth-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (mode === 'sign-in') {
          onSignIn(email, password);
        } else {
          onSignUp(email, password);
        }
      }}
    >
      <div className="segmented-control" aria-label="認証モード">
        <button
          className={`segmented-control__button ${
            mode === 'sign-in' ? 'segmented-control__button--active' : ''
          }`}
          type="button"
          onClick={() => setMode('sign-in')}
        >
          ログイン
        </button>
        <button
          className={`segmented-control__button ${
            mode === 'sign-up' ? 'segmented-control__button--active' : ''
          }`}
          type="button"
          onClick={() => setMode('sign-up')}
        >
          新規登録
        </button>
      </div>

      <label className="field">
        <span>メールアドレス</span>
        <input
          autoComplete="email"
          disabled={isDisabled}
          inputMode="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>

      <label className="field">
        <span>パスワード</span>
        <input
          autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
          disabled={isDisabled}
          minLength={6}
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>

      <button className="button button--primary" disabled={isDisabled} type="submit">
        {actionStatus === 'loading' ? '確認中' : mode === 'sign-in' ? 'ログインする' : '登録する'}
      </button>

      <p className="form-message" role={actionStatus === 'error' ? 'alert' : 'status'}>
        {disabledReason ?? actionMessage ?? getModeMessage(mode)}
      </p>
    </form>
  );
}

function getModeMessage(mode: AuthMode) {
  if (mode === 'sign-in') {
    return '登録済みのメールアドレスでログインしてください';
  }

  return 'パスワードは6文字以上で登録してください';
}
