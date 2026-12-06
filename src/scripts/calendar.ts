/**
 * The Events Calendar: the upcoming events list (homepage) and the next-session
 * card (homepage and Play-Along Session page), filled from the group's Google
 * Calendar through the calendar function (netlify/functions/calendar.js).
 */

const CALENDAR_API_URL = '/.netlify/functions/calendar';

// The function returns up to 50 events, so the list can reach well past the
// next few weekly sessions. It shows this many at first and this many more each
// time "Show more events" is pressed.
const EVENT_LIST_STEP = 5;

// Times are shown in the venue's time zone, whatever the visitor's device says.
const TIME_ZONE = 'Europe/Dublin';

// The usual session venue. Sessions held here are described as upstairs at the Stag's.
const SESSION_VENUE_PATTERN = /stag/i;

// A cancelled week can be deleted from the calendar, or kept and renamed
// ("Cancelled", "No session") or tagged #cancelled. All of these count as off.
const CANCELLED_TITLE_PATTERN = /\b(cancell?ed|no session)\b/i;

/** An event as the calendar function returns it: the Google Calendar fields it asks for. */
interface CalendarEvent {
  summary?: string;
  description?: string;
  location?: string;
  /** dateTime for a timed event, date (YYYY-MM-DD) for an all-day one. */
  start: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
}

type EventType = 'jam-session' | 'concert' | 'other';
type SessionState = 'now' | 'tonight' | 'skipped' | 'upcoming';

interface NextSession {
  state: SessionState;
  event: CalendarEvent;
}

/** The parts Intl.DateTimeFormat#formatToParts gives, by type. */
type DateParts = Partial<Record<Intl.DateTimeFormatPartTypes, string>>;

function dateParts(format: Intl.DateTimeFormat, date: Date): DateParts {
  const parts: DateParts = {};
  format.formatToParts(date).forEach(part => { parts[part.type] = part.value; });
  return parts;
}

/**
 * Determine event type from hashtags in the description or summary
 *
 * - #jam or #playalong → jam-session
 * - #concert → concert
 * - anything else → other (community group practices, etc.)
 */
function getEventType(event: CalendarEvent): EventType {
  const description = (event.description || '').toLowerCase();
  const summary = (event.summary || '').toLowerCase();
  const text = `${description} ${summary}`;

  if (text.includes('#jam') || text.includes('#playalong')) {
    return 'jam-session';
  }

  if (text.includes('#concert')) {
    return 'concert';
  }

  return 'other';
}

/**
 * The parts of a date for an event's date block: "Tue", "8", "Dec".
 * All-day events carry a bare date, so read it as that date rather than as
 * midnight in Dublin.
 */
function dayParts(date: Date, isAllDay: boolean) {
  const parts = dateParts(new Intl.DateTimeFormat('en-IE', {
    weekday: 'short', day: 'numeric', month: 'short',
    timeZone: isAllDay ? 'UTC' : TIME_ZONE
  }), date);
  return { weekday: parts.weekday ?? '', day: parts.day ?? '', month: parts.month ?? '' };
}

/**
 * A sortable day key for a moment: in Dublin for timed events, as a bare date
 * (UTC) for all-day ones.
 */
function dublinDayKey(date: Date, isAllDay: boolean) {
  return isAllDay ? date.toISOString().slice(0, 10) : dublinDate(date).key;
}

/**
 * The date block and time line for an event in the list. An event over several
 * days shows its range ("4–6"): "All day" when it is all-day, otherwise its
 * start and its last day's end ("10am to Sun 6pm").
 */
function describeEventDate(event: CalendarEvent) {
  const isAllDay = !event.start.dateTime;
  const start = eventStart(event);
  const first = dayParts(start, isAllDay);
  let day = first.day;
  let month = first.month;

  // The last day the event runs: an all-day end date is the day after it
  // finishes, and a timed event ending at midnight belongs to the day before.
  let last: Date | null = null;
  if (isAllDay && event.end && event.end.date) {
    last = new Date(new Date(event.end.date).getTime() - 24 * 60 * 60 * 1000);
  } else if (!isAllDay && event.end && event.end.dateTime) {
    last = new Date(eventEnd(event).getTime() - 60 * 1000);
  }
  const lastParts = last && last > start ? dayParts(last, isAllDay) : null;
  const spansDays = last !== null && lastParts !== null && dublinDayKey(last, isAllDay) !== dublinDayKey(start, isAllDay);

  if (spansDays) {
    day = `${first.day}–${lastParts.day}`;
    if (lastParts.month !== first.month) {
      month = `${first.month}–${lastParts.month}`;
    }
  }

  let time = 'All day';
  if (!isAllDay) {
    time = formatClockTime(start);
    if (event.end && event.end.dateTime) {
      const until = formatClockTime(eventEnd(event));
      time += spansDays ? ` to ${lastParts.weekday} ${until}` : ` to ${until}`;
    }
  }

  return { weekday: first.weekday, day, month, time, iso: startValue(event) };
}

/**
 * The events that have not finished yet, in start order.
 */
async function fetchCalendarEvents(): Promise<CalendarEvent[]> {
  try {
    const response = await fetch(CALENDAR_API_URL);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data: { items?: CalendarEvent[] } = await response.json();
    let events = data.items || [];
    
    // Keep events that have not finished yet: a session in progress still answers
    // "is it on?". The event list itself only shows events that have not started.
    const now = new Date();
    events = events.filter(event => eventEnd(event) > now);
    
    // In start order, whatever order the response lists them in.
    events.sort((a, b) => {
      return eventStart(a).getTime() - eventStart(b).getTime();
    });
    
    return events;
  } catch (error) {
    console.error('Error fetching calendar:', error);
    throw error;
  }
}

/** The event's start as the API gives it: a date-time, or a date for an all-day event. */
function startValue(event: CalendarEvent): string {
  return event.start.dateTime || event.start.date || '';
}

function eventStart(event: CalendarEvent) {
  return new Date(startValue(event));
}

/**
 * When an event ends. Events without an end are treated as ending when they start.
 */
function eventEnd(event: CalendarEvent) {
  const end = event.end && (event.end.dateTime || event.end.date);
  return end ? new Date(end) : eventStart(event);
}

function hasStarted(event: CalendarEvent, now: Date) {
  return eventStart(event) <= now;
}

/**
 * A session: any timed play-along that is not cancelled, whatever its venue or
 * day, so sessions moved to another pub or another night still count.
 */
function isSession(event: CalendarEvent) {
  return Boolean(event.start.dateTime) &&
    getEventType(event) === 'jam-session' &&
    !isCancelled(event);
}

/**
 * An event kept in the calendar but marked as not happening
 */
function isCancelled(event: CalendarEvent) {
  return CANCELLED_TITLE_PATTERN.test(event.summary || '') ||
    (event.description || '').toLowerCase().includes('#cancelled');
}

/**
 * Calendar date of a moment in Dublin, as { year, month, day } plus a sortable YYYY-MM-DD key
 */
function dublinDate(date: Date) {
  const parts = dateParts(
    new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }),
    date
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    key: `${parts.year}-${parts.month}-${parts.day}`
  };
}

/**
 * The Tuesday the next session is expected on: today if it is Tuesday and the
 * session has not started yet, otherwise the next Tuesday.
 */
function expectedSessionTuesday(now: Date) {
  const today = dublinDate(now);
  const todayUtc = Date.UTC(today.year, today.month - 1, today.day);
  const weekday = new Date(todayUtc).getUTCDay(); // 0 = Sunday, 2 = Tuesday
  let offset = (2 - weekday + 7) % 7;
  if (offset === 0 && today.hour >= 20) {
    // Past 8pm on a Tuesday with no session in progress: tonight's is over (or was not on)
    offset = 7;
  }
  return new Date(todayUtc + offset * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * The next routine session and how to describe it:
 * 'now' (in progress), 'tonight', 'skipped' (none on the expected Tuesday) or 'upcoming'.
 * Returns null when the calendar has no upcoming routine session.
 */
function findNextSession(events: CalendarEvent[], now: Date): NextSession | null {
  const event = events.find(isSession);
  if (!event) {
    return null;
  }

  if (hasStarted(event, now)) {
    return { state: 'now', event };
  }

  const sessionDay = dublinDate(eventStart(event)).key;
  if (sessionDay === dublinDate(now).key) {
    return { state: 'tonight', event };
  }
  if (sessionDay > expectedSessionTuesday(now)) {
    return { state: 'skipped', event };
  }
  return { state: 'upcoming', event };
}

/**
 * "8pm", "10:30pm"
 */
function formatClockTime(date: Date) {
  const parts = dateParts(
    new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }),
    date
  );
  const hour = Number(parts.hour);
  const suffix = hour < 12 ? 'am' : 'pm';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return parts.minute === '00' ? `${hour12}${suffix}` : `${hour12}:${parts.minute}${suffix}`;
}

/**
 * "Tuesday 6 October" (long) or "Tue 6 Oct" (short)
 */
function formatDay(date: Date, style: 'long' | 'short') {
  const options: Intl.DateTimeFormatOptions = style === 'long'
    ? { weekday: 'long', day: 'numeric', month: 'long' }
    : { weekday: 'short', day: 'numeric', month: 'short' };
  options.timeZone = TIME_ZONE;
  // Assemble the parts ourselves: browsers disagree on the punctuation ("Tue, 6 Oct")
  const parts = dateParts(new Intl.DateTimeFormat('en-IE', options), date);
  return `${parts.weekday} ${parts.day} ${parts.month}`;
}

/**
 * Where a session is held: "Upstairs at The Stag's Head" at the usual venue,
 * otherwise the place name from the event's location ("The Wild Duck Dublin").
 */
function sessionVenue(event: CalendarEvent) {
  const location = event.location || '';
  if (SESSION_VENUE_PATTERN.test(location)) {
    return 'Upstairs at The Stag\'s Head';
  }
  return (location.split(',')[0] ?? '').trim();
}

/**
 * Join the non-empty parts of a detail line with middle dots
 */
function joinDetail(...parts: string[]) {
  return parts.filter(Boolean).join(' · ');
}

/**
 * Wording for the next-session card: a bold headline and a detail line.
 */
function describeNextSession(next: NextSession) {
  const start = eventStart(next.event);
  const time = formatClockTime(start);
  const venue = sessionVenue(next.event);

  switch (next.state) {
    case 'now': {
      const until = next.event.end && next.event.end.dateTime ? ` until ${formatClockTime(eventEnd(next.event))}` : '';
      return {
        headline: `On now${until}`,
        detail: joinDetail(venue, 'Free', 'Come on up')
      };
    }
    case 'tonight':
      return {
        headline: `Tonight from ${time}`,
        detail: joinDetail(venue, 'Free', 'All levels welcome')
      };
    case 'skipped':
      return {
        headline: 'No session this Tuesday',
        detail: joinDetail(`Next session: ${formatDay(start, 'long')}, ${time}`, venue)
      };
    default:
      return {
        headline: `Next session: ${formatDay(start, 'long')}, ${time}`,
        detail: joinDetail(venue, 'Free', 'All levels welcome')
      };
  }
}

/**
 * Fill every [data-next-session] slot. Slots keep their built-in "every Tuesday"
 * text, which names no venue, when the calendar has no upcoming session.
 */
function renderNextSession(events: CalendarEvent[], now: Date) {
  const next = findNextSession(events, now);
  if (!next) {
    return;
  }
  const text = describeNextSession(next);
  const directions = directionsLink(next.event);

  document.querySelectorAll('[data-next-session]').forEach(slot => {
    fillNextEvent(slot, text);
    // The card's colour follows its state: a week off is called out in maroon.
    slot.setAttribute('data-state', next.state);
    const link = slot.querySelector<HTMLAnchorElement>('[data-next-session-directions]');
    const fallback = slot.querySelector<HTMLElement>('[data-next-session-fallback]');
    // The homepage's card links the venue's name itself rather than adding a line.
    if (directions && slot.hasAttribute('data-next-session-venue-link') && linkVenue(slot, directions)) {
      if (fallback) fallback.hidden = true;
    } else if (link && directions) {
      link.href = directions.href;
      link.textContent = directions.label;
      link.hidden = false;
      if (fallback) fallback.hidden = true;
    }
  });
}

/**
 * A Google Maps link to the session's location, or null when the event has none.
 * "Directions to The Stag's Head" at the usual venue, otherwise the place name.
 */
function directionsLink(event: CalendarEvent) {
  const location = (event.location || '').trim();
  if (!location) {
    return null;
  }
  const place = SESSION_VENUE_PATTERN.test(location) ? 'The Stag\'s Head' : location.split(',')[0].trim();
  return {
    href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`,
    label: `Directions to ${place}`,
    place
  };
}

/**
 * Turn the venue's name in a card's detail line into its directions link:
 * "The Wild Duck Dublin" in "The Wild Duck Dublin · Free · All levels welcome".
 * Its accessible name says where it goes. False when the line doesn't name the place.
 */
function linkVenue(slot: Element, directions: { href: string; label: string; place: string }) {
  const detail = slot.querySelector('.next-event-detail');
  const text = detail?.textContent ?? '';
  const at = text.indexOf(directions.place);
  if (!detail || at < 0) {
    return false;
  }
  const link = document.createElement('a');
  link.className = 'next-event-venue';
  link.href = directions.href;
  link.textContent = directions.place;
  link.setAttribute('aria-label', directions.label);
  link.setAttribute('data-next-session-venue', '');
  detail.replaceChildren(text.slice(0, at), link, text.slice(at + directions.place.length));
  return true;
}

/**
 * Write a headline and a detail line into a next-event box
 */
function fillNextEvent(slot: Element, text: { headline: string; detail: string }) {
  const headline = slot.querySelector('.next-event-headline');
  const detail = slot.querySelector('.next-event-detail');
  if (headline) headline.textContent = text.headline;
  if (detail) detail.textContent = text.detail;
}

/**
 * "Show more events" reveals the next few hidden events, and goes once none are left.
 */
function bindShowMore(container: HTMLElement) {
  const button = container.querySelector('.events-more');
  if (!button) {
    return;
  }
  button.addEventListener('click', () => {
    const hiddenEvents = container.querySelectorAll<HTMLElement>('.calendar-event[hidden]');
    const revealed = Array.from(hiddenEvents).slice(0, EVENT_LIST_STEP);
    revealed.forEach(event => { event.hidden = false; });
    if (hiddenEvents.length <= EVENT_LIST_STEP) {
      // The button goes once nothing is left: move focus to the first event it
      // revealed rather than letting it drop back to the top of the page.
      button.remove();
      const first = revealed[0];
      if (first) {
        if (!first.hasAttribute('tabindex')) first.setAttribute('tabindex', '-1');
        first.focus();
      }
    }
  });
}

/**
 * The page's icons for event rows, from the <template id="calendar-icons"> that
 * Astro renders (src/components/Icon.astro, and RowMark.astro for the plus that
 * turns to a minus when an event opens). Returns a function from an icon's name
 * to its markup, or to '' when the page has no such icon.
 */
function calendarIcons() {
  const template = document.querySelector<HTMLTemplateElement>('template#calendar-icons');
  return (name: string) => {
    const svg = template && template.content.querySelector(`[data-icon="${name}"]`);
    return svg ? svg.outerHTML : '';
  };
}

/**
 * Render events to the DOM
 */
function renderEvents(events: CalendarEvent[], containerId: string) {
  const container = document.getElementById(containerId);
  if (!container) {
    console.error(`Container with id "${containerId}" not found`);
    return;
  }
  
  if (events.length === 0) {
    container.innerHTML = '<p class="no-events">No upcoming events at this time. Check back soon!</p>';
    return;
  }
  
  const icon = calendarIcons();
  const eventsHTML = events.map((event, index) => {
    const eventType = getEventType(event);
    const when = describeEventDate(event);

    const location = event.location ? `<div class="event-location">${icon('map-pin')}<span>${escapeHtml(event.location)}</span></div>` : '';
    const description = event.description ? `<div class="event-description event-description--hidden" id="event-desc-${index}">${sanitizeHtml(event.description)}</div>` : '';
    const toggleIndicator = event.description ? icon('row-mark') : '';

    return `
      <div class="calendar-event ${eventType}" data-event-index="${index}" ${index >= EVENT_LIST_STEP ? 'hidden' : ''} ${description ? 'role="button" tabindex="0" aria-expanded="false" aria-controls="event-desc-' + index + '"' : ''}>
        <time class="event-day" datetime="${escapeHtml(when.iso)}">
          <span class="event-day-name">${escapeHtml(when.weekday)}</span>
          <span class="event-day-number">${escapeHtml(when.day)}</span>
          <span class="event-day-month">${escapeHtml(when.month)}</span>
        </time>
        <div class="event-body">
          <div class="event-title-wrapper">
            <div class="event-title">${escapeHtml(event.summary || 'Untitled Event')}</div>
            ${toggleIndicator}
          </div>
          <div class="event-time">${icon('clock')}<span>${escapeHtml(when.time)}</span></div>
          ${description}
          ${location}
        </div>
      </div>
    `;
  }).join('');
  
  const moreButton = events.length > EVENT_LIST_STEP
    ? '<button type="button" class="button button-secondary events-more">Show more events</button>'
    : '';
  container.innerHTML = eventsHTML + moreButton;
  bindShowMore(container);
  
  // Add click/touch handlers for events with descriptions
  const eventElements = container.querySelectorAll<HTMLElement>('.calendar-event');
  events.forEach((event, index) => {
    if (event.description) {
      const eventElement = eventElements[index];
      const descriptionElement = document.getElementById(`event-desc-${index}`);
      
      if (eventElement && descriptionElement) {
        const toggleDescription = () => {
          const isExpanded = eventElement.getAttribute('aria-expanded') === 'true';
          if (isExpanded) {
            descriptionElement.classList.add('event-description--hidden');
            eventElement.setAttribute('aria-expanded', 'false');
          } else {
            descriptionElement.classList.remove('event-description--hidden');
            eventElement.setAttribute('aria-expanded', 'true');
          }
        };
        
        eventElement.addEventListener('click', toggleDescription);
        eventElement.addEventListener('keydown', (e: KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space') {
            e.preventDefault();
            toggleDescription();
          }
        });
      }
    }
  });
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text: string) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Sanitize HTML content to allow safe basic HTML tags
 * Allows: <a>, <b>, <i>, <strong>, <em>, <br>, <p>
 */
function sanitizeHtml(html: string) {
  const div = document.createElement('div');
  div.innerHTML = html;
  
  // Remove potentially dangerous elements and attributes
  const allowedTags = ['A', 'B', 'I', 'STRONG', 'EM', 'BR', 'P', 'UL', 'OL', 'LI'];
  const allowedAttributes = ['href', 'title'];
  
  function cleanNode(node: Node) {
    if (node instanceof Element) {
      // Remove disallowed tags but preserve their text content
      if (!allowedTags.includes(node.tagName)) {
        // First, recursively clean all children
        Array.from(node.childNodes).forEach(cleanNode);
        
        // Then replace this node with its children (unwrap it)
        const fragment = document.createDocumentFragment();
        while (node.firstChild) {
          fragment.appendChild(node.firstChild);
        }
        node.parentNode?.replaceChild(fragment, node);
        return;
      }
      
      // Remove disallowed attributes
      Array.from(node.attributes).forEach(attr => {
        if (!allowedAttributes.includes(attr.name.toLowerCase())) {
          node.removeAttribute(attr.name);
        }
      });
      
      // For links, ensure they don't have dangerous protocols
      if (node.tagName === 'A' && node.hasAttribute('href')) {
        const href = (node.getAttribute('href') ?? '').toLowerCase();
        const dangerousProtocols = ['javascript:', 'data:', 'vbscript:'];
        
        // Check if href starts with any dangerous protocol
        if (dangerousProtocols.some(protocol => href.startsWith(protocol))) {
          node.removeAttribute('href');
        } else {
          // Add target="_blank" and rel="noopener noreferrer" for external links
          node.setAttribute('target', '_blank');
          node.setAttribute('rel', 'noopener noreferrer');
        }
      }
      
      // Recursively clean child nodes
      Array.from(node.childNodes).forEach(cleanNode);
    }
  }
  
  Array.from(div.childNodes).forEach(cleanNode);
  return div.innerHTML;
}

/**
 * Initialize the calendar: the event list when the page has one, the next-session
 * card wherever it appears.
 */
async function initCalendar(containerId: string) {
  const container = document.getElementById(containerId);

  if (container) {
    container.innerHTML = '<p class="loading-events">Loading upcoming events...</p>';
  }

  try {
    const events = await fetchCalendarEvents();
    const now = new Date();
    const notStarted = events.filter(event => !hasStarted(event, now));

    if (container) {
      renderEvents(notStarted, containerId);
    }
    renderNextSession(events, now);
  } catch (error) {
    if (container) {
      container.innerHTML = '<p class="error-events"><strong>We couldn’t load the calendar just now.</strong> ' +
        'Sessions run every Tuesday from 8pm, and venue changes go to ' +
        '<a href="/whatsapp/">our WhatsApp community</a> first.</p>';
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initCalendar('upcoming-events-list');
  });
} else {
  initCalendar('upcoming-events-list');
}
