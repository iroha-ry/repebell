import { getApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';

type FirebaseConfigKey =
  | 'apiKey'
  | 'authDomain'
  | 'projectId'
  | 'storageBucket'
  | 'messagingSenderId'
  | 'appId'
  | 'measurementId';

export type RepebellFirebaseConfig = Pick<
  FirebaseOptions,
  FirebaseConfigKey
>;

const firebaseConfig: RepebellFirebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const requiredConfigKeys = [
  'apiKey',
  'authDomain',
  'projectId',
  'messagingSenderId',
  'appId',
] as const satisfies readonly FirebaseConfigKey[];

export function getFirebaseConfig() {
  return firebaseConfig;
}

export function getMissingFirebaseConfigKeys() {
  return requiredConfigKeys.filter((key) => !firebaseConfig[key]);
}

export function isFirebaseConfigured() {
  return getMissingFirebaseConfigKeys().length === 0;
}

export function getFirebaseConfigErrorMessage() {
  const missingKeys = getMissingFirebaseConfigKeys();
  if (missingKeys.length === 0) {
    return null;
  }

  return `Firebase設定が不足しています: ${missingKeys.join(', ')}`;
}

export function getFirebaseApp(): FirebaseApp {
  const errorMessage = getFirebaseConfigErrorMessage();
  if (errorMessage) {
    throw new Error(errorMessage);
  }

  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}
