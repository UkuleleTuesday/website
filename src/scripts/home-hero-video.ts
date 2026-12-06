/**
 * The homepage hero's video: a muted loop of a Tuesday night. The page carries
 * only its poster; the video's address is set here, the first time it plays, so
 * nothing is downloaded before then (some browsers fetch a <source> even with
 * preload="none"). AV1 in WebM is about 40% smaller than the H.264 MP4, which
 * every browser can play, so it is used where it can be decoded. It plays
 * only while the hero is on screen, and not at all for visitors who ask for
 * reduced motion or to save data: they keep the still (the video's poster), and
 * the button lets them start it. The button pauses and restarts it (WCAG 2.2.2).
 */
interface NetworkInformation {
  saveData?: boolean;
}

const video = document.querySelector<HTMLVideoElement>('[data-hero-video]');
const toggle = document.querySelector<HTMLButtonElement>('[data-hero-video-toggle]');

if (video && toggle) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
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

  const play = () => {
    if (!video.getAttribute('src')) {
      const av1 = video.canPlayType('video/webm; codecs="av01.0.05M.08"') !== '';
      video.src = (av1 ? video.dataset.av1Src : video.dataset.h264Src) ?? '';
    }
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
