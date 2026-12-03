/**
 * Songbook page (src/pages/songbook/index.astro).
 *
 * 1. Each card's "Updated 29 Nov 2026" becomes "Updated 3 days ago" (weeks
 *    from 14 days, then months and years) in the visitor's language.
 *    Without JavaScript the date stays.
 * 2. Opening a songbook (its card, or the current songbook's "Open the
 *    songbook" button) is counted as a "Songbook Download" Mixpanel event,
 *    the same event the songbooks site sends. The PDF opens in the same
 *    tab, so the event is sent with sendBeacon. Mixpanel is only on
 *    production builds.
 * 3. /songbook/#<edition> links to a card: one under "Show all songbooks" has
 *    its disclosure opened so the browser can scroll to it.
 * 4. A card's Share link opens the phone's share sheet with that address, or
 *    copies it where there is none, saying "Link copied" on the link and to
 *    screen readers (the panel's role="status" paragraph). Without
 *    JavaScript it is a plain link to the card, so the address bar shows the
 *    address to share.
 */
(function () {
  var DAY = 86400000;
  var rtf: Intl.RelativeTimeFormat | null;
  try {
    rtf = new Intl.RelativeTimeFormat(document.documentElement.lang || undefined, { numeric: 'auto' });
  } catch (e) {
    rtf = null;
  }
  if (rtf) {
    var format = rtf;
    document.querySelectorAll('.songbook-updated time[datetime]').forEach(function (el) {
      var then = new Date(el.getAttribute('datetime') ?? '');
      if (isNaN(then.getTime())) return;
      var days = Math.min(Math.round((then.getTime() - Date.now()) / DAY), 0);
      if (days > -14) {
        el.textContent = format.format(days, 'day');
      } else if (days > -30) {
        el.textContent = format.format(Math.round(days / 7), 'week');
      } else if (days > -365) {
        el.textContent = format.format(Math.round(days / 30), 'month');
      } else {
        el.textContent = format.format(Math.round(days / 365), 'year');
      }
    });
  }

  document.querySelectorAll<HTMLAnchorElement>('.songbook-card-link, .songbook-open').forEach(function (link) {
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

  function showTarget() {
    var id = decodeURIComponent(location.hash.slice(1));
    var card = id && document.getElementById(id);
    if (!card || !card.classList.contains('songbook-card')) return;
    var archive = card.closest('details');
    if (archive && !archive.open) {
      archive.open = true;
      card.scrollIntoView();
    }
  }
  showTarget();
  window.addEventListener('hashchange', showTarget);

  var status = document.querySelector('[data-songbook-status]');

  document.querySelectorAll<HTMLAnchorElement>('.songbook-share').forEach(function (link) {
    link.addEventListener('click', function (event) {
      var url = link.href;
      var title = link.dataset.songbookTitle;
      if (navigator.share) {
        event.preventDefault();
        navigator.share({ title: title, url: url }).catch(function () {});
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        event.preventDefault();
        navigator.clipboard.writeText(url).then(function () {
          link.textContent = 'Link copied';
          if (status) status.textContent = 'Link to ' + title + ' copied';
          setTimeout(function () {
            link.textContent = 'Share';
            if (status) status.textContent = '';
          }, 2000);
        }, function () {
          location.hash = link.hash;
        });
      }
    });
  });
})();
