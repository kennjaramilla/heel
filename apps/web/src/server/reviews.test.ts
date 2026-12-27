import { schema } from '@heel/db';
import { createTestDb } from '@heel/db/testing';
import { describe, expect, it } from 'vitest';
import { deleteAccount, exportAccountData } from './account';
import { listNotifications, notifyReviewReceived } from './notifications';
import { getReview, saveReview, trainerReviews } from './reviews';

const completedAt = new Date('2026-11-02T16:00:00Z');
const nextDay = new Date('2026-11-03T16:00:00Z');

async function setup() {
  const db = await createTestDb();
  await db.insert(schema.user).values([
    { id: 'sam', name: 'Sam Villanueva', email: 'sam@example.com', role: 'trainer' },
    { id: 'olive', name: 'Olive Tan', email: 'olive@example.com' },
    { id: 'max', name: 'Max', email: 'max@example.com' },
  ]);
  const consult = (id: string, ownerId: string, day: number) => ({
    id,
    trainerId: 'sam',
    ownerId,
    petName: 'Mochi',
    startsAt: new Date(Date.UTC(2026, 10, day, 15)),
    endsAt: new Date(Date.UTC(2026, 10, day, 16)),
    lengthMinutes: 60,
    status: 'completed' as const,
    completedAt,
    priceCents: 100_000,
    platformFeeCents: 15_000,
    trainerPayoutCents: 85_000,
  });
  await db
    .insert(schema.booking)
    .values([
      consult('b1', 'olive', 1),
      consult('b2', 'max', 2),
      { ...consult('b3', 'olive', 9), status: 'confirmed', completedAt: null },
    ]);
  return db;
}

describe('saveReview', () => {
  it('lets only the owner of a completed consult review it, within the window', async () => {
    const db = await setup();
    const five = { rating: 5, comment: '' };
    const notFound = { ok: false, error: 'not-found' };
    const closed = { ok: false, error: 'not-reviewable' };
    expect(await saveReview(db, 'max', 'b1', five, nextDay)).toEqual(notFound);
    expect(await saveReview(db, 'sam', 'b1', five, nextDay)).toEqual(notFound);
    expect(await saveReview(db, 'olive', 'b3', five, nextDay)).toEqual(closed);
    expect(await saveReview(db, 'olive', 'b1', five, new Date('2026-12-10T00:00:00Z'))).toEqual(
      closed,
    );
    expect(await getReview(db, 'b1')).toBeNull();
    expect(await saveReview(db, 'olive', 'b1', five, nextDay)).toMatchObject({ ok: true });
  });

  it('edits the same review when saved again', async () => {
    const db = await setup();
    await saveReview(db, 'olive', 'b1', { rating: 2, comment: 'Hmm' }, nextDay);
    await saveReview(db, 'olive', 'b1', { rating: 4, comment: 'Better now' }, nextDay);
    expect(await trainerReviews(db, 'sam')).toMatchObject({ average: 4, count: 1 });
    expect((await getReview(db, 'b1'))?.comment).toBe('Better now');
  });

  it('never stores a rating outside 1 to 5', async () => {
    const db = await setup();
    await expect(
      saveReview(db, 'olive', 'b1', { rating: 6, comment: '' }, nextDay),
    ).rejects.toThrow();
  });
});

describe('trainerReviews', () => {
  it('averages ratings and hides full names', async () => {
    const db = await setup();
    expect(await trainerReviews(db, 'sam')).toEqual({ average: null, count: 0, latest: [] });
    await saveReview(db, 'olive', 'b1', { rating: 5, comment: 'Calm walks at last' }, nextDay);
    await saveReview(db, 'max', 'b2', { rating: 4, comment: '' }, nextDay);
    const result = await trainerReviews(db, 'sam');
    expect(result).toMatchObject({ average: 4.5, count: 2 });
    expect(result.latest.map((r) => r.reviewer).sort()).toEqual(['Max', 'Olive T.']);
    expect(JSON.stringify(result)).not.toMatch(/Olive Tan|olive@/);
  });
});

describe('review side effects', () => {
  it('tells the trainer once, even when the review is edited', async () => {
    const db = await setup();
    await saveReview(db, 'olive', 'b1', { rating: 5, comment: '' }, nextDay);
    await notifyReviewReceived(db, 'b1');
    await notifyReviewReceived(db, 'b1');
    const items = await listNotifications(db, 'sam');
    expect(items.map((n) => n.title)).toEqual(['New review']);
  });

  it("is part of the owner's data export and removed with their account", async () => {
    const db = await setup();
    await saveReview(db, 'olive', 'b1', { rating: 5, comment: 'Calm walks at last' }, nextDay);
    const data = await exportAccountData(db, 'olive');
    expect(data.reviewsWritten).toMatchObject([{ bookingId: 'b1', rating: 5 }]);
    expect((await exportAccountData(db, 'sam')).reviewsWritten).toEqual([]);

    expect(await deleteAccount(db, 'olive', new Date('2026-11-20T00:00:00Z'))).toEqual({
      ok: true,
    });
    expect(await trainerReviews(db, 'sam')).toMatchObject({ count: 0 });
  });
});
