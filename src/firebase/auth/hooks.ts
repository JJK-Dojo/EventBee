
'use client';

import { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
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
        status: 'active',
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
  const firestore = useFirestore();
  const [error, setError] = useState<string | null>(null);

  const signIn = async (email: string, password: string) => {
    try {
      // First, check if the user exists and is active
      const userQuery = query(collection(firestore, "users"), where("email", "==", email));
      const userSnap = await getDocs(userQuery);
      if (userSnap.empty) {
        setError("No account found with that email. Would you like to sign up?");
        return false;
      }
      const userData = userSnap.docs[0].data();
      if (userData.status === 'inactive') {
        setError("Your account is inactive. Please contact an administrator.");
        return false;
      }

      await signInWithEmailAndPassword(auth, email, password);
      setError(null);
      return true;
    } catch (e: any) {
      switch (e.code) {
        case 'auth/user-not-found':
        case 'auth/invalid-email':
          setError("No account found with that email. Would you like to sign up?");
          break;
        case 'auth/wrong-password':
          setError("Incorrect password. Please try again.");
          break;
        case 'auth/too-many-requests':
          setError("Access to this account has been temporarily disabled due to many failed login attempts. You can try again later.");
          break;
        default:
          setError(e.message);
          break;
      }
      return false;
    }
  };

  return { signIn, error };
}

export function useSignInWithGoogle() {
    const auth = useAuth();
    const [error, setError] = useState<string | null>(null);

    const signInWithGoogle = async () => {
        const provider = new GoogleAuthProvider();
        provider.addScope('profile');
        provider.addScope('email');
        try {
            await signInWithPopup(auth, provider);
            setError(null);
            return true;
        } catch (e: any) {
             if (e.code === 'auth/unauthorized-domain') {
                const domain = window.location.host;
                const errorMessage = `CONFIGURATION ERROR: The domain "${domain}" is not authorized. Please add it to the 'Authorized domains' list in your Firebase Authentication settings.`;
                setError(errorMessage);
            } else {
                setError(e.message);
            }
            return false;
        }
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
