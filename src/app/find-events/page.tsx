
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

export default function FindEventsPage() {
  const [sortOption, setSortOption] = useState('recent');
  const [activeFilters, setActiveFilters] = useState<FilterState | null>(null);
  const firestore = useFirestore();

  const visibleEventsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'events'), where('status', 'in', ['published', 'pending']));
  }, [firestore]);

  const { data: allEvents, isLoading } = useCollection<Event>(visibleEventsQuery);

  const filteredEvents = useMemo(() => {
    if (!allEvents) return [];
    let eventsToDisplay = [...allEvents];

    // Sorting logic
    switch (sortOption) {
        case 'recent':
            eventsToDisplay.sort((a, b) => {
                if (a.createdAt && b.createdAt) {
                    return b.createdAt.getTime() - a.createdAt.getTime();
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
        // Default to true, and set to false if any filter doesn't match
        let isMatch = true;

        if (category && event.category.toLowerCase() !== category.toLowerCase()) {
          isMatch = false;
        }

        // Location filtering should be ANDed
        if (state && !(event.location?.toLowerCase() || '').includes(state.toLowerCase())) {
          isMatch = false;
        }
        if (district && !(event.location?.toLowerCase() || '').includes(district.toLowerCase())) {
          isMatch = false;
        }
        
        // The pincode/location specific search
        if (searchText && !(event.location?.toLowerCase() || '').includes(searchText.toLowerCase())) {
          isMatch = false;
        }

        // Tags/Keywords search. Every tag/keyword must be found somewhere in the event
        if (tags && tags.length > 0) {
          const keywordsMatch = tags.every(tag => {
            const lowerTag = tag.toLowerCase();
            return (
              (event.title?.toLowerCase() || '').includes(lowerTag) ||
              (event.description?.toLowerCase() || '').includes(lowerTag) ||
              (event.location?.toLowerCase() || '').includes(lowerTag) ||
              (event.category?.toLowerCase() || '').includes(lowerTag) ||
              (event.tags || []).some(eventTag => eventTag.toLowerCase().includes(lowerTag))
            );
          });
          if (!keywordsMatch) {
            isMatch = false;
          }
        }
        
        return isMatch;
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
                <EventCard key={event.id} event={event} />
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
    </div>
  );
}
