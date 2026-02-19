'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Globe } from 'lucide-react';

type PreviewData = {
    url: string;
    title: string;
    description: string;
    image: string;
    siteName: string;
};

export default function LinkPreviewCard({ url }: { url: string }) {
    const [data, setData] = useState<PreviewData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!url) return;

        const fetchPreview = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const response = await fetch(`/api/link-preview?url=${encodeURIComponent(url)}`);
                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.error || 'Failed to fetch preview');
                }
                const previewData = await response.json();
                setData(previewData);
            } catch (e: any) {
                setError(e.message);
            } finally {
                setIsLoading(false);
            }
        };

        fetchPreview();
    }, [url]);

    if (isLoading) {
        return (
            <Card className="p-3 w-full">
                <div className="flex items-center space-x-4">
                    <Skeleton className="h-20 w-20" />
                    <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                    </div>
                </div>
            </Card>
        );
    }

    if (error || !data || !data.title) {
        return (
             <a href={url} target="_blank" rel="noopener noreferrer" className="block group">
                <Card className="p-3 hover:bg-muted transition-colors">
                    <div className="flex items-center gap-3">
                        <Globe className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                        <div className="min-w-0">
                            <p className="text-sm font-medium truncate group-hover:underline">{url}</p>
                            <p className="text-xs text-destructive truncate">{error || 'Could not load preview'}</p>
                        </div>
                    </div>
                </Card>
            </a>
        );
    }

    return (
        <a href={url} target="_blank" rel="noopener noreferrer" className="block group">
            <Card className="overflow-hidden transition-shadow hover:shadow-md h-full">
                <div className="flex">
                    {data.image && (
                        <div className="relative h-28 w-28 flex-shrink-0 bg-muted">
                            <Image src={data.image} alt={data.title} fill className="object-cover" />
                        </div>
                    )}
                    <div className="p-3 min-w-0 flex flex-col justify-center">
                        <p className="text-xs text-muted-foreground truncate">{data.siteName || new URL(data.url).hostname}</p>
                        <p className="font-semibold text-sm truncate group-hover:underline">{data.title}</p>
                        <p className="text-xs text-muted-foreground line-clamp-2">{data.description}</p>
                    </div>
                </div>
            </Card>
        </a>
    );
}
