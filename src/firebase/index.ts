'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore'

// This function initializes Firebase.
export function initializeFirebase() {
  // Standard initialization: create the app if it doesn't exist.
  const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
  
  return getSdks(app);
}

export function getSdks(firebaseApp: FirebaseApp) {
  const auth = getAuth(firebaseApp);
  const firestore = getFirestore(firebaseApp);
  
  // Enable offline persistence for Firestore.
  // This must be done before any other Firestore operations.
  enableIndexedDbPersistence(firestore)
    .catch((err) => {
      if (err.code == 'failed-precondition') {
        // This can happen if multiple tabs are open, as persistence can only be enabled in one.
        console.warn("Firestore offline persistence could not be enabled, likely due to multiple tabs being open.");
      } else if (err.code == 'unimplemented') {
        // The browser does not support all features required for persistence.
        console.warn("This browser does not support all of the features required to enable Firestore persistence.");
      }
    });
    
  return {
    firebaseApp,
    auth,
    firestore
  };
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './auth/use-user';
export * from './errors';
export * from './error-emitter';
