'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircle } from 'lucide-react';
import Header from '@/components/header';

export default function DeprecatedUserDashboardPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/user-dashboard-New');
  }, [router]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <Header />
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <LoaderCircle className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Redirecting to the new dashboard...</p>
        </div>
      </main>
    </div>
  );
}
