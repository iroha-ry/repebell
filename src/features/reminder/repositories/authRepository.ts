import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getFirebaseAuth } from '../../../firebase/firebaseAuth';
import { getFirebaseFirestore } from '../../../firebase/firebaseFirestore';

export type AuthUserProfile = {
  uid: string;
  email: string | null;
};

export function subscribeAuthUser(
  onUser: (user: AuthUserProfile | null) => void,
  onError: (error: Error) => void,
) {
  const auth = getFirebaseAuth();

  return onAuthStateChanged(
    auth,
    async (firebaseUser) => {
      try {
        if (!firebaseUser) {
          onUser(null);
          return;
        }

        await upsertUserDocument(firebaseUser);
        onUser(toAuthUserProfile(firebaseUser));
      } catch (error) {
        onError(toError(error));
      }
    },
    (error) => {
      onError(toError(error));
    },
  );
}

export async function signUpWithEmail(email: string, password: string) {
  const auth = getFirebaseAuth();
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await upsertUserDocument(credential.user);
  return toAuthUserProfile(credential.user);
}

export async function signInWithEmail(email: string, password: string) {
  const auth = getFirebaseAuth();
  const credential = await signInWithEmailAndPassword(auth, email, password);
  await upsertUserDocument(credential.user);
  return toAuthUserProfile(credential.user);
}

export async function signOutAuthUser() {
  await signOut(getFirebaseAuth());
}

async function upsertUserDocument(user: User) {
  const firestore = getFirebaseFirestore();
  const userDocRef = doc(firestore, 'users', user.uid);
  const userSnapshot = await getDoc(userDocRef);
  const now = serverTimestamp();

  await setDoc(
    userDocRef,
    {
      ...(userSnapshot.exists() ? {} : { createdAt: now }),
      email: user.email ?? '',
      updatedAt: now,
      lastSeenAt: now,
    },
    { merge: true },
  );
}

function toAuthUserProfile(user: User): AuthUserProfile {
  return {
    uid: user.uid,
    email: user.email,
  };
}

function toError(error: unknown) {
  if (error instanceof Error) {
    return error;
  }

  return new Error('認証に失敗しました');
}
