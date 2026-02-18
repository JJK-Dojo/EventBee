'use client';

import { firebaseConfig } from './firebase/config';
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
  // A try-catch block is used to gracefully handle errors during hot-reloads
  // in development, where Firestore might already be initialized.
  try {
    enableIndexedDbPersistence(firestore)
      .catch((err) => {
        if (err.code == 'failed-precondition') {
          // This can happen if multiple tabs are open, as persistence can only be enabled in one.
          // This is a warning, not a critical error.
          console.warn("Firestore offline persistence could not be enabled, likely due to multiple tabs being open.");
        } else if (err.code == 'unimplemented') {
          // The browser does not support all of the features required to enable Firestore persistence.
          console.warn("This browser does not support all of the features required to enable Firestore persistence.");
        }
      });
  } catch (error: any) {
    if (error.code !== 'failed-precondition') {
      // Re-throw any other unexpected errors.
      throw error;
    }
    // If the error is 'failed-precondition', we can safely ignore it.
    // This happens during hot-reloading in Next.js development.
    console.warn("Firestore persistence failed to initialize. This is common during development with hot-reloading.");
  }
    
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
