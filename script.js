'use strict';

/* ---------- Setup ---------- */
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

const ui = {
  tools: document.querySelectorAll('.tool'),
  undo: document.getElementById('undo'),
  clean: document.getElementById('clean'),
  color: document.getElementById('color'),
  size: document.getElementById('size'),
  sizeOut: document.getElementById('sizeOut'),
  stampField: document.getElementById('stampField'),
  stampShape: document.getElementById('stampShape'),
};

const MAX_HISTORY = 40;
const state = {
  tool: 'draw',
  drawing: false,
  lastX: 0,
  lastY: 0,
  history: []
};

const STAMPS = {
  star(c, r) {
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    c.closePath();
  },
  heart(c, r) {
    c.moveTo(0, r * 0.9);
    c.bezierCurveTo(-r * 1.4, -r * 0.2, -r * 0.6, -r * 1.1, 0, -r * 0.4);
    c.bezierCurveTo(r * 0.6, -r * 1.1, r * 1.4, -r * 0.2, 0, r * 0.9);
    c.closePath();
  },
  triangle(c, r) {
    c.moveTo(0, -r);
    c.lineTo(r * 0.9, r * 0.7);
    c.lineTo(-r * 0.9, r * 0.7);
    c.closePath();
  },
  circle(c, r) {
    c.arc(0, 0, r, 0, Math.PI * 2);
  },
  cross(c, r) {
    const t = r * 0.35;
    c.rect(-t, -r, t * 2, r * 2);
    c.rect(-r, -t, r * 2, t * 2);
  },
};

function saveSnapshot() {
  state.history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  if (state.history.length > MAX_HISTORY) state.history.shift();
  updateUndoButton();
}

function undo() {
  const snapshot = state.history.pop();
  if (snapshot) ctx.putImageData(snapshot, 0, 0);
  updateUndoButton();
}

function updateUndoButton() {
  ui.undo.disabled = state.history.length === 0;
}


function getPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) * canvas.width) / rect.width,
    y: ((event.clientY - rect.top) * canvas.height) / rect.height,
  };
}

function configureStroke() {
  ctx.lineWidth = Number(ui.size.value);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = state.tool === 'erase' ? 'destination-out' : 'source-over';
  ctx.strokeStyle = ui.color.value;
  ctx.fillStyle = ui.color.value;
}


function startStroke(x, y) {
  configureStroke();
  state.drawing = true;
  state.lastX = x;
  state.lastY = y;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 0.01, y);
  ctx.stroke();
}

function continueStroke(x, y) {
  ctx.beginPath();
  ctx.moveTo(state.lastX, state.lastY);
  ctx.lineTo(x, y);
  ctx.stroke();
  state.lastX = x;
  state.lastY = y;
}

function placeStamp(x, y) {
  configureStroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  STAMPS[ui.stampShape.value](ctx, Number(ui.size.value));
  ctx.fill();
  ctx.restore();
}

function cleanCanvas() {
  saveSnapshot();
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function setTool(tool) {
  state.tool = tool;
  ui.tools.forEach((btn) => {
    const active = btn.dataset.tool === tool;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  ui.stampField.hidden = tool !== 'stamp';
  ui.color.disabled = tool === 'erase';
}


canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  const { x, y } = getPosition(e);
  saveSnapshot();
  if (state.tool === 'stamp') {
    placeStamp(x, y);
  } else {
    startStroke(x, y);
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!state.drawing) return;
  const { x, y } = getPosition(e);
  continueStroke(x, y);
});

function endStroke() {
  state.drawing = false;
}
canvas.addEventListener('pointerup', endStroke);
canvas.addEventListener('pointercancel', endStroke);

ui.tools.forEach((btn) => btn.addEventListener('click', () => setTool(btn.dataset.tool)));
ui.undo.addEventListener('click', undo);
ui.clean.addEventListener('click', cleanCanvas);
ui.size.addEventListener('input', () => { ui.sizeOut.textContent = ui.size.value; });


setTool('draw');
updateUndoButton();
