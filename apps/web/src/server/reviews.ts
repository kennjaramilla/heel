import { canReview, reviewerName, type ReviewInput } from '@heel/core';
import type { Db } from '@heel/db';
import { schema } from '@heel/db';
import { and, avg, count, desc, eq } from 'drizzle-orm';

const { booking, review, user } = schema;

export type SaveReviewResult =
  { ok: true; trainerId: string } | { ok: false; error: 'not-found' | 'not-reviewable' };

/** The owner rates a finished consult. Saving again within the window edits the same review. */
export async function saveReview(
  db: Db,
  ownerId: string,
  bookingId: string,
  input: ReviewInput,
  now = new Date(),
): Promise<SaveReviewResult> {
  const [current] = await db
    .select()
    .from(booking)
    .where(and(eq(booking.id, bookingId), eq(booking.ownerId, ownerId)));
  if (!current) return { ok: false, error: 'not-found' };
  if (!canReview(current, now)) return { ok: false, error: 'not-reviewable' };

  await db
    .insert(review)
    .values({ bookingId, trainerId: current.trainerId, ownerId, ...input })
    .onConflictDoUpdate({ target: review.bookingId, set: { ...input, updatedAt: now } });
  return { ok: true, trainerId: current.trainerId };
}

export async function getReview(db: Db, bookingId: string) {
  const [row] = await db.select().from(review).where(eq(review.bookingId, bookingId));
  return row ?? null;
}

/** A trainer's average, count and latest reviews. Public, so it never includes ids or full names. */
export async function trainerReviews(db: Db, trainerId: string, limit = 10) {
  const [[summary], rows] = await Promise.all([
    db
      .select({ average: avg(review.rating).mapWith(Number), count: count() })
      .from(review)
      .where(eq(review.trainerId, trainerId)),
    db
      .select({
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
        petName: booking.petName,
        ownerName: user.name,
      })
      .from(review)
      .innerJoin(booking, eq(booking.id, review.bookingId))
      .innerJoin(user, eq(user.id, review.ownerId))
      .where(eq(review.trainerId, trainerId))
      .orderBy(desc(review.createdAt), desc(review.bookingId))
      .limit(limit),
  ]);
  return {
    average: summary?.count ? summary.average : null,
    count: summary?.count ?? 0,
    latest: rows.map(({ ownerName, ...r }) => ({ ...r, reviewer: reviewerName(ownerName) })),
  };
}
