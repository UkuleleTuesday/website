/**
 * The homepage hero's video: a muted loop of a Tuesday night, in two cuts of the
 * same edit, portrait for phones and landscape for wider screens (the
 * data-portrait-media query says which). The page carries only their stills;
 * the video's address is set here, the first time it plays, so nothing is
 * downloaded before then (some browsers fetch a <source> even with
 * preload="none"), and changed if the screen crosses the query, as when a
 * tablet turns. AV1 in WebM is about 40% smaller than the H.264 MP4, which
 * every browser can play, so it is used where it can be decoded. It plays
 * only while the hero is on screen, and not at all for visitors who ask for
 * reduced motion or to save data: they keep the still behind the video, and
 * the button lets them start it. The button pauses and restarts it (WCAG 2.2.2).
 */
interface NetworkInformation {
  saveData?: boolean;
}

const video = document.querySelector<HTMLVideoElement>('[data-hero-video]');
const toggle = document.querySelector<HTMLButtonElement>('[data-hero-video-toggle]');

if (video && toggle) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = window.matchMedia(video.dataset.portraitMedia ?? 'not all');
  const av1 = video.canPlayType('video/webm; codecs="av01.0.05M.08"') !== '';
  const saveData = (navigator as Navigator & { connection?: NetworkInformation }).connection?.saveData === true;
  // The visitor's choice: false until they press Pause, or when motion or data should be spared.
  let wanted = !reducedMotion.matches && !saveData;
  let onScreen = false;
  let playing = false;

  const label = toggle.querySelector<HTMLElement>('.home-hero-toggle-label') ?? toggle;
  // The button shows the action it takes: Pause while playing, Play while paused.
  const show = (state: boolean) => {
    playing = state;
    toggle.dataset.state = state ? 'playing' : 'paused';
    label.textContent = state ? 'Pause video' : 'Play video';
  };

  // The cut for this screen, in the encoding this browser plays best.
  const source = () => {
    const { dataset } = video;
    if (portrait.matches) return (av1 ? dataset.portraitAv1Src : dataset.portraitH264Src) ?? '';
    return (av1 ? dataset.landscapeAv1Src : dataset.landscapeH264Src) ?? '';
  };

  const play = () => {
    if (video.getAttribute('src') !== source()) video.src = source();
    video.muted = true;
    show(true);
    video.play().catch(() => show(false));
  };

  const pause = () => {
    video.pause();
    show(false);
  };

  // Play while wanted and on screen; pause otherwise.
  const update = () => {
    if (wanted && onScreen) {
      if (!playing) play();
    } else if (playing) {
      pause();
    }
  };

  toggle.hidden = false;
  show(false);
  toggle.addEventListener('click', () => {
    wanted = !playing;
    if (wanted) onScreen = true;
    update();
  });

  // Once loaded, the video follows the screen to the other cut, carrying on if it was playing.
  portrait.addEventListener('change', () => {
    if (!video.getAttribute('src')) return;
    if (playing) {
      play();
    } else {
      // Paused: drop the old cut's frame, so the matching still shows until it plays again.
      video.removeAttribute('src');
      video.load();
    }
  });

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      wanted = false;
      update();
    }
  });

  new IntersectionObserver((entries) => {
    onScreen = entries.some((entry) => entry.isIntersecting);
    update();
  }).observe(video);
}
