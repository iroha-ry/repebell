import { getToken, getMessaging, isSupported, type Messaging } from 'firebase/messaging';
import { getFirebaseApp } from './firebaseApp';

export function getFirebaseVapidKey() {
  return import.meta.env.VITE_FIREBASE_VAPID_KEY || '';
}

export async function getFirebaseMessaging(): Promise<Messaging | null> {
  if (!(await isSupported())) {
    return null;
  }

  return getMessaging(getFirebaseApp());
}

export async function requestFirebaseMessagingToken(): Promise<string> {
  const vapidKey = getFirebaseVapidKey();
  if (!vapidKey) {
    throw new Error('Firebase VAPID keyが未設定です');
  }

  if (!('Notification' in window)) {
    throw new Error('このブラウザは通知に対応していません');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('通知が許可されていません');
  }

  const token = await getGrantedFirebaseMessagingToken();
  if (!token) {
    throw new Error('FCM tokenを取得できませんでした');
  }

  return token;
}

export async function getGrantedFirebaseMessagingToken(): Promise<string | null> {
  const vapidKey = getFirebaseVapidKey();
  if (!vapidKey) {
    throw new Error('Firebase VAPID keyが未設定です');
  }

  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return null;
  }

  const messaging = await getFirebaseMessaging();
  if (!messaging) {
    throw new Error('このブラウザはFirebase Messagingに対応していません');
  }

  const serviceWorkerRegistration = await registerFirebaseMessagingServiceWorker();
  const token = await getToken(messaging, {
    vapidKey,
    serviceWorkerRegistration,
  });

  if (!token) {
    throw new Error('FCM tokenを取得できませんでした');
  }

  return token;
}

async function registerFirebaseMessagingServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    throw new Error('このブラウザはService Workerに対応していません');
  }

  const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
  const readyRegistration = await navigator.serviceWorker.ready;

  return readyRegistration.active ? readyRegistration : registration;
}
