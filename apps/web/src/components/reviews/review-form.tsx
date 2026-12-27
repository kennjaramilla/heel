'use client';

import { Star } from 'lucide-react';
import { useState } from 'react';
import { type ReviewState, saveReviewAction } from '@/app/bookings/review-actions';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useFormAction } from '@/lib/use-form-action';
import { cn } from '@/lib/utils';

const initialState: ReviewState = {};

export function ReviewForm({
  bookingId,
  trainerName,
  initial,
}: {
  bookingId: string;
  trainerName: string;
  initial?: { rating: number; comment: string };
}) {
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [state, onSubmit, pending] = useFormAction(saveReviewAction, initialState);

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <input type="hidden" name="bookingId" value={bookingId} />
      <fieldset>
        <legend className="mb-1 text-sm font-medium">Your rating</legend>
        <div className="flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label
              key={n}
              className="relative cursor-pointer rounded-lg p-1.5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name="rating"
                value={n}
                checked={rating === n}
                onChange={() => setRating(n)}
                className="sr-only"
                required
              />
              <span className="sr-only">{n === 1 ? '1 star' : `${n} stars`}</span>
              <Star
                aria-hidden="true"
                className={cn('size-7 text-primary', n <= rating ? 'fill-current' : 'opacity-40')}
              />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-2">
        <Label htmlFor="comment">What helped? (optional)</Label>
        <textarea
          id="comment"
          name="comment"
          rows={3}
          maxLength={1000}
          defaultValue={initial?.comment}
          aria-describedby="comment-hint"
          className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
        />
        <p id="comment-hint" className="text-xs text-muted-foreground">
          Shown on {trainerName}&apos;s profile with your first name, last initial and pet&apos;s
          name.
        </p>
      </div>
      {state.message && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? 'Saving…' : initial ? 'Update review' : 'Post review'}
      </Button>
    </form>
  );
}
