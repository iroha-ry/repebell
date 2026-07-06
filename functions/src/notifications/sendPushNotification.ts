import { messaging } from '../shared/firebaseAdmin';

type PushNotificationInput = {
  token: string;
  title: string;
  body: string;
  url?: string;
};

export async function sendPushNotification({
  token,
  title,
  body,
  url = '/',
}: PushNotificationInput) {
  if (!token) {
    return {
      ok: false,
      reason: 'missing_token',
    } as const;
  }

  await messaging.send({
    token,
    notification: {
      title,
      body,
    },
    data: {
      url,
    },
    webpush: {
      fcmOptions: {
        link: url,
      },
    },
  });

  return {
    ok: true,
  } as const;
}
