import { onSchedule } from 'firebase-functions/v2/scheduler';
import { processScheduledNotifications } from './notificationLogic';

export const scheduledNotification = onSchedule(
  {
    schedule: '* * * * *',
    timeZone: 'Asia/Tokyo',
    region: 'asia-northeast1',
  },
  async () => {
    const result = await processScheduledNotifications();
    console.log('scheduled notification completed', result);
  },
);
