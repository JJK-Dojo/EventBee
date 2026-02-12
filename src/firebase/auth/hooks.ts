'use client';

import { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithRedirect,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useAuth, useFirestore } from '../provider';

export function useSignUp() {
  const auth = useAuth();
  const firestore = useFirestore();
  const [error, setError] = useState<string | null>(null);

  const signUp = async (email: string, password: string, profileData: { firstName: string; lastName: string; }) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      const displayName = `${profileData.firstName} ${profileData.lastName}`;
      await updateProfile(user, { displayName });

      const userDocRef = doc(firestore, 'users', user.uid);
      await setDoc(userDocRef, {
        id: user.uid,
        uid: user.uid,
        email: user.email,
        displayName: displayName,
        firstName: profileData.firstName,
        lastName: profileData.lastName,
        createdAt: new Date().toISOString(),
        role: 'user',
      });

      setError(null);
      return true;
    } catch (e: any) {
      setError(e.message);
      return false;
    }
  };

  return { signUp, error };
}

export function useSignInWithEmailAndPassword() {
  const auth = useAuth();
  const [error, setError] = useState<string | null>(null);

  const signIn = async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      setError(null);
      return true;
    } catch (e: any) {
      setError(e.message);
      return false;
    }
  };

  return { signIn, error };
}

export function useSignInWithGoogle() {
    const auth = useAuth();
    const [error, setError] = useState<string | null>(null);

    const signInWithGoogle = () => {
        const provider = new GoogleAuthProvider();
        provider.addScope('profile');
        provider.addScope('email');
        signInWithRedirect(auth, provider)
            .catch((e: any) => {
                // This will only catch immediate errors, not errors after redirect.
                // Post-redirect errors are handled by getRedirectResult in the provider.
                setError(e.message);
            });
    };
    return { signInWithGoogle, error };
}

export function useSignOut() {
  const auth = useAuth();
  const [error, setError] = useState<string | null>(null);

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
    } catch (e: any) {
      setError(e.message);
    }
  };

  return { signOut, error };
}
