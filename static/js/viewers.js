function choices(parent, callback) {
  parent.querySelectorAll('.v3bar').forEach((bar, group) => {
    bar.addEventListener('click', event => {
      const button = event.target.closest('[data-choice]');
      if (!button) return;
      for (const item of bar.children) {
        item.classList.toggle('active', item === button);
        item.setAttribute('aria-pressed', String(item === button));
      }
      callback(group, button.dataset.choice, button.textContent);
    });
  });
}
for (const picker of document.querySelectorAll('.view-picker')) {
  const panels = picker.closest('section').querySelectorAll('[data-result-views]');
  choices(picker, (_, views) => {
    for (const panel of panels) panel.hidden = panel.dataset.resultViews !== views;
  });
}
// One divider position per viewer, shared by mouse, touch and keyboard input.
for (const viewer of document.querySelectorAll('#comparison [data-result-views], #chunk-demo, #occlusion-view')) {
  const ranges = [...viewer.querySelectorAll('.wipe input')];
  viewer.addEventListener('input', event => {
    if (!ranges.includes(event.target)) return;
    const value = event.target.value;
    viewer.style.setProperty('--split', value + '%');
    ranges.forEach(range => { range.value = value; });
  });
}
const architecture = document.querySelector('#architecture');
const drawing = document.querySelector('#training-diagram');
const stageCopy = {
  geo: '<strong>Geo-Semantic Conditioning</strong> gives each token two kinds of evidence. Metric depth identifies surfaces seen by the cameras. Image features describe what those surfaces look like. Geometry enters the voxel model at its input; semantic features enter the voxel, mesh and texture models at every transformer block.',
  mvc: 'During training, <strong>Masked Voxel Completion</strong> withholds a random subset of voxel tokens. The encoder must learn context from the remaining tokens. The decoder restores the full grid, and the flow-matching loss supervises every position, including those hidden from the encoder. At inference the mask ratio is zero.',
  shortcut: 'Masking removes local information that the decoder still needs. The <strong>geometry-anchored shortcut</strong> passes the original input token at every position to every decoder block. Each block combines this local evidence with the context inferred by the encoder.'
};
const partCopy = {
  geometry: '<strong>Geometric occupancy.</strong> Metric depth is back-projected into each 100 m chunk. Voxels containing points form a binary occupancy grid. A linear projection combines this grid with the noisy voxel latent to produce the input tokens.',
  semantics: '<strong>Multi-view features.</strong> Each 3D token is projected into the aerial images. An IBRNet-style aggregator fuses the corresponding DINOv3 features, and a learned projection adds the result at each block. The texture model combines several DINOv3 layers to preserve finer details.',
  mask: '<strong>Token masking.</strong> Each training chunk draws a mask ratio between zero and 0.4. Masked tokens and their aligned semantic features are dropped from the encoder, so it must infer structure from the visible context.',
  encoder: '<strong>DiT encoder.</strong> The first group of pretrained transformer blocks processes only unmasked tokens. Rotary position embeddings use the tokens’ original 3D coordinates, preserving their locations even when neighboring tokens are removed.',
  restore: '<strong>Position restoration.</strong> Encoded tokens return to their original grid positions. A learned mask token fills each vacant position, giving the decoder a full sequence on which to predict the denoising update.',
  shortcut: '<strong>Local evidence.</strong> The noisy latent identifies the current denoising state; voxel occupancy carries measured geometry. The shortcut preserves both at masked positions, where a learned mask token alone cannot supply them.',
  decoder: '<strong>DiT decoder.</strong> Each block concatenates its current state with the original input token, projects the pair and adds it back as a residual. The block also receives the semantic condition for that position.',
  velocity: '<strong>Velocity prediction.</strong> The decoder predicts the flow-matching velocity at every voxel token. Training compares that prediction with the difference between sampled noise and the clean latent, so both masked and unmasked regions contribute to the loss.'
};
function selectModules(stage, part = '') {
  architecture.querySelectorAll('[data-choice]').forEach(button => {
    const active = button.dataset.choice === stage;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  architecture.querySelectorAll('[data-part]').forEach(button => {
    button.hidden = button.dataset.stage !== stage;
    button.setAttribute('aria-pressed', String(button.dataset.part === part));
  });
  drawing.querySelectorAll('[data-module]').forEach(shape => {
    const active = part ? shape.dataset.module === part : shape.dataset.stage === stage;
    shape.classList.toggle('in-focus', active);
  });
  const detail = part ? '<p>' + partCopy[part] + '</p>' : '';
  document.querySelector('#arch-note').innerHTML = '<p>' + stageCopy[stage] + '</p>' + detail;
}
choices(architecture, (_, stage) => selectModules(stage));
architecture.querySelector('.arch-parts').addEventListener('click', event => {
  const button = event.target.closest('[data-part]');
  if (button) selectModules(button.dataset.stage, button.dataset.part);
});
drawing.addEventListener('click', event => {
  const shape = event.target.closest('[data-module]');
  if (shape) selectModules(shape.dataset.stage, shape.dataset.module);
});
selectModules('geo');
const occlusion = document.querySelector('#occlusion-view');
choices(occlusion, (_, key, title) => {
  const base = occlusion.querySelector('.wipe img');
  base.src = 'static/images/explore/ablation-' + key + '.jpg';
  base.alt = 'Surface normals ' + title.toLowerCase();
  occlusion.querySelector('.wipe-label.variant').textContent = key === 'mvc' ? 'w/o MVC' : 'w/o shortcut';
  occlusion.querySelector('input[type=range]').setAttribute('aria-label', 'Ours versus ' + title.toLowerCase());
});
const data = document.querySelector('#data-explorer');
choices(data, (_,value) => {
  data.querySelectorAll('[data-split]').forEach(group => {group.hidden = group.dataset.split !== value;});
});
for (const group of data.querySelectorAll('[data-split]')) {
  group.addEventListener('click', event => {
    const selected = event.target.closest('button[data-camera]');
    if (!selected) return;
    for (const control of group.querySelectorAll('button[data-camera]')) {
      control.setAttribute('aria-pressed', String(control.dataset.camera === selected.dataset.camera));
    }
  });
}
choices(document.querySelector('#bench-picker'),(_,value) => {
  for (const panel of document.querySelectorAll('[data-bench]')) panel.hidden = panel.dataset.bench !== value;
});
for (const demo of document.querySelectorAll('.drive-demo')) {
  const route = demo.querySelector('.route'), output = demo.querySelector('.drive-out video');
  const path = route.querySelector('path'), dot = route.querySelector('circle');
  const progress = JSON.parse(route.dataset.progress);
  let handle = 0;
  function position() {
    const frame = Math.min(progress.length-1,Math.floor((output.currentTime || 0)*16));
    const point = path.getPointAtLength(path.getTotalLength()*progress[frame]);
    dot.setAttribute('cx',point.x); dot.setAttribute('cy',point.y);
  }
  function tick() { position(); if (!output.paused) handle = requestAnimationFrame(tick); }
  output.addEventListener('playing',() => {cancelAnimationFrame(handle);tick()});
  output.addEventListener('pause',() => {cancelAnimationFrame(handle);position()});
  output.addEventListener('seeked', position);
  position();
}
const reel = document.querySelector('#reel');
let activeClip = document.querySelector('#reel-main');
let standby = document.querySelector('#reel-standby');
const scenes = [
  ['BEXCO · Busan', 'hero/bexco_02'],
  ['Apartment complex', 'hero/apartment_01'],
  ['Residential area', 'hero/residential_04_new'],
  ['Convention center', 'hero/convention_01'],
  ['Amusement park', 'hero/amusement_02_new']
];
let scene = 0;
let requested = null;
let visible = false;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let held = reducedMotion.matches;
const toggle = document.querySelector('#reel-toggle');

// Linear deceleration over four playback seconds, expressed in media time.
const bexcoStartRate = 3;
const bexcoDeceleration = (bexcoStartRate - 1) / 4;
const bexcoDescentEnd = 4 * (bexcoStartRate + 1) / 2;
const bexcoCut = bexcoDescentEnd + 4;
let speedFrame;
function setReelSpeed() {
  let rate = 1.3;
  if (scene === 0) rate = Math.sqrt(Math.max(1, bexcoStartRate ** 2 - 2 * bexcoDeceleration * activeClip.currentTime));
  if (activeClip.playbackRate !== rate) activeClip.playbackRate = rate;
}

function animateDescent() {
  if (scene !== 0 || activeClip.paused) return;
  setReelSpeed();
  if (activeClip.currentTime < bexcoDescentEnd) speedFrame = requestAnimationFrame(animateDescent);
}

function syncReel() {
  setReelSpeed();
  if (visible && !held && !document.hidden && !document.querySelector('.lightbox.open')) {
    activeClip.play().catch(() => {});
  } else {
    activeClip.pause();
  }
  toggle.textContent = activeClip.paused ? 'Play' : 'Pause';
}

function prepare(index) {
  const url = 'static/videos/' + scenes[index][1] + '.mp4';
  if (standby.getAttribute('src') !== url) standby.src = url;
}

function showReadyScene() {
  if (requested === null || standby.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
  const previous = activeClip;
  activeClip = standby;
  standby = previous;
  previous.pause();
  previous.after(activeClip);
  activeClip.setAttribute('aria-hidden', 'false');
  previous.setAttribute('aria-hidden', 'true');
  scene = requested;
  requested = null;
  document.querySelector('#scene-name').textContent = scenes[scene][0];
  syncReel();
  const next = activeClip;
  function preloadFollowing() {
    if (activeClip === next && requested === null) prepare((scene + 1) % scenes.length);
  }
  if (reducedMotion.matches) preloadFollowing();
  else activeClip.animate([{opacity: 0}, {opacity: 1}], 180).finished.then(preloadFollowing, () => {});
}

function selectScene(index) {
  requested = (index + scenes.length) % scenes.length;
  if (requested === scene) { requested = null; return; }
  prepare(requested);
  showReadyScene();
}

for (const clip of [activeClip, standby]) {
  clip.addEventListener('loadeddata', () => { if (clip === standby) showReadyScene(); });
  clip.addEventListener('playing', () => {
    if (clip !== activeClip) return;
    cancelAnimationFrame(speedFrame);
    animateDescent();
    toggle.textContent = 'Pause';
    if (!standby.getAttribute('src')) prepare((scene + 1) % scenes.length);
  });
  clip.addEventListener('timeupdate', () => {
    if (clip !== activeClip || scene !== 0) return;
    setReelSpeed();
    if (requested === null && clip.currentTime >= bexcoCut) selectScene(1);
  });
  clip.addEventListener('ended', () => {
    if (clip === activeClip && requested === null) selectScene(scene + 1);
  });
}
toggle.onclick = () => { held = !activeClip.paused; syncReel(); };
document.querySelector('#scene-prev').onclick = () => selectScene((requested ?? scene) - 1);
document.querySelector('#scene-next').onclick = () => selectScene((requested ?? scene) + 1);
document.addEventListener('visibilitychange', syncReel);
document.addEventListener('lightboxchange', syncReel);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  document.body.classList.toggle('past-cover', !visible);
  syncReel();
}).observe(reel);
