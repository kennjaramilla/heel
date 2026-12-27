'use server';

import { reviewInput } from '@heel/core';
import { updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { getDb, requireUser } from '@/lib/auth/server';
import { recordAudit } from '@/server/audit';
import { notifyReviewReceived } from '@/server/notifications';
import { saveReview } from '@/server/reviews';

export type ReviewState = { message?: string };

const errors = {
  'not-found': 'That booking could not be found.',
  'not-reviewable': 'Reviews are open for 30 days after a finished consult.',
} as const;

export async function saveReviewAction(_prev: ReviewState, form: FormData): Promise<ReviewState> {
  const owner = await requireUser(['owner']);
  const bookingId = String(form.get('bookingId') ?? '');
  const parsed = reviewInput.safeParse({
    rating: form.get('rating') ?? undefined,
    comment: form.get('comment') ?? undefined,
  });
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? 'Check your review.' };
  const db = getDb();
  const result = await saveReview(db, owner.id, bookingId, parsed.data);
  if (!result.ok) return { message: errors[result.error] };
  await recordAudit(db, {
    actorId: owner.id,
    action: 'review.saved',
    targetType: 'booking',
    targetId: bookingId,
    details: { rating: parsed.data.rating },
  });
  await notifyReviewReceived(db, bookingId);
  updateTag('trainers'); // the profile, and the rating on every trainer card
  redirect(`/bookings/${bookingId}`);
}
