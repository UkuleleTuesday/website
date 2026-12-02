/**
 * Songbook page (templates/songbook/index.html).
 *
 * 1. Each card's "Updated 29 Nov 2026" becomes "Updated 3 days ago" in the
 *    visitor's language. Without JavaScript the date stays.
 * 2. Opening a songbook is counted as a "Songbook Download" Mixpanel event,
 *    the event the songbooks site has sent since it launched, so the
 *    numbers carry on after the move. The PDF opens in the same tab, so the
 *    event is sent with sendBeacon. Mixpanel is only on production builds.
 */
(function () {
  var DAY = 86400000;
  var rtf;
  try {
    rtf = new Intl.RelativeTimeFormat(document.documentElement.lang || undefined, { numeric: 'auto' });
  } catch (e) {
    rtf = null;
  }
  if (rtf) {
    document.querySelectorAll('.songbook-updated time[datetime]').forEach(function (el) {
      var then = new Date(el.getAttribute('datetime'));
      if (isNaN(then)) return;
      var days = Math.min(Math.round((then.getTime() - Date.now()) / DAY), 0);
      if (days > -30) {
        el.textContent = rtf.format(days, 'day');
      } else if (days > -365) {
        el.textContent = rtf.format(Math.round(days / 30), 'month');
      } else {
        el.textContent = rtf.format(Math.round(days / 365), 'year');
      }
    });
  }

  document.querySelectorAll('.songbook-card-link').forEach(function (link) {
    link.addEventListener('click', function () {
      if (!window.mixpanel || typeof window.mixpanel.track !== 'function') return;
      window.mixpanel.track('Songbook Download', {
        songbook_title: link.dataset.songbookTitle,
        songbook_url: link.dataset.songbookUrl,
        songbook_filename: link.dataset.songbookFilename,
        songbook_edition: link.dataset.songbookEdition,
      }, { transport: 'sendBeacon', send_immediately: true });
    });
  });
})();
