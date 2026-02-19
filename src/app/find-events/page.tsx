'use client';

import React, { useState, useMemo } from 'react';
import EventCard from '@/components/event-card';
import EventFilters from '@/components/event-filters';
import Header from '@/components/header';
import type { Event } from '@/lib/types';
import type { FilterState } from '@/components/event-filters';
import { Skeleton } from '@/components/ui/skeleton';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import Image from 'next/image';


export default function FindEventsPage() {
  const [sortOption, setSortOption] = useState('recent');
  const [activeFilters, setActiveFilters] = useState<FilterState | null>(null);
  const firestore = useFirestore();
  const [selectedEventForGallery, setSelectedEventForGallery] = useState<Event | null>(null);

  const visibleEventsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'events'), where('status', 'in', ['published', 'pending']));
  }, [firestore]);

  const { data: allEvents, isLoading } = useCollection<Event>(visibleEventsQuery);

  const handleImageClick = (event: Event, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedEventForGallery(event);
  };

  const filteredEvents = useMemo(() => {
    if (!allEvents) return [];
    let eventsToDisplay = [...allEvents];

    // Sorting logic
    switch (sortOption) {
        case 'recent':
            eventsToDisplay.sort((a, b) => {
                if (a.createdAt && b.createdAt) {
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                }
                return 0;
            });
            break;
        case 'date':
             eventsToDisplay.sort((a, b) => {
                if (a.date && b.date) {
                    return new Date(a.date).getTime() - new Date(b.date).getTime();
                }
                return 0;
             });
            break;
        default:
             eventsToDisplay.sort((a, b) => {
                if (a.createdAt && b.createdAt) {
                    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                }
                return 0;
            });
    }

    if (activeFilters) {
      const { category, state, district, searchText, tags } = activeFilters;
      
      eventsToDisplay = eventsToDisplay.filter(event => {
        const lowerCategory = category.toLowerCase();
        const lowerState = state.toLowerCase();
        const lowerDistrict = district.toLowerCase();
        const lowerSearchText = searchText.toLowerCase();

        if (lowerCategory && !(event.category?.toLowerCase() || '').includes(lowerCategory)) {
          return false;
        }
        
        const locationLower = event.location?.toLowerCase() || '';
        if (lowerState && !locationLower.includes(lowerState)) {
          return false;
        }
        if (lowerDistrict && !locationLower.includes(lowerDistrict)) {
          return false;
        }
        if (lowerSearchText && !locationLower.includes(lowerSearchText)) {
            return false;
        }
        
        if (tags && tags.length > 0) {
          const keywordsMatch = tags.every(tag => {
            const lowerTag = tag.toLowerCase();
            return (
              (event.title?.toLowerCase() || '').includes(lowerTag) ||
              (event.description?.toLowerCase() || '').includes(lowerTag) ||
              locationLower.includes(lowerTag) ||
              (event.category?.toLowerCase() || '').includes(lowerTag) ||
              (event.tags || []).some(eventTag => eventTag.toLowerCase().includes(lowerTag))
            );
          });
          if (!keywordsMatch) {
            return false;
          }
        }
        
        return true;
      });
    }
    
    return eventsToDisplay;
  }, [allEvents, activeFilters, sortOption]);


  const handleFilter = (filters: FilterState) => {
    setActiveFilters(filters);
  };

  const handleSort = (sortValue: string) => {
    setSortOption(sortValue);
  }
  
  const imagesForGallery = selectedEventForGallery?.imageUrls?.length 
    ? selectedEventForGallery.imageUrls 
    : (selectedEventForGallery?.imageUrl ? [selectedEventForGallery.imageUrl] : []);

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <Header />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          <div className="mb-8">
            <h1 className="mb-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl font-headline">
              Find Your Next Experience
            </h1>
            <p className="text-lg text-muted-foreground">
              Hyperlocal events for your city, curated for students & young professionals.
            </p>
          </div>
          <EventFilters onFilter={handleFilter} onSortChange={handleSort} />
          {isLoading ? (
             <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="space-y-4">
                        <Skeleton className="h-48 w-full" />
                        <Skeleton className="h-4 w-1/4" />
                        <Skeleton className="h-6 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                    </div>
                ))}
             </div>
          ) : filteredEvents.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filteredEvents.map((event) => (
                <EventCard key={event.id} event={event} onImageClick={handleImageClick} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <p className="text-lg font-semibold text-foreground">No Events Found</p>
              <p className="text-muted-foreground">Try adjusting your filters or searching for something else.</p>
            </div>
          )}
        </div>
      </main>

       <Dialog open={!!selectedEventForGallery} onOpenChange={(isOpen) => !isOpen && setSelectedEventForGallery(null)}>
        <DialogContent className="max-w-3xl">
            <DialogHeader>
                <DialogTitle>{selectedEventForGallery?.title}</DialogTitle>
            </DialogHeader>
            {selectedEventForGallery && imagesForGallery.length > 0 && (
                <Carousel>
                    <CarouselContent>
                        {imagesForGallery.map((img, index) => (
                            <CarouselItem key={index}>
                                <div className="relative aspect-video">
                                    <Image src={img} alt={`${selectedEventForGallery.title} image ${index+1}`} fill className="object-contain" />
                                </div>
                            </CarouselItem>
                        ))}
                    </CarouselContent>
                    {imagesForGallery.length > 1 && (
                        <>
                            <CarouselPrevious />
                            <CarouselNext />
                        </>
                    )}
                </Carousel>
            )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
