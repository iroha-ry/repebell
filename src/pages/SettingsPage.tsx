import { NotificationSettingsForm } from '../features/reminder/components/NotificationSettingsForm';
import type { AuthController } from '../features/reminder/hooks/useAuthUser';
import { useFcmToken } from '../features/reminder/hooks/useFcmToken';
import { useNotificationSettings } from '../features/reminder/hooks/useNotificationSettings';

type SettingsPageProps = {
  auth: AuthController;
};

export function SettingsPage({ auth }: SettingsPageProps) {
  const uid = auth.userState.status === 'signed-in' ? auth.userState.user.uid : null;
  const settings = useNotificationSettings(uid);
  const fcmToken = useFcmToken(uid);

  return (
    <main className="app-shell app-shell--single">
      <section className="settings-section" aria-labelledby="settings-title">
        <div className="app-title">
          <span className="app-title__label">通知設定</span>
          <h1 id="settings-title">リマインダー</h1>
        </div>

        <div className="account-panel" aria-label="アカウント">
          <div>
            <p className="account-panel__label">ログイン中</p>
            <p className="account-panel__email">
              {auth.userState.status === 'signed-in'
                ? auth.userState.user.email ?? auth.userState.user.uid
                : '-'}
            </p>
          </div>
          <button
            className="text-button"
            disabled={auth.actionStatus === 'loading'}
            type="button"
            onClick={() => {
              void auth.signOut();
            }}
          >
            ログアウト
          </button>
        </div>

        <NotificationSettingsForm
          disabledReason={getDisabledReason(auth.userState)}
          errorMessage={settings.errorMessage}
          fcmErrorMessage={fcmToken.errorMessage}
          fcmStatus={fcmToken.status}
          fcmTokenPreview={fcmToken.tokenPreview}
          status={settings.status}
          values={settings.values}
          onChange={settings.updateValue}
          onRequestNotificationPermission={() => {
            void fcmToken.requestToken();
          }}
          onSave={() => {
            void settings.save();
          }}
        />
      </section>
    </main>
  );
}

function getDisabledReason(userState: AuthController['userState']) {
  switch (userState.status) {
    case 'signed-in':
      return null;
    case 'signed-out':
      return 'ログイン後に保存できます';
    case 'loading':
      return 'ログイン状態を確認しています';
    case 'missing-config':
    case 'error':
      return userState.errorMessage;
  }
}
