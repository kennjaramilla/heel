export type CalendarEvent = {
  uid: string;
  title: string;
  description: string;
  url: string;
  startsAt: Date;
  endsAt: Date;
};

const REMINDER_MINUTES = 15;

const utc = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');

/** Names and notes are typed by people, so line breaks and separators must not become new fields. */
const escapeText = (text: string) =>
  text.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r\n|\r|\n/g, '\\n');

/** The format allows 75 bytes a line; longer ones continue on a line that starts with a space. */
function fold(line: string) {
  const bytes = new TextEncoder();
  const lines = [''];
  for (const char of line) {
    if (bytes.encode(lines.at(-1)! + char).length > 75) lines.push(' ');
    lines[lines.length - 1] += char;
  }
  return lines.join('\r\n');
}

/** One event as an iCalendar file (RFC 5545), which Google, Apple and Outlook calendars all open. */
export function calendarFile(event: CalendarEvent, now: Date) {
  return (
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Heel//Bookings//EN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${event.uid}`,
      `DTSTAMP:${utc(now)}`,
      `DTSTART:${utc(event.startsAt)}`,
      `DTEND:${utc(event.endsAt)}`,
      `SUMMARY:${escapeText(event.title)}`,
      `DESCRIPTION:${escapeText(event.description)}`,
      `URL:${event.url}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(event.title)}`,
      `TRIGGER:-PT${REMINDER_MINUTES}M`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ]
      .map(fold)
      .join('\r\n') + '\r\n'
  );
}
