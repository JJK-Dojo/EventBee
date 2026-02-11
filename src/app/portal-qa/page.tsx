
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { getFunctions, httpsCallable, HttpsCallableResult } from 'firebase/functions';
import { useFirestore, useFirebaseApp } from '@/firebase';
import { collection, getDocs, query, orderBy, Timestamp } from 'firebase/firestore';
import { LoaderCircle, Rocket, List, FileText } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

type TestReport = {
    id: string;
    time: string | Timestamp;
    log: string;
    stderr?: string;
};

export default function PortalQAPage() {
    const app = useFirebaseApp();
    const functions = getFunctions(app, 'us-central1'); // Specify region if needed
    const firestore = useFirestore();
    const { toast } = useToast();
    
    const [isLoading, setIsLoading] = useState(false);
    const [reports, setReports] = useState<TestReport[]>([]);
    
    const runTests = httpsCallable(functions, 'runPortalTests');

    const loadReports = useCallback(async () => {
        if (!firestore) return;
        try {
            const reportsQuery = query(collection(firestore, "testReports"), orderBy("time", "desc"));
            const snap = await getDocs(reportsQuery);
            const reportData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as TestReport));
            setReports(reportData);
        } catch (error) {
            console.error("Error loading reports:", error);
            toast({
                variant: 'destructive',
                title: 'Failed to load reports',
                description: 'Could not fetch test reports from Firestore.'
            });
        }
    }, [firestore, toast]);

    useEffect(() => {
        loadReports();
    }, [loadReports]);

    const handleRunTests = async () => {
        setIsLoading(true);
        toast({
            title: 'Test run initiated...',
            description: 'This process can take a minute. The report list will refresh upon completion.',
            duration: 5000,
        });
        try {
            const result: HttpsCallableResult<any> = await runTests();
            toast({
                title: 'Tests Completed!',
                description: `Report saved successfully. ID: ${result.data.reportId}`,
            });
        } catch (error: any) {
            console.error("Cloud function error:", error);
            toast({
                variant: 'destructive',
                title: 'Test Run Failed',
                description: error.message || 'An unknown error occurred while running tests.',
            });
        } finally {
            await loadReports();
            setIsLoading(false);
        }
    };
    
    const formatTimestamp = (time: string | Timestamp) => {
        if (time instanceof Timestamp) {
            return time.toDate().toLocaleString();
        }
        return new Date(time).toLocaleString();
    };

    return (
        <div className="flex min-h-screen w-full flex-col bg-background">
            <Header />
            <main className="flex-1">
                <div className="container mx-auto max-w-4xl px-4 py-8 space-y-8">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-2xl md:text-3xl">
                                <Rocket className="h-8 w-8 text-primary" />
                                Automated Portal QA
                            </CardTitle>
                            <CardDescription>
                                Run end-to-end Playwright tests and Lighthouse performance audits on demand using a Cloud Function.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button onClick={handleRunTests} disabled={isLoading} size="lg">
                                {isLoading ? (
                                    <LoaderCircle className="mr-2 h-5 w-5 animate-spin" />
                                ) : (
                                    <Rocket className="mr-2 h-5 w-5" />
                                )}
                                Run Full QA Suite
                            </Button>
                        </CardContent>
                        <CardFooter>
                            <p className="text-xs text-muted-foreground">
                                This will trigger the `runPortalTests` Cloud Function.
                            </p>
                        </CardFooter>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <List className="h-6 w-6 text-primary" />
                                Test Reports
                            </CardTitle>
                             <CardDescription>
                                A history of all completed test runs.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {reports.length === 0 && !isLoading ? (
                                <div className="py-12 text-center rounded-lg border-2 border-dashed">
                                    <p className="text-lg font-semibold">No reports found</p>
                                    <p className="text-muted-foreground">
                                        Run the QA suite to generate a new report.
                                    </p>
                                </div>
                            ) : (
                               <div className="space-y-3">
                                   {reports.map(report => (
                                     <Dialog key={report.id}>
                                         <DialogTrigger asChild>
                                             <div className="flex items-center justify-between rounded-lg border p-4 cursor-pointer hover:bg-muted/50 transition-colors">
                                                 <div className="flex items-center gap-3">
                                                     <FileText className="h-5 w-5 text-muted-foreground"/>
                                                     <div>
                                                        <p className="font-semibold">Test Report</p>
                                                        <p className="text-sm text-muted-foreground">{formatTimestamp(report.time)}</p>
                                                     </div>
                                                 </div>
                                                 <Button variant="outline" size="sm">View Log</Button>
                                             </div>
                                         </DialogTrigger>
                                         <DialogContent className="max-w-4xl">
                                             <DialogHeader>
                                                 <DialogTitle>Test Log - {formatTimestamp(report.time)}</DialogTitle>
                                                 <DialogDescription>Full output from the `npm run qa` command.</DialogDescription>
                                             </DialogHeader>
                                             <pre className="mt-4 h-[60vh] w-full overflow-auto whitespace-pre-wrap rounded-md bg-muted p-4 font-mono text-sm">
                                                 <code>{report.log}</code>
                                                 {report.stderr && <><hr className="my-4" /><strong>Errors/Warnings:</strong><br/>{report.stderr}</>}
                                             </pre>
                                         </DialogContent>
                                     </Dialog>
                                   ))}
                               </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
