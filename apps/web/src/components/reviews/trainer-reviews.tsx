import { Stars } from '@/components/reviews/stars';
import { getCachedReviews } from '@/server/cached';

const month = new Intl.DateTimeFormat('en-PH', {
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Manila',
});

export async function TrainerReviews({ trainerId }: { trainerId: string }) {
  const { average, count, latest } = await getCachedReviews(trainerId);
  return (
    <section aria-labelledby="reviews" className="mt-10">
      <h2 id="reviews" className="text-lg font-semibold">
        Reviews
      </h2>
      {average === null ? (
        <p className="mt-3 text-sm text-muted-foreground">
          No reviews yet. Owners can leave one after a finished consult.
        </p>
      ) : (
        <>
          <div className="mt-2 flex items-center gap-2 text-sm">
            <Stars rating={average} />
            <span className="font-medium">{average.toFixed(1)}</span>
            <span className="text-muted-foreground">
              from {count === 1 ? '1 consult' : `${count} consults`}
            </span>
          </div>
          <ul className="mt-4 grid gap-3">
            {latest.map((r, i) => (
              <li key={i} className="rounded-2xl border border-border bg-card p-4">
                <Stars rating={r.rating} />
                {r.comment && <p className="mt-2 text-sm whitespace-pre-line">{r.comment}</p>}
                <p className="mt-2 text-xs text-muted-foreground">
                  {r.reviewer} and {r.petName}, {month.format(r.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
