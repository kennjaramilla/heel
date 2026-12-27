import { calendarFile } from '@heel/core';
import { getDb, getSession } from '@/lib/auth/server';
import { getBookingForUser } from '@/server/bookings';

/** A confirmed consult as a calendar file, for the two people on the booking. */
export async function GET(
  request: Request,
  { params }: RouteContext<'/api/bookings/[id]/calendar'>,
) {
  const session = await getSession();
  if (!session) return new Response('Unauthorized', { status: 401 });
  const booking = await getBookingForUser(getDb(), session.user.id, (await params).id);
  if (!booking || booking.status !== 'confirmed') return new Response('Not found', { status: 404 });

  const isOwner = booking.ownerId === session.user.id;
  const url = new URL(`/bookings/${booking.id}`, request.url).toString();
  const file = calendarFile(
    {
      uid: `${booking.id}@heel`, // stable, so adding it twice updates the same event
      title: isOwner
        ? `${booking.petName}'s consult with ${booking.trainerName}`
        : `Consult with ${booking.ownerName} and ${booking.petName}`,
      description: `${booking.lengthMinutes} minutes on video. Open your booking to join: ${url}`,
      url,
      startsAt: booking.startsAt,
      endsAt: booking.endsAt,
    },
    new Date(),
  );
  return new Response(file, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="heel-consult.ics"',
      'Cache-Control': 'private, no-store',
    },
  });
}
