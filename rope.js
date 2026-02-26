/**
 * Realistic Rope Simulation using Verlet Integration
 * - Physical thread behavior
 * - Mouse hover wave effect
 * - Drag to pull (toggle theme)
 * - Dynamic Theme Colors & Realistic Rendering
 */

const canvas = document.getElementById("ropeCanvas");
const ctx = canvas.getContext("2d");

let width, height;
let rope;

// Physics Configuration
const GRAVITY = 0.5;
const FRICTION = 0.91;
const STIFFNESS = 1;
const SEGMENT_LENGTH = 10;
const SEGMENT_COUNT = 25; // Longer rope

// Mouse Interaction
const mouse = { x: 0, y: 0, isDown: false, startY: 0 };
let isDragging = false;
const HOVER_RADIUS = 50;
const PULL_THRESHOLD = 80;

// Toggle Debounce
let canToggle = true;

/**
 * 2D Vector Helper
 */
class Vector {
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }
  add(v) {
    this.x += v.x;
    this.y += v.y;
    return this;
  }
  sub(v) {
    this.x -= v.x;
    this.y -= v.y;
    return this;
  }
  mult(s) {
    this.x *= s;
    this.y *= s;
    return this;
  }
  dist(v) {
    const dx = this.x - v.x;
    const dy = this.y - v.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
}

/**
 * Point (Particle)
 */
class Point {
  constructor(x, y, isPinned = false) {
    this.pos = new Vector(x, y);
    this.oldPos = new Vector(x, y);
    this.isPinned = isPinned;
  }

  update() {
    if (this.isPinned) return;
    const velX = (this.pos.x - this.oldPos.x) * FRICTION;
    const velY = (this.pos.y - this.oldPos.y) * FRICTION;
    this.oldPos.x = this.pos.x;
    this.oldPos.y = this.pos.y;
    this.pos.x += velX;
    this.pos.y += velY;
    this.pos.y += GRAVITY;
  }
}

/**
 * Stick (Constraint)
 */
class Stick {
  constructor(p1, p2) {
    this.p1 = p1;
    this.p2 = p2;
    this.length = this.p1.pos.dist(this.p2.pos);
  }

  update() {
    const dx = this.p2.pos.x - this.p1.pos.x;
    const dy = this.p2.pos.y - this.p1.pos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const diff = this.length - dist;
    const percent = diff / dist / 2;
    const offsetX = dx * percent * STIFFNESS;
    const offsetY = dy * percent * STIFFNESS;

    if (!this.p1.isPinned) {
      this.p1.pos.x -= offsetX;
      this.p1.pos.y -= offsetY;
    }
    if (!this.p2.isPinned) {
      this.p2.pos.x += offsetX;
      this.p2.pos.y += offsetY;
    }
  }
}

/**
 * Rope Manager
 */
// Sound Effect
function playSwitchSound() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    const audioCtx = new AudioContext();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    // Mechanical Click Sound
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(300, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(
      50,
      audioCtx.currentTime + 0.1,
    );

    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.001,
      audioCtx.currentTime + 0.1,
    );

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.1);
  } catch (e) {
    console.warn("Audio error:", e);
  }
}

// Color Cache
let cachedColors = {
  rope: "rgba(255,255,255,0.6)",
  knobBase: "#e0e0e0",
  knobHighlight: "#ffffff",
  knobShadow: "#a0a0a0",
};

function updateColorCache() {
  const styles = getComputedStyle(document.body);
  cachedColors.rope =
    styles.getPropertyValue("--rope-color").trim() ||
    "rgba(255, 255, 255, 0.6)";
  cachedColors.knobBase =
    styles.getPropertyValue("--knob-base").trim() || "#e0e0e0";
  cachedColors.knobHighlight =
    styles.getPropertyValue("--knob-highlight").trim() || "#ffffff";
  cachedColors.knobShadow =
    styles.getPropertyValue("--knob-shadow").trim() || "#a0a0a0";
}

// Rope Class Updates with Cached Colors
class Rope {
  constructor(x, y) {
    this.points = [];
    this.sticks = [];

    for (let i = 0; i < SEGMENT_COUNT; i++) {
      this.points.push(new Point(x, y + i * SEGMENT_LENGTH, i === 0));
    }

    for (let i = 0; i < this.points.length - 1; i++) {
      this.sticks.push(new Stick(this.points[i], this.points[i + 1]));
    }
  }

  update() {
    this.points.forEach((p) => p.update());
    for (let i = 0; i < 5; i++) {
      this.sticks.forEach((s) => s.update());
    }
    this.handleInteraction();
  }

  handleInteraction() {
    const lastPoint = this.points[this.points.length - 1];

    if (isDragging) {
      lastPoint.pos.x = mouse.x;
      lastPoint.pos.y = mouse.y; // Follow mouse exactly when dragging
    } else {
      // Hover Wave
      this.points.forEach((p) => {
        if (p.isPinned) return;
        const dx = p.pos.x - mouse.x;
        const dy = p.pos.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < HOVER_RADIUS) {
          const force = (HOVER_RADIUS - dist) / HOVER_RADIUS;
          const pushX = (dx / dist) * force * 2;
          const pushY = (dy / dist) * force * 2;
          p.pos.x += pushX;
          p.pos.y += pushY;
        }
      });
    }
  }

  draw() {
    ctx.beginPath();
    ctx.moveTo(this.points[0].pos.x, this.points[0].pos.y);

    for (let i = 1; i < this.points.length - 1; i++) {
      const xc = (this.points[i].pos.x + this.points[i + 1].pos.x) / 2;
      const yc = (this.points[i].pos.y + this.points[i + 1].pos.y) / 2;
      ctx.quadraticCurveTo(this.points[i].pos.x, this.points[i].pos.y, xc, yc);
    }
    const last = this.points[this.points.length - 1];
    ctx.lineTo(last.pos.x, last.pos.y);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.5; // Slightly thicker
    ctx.strokeStyle = cachedColors.rope;
    ctx.shadowBlur = 0;
    ctx.stroke();

    // Draw Knob at the end
    this.drawRealisticKnob(last.pos.x, last.pos.y);
  }

  drawRealisticKnob(x, y) {
    ctx.save();

    // 1. Drop Shadow (Realism)
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;

    // 2. Shape: Capsule / Cylinder
    const w = 14;
    const h = 28;
    const r = 6;
    const kx = x - w / 2;
    const ky = y;

    // Draw Gradient Fill
    const grad = ctx.createLinearGradient(kx, ky, kx + w, ky);
    grad.addColorStop(0, cachedColors.knobShadow);
    grad.addColorStop(0.3, cachedColors.knobBase);
    grad.addColorStop(0.5, cachedColors.knobHighlight); // Shine
    grad.addColorStop(0.8, cachedColors.knobBase);
    grad.addColorStop(1, cachedColors.knobShadow);

    ctx.fillStyle = grad;

    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(kx, ky, w, h, r);
    } else {
      ctx.rect(kx, ky, w, h); // Fallback
    }
    ctx.fill();

    // 3. Bottom Cap (Detailed)
    ctx.beginPath();
    ctx.arc(x, ky + h - 2, 4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.2)"; // Universal shadow for cap
    ctx.fill();

    ctx.restore();
  }
}

/**
 * Setup & Loop
 */
function init() {
  updateColorCache(); // Initial fetch
  resize();
  // Center of canvas
  // The rope origin might need to be offset to match where the DOM "lamp" would be
  rope = new Rope(width / 2, 0);
  loop();
}

function resize() {
  const parent = canvas.parentNode;
  if (parent) {
    const rect = parent.getBoundingClientRect();
    canvas.width = rect.width || 200; // Fallback
    canvas.height = rect.height || 400;
    width = canvas.width;
    height = canvas.height;
  } else {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
  }

  canvas.style.cursor = "grab";

  // Re-center first point if needed, or keep it fixed relative to screen
  if (rope) {
    rope.points[0].pos.x = width / 2; // Center horizontally
    rope.points[0].pos.y = -20; // Start slightly above canvas
    rope.points[0].isPinned = true;
  }
}

function loop() {
  ctx.clearRect(0, 0, width, height);

  if (rope) {
    rope.update();
    rope.draw();
  }

  requestAnimationFrame(loop);
}

/**
 * Event Listeners
 */
window.addEventListener("resize", resize);

// Update colors when theme changes
window.addEventListener("themeChanged", () => {
  updateColorCache();
});

// Mouse Helpers
function getMousePos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  };
}

// Mouse Down (Start Drag)
function onDown(e) {
  const pos = getMousePos(e);
  const lastPoint = rope.points[rope.points.length - 1];

  // Hit detection: Check distance to the knob (end of rope)
  // Check against knob position (last point) plus offset (since knob is drawn below point)
  // Knob is drawn starting at y, height 28. Center approx y+14
  const knobCenter = { x: lastPoint.pos.x, y: lastPoint.pos.y + 14 };
  const dx = pos.x - knobCenter.x;
  const dy = pos.y - knobCenter.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist < 40) {
    // Generous hit area
    isDragging = true;
    mouse.isDown = true;
    mouse.startX = pos.x;
    mouse.startY = pos.y;
    mouse.x = pos.x;
    mouse.y = pos.y;

    canvas.style.cursor = "grabbing";
    document.body.style.cursor = "grabbing";
  }
}

// Mouse Move (Hover & Drag)
function onMove(e) {
  const pos = getMousePos(e);
  mouse.x = pos.x;
  mouse.y = pos.y;

  // Cursor hint when hovering knob
  if (!isDragging && rope) {
    const lastPoint = rope.points[rope.points.length - 1];
    const knobCenter = { x: lastPoint.pos.x, y: lastPoint.pos.y + 14 };
    const dx = pos.x - knobCenter.x;
    const dy = pos.y - knobCenter.y;
    if (Math.sqrt(dx * dx + dy * dy) < 20) {
      canvas.style.cursor = "grab";
    } else {
      canvas.style.cursor = "default";
    }
  }
}

// Mouse Up (End Drag & Toggle)
function onUp() {
  if (isDragging) {
    const lastPoint = rope.points[rope.points.length - 1];
    const restY = SEGMENT_COUNT * SEGMENT_LENGTH;
    const pulledDistance = lastPoint.pos.y - restY;

    if (pulledDistance > PULL_THRESHOLD && canToggle) {
      playSwitchSound(); // Play Sound
      window.toggleTheme();
      canToggle = false;
      setTimeout(() => (canToggle = true), 1000);
    }
  }
  isDragging = false;
  mouse.isDown = false;

  canvas.style.cursor = "default";
  document.body.style.cursor = "default";
}

// Mouse Events
canvas.addEventListener("mousedown", onDown);
window.addEventListener("mousemove", onMove);
window.addEventListener("mouseup", onUp);

// Touch Events
canvas.addEventListener("touchstart", (e) => {
  // e.preventDefault(); // Optional: prevent scroll depending on desired behavior
  onDown(e.touches[0]);
});

window.addEventListener("touchmove", (e) => {
  // e.preventDefault();
  onMove(e.touches[0]);
});

window.addEventListener("touchend", onUp);

// Start
init();
