// Surface hit regions resolve both the horizontal cell and its elevation layer.
(() => {
  const viewer = document.getElementById('chunk-generation');
  const map = viewer.querySelector('.chunk-map');
  const plan = viewer.querySelector('.chunk-plan');
  const surfaces = map.querySelector('.city-cells');
  const clip = map.querySelector('#chunk-footprint path');
  const marker = map.querySelector('.chunk-marker');
  const detail = viewer.querySelector('.chunk-detail');
  const readout = viewer.querySelector('.chunk-readout');
  const tower = viewer.querySelector('.chunk-tower');
  const planCells = plan.querySelector('.plan-cells');
  const footprint = plan.querySelector('.plan-footprint');
  const interior = plan.querySelector('.plan-interior');
  const codeLabel = plan.querySelector('.plan-code');
  const buttons = [];
  const step = 93.75, overlap = 6.25, size = 100;
  const svgNS = 'http://www.w3.org/2000/svg';
  const towerCell = bexcoRegions.cells.reduce((best, levels, i, cells) =>
    levels.length > cells[best].length ? i : best, 0);
  let selectedLevel = 0;

  function code(i) {
    return 'ABCD'[Math.floor(i / 4)] + (i % 4 + 1);
  }

  function setRect(rect, x, y, width, height) {
    rect.setAttribute('x', x);
    rect.setAttribute('y', y);
    rect.setAttribute('width', width);
    rect.setAttribute('height', height);
  }

  function select(i, requestedLevel = selectedLevel) {
    const layers = bexcoRegions.cells[i];
    const selected = layers.reduce((a,b) =>
      Math.abs(b.level-requestedLevel) < Math.abs(a.level-requestedLevel) ? b : a);
    const { footprint: contour, anchor, level } = selected;
    tower.hidden = layers.length > 1 || bexcoRegions.cells[towerCell].length === 1;
    selectedLevel = level;
    clip.setAttribute('d', contour);
    marker.style.display = anchor ? '' : 'none';
    if (anchor) marker.setAttribute('transform', 'translate(' + anchor.join(' ') + ')');
    marker.querySelector('text').textContent = code(i);
    const col = i % 4, row = Math.floor(i / 4);
    const x = col * step, y = row * step;
    const hasLayer = index => bexcoRegions.cells[index].some(item => item.level === level);
    const left = col > 0 && hasLayer(i-1) ? overlap : 0;
    const right = col < 3 && hasLayer(i+1) ? overlap : 0;
    const top = row > 0 && hasLayer(i-4) ? overlap : 0;
    const bottom = row < 3 && hasLayer(i+4) ? overlap : 0;
    setRect(footprint, x, y, size, size);
    setRect(interior, x+left, y+top, size-left-right, size-top-bottom);
    codeLabel.setAttribute('x', x+size/2);
    codeLabel.setAttribute('y', y+size/2);
    codeLabel.textContent = code(i);
    buttons.forEach((button, index) => {
      button.setAttribute('tabindex', index === i ? '0' : '-1');
      button.setAttribute('aria-pressed', String(index === i));
    });
    readout.textContent = 'Chunk ' + code(i) + ' · 100 × 100 × 100 m';
    const low = bexcoRegions.zOrigin + level * step;
    detail.alt = 'BEXCO ground-truth mesh, chunk ' + code(i) + ', elevation ' +
      low + '–' + (low + size) + ' m. Shared surfaces are amber.';
    detail.src = 'static/images/bexco-gt-chunks/overlap-' + code(i) + '-L' + (level+1) + '.webp';
  }

  tower.addEventListener('click', () => {
    select(towerCell, 0);
    buttons[towerCell].focus();
  });
  for (const [i, layers] of bexcoRegions.cells.entries()) {
    for (const region of layers) {
      const surface = document.createElementNS(svgNS, 'path');
      surface.setAttribute('d', region.hit);
      surface.addEventListener('click', () => select(i, region.level));
      surfaces.append(surface);
    }

    const button = document.createElementNS(svgNS, 'rect');
    const col = i % 4, row = Math.floor(i / 4);
    const x = col ? col*step+overlap/2 : 0;
    const y = row ? row*step+overlap/2 : 0;
    const endX = col*step + size - (col < 3 ? overlap/2 : 0);
    const endY = row*step + size - (row < 3 ? overlap/2 : 0);
    setRect(button, x, y, endX-x, endY-y);
    button.setAttribute('role', 'button');
    button.setAttribute('aria-label', 'Select chunk ' + code(i));
    button.addEventListener('click', () => select(i));
    planCells.append(button);
    buttons.push(button);
  }
  plan.addEventListener('keydown', event => {
    const i = buttons.indexOf(event.target);
    if (i < 0) return;
    let next = i, level = selectedLevel;
    switch (event.key) {
      case 'ArrowLeft': if (i % 4 > 0) next--; break;
      case 'ArrowRight': if (i % 4 < 3) next++; break;
      case 'ArrowUp': if (i >= 4) next -= 4; break;
      case 'ArrowDown': if (i < 12) next += 4; break;
      case 'Home': next = 0; break;
      case 'End': next = 15; break;
      case 'Enter': case ' ': {
        const layers = bexcoRegions.cells[i];
        const current = layers.findIndex(layer => layer.level === selectedLevel);
        level = layers[(current + 1) % layers.length].level;
        break;
      }
      default: return;
    }
    event.preventDefault();
    select(next, level);
    buttons[next].focus();
  });
  select(0);
})();
