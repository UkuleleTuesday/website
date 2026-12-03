/**
 * The Events Calendar's data (src/scripts/calendar.ts): the next events from
 * the group's Google Calendar, read with GOOGLE_CALENDAR_API_KEY so the key
 * stays on the server.
 */
exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method Not Allowed' }),
      headers: { 
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
    };
  }

  const { GOOGLE_CALENDAR_API_KEY } = process.env;
  
  if (!GOOGLE_CALENDAR_API_KEY) {
    console.error('GOOGLE_CALENDAR_API_KEY environment variable is not set.');
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Server configuration error: API key not available.' }),
      headers: { 
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
    };
  }

  const CALENDAR_ID = '3a583720ada6b96add65d4dc75539408da8d79876140c012f4eb81b8b7fd1bb1@group.calendar.google.com';
  // Enough to reach past a few months of weekly sessions to the next gig
  const MAX_RESULTS = 50;

  const timeMin = new Date().toISOString();

  // Recurring events expanded into single ones (singleEvents), so they can be
  // ordered by start time.
  const apiUrl = new URL('https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(CALENDAR_ID) + '/events');
  apiUrl.searchParams.set('key', GOOGLE_CALENDAR_API_KEY);
  apiUrl.searchParams.set('timeMin', timeMin);
  apiUrl.searchParams.set('singleEvents', true);
  apiUrl.searchParams.set('orderBy', "startTime");
  apiUrl.searchParams.set('maxResults', MAX_RESULTS.toString());
  // Only the fields the page uses, to keep the response small.
  apiUrl.searchParams.set('fields', 'items(summary,description,location,start(dateTime,date),end(dateTime,date))');

  try {
    const response = await fetch(apiUrl.toString());
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Google Calendar API error:', response.status, errorText);
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();

    return {
      statusCode: 200,
      body: JSON.stringify(data),
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=120',
      }
    };
  } catch (error) {
    console.error('Error fetching calendar:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to fetch calendar data' }),
      headers: { 
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
    };
  }
};
