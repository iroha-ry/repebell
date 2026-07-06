import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const envPath = resolve('.env');
const sourcePath = resolve('public/firebase-messaging-sw.js');
const outputPath = resolve('dist/firebase-messaging-sw.js');

const requiredKeys = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_MEASUREMENT_ID',
];

const env = existsSync(envPath) ? parseEnv(readFileSync(envPath, 'utf8')) : {};
let serviceWorker = readFileSync(sourcePath, 'utf8');

for (const key of requiredKeys) {
  const value = env[key] ?? process.env[key] ?? '';
  if (!value) {
    throw new Error(`${key} is required to build firebase-messaging-sw.js`);
  }

  serviceWorker = serviceWorker.replaceAll(`__${key}__`, escapeJavaScriptString(value));
}

writeFileSync(outputPath, serviceWorker);

function parseEnv(source) {
  const values = {};

  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();
    values[key] = unquote(value);
  }

  return values;
}

function unquote(value) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }

  return value;
}

function escapeJavaScriptString(value) {
  return value.replaceAll('\\', '\\\\').replaceAll("'", "\\'");
}
