
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { getFunctions, httpsCallable, HttpsCallableResult } from 'firebase/functions';
import { useFirestore, useFirebaseApp, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, getDocs, query, orderBy, Timestamp } from 'firebase/firestore';
import { LoaderCircle, Rocket, List, ExternalLink, Activity } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

type TestReport = {
    id: string;
    time: Timestamp;
    status: 'Success' | 'Failure';
    playwrightReportUrl: string | null;
    lighthouseReportUrl: string | null;
    rawLog: string;
    errorLog?: string;
};

export default function PortalQAPage() {
    const app = useFirebaseApp();
    const functions = getFunctions(app, 'us-central1');
    const firestore = useFirestore();
    const { toast } = useToast();
    
    const [isLoading, setIsLoading] = useState(false);
    const [isFetchingReports, setIsFetchingReports] = useState(true);
    const [reports, setReports] = useState<TestReport[]>([]);
    
    const runTests = httpsCallable(functions, 'runPortalTests');

    const loadReports = useCallback(() => {
        if (!firestore) return;
        setIsFetchingReports(true);
        const reportsQuery = query(collection(firestore, "testReports"), orderBy("time", "desc"));

        getDocs(reportsQuery)
            .then((snap) => {
                const reportData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as TestReport));
                setReports(reportData);
                setIsFetchingReports(false);
            })
            .catch((serverError) => {
                const permissionError = new FirestorePermissionError({
                    path: 'testReports',
                    operation: 'list',
                });
                errorEmitter.emit('permission-error', permissionError);

                toast({
                    variant: 'destructive',
                    title: 'Failed to load reports',
                    description: 'You may not have permission to view reports.'
                });
                setIsFetchingReports(false);
            });
    }, [firestore, toast]);

    useEffect(() => {
        loadReports();
    }, [loadReports]);

    const handleRunTests = async () => {
        setIsLoading(true);
        toast({
            title: 'Test run initiated...',
            description: 'This process can take up to 5 minutes. The report list will refresh upon completion.',
            duration: 10000,
        });
        try {
            const result = await runTests() as HttpsCallableResult<any>;
            toast({
                title: 'Tests Completed Successfully!',
                description: `Report ID: ${result.data.reportId}.`,
            });
        } catch (error: any) {
            console.error("RunTests failed:", error.details?.message || error.message || error);
            toast({
                variant: 'destructive',
                title: 'Test Run Failed',
                description: error.details?.message || error.message || 'An unknown error occurred. Check the console for details.',
            });
        } finally {
            await loadReports();
            setIsLoading(false);
        }
    };
    
    const formatTimestamp = (time: Timestamp) => {
        if (!time) return 'N/A';
        return time.toDate().toLocaleString();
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
                                Run end-to-end Playwright tests and Lighthouse performance audits on demand using a Cloud Function. Reports are saved to Firebase Storage.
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
                                This will trigger the `runPortalTests` Cloud Function, which may take several minutes.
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
                            {isFetchingReports ? (
                                <div className="flex items-center justify-center py-12">
                                    <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
                                </div>
                            ) : reports.length === 0 ? (
                                <div className="py-12 text-center rounded-lg border-2 border-dashed">
                                    <p className="text-lg font-semibold">No reports found</p>
                                    <p className="text-muted-foreground">
                                        Run the QA suite to generate a new report.
                                    </p>
                                </div>
                            ) : (
                               <div className="space-y-4">
                                   {reports.map(report => (
                                     <Card key={report.id} className="p-4">
                                         <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                                             <div className="flex items-center gap-4">
                                                {report.status === 'Success' ? 
                                                    <Badge>Success</Badge> : 
                                                    <Badge variant="destructive">Failure</Badge>
                                                }
                                                <p className="text-sm text-muted-foreground">{formatTimestamp(report.time)}</p>
                                             </div>
                                             <div className="flex items-center gap-2">
                                                {report.playwrightReportUrl && (
                                                     <Button asChild variant="outline" size="sm">
                                                        <a href={report.playwrightReportUrl} target="_blank" rel="noopener noreferrer">
                                                            Playwright Report <ExternalLink className="ml-2 h-4 w-4"/>
                                                        </a>
                                                     </Button>
                                                )}
                                                {report.lighthouseReportUrl && (
                                                     <Button asChild variant="outline" size="sm">
                                                        <a href={report.lighthouseReportUrl} target="_blank" rel="noopener noreferrer">
                                                            Lighthouse Report <ExternalLink className="ml-2 h-4 w-4"/>
                                                        </a>
                                                     </Button>
                                                )}
                                                <Dialog>
                                                    <DialogTrigger asChild>
                                                        <Button variant="ghost" size="sm"><Activity className="mr-2 h-4 w-4" /> View Raw Log</Button>
                                                    </DialogTrigger>
                                                    <DialogContent className="max-w-4xl">
                                                        <DialogHeader>
                                                            <DialogTitle>Test Log - {formatTimestamp(report.time)}</DialogTitle>
                                                        </DialogHeader>
                                                        <pre className="mt-4 h-[60vh] w-full overflow-auto whitespace-pre-wrap rounded-md bg-muted p-4 font-mono text-sm">
                                                            <code>{report.rawLog || 'No stdout log.'}</code>
                                                            {report.errorLog && <><hr className="my-4" /><strong>Errors/Warnings:</strong><br/>{report.errorLog}</>}
                                                        </pre>
                                                    </DialogContent>
                                                </Dialog>
                                             </div>
                                         </div>
                                     </Card>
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
