import type { NotificationSettingsFormValues } from '../types/notificationTypes';

type NotificationSettingsFormProps = {
  values: NotificationSettingsFormValues;
  status: 'idle' | 'loading' | 'ready' | 'saving' | 'saved' | 'error';
  errorMessage: string | null;
  disabledReason: string | null;
  fcmStatus: 'idle' | 'requesting' | 'saved' | 'error';
  fcmErrorMessage: string | null;
  fcmTokenPreview: string | null;
  onChange: <Key extends keyof NotificationSettingsFormValues>(
    key: Key,
    value: NotificationSettingsFormValues[Key],
  ) => void;
  onSave: () => void;
  onRequestNotificationPermission: () => void;
};

export function NotificationSettingsForm({
  values,
  status,
  errorMessage,
  disabledReason,
  fcmStatus,
  fcmErrorMessage,
  fcmTokenPreview,
  onChange,
  onSave,
  onRequestNotificationPermission,
}: NotificationSettingsFormProps) {
  const isDisabled = Boolean(disabledReason) || status === 'loading' || status === 'saving';
  const isFcmDisabled = Boolean(disabledReason) || fcmStatus === 'requesting';

  return (
    <form
      className="settings-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <label className="toggle-field">
        <input
          checked={values.enabled}
          disabled={isDisabled}
          type="checkbox"
          onChange={(event) => onChange('enabled', event.target.checked)}
        />
        <span>通知</span>
      </label>

      <div className="form-grid">
        <label className="field">
          <span>通知時刻</span>
          <input
            disabled={isDisabled}
            max="23:59"
            min="00:00"
            type="time"
            value={formatTimeValue(values.hour, values.minute)}
            onChange={(event) => {
              const [hour, minute] = event.target.value.split(':').map(Number);
              onChange('hour', hour);
              onChange('minute', minute);
            }}
          />
        </label>

        <label className="field">
          <span>再通知間隔</span>
          <input
            disabled={isDisabled}
            inputMode="numeric"
            max={1440}
            min={5}
            type="number"
            value={values.intervalMinutes}
            onChange={(event) => onChange('intervalMinutes', Number(event.target.value))}
          />
        </label>

        <label className="field">
          <span>最大再通知回数</span>
          <input
            disabled={isDisabled}
            inputMode="numeric"
            max={288}
            min={1}
            type="number"
            value={values.maxRetryCount}
            onChange={(event) => onChange('maxRetryCount', Number(event.target.value))}
          />
        </label>
      </div>

      <label className="field">
        <span>通知メッセージ</span>
        <textarea
          disabled={isDisabled}
          maxLength={80}
          rows={3}
          value={values.message}
          onChange={(event) => onChange('message', event.target.value)}
        />
      </label>

      <button className="button button--primary" disabled={isDisabled} type="submit">
        {status === 'saving' ? '保存中' : '保存する'}
      </button>

      <div className="notification-permission">
        <button
          className="button button--secondary"
          disabled={isFcmDisabled}
          type="button"
          onClick={onRequestNotificationPermission}
        >
          {fcmStatus === 'requesting' ? '確認中' : '通知を許可する'}
        </button>
        <p className="form-message" role="status">
          {disabledReason ?? getFcmStatusMessage(fcmStatus, fcmErrorMessage, fcmTokenPreview)}
        </p>
      </div>

      <p className="form-message" role="status">
        {disabledReason ?? getStatusMessage(status, errorMessage)}
      </p>
    </form>
  );
}

function formatTimeValue(hour: number, minute: number) {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function getStatusMessage(status: NotificationSettingsFormProps['status'], errorMessage: string | null) {
  switch (status) {
    case 'idle':
      return 'ログイン後に保存できます';
    case 'loading':
      return '設定を読み込んでいます';
    case 'saving':
      return '設定を保存しています';
    case 'saved':
      return '保存しました';
    case 'error':
      return errorMessage ?? '保存に失敗しました';
    case 'ready':
      return '設定を編集できます';
  }
}

function getFcmStatusMessage(
  status: NotificationSettingsFormProps['fcmStatus'],
  errorMessage: string | null,
  tokenPreview: string | null,
) {
  switch (status) {
    case 'idle':
      return '通知許可後に端末のFCM tokenを保存します';
    case 'requesting':
      return '通知許可とFCM tokenを確認しています';
    case 'saved':
      return tokenPreview ? `token保存済み: ${tokenPreview}` : 'tokenを保存しました';
    case 'error':
      return errorMessage ?? 'FCM token取得に失敗しました';
  }
}
