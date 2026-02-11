'use client';

import React, { useMemo, type ReactNode, useEffect } from 'react';
import { FirebaseProvider } from '@/firebase/provider';
import { initializeFirebase } from '@/firebase';
import { firebaseConfig } from './config';

function FirebaseConfigError() {
  return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-background p-8 font-sans">
          <div className="w-full max-w-2xl rounded-lg border bg-card p-8 text-center shadow-lg">
              <h1 className="mb-4 text-2xl font-semibold text-destructive">
                  Firebase Configuration Missing
              </h1>
              <p className="mb-6 text-muted-foreground">
                  Your application cannot connect to the backend because the Firebase configuration is incomplete.
              </p>
              <p className="mb-2">Please update the file below with the credentials from your Firebase project settings:</p>
              <code className="mb-6 inline-block rounded-md border bg-muted px-3 py-1 font-mono text-foreground">
                  src/firebase/config.ts
              </code>
              <p className="text-sm text-muted-foreground">
                  After updating the file, the app will automatically reload.
              </p>
          </div>
      </div>
  );
}


interface FirebaseClientProviderProps {
  children: ReactNode;
}

export function FirebaseClientProvider({ children }: FirebaseClientProviderProps) {
  // Check for placeholder config directly. This check is cheap and doesn't need useMemo.
  const isConfigured = !!firebaseConfig && !!firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith('PASTE_YOUR_');

  const firebaseServices = useMemo(() => {
    if (!isConfigured) return null;
    return initializeFirebase();
  }, [isConfigured]);
  
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js').then(registration => {
          console.log('Service Worker registered with scope:', registration.scope);
        }).catch(error => {
          console.error('Service Worker registration failed:', error);
        });
      });
    }
  }, []);

  if (!isConfigured || !firebaseServices) {
    // If not configured, show a prominent error message and don't render the rest of the app.
    return <FirebaseConfigError />;
  }
  
  return (
    <FirebaseProvider
      firebaseApp={firebaseServices.firebaseApp}
      auth={firebaseServices.auth}
      firestore={firebaseServices.firestore}
    >
      {children}
    </FirebaseProvider>
  );
}
