import { getFirestore, type Firestore } from 'firebase/firestore';
import { getFirebaseApp } from './firebaseApp';

export function getFirebaseFirestore(): Firestore {
  return getFirestore(getFirebaseApp());
}
