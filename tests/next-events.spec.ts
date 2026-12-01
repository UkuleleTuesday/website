import { test, expect, Page } from '@playwright/test';

/**
 * The "next session" box in Play Along With Us and the
 * "next gig" box in See Us Live, filled from the Events Calendar (issue #187).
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

  test('keeps the built-in wording when the calendar fails', async ({ page }) => {
    await page.route('**/.netlify/functions/calendar', (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto('/');
    await expect(page.locator('.error-events')).toBeVisible();
    await expect(card(page).locator('.next-event-headline')).toHaveText('Every Tuesday from 8pm');
    await expect(page.locator('.next-gig')).toBeHidden();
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

  test('a cancelled gig is skipped for the next one', async ({ page }) => {
    await openAt(page, '/', '2026-09-30T11:00:00Z', [
      ...TUESDAYS.slice(1).map(session),
      { ...gig, summary: 'Harvest Fair (cancelled)', start: { dateTime: '2026-10-24T15:00:00Z' } },
      gig,
    ]);
    await expect(page.locator('.next-gig .next-event-headline')).toHaveText('Next gig: Saturday 14 November, 3pm');
    await expect(page.locator('.next-gig .next-event-detail')).toHaveText('Ukulele Hooley · Dún Laoghaire');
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

test.describe('Next gig on the homepage', () => {
  test('shows the next concert in See Us Live', async ({ page }) => {
    await openAt(page, '/', '2026-09-30T11:00:00Z', [...TUESDAYS.slice(1).map(session), gig]);
    const box = page.locator('.next-gig');
    await expect(box).toBeVisible();
    await expect(box.locator('.next-event-headline')).toHaveText('Next gig: Saturday 14 November, 3pm');
    await expect(box.locator('.next-event-detail')).toHaveText('Ukulele Hooley · Dún Laoghaire');
  });

  test('a gig on the day itself says today', async ({ page }) => {
    await openAt(page, '/', '2026-11-14T09:00:00Z', [gig]);
    await expect(page.locator('.next-gig .next-event-headline')).toHaveText('Next gig: today, 3pm');
  });

  test('renders like the next-session card, in its own section colour', async ({ page }) => {
    await openAt(page, '/', '2026-09-30T11:00:00Z', [...TUESDAYS.slice(1).map(session), gig]);
    await expect(page.locator('.next-gig')).toBeVisible();
    const look = (selector: string) =>
      page.locator(selector).evaluate((box) => {
        const style = (el: Element) => getComputedStyle(el);
        const headline = box.querySelector('.next-event-headline')!;
        const detail = box.querySelector('.next-event-detail')!;
        return {
          padding: style(box).padding,
          headline: [style(headline).fontSize, style(headline).fontWeight],
          detail: style(detail).fontSize,
          border: style(box).borderLeftColor,
        };
      });
    const sessionBox = await look('#play-along .next-session');
    const gigBox = await look('.next-gig');
    expect({ ...gigBox, border: null }).toEqual({ ...sessionBox, border: null });
    expect(sessionBox.border).toBe('rgb(0, 101, 102)');
    expect(gigBox.border).toBe('rgb(102, 2, 60)');
  });

  test('stays hidden when no concert is announced', async ({ page }) => {
    await openAt(page, '/', '2026-09-30T11:00:00Z', [festivalPlayAlong, ...TUESDAYS.slice(1).map(session)]);
    await expect(card(page).locator('.next-event-headline')).toHaveText('Next session: Saturday 3 October, 2pm');
    await expect(page.locator('.next-gig')).toBeHidden();
  });

  test('the event list still shows the first ten upcoming events', async ({ page }) => {
    const weekly = Array.from({ length: 20 }, (_, week) =>
      session(new Date(Date.UTC(2026, 9, 6 + week * 7)).toISOString().slice(0, 10)),
    );
    await openAt(page, '/', '2026-09-30T11:00:00Z', [...weekly, gig]);
    await expect(page.locator('#upcoming-events')).toHaveText('All Upcoming Events');
    await expect(page.locator('#upcoming-events-list .calendar-event')).toHaveCount(10);
    // The gig is beyond the list's ten events but still reaches See Us Live
    await expect(page.locator('.next-gig')).toBeVisible();
  });
});
