export type NotificationSettings = {
  enabled: boolean;
  hour: number;
  minute: number;
  intervalMinutes: number;
  maxRetryCount: number;
  message: string;
  timezone: string;
  fcmToken: string;
};

export type NotificationSettingsFormValues = Pick<
  NotificationSettings,
  'enabled' | 'hour' | 'minute' | 'intervalMinutes' | 'maxRetryCount' | 'message'
>;

export const defaultNotificationSettings: NotificationSettingsFormValues = {
  enabled: false,
  hour: 21,
  minute: 0,
  intervalMinutes: 10,
  maxRetryCount: 24,
  message: 'ピルを飲む時間です',
};
