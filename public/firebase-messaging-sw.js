self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clients) => {
        const existingClient = clients.find((client) => client.url.includes(url));
        if (existingClient) {
          return existingClient.focus();
        }
        return self.clients.openWindow(url);
      }),
  );
});

self.importScripts('https://www.gstatic.com/firebasejs/12.15.0/firebase-app-compat.js');
self.importScripts('https://www.gstatic.com/firebasejs/12.15.0/firebase-messaging-compat.js');

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

const firebaseConfig = {
  apiKey: '__VITE_FIREBASE_API_KEY__',
  authDomain: '__VITE_FIREBASE_AUTH_DOMAIN__',
  projectId: '__VITE_FIREBASE_PROJECT_ID__',
  storageBucket: '__VITE_FIREBASE_STORAGE_BUCKET__',
  messagingSenderId: '__VITE_FIREBASE_MESSAGING_SENDER_ID__',
  appId: '__VITE_FIREBASE_APP_ID__',
  measurementId: '__VITE_FIREBASE_MEASUREMENT_ID__',
};

function hasFirebaseConfig(config) {
  return Boolean(
    config.apiKey &&
      config.authDomain &&
      config.projectId &&
      config.messagingSenderId &&
      config.appId &&
      !config.apiKey.startsWith('__VITE_'),
  );
}

function showFallbackNotification(event) {
  const fallbackTitle = 'リピベル';
  const fallbackBody = '記録する時間です';
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch (_error) {
    data = {};
  }

  const title = data.notification?.title || data.title || fallbackTitle;
  const options = {
    body: data.notification?.body || data.body || fallbackBody,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    data: {
      url: data.data?.url || data.url || '/',
      firebaseConfigured: false,
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
}

if (hasFirebaseConfig(firebaseConfig)) {
  self.firebase.initializeApp(firebaseConfig);
  const messaging = self.firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    const title = payload.notification?.title || 'リピベル';
    const options = {
      body: payload.notification?.body || '記録する時間です',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: {
        url: payload.data?.url || '/',
        firebaseConfigured: true,
      },
    };

    self.registration.showNotification(title, options);
  });
} else {
  self.addEventListener('push', showFallbackNotification);
}
