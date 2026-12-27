import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { booking } from './bookings';

// Keyed by booking, so each consult can be reviewed once.
export const review = pgTable(
  'review',
  {
    bookingId: text('booking_id')
      .primaryKey()
      .references(() => booking.id, { onDelete: 'cascade' }),
    trainerId: text('trainer_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    ownerId: text('owner_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    comment: text('comment').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index('review_trainer_idx').on(t.trainerId, t.createdAt),
    check('review_rating_range', sql`${t.rating} between 1 and 5`),
  ],
);
