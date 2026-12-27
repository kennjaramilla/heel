import { describe, expect, it } from 'vitest';
import { canReview, reviewerName, reviewInput } from './reviews';

describe('reviewInput', () => {
  it('reads form values and allows a rating with no comment', () => {
    expect(reviewInput.parse({ rating: '5' })).toEqual({ rating: 5, comment: '' });
    expect(reviewInput.parse({ rating: '4', comment: '  Great  ' }).comment).toBe('Great');
  });

  it('needs a whole rating from 1 to 5', () => {
    for (const rating of [undefined, null, '', '0', '6', '4.5', 'five']) {
      expect(reviewInput.safeParse({ rating }).success).toBe(false);
    }
  });
});

describe('canReview', () => {
  const completedAt = new Date('2026-11-02T16:00:00Z');

  it('is open for 30 days after a completed consult', () => {
    const booking = { status: 'completed', completedAt };
    expect(canReview(booking, new Date('2026-12-02T16:00:00Z'))).toBe(true);
    expect(canReview(booking, new Date('2026-12-02T16:00:01Z'))).toBe(false);
  });

  it('is closed for bookings that never finished', () => {
    expect(canReview({ status: 'confirmed', completedAt: null }, completedAt)).toBe(false);
    expect(canReview({ status: 'cancelled', completedAt: null }, completedAt)).toBe(false);
  });
});

describe('reviewerName', () => {
  it('keeps the first name and last initial', () => {
    expect(reviewerName('Jamie Reyes')).toBe('Jamie R.');
    expect(reviewerName(' Ana  Dela Cruz ')).toBe('Ana C.');
    expect(reviewerName('Olive')).toBe('Olive');
  });
});
