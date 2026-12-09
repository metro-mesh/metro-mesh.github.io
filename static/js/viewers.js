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
const agentComparison = document.querySelector('#agent-comparison');
if (agentComparison) {
  const scenes = agentComparison.querySelectorAll('.agent-videos tbody tr');
  choices(agentComparison, (_, sceneId) => {
    for (const row of scenes) {
      const hide = row.id !== sceneId;
      if (row.hidden === hide) continue;
      row.hidden = hide;
      if (hide) {
        for (const video of row.querySelectorAll('video')) {
          video.pause();
          if (video.readyState) video.currentTime = 0;
        }
      } else {
        row.querySelector('video').dispatchEvent(new Event('clipchange'));
      }
    }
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
const firstClip = document.querySelector('#reel-main');
const scenes = [
  ['BEXCO · Busan', 'hero/bexco_descent'],
  ['Apartment complex', 'hero/apartment_01'],
  ['Residential area', 'hero/residential_04_new'],
  ['Convention center', 'hero/convention_01'],
  ['Amusement park', 'hero/amusement_02_new']
];
// Keep each visited scene attached so reversing direction can reuse its buffer.
const clips = scenes.map(([label, path], index) => {
  if (index === 0) return firstClip;
  const clip = document.createElement('video');
  clip.muted = true;
  clip.playsInline = true;
  clip.preload = 'auto';
  clip.poster = 'static/images/reel/' + path.split('/').pop() + '.webp';
  clip.setAttribute('aria-label', label);
  clip.setAttribute('aria-hidden', 'true');
  clip.style.visibility = 'hidden';
  firstClip.after(clip);
  return clip;
});
let scene = 0;
let visible = false;
let held = matchMedia('(prefers-reduced-motion: reduce)').matches;
const toggle = document.querySelector('#reel-toggle');
const sceneName = document.querySelector('#scene-name');
const loadingRing = reel.querySelector('.reel-loading');
const minLoadingMs = 650;
let loadingSince = performance.now();
let hideTimer;
let frameRequest;
function cancelLoadingDismissal() {
  clearTimeout(hideTimer);
  if (frameRequest) {
    frameRequest.clip.cancelVideoFrameCallback(frameRequest.id);
    frameRequest = null;
  }
}
function dismissLoading() {
  cancelLoadingDismissal();
  loadingRing.hidden = true;
}

function indicateLoading(clip) {
  if (clip !== clips[scene] || !visible || held || document.hidden || clip.error) return;
  cancelLoadingDismissal();
  if (loadingRing.hidden) loadingSince = performance.now();
  loadingRing.hidden = false;
}

function dismissOnPlayback(clip) {
  if (loadingRing.hidden || clip.paused || clip.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) return;
  cancelLoadingDismissal();
  function frameReady() {
    frameRequest = null;
    // Give the label time to be read without delaying playback or navigation.
    hideTimer = setTimeout(dismissLoading, Math.max(0, minLoadingMs - (performance.now() - loadingSince)));
  }
  if (clip.requestVideoFrameCallback) {
    frameRequest = { clip, id: clip.requestVideoFrameCallback(frameReady) };
  } else {
    frameReady();
  }
}
if (held || firstClip.error) dismissLoading();

function prepare(index) {
  const clip = clips[index];
  if (!clip.hasAttribute('src')) clip.src = 'static/videos/' + scenes[index][1] + '.mp4';
  return clip;
}

function syncReel() {
  const clip = clips[scene];
  if (visible && !held && !document.hidden && !document.querySelector('.lightbox.open')) {
    if (clip.paused || clip.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) indicateLoading(clip);
    clip.play().catch(error => {
      if (clip === clips[scene] && error.name === 'NotAllowedError') {
        dismissLoading();
        held = true;
        toggle.textContent = 'Play';
      }
    });
  } else {
    dismissLoading();
    clip.pause();
  }
  toggle.textContent = held ? 'Play' : 'Pause';
}

function selectScene(index) {
  dismissLoading();
  const previous = clips[scene];
  previous.pause();
  previous.style.visibility = 'hidden';
  previous.setAttribute('aria-hidden', 'true');
  if (previous.readyState >= HTMLMediaElement.HAVE_METADATA) previous.currentTime = 0;
  scene = (index + scenes.length) % scenes.length;
  const clip = prepare(scene);
  clip.style.visibility = 'visible';
  clip.setAttribute('aria-hidden', 'false');
  clip.playbackRate = scene === 0 ? 1 : 1.3;
  sceneName.textContent = scenes[scene][0];
  syncReel();
}

for (const clip of clips) {
  clip.addEventListener('playing', () => {
    if (clip !== clips[scene]) return;
    dismissOnPlayback(clip);
    prepare((scene + 1) % scenes.length);
  });
  clip.addEventListener('waiting', () => { if (!clip.paused) indicateLoading(clip); });
  clip.addEventListener('error', () => { if (clip === clips[scene]) dismissLoading(); });
  clip.addEventListener('ended', () => {
    if (clip === clips[scene] && clip.ended) selectScene(scene + 1);
  });
}
toggle.onclick = () => { held = !held; if (held) dismissLoading(); syncReel(); };
document.querySelector('#scene-prev').onclick = () => selectScene(scene - 1);
document.querySelector('#scene-next').onclick = () => selectScene(scene + 1);
document.addEventListener('visibilitychange', syncReel);
document.addEventListener('lightboxchange', syncReel);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  document.body.classList.toggle('past-cover', !visible);
  syncReel();
}).observe(reel);
