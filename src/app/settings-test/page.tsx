'use client';

import { useMemo } from 'react';
import { doc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useDoc } from '@/firebase/firestore/use-doc';

export default function SettingsTestPage() {
  const firestore = useFirestore();

  const settingsRef = useMemo(() => doc(firestore, 'settings', 'global'), [firestore]);

  const { data: settings, isLoading, error } = useDoc(settingsRef);

  if (isLoading) return <div>Loading settings...</div>;
  if (error) return <div>Error: {error.message}</div>;
  if (!settings) return <div>No settings found.</div>;

  return (
    <div style={{ padding: '2rem' }}>
      <h1>Global Settings</h1>
      <pre>{JSON.stringify(settings, null, 2)}</pre>
    </div>
  );
}