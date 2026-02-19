'use client';

import { firebaseConfig } from './firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore'

// This function initializes Firebase.
export function initializeFirebase() {
  // Standard initialization: create the app if it doesn't exist.
  const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
  
  return getSdks(app);
}

export function getSdks(firebaseApp: FirebaseApp) {
  const auth = getAuth(firebaseApp);
  const firestore = getFirestore(firebaseApp);
    
  return {
    firebaseApp,
    auth,
    firestore
  };
}

export * from './firebase/provider';
export * from './firebase/client-provider';
export * from './firebase/firestore/use-collection';
export * from './firebase/firestore/use-doc';
export * from './firebase/firestore/use-user-events';
export * from './firebase/auth/use-user';
export * from './firebase/auth/hooks';
export * from './firebase/errors';
export * from './firebase/error-emitter';
