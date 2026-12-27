import { describe, expect, it } from 'vitest';
import { calendarFile } from './calendar';

const event = {
  uid: 'b1@heel',
  title: 'Consult',
  description: 'See you soon',
  url: 'https://heel.example/bookings/b1',
  startsAt: new Date('2026-11-02T15:00:00Z'),
  endsAt: new Date('2026-11-02T16:00:00Z'),
};
const now = new Date('2026-11-01T06:00:00Z');

describe('calendarFile', () => {
  it('writes times in UTC with CRLF line endings', () => {
    const file = calendarFile(event, now);
    expect(file.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(file.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(file).toContain('DTSTART:20261102T150000Z\r\nDTEND:20261102T160000Z\r\n');
    expect(file.replaceAll('\r\n', '')).not.toMatch(/[\r\n]/);
  });

  it("escapes names so they can't add fields of their own", () => {
    const file = calendarFile({ ...event, title: 'Mochi; the dog, \\o/\nATTENDEE:x' }, now);
    expect(file).toContain('SUMMARY:Mochi\\; the dog\\, \\\\o/\\nATTENDEE:x\r\n');
    expect(file).not.toContain('\r\nATTENDEE');
  });

  it('folds long lines at 75 bytes without splitting a character', () => {
    const title = 'ñ🐶 '.repeat(40).trim();
    const file = calendarFile({ ...event, title }, now);
    for (const line of file.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
    expect(file.replaceAll('\r\n ', '')).toContain(`SUMMARY:${title}`);
  });
});
