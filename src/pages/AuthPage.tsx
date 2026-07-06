import { AuthForm } from '../features/reminder/components/AuthForm';
import type { AuthController } from '../features/reminder/hooks/useAuthUser';

type AuthPageProps = {
  auth: AuthController;
};

export function AuthPage({ auth }: AuthPageProps) {
  return (
    <main className="app-shell app-shell--single">
      <section className="auth-section" aria-labelledby="auth-title">
        <div className="app-title">
          <span className="app-title__label">ピル服用リマインダー</span>
          <h1 id="auth-title">リピベル</h1>
        </div>

        <AuthForm
          actionMessage={auth.actionMessage}
          actionStatus={auth.actionStatus}
          disabledReason={getDisabledReason(auth.userState)}
          onSignIn={(email, password) => {
            void auth.signIn(email, password);
          }}
          onSignUp={(email, password) => {
            void auth.signUp(email, password);
          }}
        />
      </section>
    </main>
  );
}

function getDisabledReason(userState: AuthController['userState']) {
  switch (userState.status) {
    case 'signed-out':
      return null;
    case 'loading':
      return 'ログイン状態を確認しています';
    case 'missing-config':
    case 'error':
      return userState.errorMessage;
    case 'signed-in':
      return null;
  }
}
