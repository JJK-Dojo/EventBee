
import Link from 'next/link';
import Image from 'next/image';
import { format } from 'date-fns';
import { CalendarDays, MapPin, Images as ImagesIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import type { Event } from '@/lib/types';

export default function EventCard({ event, onImageClick }: { event: Event, onImageClick: (event: Event, e: React.MouseEvent) => void; }) {
  const images = event.imageUrls?.length ? event.imageUrls : (event.imageUrl ? [event.imageUrl] : []);

  return (
    <Card className="h-full overflow-hidden transition-all duration-300 ease-in-out hover:shadow-xl hover:-translate-y-1 flex flex-col">
      <CardHeader className="p-0">
        <div className="relative h-48 w-full group/image cursor-pointer" onClick={(e) => {
            if (images.length > 0) {
                e.preventDefault();
                e.stopPropagation();
                onImageClick(event, e);
            }
        }}>
          {images.length > 0 ? (
              <Image
              src={images[0]}
              alt={event.title}
              fill
              className="object-cover transition-transform duration-300 group-hover/image:scale-105"
              data-ai-hint={event.imageHint}
              />
          ) : (
              <div className="h-full w-full bg-muted flex items-center justify-center text-muted-foreground">
                  No Image
              </div>
          )}
          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover/image:opacity-100 transition-opacity" />
          {images.length > 1 && (
              <Badge variant="secondary" className="absolute bottom-2 right-2 flex items-center gap-1">
                  <ImagesIcon className="h-3 w-3" />
                  {images.length}
              </Badge>
          )}
        </div>
      </CardHeader>
      <Link href={`/events/${event.id}`} className="group/content flex flex-col flex-grow">
        <CardContent className="p-4 flex-grow">
          <div className="flex justify-between items-center mb-2">
          <Badge variant="secondary">{event.category}</Badge>
          </div>
        <h3 className="mb-2 truncate font-headline text-xl font-bold group-hover/content:text-primary">
          {event.title}
        </h3>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarDays className="h-4 w-4" />
          <span>{event.date && format(new Date(event.date), 'EEE, MMM d, yyyy')}</span>
        </div>
        <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4" />
          <span className="truncate">{event.location}</span>
        </div>
        </CardContent>
        <CardFooter className="p-4 pt-0 h-4"></CardFooter>
      </Link>
    </Card>
  );
}
