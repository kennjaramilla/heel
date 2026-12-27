import { z } from 'zod';

export const REVIEW_WINDOW_DAYS = 30; // reviews can be written or edited this long after a consult

export const reviewInput = z.object({
  rating: z.coerce.number('Pick a rating').int().min(1, 'Pick a rating').max(5),
  comment: z.string().trim().max(1000, 'Keep it under 1,000 characters').default(''),
});

export type ReviewInput = z.infer<typeof reviewInput>;

/** Only finished consults can be reviewed, so every review comes from a real, paid booking. */
export function canReview(booking: { status: string; completedAt: Date | null }, now: Date) {
  if (booking.status !== 'completed' || !booking.completedAt) return false;
  return now.getTime() - booking.completedAt.getTime() <= REVIEW_WINDOW_DAYS * 86_400_000;
}

/** Reviews are public, so they show "Jamie R." rather than the owner's full name. */
export function reviewerName(name: string) {
  const [first = '', ...rest] = name.trim().split(/\s+/);
  const last = rest.at(-1);
  return last ? `${first} ${[...last][0]!.toUpperCase()}.` : first;
}
