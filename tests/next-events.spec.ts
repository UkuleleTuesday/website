import { test, expect, Page } from '@playwright/test';

/**
 * The next-session card in the homepage's session panel, filled from the
 * Events Calendar (issue #187), and the upcoming events list below it.
 *
 * The clock is frozen on dates in late September 2026, when Dublin is on UTC+1:
 * a session from 20:00 to 22:30 in Dublin is 19:00 to 21:30 UTC.
 */

const STAGS_HEAD = "The Stag's Head, 1 Dame Ct, Dublin, D02 TW84, Ireland";

function session(date: string) {
  return {
    summary: 'Ukulele Tuesday Session',
    description: '#playalong',
    location: STAGS_HEAD,
    start: { dateTime: `${date}T19:00:00Z` },
    end: { dateTime: `${date}T21:30:00Z` },
  };
}

const gig = {
  summary: 'Ukulele Hooley',
  description: 'Main stage. #concert',
  location: 'Dún Laoghaire, Co. Dublin',
  start: { dateTime: '2026-11-14T15:00:00Z' },
};

const festivalPlayAlong = {
  summary: 'Festival Play-Along',
  description: '#jam',
  location: 'Festival Field, Stradbally',
  start: { dateTime: '2026-10-03T13:00:00Z' },
};

const TUESDAYS = ['2026-09-29', '2026-10-06', '2026-10-13', '2026-10-20'];

async function openAt(page: Page, path: string, now: string, items: object[]) {
  await page.clock.setFixedTime(new Date(now));
  await page.route('**/.netlify/functions/calendar', (route) => route.fulfill({ json: { items } }));
  await page.goto(path);
}

const card = (page: Page) => page.locator('#play-along .next-session');

test.describe('Next session on the homepage', () => {
  test('on a Tuesday morning it says tonight', async ({ page }) => {
    await openAt(page, '/', '2026-09-29T09:00:00Z', TUESDAYS.map(session));
    await expect(card(page).locator('.next-event-headline')).toHaveText('Tonight from 8pm');
    await expect(card(page).locator('.next-event-detail')).toHaveText(
      "Upstairs at The Stag's Head · Free · All levels welcome",
    );
  });

  test('during the session it says it is on now', async ({ page }) => {
    await openAt(page, '/', '2026-09-29T20:00:00Z', TUESDAYS.map(session));
    await expect(card(page).locator('.next-event-headline')).toHaveText('On now until 10:30pm');
  });

  test('after the session it gives next week, not "no session"', async ({ page }) => {
    await openAt(page, '/', '2026-09-29T22:00:00Z', TUESDAYS.slice(1).map(session));
    await expect(card(page).locator('.next-event-headline')).toHaveText('Next session: Tuesday 6 October, 8pm');
  });

  test('later in the week it gives the coming Tuesday', async ({ page }) => {
    await openAt(page, '/', '2026-09-30T11:00:00Z', TUESDAYS.slice(1).map(session));
    await expect(card(page).locator('.next-event-headline')).toHaveText('Next session: Tuesday 6 October, 8pm');
  });

  test('any play-along counts as the next session, wherever it is', async ({ page }) => {
    await openAt(page, '/', '2026-09-30T11:00:00Z', [festivalPlayAlong, ...TUESDAYS.slice(1).map(session)]);
    await expect(card(page).locator('.next-event-headline')).toHaveText('Next session: Saturday 3 October, 2pm');
    await expect(card(page).locator('.next-event-detail')).toHaveText('Festival Field · Free · All levels welcome');
  });

  test('a Tuesday with no session in the calendar is called out', async ({ page }) => {
    await openAt(page, '/', '2026-09-30T11:00:00Z', TUESDAYS.slice(2).map(session));
    await expect(card(page).locator('.next-event-headline')).toHaveText('No session this Tuesday');
    await expect(card(page).locator('.next-event-detail')).toHaveText(
      "Next session: Tuesday 13 October, 8pm · Upstairs at The Stag's Head",
    );
  });

  test('a week off turns the card maroon', async ({ page }) => {
    await openAt(page, '/', '2026-09-30T11:00:00Z', TUESDAYS.slice(2).map(session));
    await expect(card(page)).toHaveAttribute('data-state', 'skipped');
    await expect(card(page)).toHaveCSS('border-left-color', 'rgb(102, 2, 60)');
    await expect(card(page).locator('.next-event-headline')).toHaveCSS('color', 'rgb(102, 2, 60)');
  });

  test('an ordinary week keeps the orange card', async ({ page }) => {
    await openAt(page, '/', '2026-09-30T11:00:00Z', TUESDAYS.slice(1).map(session));
    await expect(card(page)).toHaveAttribute('data-state', 'upcoming');
    await expect(card(page)).toHaveCSS('border-left-color', 'rgb(239, 165, 55)');
  });

  test('keeps the built-in wording when the calendar fails', async ({ page }) => {
    await page.route('**/.netlify/functions/calendar', (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto('/');
    await expect(page.locator('.error-events')).toContainText('Sessions run every Tuesday from 8pm');
    await expect(card(page).locator('.next-event-headline')).toHaveText('Every Tuesday from 8pm');
    await expect(card(page).locator('.next-event-detail')).toHaveText('Central Dublin · Free · All levels welcome');
    await expect(card(page).locator('[data-next-session-directions]')).toBeHidden();
    await expect(card(page).locator('[data-next-session-fallback]')).toHaveAttribute('href', '/whatsapp/');
  });

  test('links to directions for the session venue', async ({ page }) => {
    await openAt(page, '/', '2026-09-29T09:00:00Z', TUESDAYS.map(session));
    const link = card(page).locator('[data-next-session-directions]');
    await expect(link).toHaveText("Directions to The Stag's Head");
    await expect(link).toHaveAttribute(
      'href',
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(STAGS_HEAD)}`,
    );
    await expect(card(page).locator('[data-next-session-fallback]')).toBeHidden();
  });

  test('the hero carries no next-session line', async ({ page }) => {
    await openAt(page, '/', '2026-09-30T11:00:00Z', TUESDAYS.slice(1).map(session));
    await expect(card(page).locator('.next-event-headline')).toHaveText('Next session: Tuesday 6 October, 8pm');
    await expect(page.locator('.hero-banner [data-next-session]')).toHaveCount(0);
    await expect(page.locator('[data-next-session]')).toHaveCount(1);
  });
});

test.describe('A session away from the usual venue or day', () => {
  // December 2026, when Dublin is on UTC+0
  const WILD_DUCK = 'The Wild Duck Dublin, 17/20 Sycamore St, Temple Bar, Dublin, Ireland';
  const at = (dateTime: string, location: string, summary = 'Ukulele Tuesday Session') => ({
    summary,
    description: '#playalong',
    location,
    start: { dateTime },
    end: { dateTime: dateTime.replace('T20:00', 'T22:30') },
  });

  test('a week off is followed by the session at another venue', async ({ page }) => {
    await openAt(page, '/', '2026-12-01T11:00:00Z', [
      at('2026-12-08T20:00:00Z', WILD_DUCK, 'Ukulele Tuesday Session @ The Wild Duck'),
      at('2027-01-05T20:00:00Z', STAGS_HEAD),
    ]);
    await expect(card(page).locator('.next-event-headline')).toHaveText('No session this Tuesday');
    await expect(card(page).locator('.next-event-detail')).toHaveText(
      'Next session: Tuesday 8 December, 8pm · The Wild Duck Dublin',
    );
    await expect(card(page).locator('[data-next-session-directions]')).toHaveText('Directions to The Wild Duck Dublin');
  });

  test('a session at another venue names that venue', async ({ page }) => {
    await openAt(page, '/', '2026-12-08T09:00:00Z', [at('2026-12-08T20:00:00Z', WILD_DUCK)]);
    await expect(card(page).locator('.next-event-headline')).toHaveText('Tonight from 8pm');
    await expect(card(page).locator('.next-event-detail')).toHaveText('The Wild Duck Dublin · Free · All levels welcome');
  });

  test('a session moved to Monday is the next one', async ({ page }) => {
    const items = [
      at('2026-11-30T20:00:00Z', STAGS_HEAD, 'Ukulele Tuesday Session (but on MONDAY)'),
      at('2026-12-08T20:00:00Z', STAGS_HEAD),
    ];
    await openAt(page, '/', '2026-11-29T11:00:00Z', items);
    await expect(card(page).locator('.next-event-headline')).toHaveText('Next session: Monday 30 November, 8pm');
    await expect(card(page).locator('.next-event-detail')).toHaveText(
      "Upstairs at The Stag's Head · Free · All levels welcome",
    );
  });

  test('a session moved to Monday is tonight on the Monday', async ({ page }) => {
    await openAt(page, '/', '2026-11-30T11:00:00Z', [
      at('2026-11-30T20:00:00Z', STAGS_HEAD, 'Ukulele Tuesday Session (but on MONDAY)'),
    ]);
    await expect(card(page).locator('.next-event-headline')).toHaveText('Tonight from 8pm');
  });
});

test.describe('A week kept in the calendar but marked as cancelled', () => {
  const renamed = (date: string, summary: string) => ({ ...session(date), summary });

  test('a session renamed "Cancelled" reads as no session that week', async ({ page }) => {
    await openAt(page, '/', '2026-09-30T11:00:00Z', [
      renamed('2026-10-06', 'CANCELLED: Ukulele Tuesday Session'),
      ...TUESDAYS.slice(2).map(session),
    ]);
    await expect(card(page).locator('.next-event-headline')).toHaveText('No session this Tuesday');
  });

  test('"No session" in the title on the day itself', async ({ page }) => {
    await openAt(page, '/', '2026-09-29T09:00:00Z', [
      renamed('2026-09-29', 'No session (bank holiday)'),
      ...TUESDAYS.slice(1).map(session),
    ]);
    await expect(card(page).locator('.next-event-headline')).toHaveText('No session this Tuesday');
    await expect(card(page).locator('.next-event-detail')).toHaveText(
      "Next session: Tuesday 6 October, 8pm · Upstairs at The Stag's Head",
    );
  });

  test('a #cancelled tag in the description works too', async ({ page }) => {
    await openAt(page, '/', '2026-09-30T11:00:00Z', [
      { ...session('2026-10-06'), description: '#playalong #cancelled' },
      ...TUESDAYS.slice(2).map(session),
    ]);
    await expect(card(page).locator('.next-event-headline')).toHaveText('No session this Tuesday');
  });

  test('structured data marks the cancelled session as cancelled', async ({ page }) => {
    await openAt(page, '/', '2026-09-30T11:00:00Z', [
      renamed('2026-10-06', 'CANCELLED: Ukulele Tuesday Session'),
      ...TUESDAYS.slice(2).map(session),
    ]);
    await expect(card(page).locator('.next-event-headline')).toHaveText('No session this Tuesday');
    const raw = await page.locator('script[type="application/ld+json"]').textContent();
    const events = JSON.parse(raw!)['@graph'].filter((node: any) => node['@type'] === 'Event');
    expect(events[0].eventStatus).toBe('https://schema.org/EventCancelled');
    expect(events[1].eventStatus).toBe('https://schema.org/EventScheduled');
  });
});

test.describe('Upcoming events on the homepage', () => {
  test('shows five events, and five more each time "Show more events" is pressed', async ({ page }) => {
    const weekly = Array.from({ length: 12 }, (_, week) =>
      session(new Date(Date.UTC(2026, 9, 6 + week * 7)).toISOString().slice(0, 10)),
    );
    await openAt(page, '/', '2026-09-30T11:00:00Z', weekly);
    await expect(page.locator('#upcoming-events')).toHaveText('Upcoming sessions and gigs');
    const visible = page.locator('#upcoming-events-list .calendar-event:visible');
    const more = page.getByRole('button', { name: 'Show more events' });
    await expect(visible).toHaveCount(5);
    await more.click();
    await expect(visible).toHaveCount(10);
    await more.click();
    await expect(visible).toHaveCount(12);
    await expect(more).toHaveCount(0);
  });

  test('has no "Show more events" button when everything fits', async ({ page }) => {
    await openAt(page, '/', '2026-09-30T11:00:00Z', TUESDAYS.slice(1).map(session));
    await expect(page.locator('#upcoming-events-list .calendar-event')).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Show more events' })).toHaveCount(0);
  });

  test('each event shows a date block and its times', async ({ page }) => {
    await openAt(page, '/', '2026-09-30T11:00:00Z', TUESDAYS.slice(1).map(session));
    const first = page.locator('#upcoming-events-list .calendar-event').first();
    await expect(first.locator('.event-day-name')).toHaveText('Tue');
    await expect(first.locator('.event-day-number')).toHaveText('6');
    await expect(first.locator('.event-day-month')).toHaveText('Oct');
    await expect(first.locator('.event-time')).toHaveText('8pm to 10:30pm');
  });

  test('an all-day event over several days shows its range', async ({ page }) => {
    const festival = {
      summary: 'Ukulele Hooley',
      description: '#concert',
      location: 'Dún Laoghaire, Co. Dublin',
      start: { date: '2026-10-09' },
      end: { date: '2026-10-12' },
    };
    await openAt(page, '/', '2026-09-30T11:00:00Z', [festival]);
    const row = page.locator('#upcoming-events-list .calendar-event').first();
    await expect(row.locator('.event-day-name')).toHaveText('Fri');
    await expect(row.locator('.event-day-number')).toHaveText('9–11');
    await expect(row.locator('.event-time')).toHaveText('All day');
  });

  test('an all-day range across a month end names both months', async ({ page }) => {
    const newYear = {
      summary: 'New Year Busk',
      description: '#concert',
      location: 'Grafton Street, Dublin',
      start: { date: '2026-12-30' },
      end: { date: '2027-01-03' },
    };
    await openAt(page, '/', '2026-12-01T11:00:00Z', [newYear]);
    const row = page.locator('#upcoming-events-list .calendar-event').first();
    await expect(row.locator('.event-day-number')).toHaveText('30–2');
    await expect(row.locator('.event-day-month')).toHaveText('Dec–Jan');
  });

  test('a timed event over several days shows its range and last day', async ({ page }) => {
    const weekend = {
      summary: 'Festival weekend',
      description: '#concert',
      location: 'Stradbally',
      start: { dateTime: '2026-10-09T09:00:00Z' },
      end: { dateTime: '2026-10-11T17:00:00Z' },
    };
    await openAt(page, '/', '2026-09-30T11:00:00Z', [weekend]);
    const row = page.locator('#upcoming-events-list .calendar-event').first();
    await expect(row.locator('.event-day-number')).toHaveText('9–11');
    await expect(row.locator('.event-time')).toHaveText('10am to Sun 6pm');
  });

  test('focus moves to the first revealed event when the button goes', async ({ page }) => {
    const weekly = Array.from({ length: 7 }, (_, week) =>
      session(new Date(Date.UTC(2026, 9, 6 + week * 7)).toISOString().slice(0, 10)),
    );
    await openAt(page, '/', '2026-09-30T11:00:00Z', weekly);
    await page.getByRole('button', { name: 'Show more events' }).click();
    await expect(page.locator('#upcoming-events-list .calendar-event').nth(5)).toBeFocused();
  });
});

test.describe('Next session without a location, and on the Play-Along Session page', () => {
  test('a session with no location keeps the WhatsApp link instead of directions', async ({ page }) => {
    const { location, ...noLocation } = session('2026-10-06');
    await openAt(page, '/', '2026-09-30T11:00:00Z', [noLocation]);
    await expect(card(page).locator('.next-event-headline')).toHaveText('Next session: Tuesday 6 October, 8pm');
    await expect(card(page).locator('[data-next-session-directions]')).toBeHidden();
    await expect(card(page).locator('[data-next-session-fallback]')).toBeVisible();
  });

  test('the Play-Along Session page names this week\'s venue', async ({ page }) => {
    const WILD_DUCK = 'The Wild Duck Dublin, 17/20 Sycamore St, Temple Bar, Dublin, Ireland';
    await openAt(page, '/tuesday-session/', '2026-12-08T09:00:00Z', [
      { ...session('2026-12-08'), location: WILD_DUCK, start: { dateTime: '2026-12-08T20:00:00Z' }, end: { dateTime: '2026-12-08T22:30:00Z' } },
    ]);
    const slot = page.locator('[data-next-session]');
    await expect(slot.locator('.next-event-headline')).toHaveText('Tonight from 8pm');
    await expect(slot.locator('[data-next-session-directions]')).toHaveText('Directions to The Wild Duck Dublin');
  });
});
