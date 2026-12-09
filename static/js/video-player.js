// One transport controls each independent film or synchronized comparison.
(() => {
  const icons = {
    play: '<path fill="currentColor" stroke="none" d="M6 3.8a1 1 0 0 1 1.5-.86l12 7.2a1 1 0 0 1 0 1.72l-12 7.2A1 1 0 0 1 6 18.2z"/>',
    pause: '<path stroke-width="4.5" d="M8 5v14m8-14v14"/>',
    fullscreen: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
    exitFullscreen: '<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
  }
  function clock(seconds) {
    const total = Math.floor(Number.isFinite(seconds) ? Math.max(0, seconds) : 0);
    return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
  }

  function attachControls(host, lead, togglePlayback) {
    const bar = document.createElement('div');
    bar.className = 'mesh-controls';
    bar.setAttribute('role', 'group');
    const name = lead.getAttribute('aria-label') || 'Video';
    bar.setAttribute('aria-label', name + ' playback');
    bar.innerHTML = '<button type="button" class="mesh-play" aria-label="Play"></button>' +
      '<input class="mesh-seek" type="range" min="0" max="0" step="0.01" value="0" aria-label="Seek video">' +
      '<span class="mesh-time">0:00 / 0:00</span>';
    host.append(bar);

    const play = bar.querySelector('.mesh-play');
    const seek = bar.querySelector('.mesh-seek');
    const time = bar.querySelector('.mesh-time');

    if (document.fullscreenEnabled && host.requestFullscreen) {
      const fullscreen = document.createElement('button');
      fullscreen.type = 'button';
      fullscreen.title = 'Enter fullscreen';
      fullscreen.setAttribute('aria-label', fullscreen.title);
      fullscreen.innerHTML = icon('fullscreen');
      bar.append(fullscreen);
      fullscreen.addEventListener('click', () => {
        const change = document.fullscreenElement === host ? document.exitFullscreen() : host.requestFullscreen();
        change.catch(() => {});
      });
      document.addEventListener('fullscreenchange', () => {
        const active = document.fullscreenElement === host;
        fullscreen.title = active ? 'Exit fullscreen' : 'Enter fullscreen';
        fullscreen.setAttribute('aria-label', fullscreen.title);
        fullscreen.innerHTML = icon(active ? 'exitFullscreen' : 'fullscreen');
      });
    }

    function duration() {
      return Number.isFinite(lead.duration) ? lead.duration : 0;
    }
    function drawTimeline() {
      const length = duration();
      const current = Math.min(lead.currentTime || 0, length);
      seek.disabled = !length;
      seek.max = String(length);
      seek.value = String(current);
      seek.style.setProperty('--played', (length ? current / length * 100 : 0) + '%');
      seek.setAttribute('aria-valuetext', clock(current) + ' of ' + clock(length));
      time.textContent = clock(current) + ' / ' + clock(length);
    }
    function drawButton() {
      const paused = lead.paused || lead.ended;
      play.title = paused ? 'Play' : 'Pause';
      play.setAttribute('aria-label', play.title);
      play.innerHTML = icon(paused ? 'play' : 'pause');
    }
    function seekTo(value) {
      const position = Math.max(0, Math.min(value, duration()));
      if (lead.readyState) lead.currentTime = position;
      drawTimeline();
    }
    play.addEventListener('click', togglePlayback);
    seek.addEventListener('input', () => seekTo(Number(seek.value)));
    seek.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      seekTo(lead.currentTime + (event.key === 'ArrowRight' ? 1 : -1) * (event.shiftKey ? 10 : 1));
    });
    for (const event of ['timeupdate', 'loadedmetadata', 'durationchange', 'emptied']) lead.addEventListener(event, drawTimeline);
    for (const event of ['play', 'pause', 'ended', 'emptied']) lead.addEventListener(event, drawButton);
    drawTimeline();
    drawButton();
  }

  function attachPlayer(host, videos) {
    const [lead, ...followers] = videos;
    const lightbox = lead.closest('.lightbox');
    let inView = false;
    let held = false;

    function alignFollowers() {
      for (const video of followers) {
        if (video.readyState && !video.seeking && Math.abs(video.currentTime - lead.currentTime) > 0.09) {
          video.currentTime = lead.currentTime;
        }
      }
    }
    function shouldPlay() {
      const openBox = document.querySelector('.lightbox.open');
      return !document.hidden && !host.hidden && !held && !host.closest('.tab-panel:not(.active)') &&
        (lightbox ? openBox === lightbox : inView && !openBox);
    }
    function updatePlayback(replay = false) {
      if (!shouldPlay() || (lead.ended && !replay)) {
        videos.forEach(video => video.pause());
        return;
      }
      videos.forEach(video => {
        loadVideo(video);
        if (video.paused) video.play().catch(() => {});
      });
    }
    function togglePlayback() {
      held = !lead.paused && !lead.ended;
      const replay = lead.ended;
      if (replay) lead.currentTime = 0;
      updatePlayback(replay);
    }
    if (lead.hasAttribute('data-playback-controls')) attachControls(host, lead, togglePlayback);
    if (followers.length) {
      lead.addEventListener('timeupdate', alignFollowers);
      lead.addEventListener('seeked', alignFollowers);
      followers.forEach(video => video.addEventListener('loadedmetadata', alignFollowers));
    }
    lead.addEventListener('play', () => { if (!shouldPlay()) videos.forEach(video => video.pause()); });
    lead.addEventListener('clipchange', () => {
      // Each driving style starts at the same frame as its depth preview.
      followers.forEach(video => { if (video.readyState) video.currentTime = 0; });
      updatePlayback();
    });
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updatePlayback();
    }).observe(host);
    document.addEventListener('visibilitychange', () => updatePlayback());
    document.addEventListener('lightboxchange', () => {
      if (lightbox?.classList.contains('open')) held = false;
      updatePlayback();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.drive-demo').forEach(demo =>
      attachPlayer(demo, [demo.querySelector('.drive-out video'), demo.querySelector('.drive-depth video')]));
    document.querySelectorAll('.agent-videos tbody tr').forEach(row =>
      attachPlayer(row, [...row.querySelectorAll('video')]));
    document.querySelectorAll('.path-grid').forEach(grid =>
      attachPlayer(grid.parentElement, [...grid.querySelectorAll('video')]));
    document.querySelectorAll('.vid').forEach(frame => {
      if (frame.closest('.drive-demo')) return;
      const video = frame.querySelector('video');
      if (!video.hasAttribute('data-playback-controls')) {
        attachPlayer(frame, [video]);
        return;
      }
      const shell = document.createElement('div');
      shell.className = 'mesh-player';
      frame.before(shell);
      shell.append(frame);
      attachPlayer(shell, [video]);
    });
    const enlarged = document.querySelector('.lightbox-player');
    attachPlayer(enlarged, [enlarged.querySelector('video')]);
  });
})();
