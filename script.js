const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d");
const glowCanvas = document.getElementById("glow");
const glowCtx = glowCanvas.getContext("2d");

const NACHRICHT = "Для тебя, принцесса шоколадная";
const SIGNATUR = "@jonassxk";
document.getElementById("nachricht").textContent = NACHRICHT;

let W, H, cw, ch, cols, rows, S, mx, my;
let stars = [];
let grid = [];

function resize() {
  // devicePixelRatio: Handys haben mehr Pixel als CSS-Pixel -> sonst unscharf
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  for (const cv of [canvas, glowCanvas]) {
    cv.width = W * dpr;
    cv.height = H * dpr;
    cv.style.width = W + "px";
    cv.style.height = H + "px";
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Schriftgröße an Bildschirm anpassen, Zellgröße messen
  const size = Math.max(7, Math.min(13, Math.round(Math.min(W, H) / 62)));
  ctx.font = `${size}px "Courier New", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  cw = ctx.measureText("M").width;  // Zellbreite
  ch = size;                        // Zellhöhe
  cols = Math.floor(W / cw);
  rows = Math.floor(H / ch);

 S = Math.min(W / 1.75, H / 2.3);
  mx = W / 2;
  const bottom = Math.min(H * 0.93, H / 2 + 0.95 * S);
  my = bottom - 0.95 * S;

  grid = new Array(cols * rows).fill(null);


  // Sterne zufällig ins Raster setzen
  stars = Array.from({ length: 160 }, (_, i) => ({
    c: Math.floor(Math.random() * cols),
    r: Math.floor(Math.random() * rows),
    phase: Math.random() * Math.PI * 2,
    speed: 0.5 + Math.random() * 2,
    big: i < 6,
  }));
}

// Ein Zeichen in Zelle (Spalte c, Zeile r) malen
function put(sym, c, r, color) {
  ctx.fillStyle = color;
  ctx.fillText(sym, (c + 0.5) * cw, (r + 0.5) * ch);
}

function toRose(c, r) {
  const x = ((c + 0.5) * cw - mx) / S;
  const y = (my - (r + 0.5) * ch) / S;
  return [x, y];
}

const STEM_BOTTOM = -0.95;
const STEM_TOP = 0.2;
const STEM_CHARS = "|08B%&#Q<>$";

function stemX(y) {
  return 0.035 * Math.sin((y + 0.95) * 2.0);
}

function inStem(x, y, top) {
  const width = Math.max(0.018, 1.6 * cw / S);
  return y >= STEM_BOTTOM && y <= top && Math.abs(x - stemX(y)) < width;
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));

function leafProfile(u) {
    return Math.pow(Math.sin(Math.PI * u), 0.45);
}

function inShape(x, y, bx, by, angle, length, width, profile, bend) {
  if (length <= 0.001) return -1;
  const dx = x - bx;
  const dy = y - by;
  const along = dx * Math.sin(angle) + dy * Math.cos(angle);
  const across = dx * Math.cos(angle) - dy * Math.sin(angle);
  const u = along / length;
  if (u < 0 || u > 1) return -1;
  const center = Math.sign(angle) * bend * u * u * length;
  if (Math.abs(across - center) > width * profile(u)) return -1;
  return u;
}

const LEAF_CHARS = "08B%$&#@Q<>{}ou";

const LEAVES = [
  { y: -0.48, angle: -1.35, length: 0.28, width: 0.11, start: 1.6 },
  { y: -0.22, angle: 1.35, length: 0.24, width: 0.10, start: 2.2 },
];


//

const mix = (a, b, f) => a + (b - a) * f;
const ease = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };

function rand(c, r) {
  let h = (c * 374761393 + r * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function bloom(t) {
  const u = clamp01((t - 5.5) / 9.0);
  return u * (2 - u) * 0.55 + u * u * (3 - 2 * u) * 0.45;
}

function inEllipse(x, y, cx, cy, rx, ry) {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  const d = Math.sqrt(dx * dx + dy * dy);
  return d <= 1 ? d : -1;
}

const PETAL_CHARS = "aeoujzrtncfx{}[]<>$&#=+";
const BUD_CHARS = "08B%$Q#&";

const PETALS = [
  { a:  0.00, dist: 0.50, w: 0.20, len: 0.20, hue: 346, light: 20, when: 0.00 },
  { a: -0.40, dist: 0.50, w: 0.20, len: 0.20, hue: 348, light: 22, when: 0.04 },
  { a:  0.40, dist: 0.50, w: 0.20, len: 0.20, hue: 348, light: 22, when: 0.08 },
  { a: -1.25, dist: 0.52, w: 0.15, len: 0.18, hue: 355, light: 36, when: 0.40, curl: 0.9, wave: 0.15, phase: 0 },
  { a:  1.25, dist: 0.52, w: 0.15, len: 0.18, hue: 355, light: 36, when: 0.46, curl: 0.4, wave: 0.25, phase: 2 },
  { a: -0.85, dist: 0.52, w: 0.18, len: 0.20, hue: 352, light: 30, when: 0.22 },
  { a:  0.85, dist: 0.52, w: 0.18, len: 0.20, hue: 352, light: 30, when: 0.27 },
  { a: -0.22, dist: 0.42, w: 0.19, len: 0.18, hue: 350, light: 27, when: 0.12 },
  { a:  0.22, dist: 0.42, w: 0.19, len: 0.18, hue: 350, light: 27, when: 0.16 },
  { a: -0.58, dist: 0.38, w: 0.17, len: 0.17, hue: 353, light: 33, when: 0.20 },
  { a:  0.58, dist: 0.38, w: 0.17, len: 0.17, hue: 353, light: 33, when: 0.25 },
  { bud: true },
  { a: -0.80, dist: 0.28, w: 0.16, len: 0.15, hue: 356, light: 40, when: 0.34, curl: 0.5, wave: 0.2, phase: 1 },
  { a:  0.80, dist: 0.28, w: 0.16, len: 0.15, hue: 356, light: 40, when: 0.38, curl: 1.0, wave: 0.1, phase: 4 },
  { a: -0.32, dist: 0.24, w: 0.20, len: 0.15, hue: 358, light: 44, when: 0.30, curl: 0.3, wave: 0.2, phase: 3 },
  { a:  0.32, dist: 0.24, w: 0.20, len: 0.15, hue: 358, light: 44, when: 0.33, curl: 0.6, wave: 0.12, phase: 0.5 },
  { a:  0.00, dist: 0.13, w: 0.22, len: 0.12, hue: 0,   light: 48, when: 0.42, wave: 0.18, phase: 1.5 },
];

function shuffleBloom() {
  const left = [];
  const right = [];

  // von vorne nach hinten durchgehen und nach Seite sortieren
  for (let i = PETALS.length - 1; i >= 0; i--) {
    const p = PETALS[i];
    if (p.bud) continue;
    if (p.a < 0 || (p.a === 0 && Math.random() < 0.5)) left.push(p);
    else right.push(p);
  }

  // zufällig links oder rechts anfangen, dann abwechseln
  let useLeft = Math.random() < 0.5;
  let k = 0;
  while (left.length > 0 || right.length > 0) {
    let queue = useLeft ? left : right;
    if (queue.length === 0) queue = useLeft ? right : left;
    queue.shift().when = k * 0.035 + Math.random() * 0.015;
    k++;
    useLeft = !useLeft;
  }
}

function inPetal(x, y, angle, dist, w, len, curl, wave, phase) {
  const cx = Math.sin(angle) * dist;
  const cy = Math.cos(angle) * dist;
  const dx = x - cx, dy = y - cy;
  const along = dx * Math.sin(angle) + dy * Math.cos(angle);
  let across = dx * Math.cos(angle) - dy * Math.sin(angle);
  const u = along / len;

  // Kringel: zur Spitze hin biegt sich das Blatt nach unten
  if (u > 0) across -= Math.sign(angle) * curl * len * u * u;

  // Schwingung: der Rand wird wellig statt glatt
  const wobble = 1 + wave * Math.sin(u * 5 + phase);

  const l = along < 0 ? len * 1.5 : len;
  const d = Math.sqrt((along / l) ** 2 + (across / (w * wobble)) ** 2);
  return d <= 1 ? d : -1;
}

function petalColor(hue, light, d) {
  const e = ease((d - 0.45) / 0.55);
  return `hsl(${hue}, ${mix(85, 75, e)}%, ${mix(light, 82, e)}%)`;
}

const SEPALS = [-1.55, 1.55, -1.25, 1.25];
const PINK = "hsl(350, 90%, 84%)";
function sepalProfile(u) { return Math.pow(1 - u, 0.6); }

function inHead(x, y, c, r, t, b) {
  const bx = stemX(STEM_TOP), by = STEM_TOP;
  const hx = x - bx, hy = y - by;
  const z = rand(c, r);

  for (let i = PETALS.length - 1; i >= 0; i--) {
    const p = PETALS[i];

    if (p.bud) {
      const g = ease((t - 3.5) / 1.4);
      if (g <= 0) continue;
      const ry = 0.27 * g;
      const rx = 0.18 * mix(0.3, 1, g);
      const cy = 0.26 * g;
      const v = (hy - cy) / ry;
      const taper = v > 0 ? 1 - 0.55 * v : 1;
      const d = Math.sqrt(v * v + (hx / (rx * taper)) ** 2);
      if (d <= 1) return { id: 10 + i, chars: BUD_CHARS, color: petalColor(350, 24, d), edge: PINK };
      continue;
    }

    const pb = ease((b - p.when) / 0.45);
    if (z > pb * 5) continue;
    const angle = p.a * pb;
    const dist = p.dist * mix(0.75, 1, pb);
    const d = inPetal(hx, hy, angle, dist, p.w * mix(0.6, 1, pb), p.len * mix(0.8, 1, pb),
                      (p.curl || 0) * pb, p.wave || 0, p.phase || 0);
    if (d >= 0) return { id: 10 + i, chars: PETAL_CHARS, color: petalColor(p.hue, p.light, d), edge: PINK };
  }

  const s = clamp01((t - 3.0) / 1.2);
  if (s > 0) {
    for (let k = 0; k < SEPALS.length; k++) {
      const angle = SEPALS[k] * mix(1, 1.6, b);
      if (inShape(x, y, bx, by, angle, 0.22 * s, 0.025, sepalProfile, 0.5) >= 0) {
        return { id: 5 + k, chars: "-+=~", color: "hsl(120, 60%, 42%)", edge: "hsl(120, 70%, 58%)" };
      }
    }
  }
  return null;
}


//


function drawStars(t) {
  for (const s of stars) {
    if (idAt(s.c, s.r)) continue;
    const b = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);  // Helligkeit 0..1
    put(b > 0.75 ? "*" : b > 0.4 ? "+" : ".", s.c, s.r, `rgba(220,220,235,${0.15 + b * 0.6})`);

    if (s.big) {
      const col = `rgba(200,200,220,${0.08 + b * 0.3})`;
      const rays = [[-1, 0, "-"], [1, 0, "-"], [0, -1, "|"], [0, 1, "|"]];
      if (b > 0.6) rays.push([1, -1, "/"], [-1, 1, "/"], [-1, -1, "\\"], [1, 1, "\\"]);
      for (const [dc, dr, sym] of rays) put(sym, s.c + dc, s.r + dr, col);
      if (b > 0.85) {
        const col2 = `rgba(200,200,220,${b * 0.15})`;
        const rays2 = [[-2, 0, "-"], [2, 0, "-"], [0, -2, "|"], [0, 2, "|"]];
        for (const [dc, dr, sym] of rays2) put(sym, s.c + dc, s.r + dr, col2);
      }
    }
  }
}

function whatIsHere(x, y, c, r, t, b, stemTop) {
  const head = inHead(x, y, c, r, t, b);
  if (head) return head;

  if (inStem(x, y, stemTop)) {
    return { id: 4, chars: STEM_CHARS, color: "hsl(125, 55%, 40%)", edge: "hsl(125, 65%, 55%)" };
  }

  for (let k = 0; k < LEAVES.length; k++) {
    const leaf = LEAVES[k];
    const g = clamp01((t - leaf.start) / 1.8);
    const angle = leaf.angle * (0.15 + 0.85 * g);
    const u = inShape(x, y, stemX(leaf.y), leaf.y, angle, leaf.length * g, leaf.width, leafProfile, 0.1);
    if (u >= 0) {
      return { id: 2 + k, chars: LEAF_CHARS, color: `hsl(128, 65%, ${30 + u * 18}%)`, edge: "hsl(120, 70%, 60%)" };
    }
  }
  return null;
}

function buildRose(t, wind) {
  const grow = Math.min(1, t / 2.6);
  const top = STEM_BOTTOM + grow * (STEM_TOP - STEM_BOTTOM);
  const b = bloom(t);
  const neck = 0.2 * clamp01(b * 3);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let [x, y] = toRose(c, r);
      const h = y - STEM_BOTTOM;
      x -= wind * h * h * 0.6;
      grid[r * cols + c] = whatIsHere(x, y, c, r, t, b, top + neck);
    }
  }
}

function idAt(c, r) {
  if (c < 0 || r < 0 || c >= cols || r >= rows) return 0;
  const cell = grid[r * cols + c];
  return cell ? cell.id : 0;
}

//

function drawRose(t) {
    let letters = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r * cols + c];
      if (!cell) continue;
      letters++;

      const id = cell.id;
      const left  = idAt(c - 1, r) < id;
      const right = idAt(c + 1, r) < id;
      const up    = idAt(c, r - 1) < id;
      const down  = idAt(c, r + 1) < id;

      let sym = null;
      if ((up && left) || (down && right)) sym = "/";
      else if ((up && right) || (down && left)) sym = "\\";
      else if (left || right) sym = "|";
      else if (up) sym = "-";
      else if (down) sym = "_";

      if (sym) {
        put(sym, c, r, cell.edge);
      } else {
        const chars = cell.chars;
        const z = rand(c + 101, r + 57);
        const tick = Math.floor(t * 1.5 + z * 10);
        const index = Math.floor(z * 997 + tick * 31) % chars.length;
        put(chars[index], c, r, cell.color);
      }
    }
  }
  return letters;
}

function updateHud(t, wind, letters) {
  const bloomPct = (bloom(t) * 100).toFixed(1);
  const sway = (wind * 180 / Math.PI).toFixed(2);
  document.getElementById("zeit").textContent = "● t " + t.toFixed(2).padStart(5, "0") + "s";
  document.getElementById("info").textContent =
    SIGNATUR + " · " + new Date().getFullYear() + "\n" +
    "bloom  " + bloomPct.padStart(5) + "%    sway " + sway + "°\n" +
    "letters " + letters.toLocaleString("de-DE");
  document.getElementById("karte").classList.toggle("sichtbar", t > 1);
}

let start = performance.now();

function frame(now) {
  const t = (now - start) / 1000;   // Sekunden seit Start
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  const wind = 0.025 * Math.sin(t * 0.7);
  buildRose(t, wind);
  drawStars(t);
  const letters = drawRose(t);

  glowCtx.setTransform(1, 0, 0, 1, 0, 0);
  glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
  glowCtx.drawImage(canvas, 0, 0);

  updateHud(t, wind, letters);
  requestAnimationFrame(frame);
}

shuffleBloom();
resize();
window.addEventListener("resize", resize);
requestAnimationFrame(frame);
window.addEventListener("pointerdown", () => {
  start = performance.now();
  shuffleBloom();
});