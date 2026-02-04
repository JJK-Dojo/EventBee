
'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Header from '@/components/header';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Activity,
  PlayCircle,
  StopCircle,
  Plus,
  Trash2,
  Download,
  Pencil,
  FileDown,
  Filter,
  BarChart,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Combobox } from '@/components/ui/combobox';
import { differenceInSeconds, formatDistanceStrict } from 'date-fns';
import {
  Bar,
  BarChart as RechartsBarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';

type Effort = {
  id: number;
  startTime: Date;
  endTime: Date;
  duration: number; // in seconds
  feature: string;
  notes: string;
};

const featureOptions = [
  { value: 'Authentication', label: 'Authentication' },
  { value: 'Event Creation', label: 'Event Creation' },
  { value: 'Admin Panel', label: 'Admin Panel' },
  { value: 'UI/UX Design', label: 'UI/UX Design' },
  { value: 'Database', label: 'Database' },
  { value: 'Testing', label: 'Testing' },
  { value: 'Documentation', label: 'Documentation' },
];

const filterOptions = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'this_week', label: 'This Week' },
  { value: 'this_month', label: 'This Month' },
];

const getInitialData = (): Effort[] => {
    const now = new Date();
    const data: Effort[] = [];
    for (let i = 180; i > 0; i--) {
        const date = new Date();
        date.setDate(now.getDate() - i);
        const startTime = new Date(date.setHours(9, Math.floor(Math.random() * 60), 0, 0));
        const duration = (Math.floor(Math.random() * 5) + 1) * 3600 + Math.floor(Math.random() * 3600); // 1-6 hours
        const endTime = new Date(startTime.getTime() + duration * 1000);
        data.push({
            id: 181 - i,
            startTime,
            endTime,
            duration,
            feature: featureOptions[Math.floor(Math.random() * featureOptions.length)].value,
            notes: `Worked on implementing core feature logic and fixing bugs. Day ${181 - i}.`
        });
    }
    return data;
};

const formatInIST = (date: Date | null) => {
    if (!date) return 'N/A';
    return date.toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
    });
};

const formatDateInIST = (date: Date) => {
  return date.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export default function EffortTrackerPage() {
  const { toast } = useToast();
  const [efforts, setEfforts] = useState<Effort[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [currentFeature, setCurrentFeature] = useState('');
  const [currentNotes, setCurrentNotes] = useState('');
  const [elapsedTime, setElapsedTime] = useState('00:00:00');
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentEffort, setCurrentEffort] = useState<Partial<Effort> | null>(null);

  const [dateFilter, setDateFilter] = useState('all');
  const [featureFilter, setFeatureFilter] = useState('');
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
    // getInitialData is now called inside useMemo for filteredEfforts initially
  }, []);
  
  // This will only run on the client side, preventing hydration errors
  useEffect(() => {
      if (hasMounted) {
          setEfforts(getInitialData());
      }
  }, [hasMounted]);

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isRecording && startTime) {
      interval = setInterval(() => {
        const now = new Date();
        const seconds = differenceInSeconds(now, startTime);
        const hours = Math.floor(seconds / 3600).toString().padStart(2, '0');
        const minutes = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
        const secs = (seconds % 60).toString().padStart(2, '0');
        setElapsedTime(`${hours}:${minutes}:${secs}`);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording, startTime]);

  const handleStart = () => {
    if (!currentFeature) {
        toast({ variant: 'destructive', title: 'Feature not selected', description: 'Please select a feature before starting the timer.' });
        return;
    }
    setIsRecording(true);
    setStartTime(new Date());
    setElapsedTime('00:00:00');
    toast({ title: 'Timer Started!', description: `Tracking time for: ${currentFeature}` });
  };

  const handleStop = () => {
    if (!startTime) return;
    const endTime = new Date();
    const duration = differenceInSeconds(endTime, startTime);
    const newId = efforts.length > 0 ? Math.max(...efforts.map(e => e.id)) + 1 : 1;

    const newEffort: Effort = {
      id: newId,
      startTime,
      endTime,
      duration,
      feature: currentFeature,
      notes: currentNotes,
    };
    setEfforts(prev => [newEffort, ...prev]);
    setIsRecording(false);
    setStartTime(null);
    setCurrentFeature('');
    setCurrentNotes('');
    toast({ title: 'Timer Stopped!', description: `Effort logged for ${formatDistanceStrict(endTime, startTime)}.` });
  };

  const filteredEfforts = useMemo(() => {
    const now = new Date();
    const today = now.setHours(0, 0, 0, 0);
    const weekStart = new Date(today).setDate(new Date(today).getDate() - new Date(today).getDay());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    const filtered = efforts.filter(effort => {
      const effortTime = effort.startTime.getTime();
      const dateCondition =
        dateFilter === 'all' ? true :
        dateFilter === 'today' ? effortTime >= today :
        dateFilter === 'this_week' ? effortTime >= weekStart :
        dateFilter === 'this_month' ? effortTime >= monthStart :
        false;

      const featureCondition = featureFilter ? effort.feature === featureFilter : true;
      
      return dateCondition && featureCondition;
    });

    // Sort by startTime in descending order (latest first)
    filtered.sort((a, b) => b.startTime.getTime() - a.startTime.getTime());

    return filtered;
  }, [efforts, dateFilter, featureFilter]);
  
  const handleOpenDialog = (effort?: Effort) => {
    if (effort) {
      setIsEditMode(true);
      setCurrentEffort({ ...effort });
    } else {
      setIsEditMode(false);
      const now = new Date();
      setCurrentEffort({
          startTime: now,
          endTime: new Date(now.getTime() + 3600 * 1000), // Default 1 hour
          feature: '',
          notes: ''
      });
    }
    setIsDialogOpen(true);
  };
  
  const handleSaveEffort = () => {
    if (!currentEffort || !currentEffort.startTime || !currentEffort.endTime || !currentEffort.feature) {
        toast({ variant: 'destructive', title: 'Missing Fields', description: 'Start time, end time, and feature are required.'});
        return;
    }

    const duration = differenceInSeconds(currentEffort.endTime, currentEffort.startTime);
    if (duration < 0) {
        toast({ variant: 'destructive', title: 'Invalid Dates', description: 'End time cannot be before start time.'});
        return;
    }
    
    if (isEditMode && currentEffort.id) {
        setEfforts(efforts.map(e => e.id === currentEffort.id ? {...currentEffort, duration} as Effort : e));
        toast({ title: 'Effort Updated' });
    } else {
        const newId = efforts.length > 0 ? Math.max(...efforts.map(e => e.id)) + 1 : 1;
        setEfforts([{ ...currentEffort, id: newId, duration } as Effort, ...efforts]);
        toast({ title: 'Effort Added' });
    }
    setIsDialogOpen(false);
  }

  const handleDelete = (id: number) => {
    setEfforts(efforts.filter(e => e.id !== id));
    toast({ variant: 'destructive', title: 'Effort Deleted' });
  };
  
  const handleExportCSV = () => {
    const headers = ['Date (IST)', 'Start Time (IST)', 'End Time (IST)', 'Duration (HH:MM:SS)', 'Feature', 'Notes'];
    const rows = filteredEfforts.map(e => {
        const durationFormatted = new Date(e.duration * 1000).toISOString().substr(11, 8);
        return [
            `"${formatDateInIST(e.startTime)}"`,
            `"${formatInIST(e.startTime).split(', ')[1]}"`,
            `"${formatInIST(e.endTime).split(', ')[1]}"`,
            durationFormatted,
            `"${e.feature}"`,
            `"${e.notes.replace(/"/g, '""')}"`,
        ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'effort-log.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const handleExportPDF = () => {
    window.print();
  };
  
  const summaryData = useMemo(() => {
    const totalSeconds = filteredEfforts.reduce((acc, e) => acc + e.duration, 0);
    const totalHours = totalSeconds / 3600;
    
    const effortByFeature: {[key: string]: number} = {};
    for (const effort of filteredEfforts) {
        effortByFeature[effort.feature] = (effortByFeature[effort.feature] || 0) + (effort.duration / 3600);
    }
    
    const chartData = Object.entries(effortByFeature)
        .map(([name, hours]) => ({ name, hours: parseFloat(hours.toFixed(2)) }))
        .sort((a,b) => b.hours - a.hours);

    return { totalHours, chartData };
  }, [filteredEfforts]);

  if (!hasMounted) {
    return null; // or a loading spinner
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background print:bg-white">
      <Header />
      <main className="flex-1" id="page-content">
        <div className="container mx-auto max-w-7xl px-4 py-8">
          <div className="mb-8">
            <h1 className="font-headline text-3xl md:text-4xl font-bold flex items-center gap-3">
              <Activity className="h-8 w-8 text-primary" />
              Time Recorder & Effort Tracking
            </h1>
            <p className="text-lg text-muted-foreground">
              A central log for monitoring productivity, feature development, and time utilization.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column: Timer & Summary */}
            <div className="lg:col-span-1 space-y-8">
                <Card className="print:hidden">
                    <CardHeader>
                        <CardTitle>Time Recorder</CardTitle>
                        <CardDescription>Start the timer to record a new work session.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>Feature Being Worked On</Label>
                            <Combobox items={featureOptions} value={currentFeature} onValueChange={setCurrentFeature} placeholder="Select feature..."/>
                        </div>
                        <div className="space-y-2">
                            <Label>Notes</Label>
                            <Textarea value={currentNotes} onChange={e => setCurrentNotes(e.target.value)} placeholder="What are you working on?"/>
                        </div>
                        {isRecording && (
                             <div className="rounded-lg bg-muted p-4 text-center">
                                <p className="text-sm text-muted-foreground">Elapsed Time</p>
                                <p className="font-mono text-4xl font-bold">{elapsedTime}</p>
                            </div>
                        )}
                    </CardContent>
                    <CardFooter>
                        {!isRecording ? (
                            <Button className="w-full" onClick={handleStart} disabled={!currentFeature}>
                                <PlayCircle className="mr-2 h-5 w-5" /> Start Recording
                            </Button>
                        ) : (
                             <Button className="w-full" variant="destructive" onClick={handleStop}>
                                <StopCircle className="mr-2 h-5 w-5" /> Stop Recording
                            </Button>
                        )}
                    </CardFooter>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><BarChart/>Effort Summary</CardTitle>
                        <CardDescription>Breakdown of hours based on current filters.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="text-center mb-6">
                            <p className="text-muted-foreground">Total Hours Logged</p>
                            <p className="text-4xl font-bold">{summaryData.totalHours.toFixed(2)}</p>
                        </div>
                        <h4 className="font-semibold mb-2 text-center">Hours per Feature</h4>
                         <ResponsiveContainer width="100%" height={250}>
                            <RechartsBarChart data={summaryData.chartData} layout="vertical" margin={{ left: 20 }}>
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 12 }}/>
                                <Tooltip cursor={{ fill: 'hsl(var(--muted))' }} formatter={(value) => `${Number(value).toFixed(2)} hrs`}/>
                                <Bar dataKey="hours" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={16}/>
                            </RechartsBarChart>
                         </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>

            {/* Right Column: Effort Log */}
            <div className="lg:col-span-2">
                 <Card>
                    <CardHeader>
                        <CardTitle>Effort Log</CardTitle>
                        <CardDescription>A record of all portal-related work sessions.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-4 print:hidden">
                            <div className="flex items-center gap-2">
                                <Filter className="h-5 w-5 text-muted-foreground"/>
                                <Combobox items={filterOptions} value={dateFilter} onValueChange={setDateFilter} />
                                <Combobox items={[{value: '', label: 'All Features'}, ...featureOptions]} value={featureFilter} onValueChange={setFeatureFilter} />
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="outline" onClick={handleExportCSV}><FileDown className="mr-2 h-4 w-4"/>CSV</Button>
                                <Button variant="outline" onClick={handleExportPDF}><FileDown className="mr-2 h-4 w-4"/>PDF</Button>
                                <Button onClick={() => handleOpenDialog()}><Plus className="mr-2 h-4 w-4"/>Add Manual</Button>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                        <Table>
                            <TableCaption className="print:hidden">Showing {filteredEfforts.length} of {efforts.length} effort logs.</TableCaption>
                            <TableHeader>
                            <TableRow>
                                <TableHead className="w-[180px]">Date (IST)</TableHead>
                                <TableHead>Feature</TableHead>
                                <TableHead>Duration</TableHead>
                                <TableHead className="hidden md:table-cell">Notes</TableHead>
                                <TableHead className="text-right print:hidden">Actions</TableHead>
                            </TableRow>
                            </TableHeader>
                            <TableBody>
                            {filteredEfforts.map((e) => (
                                <TableRow key={e.id}>
                                    <TableCell className="font-mono text-xs">{formatDateInIST(e.startTime)}</TableCell>
                                    <TableCell className="font-medium">{e.feature}</TableCell>
                                    <TableCell>{formatDistanceStrict(new Date(0), new Date(e.duration * 1000))}</TableCell>
                                    <TableCell className="hidden md:table-cell text-xs text-muted-foreground truncate max-w-xs">{e.notes}</TableCell>
                                    <TableCell className="text-right print:hidden">
                                        <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(e)}><Pencil className="h-4 w-4"/></Button>
                                        <Button variant="ghost" size="icon" onClick={() => handleDelete(e.id)}><Trash2 className="h-4 w-4 text-destructive"/></Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                            </TableBody>
                        </Table>
                        </div>
                    </CardContent>
                </Card>
            </div>
          </div>
        </div>
      </main>
      
      {/* Dialog for Add/Edit */}
       <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
              <DialogHeader>
                  <DialogTitle>{isEditMode ? 'Edit Effort Log' : 'Add Manual Effort'}</DialogTitle>
                  <DialogDescription>
                      Fill in the details for the work session below.
                  </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label>Start Date & Time (IST)</Label>
                        <Input type="datetime-local" value={currentEffort?.startTime ? new Date(currentEffort.startTime.getTime() - (currentEffort.startTime.getTimezoneOffset() * 60000)).toISOString().slice(0, -1) : ''}
                               onChange={e => setCurrentEffort({...currentEffort, startTime: new Date(e.target.value) })}/>
                    </div>
                    <div className="space-y-2">
                        <Label>End Date & Time (IST)</Label>
                        <Input type="datetime-local" value={currentEffort?.endTime ? new Date(currentEffort.endTime.getTime() - (currentEffort.endTime.getTimezoneOffset() * 60000)).toISOString().slice(0, -1) : ''}
                               onChange={e => setCurrentEffort({...currentEffort, endTime: new Date(e.target.value) })}/>
                    </div>
                  </div>
                  <div className="space-y-2">
                        <Label>Feature</Label>
                        <Combobox items={featureOptions} value={currentEffort?.feature} onValueChange={val => setCurrentEffort({...currentEffort, feature: val})} placeholder="Select feature..."/>
                  </div>
                  <div className="space-y-2">
                       <Label>Notes</Label>
                       <Textarea value={currentEffort?.notes} onChange={e => setCurrentEffort({...currentEffort, notes: e.target.value})} placeholder="What did you work on?"/>
                  </div>
              </div>
              <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                  <Button onClick={handleSaveEffort}>Save Effort</Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>
      
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #page-content,
          #page-content * {
            visibility: visible;
          }
          #page-content {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .print\\:hidden {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}

