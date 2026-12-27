import { parseTrainerSearch, type TrainerProfileInput } from '@heel/core';
import { schema } from '@heel/db';
import { createTestDb } from '@heel/db/testing';
import { beforeAll, describe, expect, it } from 'vitest';
import { saveTrainerProfile, searchTrainers } from './trainers';

const base: TrainerProfileInput = {
  headline: 'Helping dogs and owners',
  bio: 'Positive, practical training that fits your schedule and your home.',
  credentials: '',
  city: 'Austin, TX',
  timezone: 'America/Chicago',
  yearsExperience: 5,
  species: ['dog'],
  specialties: ['recall'],
  languages: ['English'],
  price30Cents: 200000,
  price60Cents: 400000,
  published: true,
};

const fixtures: [string, Partial<TrainerProfileInput>][] = [
  [
    'Alex Cat',
    { species: ['cat'], specialties: ['cat-behaviour'], price60Cents: 300000, yearsExperience: 3 },
  ],
  [
    'Bea Both',
    {
      species: ['dog', 'cat'],
      specialties: ['reactivity'],
      languages: ['English', 'Cebuano'],
      price60Cents: 600000,
      yearsExperience: 12,
    },
  ],
  [
    'Cy Dog',
    {
      specialties: ['leash-pulling', 'recall'],
      price60Cents: 450000,
      yearsExperience: 8,
      headline: '100% calm walks',
    },
  ],
  ['Dee Draft', { published: false }],
];

let db: Awaited<ReturnType<typeof createTestDb>>;

beforeAll(async () => {
  db = await createTestDb();
  for (const [i, [name, overrides]] of fixtures.entries()) {
    await db
      .insert(schema.user)
      .values({ id: `u${i}`, name, email: `u${i}@example.com`, role: 'trainer' });
    await saveTrainerProfile(db, { id: `u${i}`, name }, { ...base, ...overrides });
  }
});

const names = async (params: Record<string, string | string[]>) =>
  (await searchTrainers(db, parseTrainerSearch(params))).trainers.map((t) => t.name);

describe('searchTrainers', () => {
  it('lists published trainers only, most experienced first', async () => {
    expect(await names({})).toEqual(['Bea Both', 'Cy Dog', 'Alex Cat']);
  });

  it('filters by species, specialty, language and max price', async () => {
    expect(await names({ species: 'cat' })).toEqual(['Bea Both', 'Alex Cat']);
    expect(await names({ specialty: ['reactivity', 'cat-behaviour'] })).toEqual([
      'Bea Both',
      'Alex Cat',
    ]);
    expect(await names({ language: 'Cebuano' })).toEqual(['Bea Both']);
    expect(await names({ maxPrice: '4500' })).toEqual(['Cy Dog', 'Alex Cat']);
    expect(await names({ species: 'dog', maxPrice: '4500' })).toEqual(['Cy Dog']);
  });

  it('searches names and headlines, treating % and _ as plain text', async () => {
    expect(await names({ q: 'bea' })).toEqual(['Bea Both']);
    expect(await names({ q: '100%' })).toEqual(['Cy Dog']);
    expect(await names({ q: '%' })).toEqual(['Cy Dog']);
  });

  it('sorts by price', async () => {
    expect(await names({ sort: 'price-asc' })).toEqual(['Alex Cat', 'Cy Dog', 'Bea Both']);
    expect(await names({ sort: 'price-desc' })).toEqual(['Bea Both', 'Cy Dog', 'Alex Cat']);
  });

  it('sorts by rating, then by how many reviews, with unrated trainers last', async () => {
    await db.insert(schema.user).values({ id: 'owner', name: 'Olive', email: 'o@example.com' });
    const ratings: [string, number][] = [
      ['u0', 5],
      ['u2', 5],
      ['u2', 5],
    ];
    for (const [i, [trainerId, rating]] of ratings.entries()) {
      const startsAt = new Date(Date.UTC(2026, 9, i + 1, 9));
      await db.insert(schema.booking).values({
        id: `r${i}`,
        trainerId,
        ownerId: 'owner',
        petName: 'Mochi',
        startsAt,
        endsAt: new Date(startsAt.getTime() + 3_600_000),
        lengthMinutes: 60,
        status: 'completed',
        priceCents: 100_000,
        platformFeeCents: 15_000,
        trainerPayoutCents: 85_000,
      });
      await db
        .insert(schema.review)
        .values({ bookingId: `r${i}`, trainerId, ownerId: 'owner', rating });
    }
    const { trainers, total } = await searchTrainers(db, parseTrainerSearch({ sort: 'rating' }));
    expect(trainers.map((t) => [t.name, t.rating, t.reviewCount])).toEqual([
      ['Cy Dog', 5, 2],
      ['Alex Cat', 5, 1],
      ['Bea Both', null, 0],
    ]);
    expect(total).toBe(3); // joining reviews must not repeat a trainer
  });

  it('reports totals for pagination', async () => {
    const result = await searchTrainers(db, parseTrainerSearch({ page: '2' }));
    expect(result).toMatchObject({ total: 3, page: 2, pageCount: 1, trainers: [] });
  });
});
