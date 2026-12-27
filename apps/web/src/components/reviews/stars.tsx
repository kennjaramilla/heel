import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

/** A read-only rating. Screen readers hear "4 out of 5 stars" instead of five icons. */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  const label = `${Number(rating.toFixed(1))} out of 5 stars`;
  return (
    <span role="img" aria-label={label} className={cn('flex', className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          className={cn(
            'size-4 text-primary',
            n <= Math.round(rating) ? 'fill-current' : 'opacity-30',
          )}
        />
      ))}
    </span>
  );
}
