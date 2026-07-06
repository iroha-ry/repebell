import { getAuth, type Auth } from 'firebase/auth';
import { getFirebaseApp } from './firebaseApp';

export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp());
}
