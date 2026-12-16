// =========================================================
// Bubble Shooter ภาษาไทย — Core Canvas 2D Game Engine
// =========================================================

import { soundEngine } from './audio.js';
import { THEMES, drawBubble } from './themes.js';
import { leaderboardService } from './firebase-config.js';

// ค่าคงที่ของสนามเกม (Logical Coordinate Space)
const CANVAS_W = 480;
const CANVAS_H = 620;
const WALL_LEFT = 20;
const WALL_RIGHT = 460;
const RADIUS = 22;
const DIAMETER = RADIUS * 2;
const ROW_H = RADIUS * Math.sqrt(3);
const TOP_Y = 28;
const DANGER_Y = 508;
const SHOOTER_X = CANVAS_W / 2;
const SHOOTER_Y = 566;
const SHOOT_SPEED = 920; // px / sec
const MAX_ROWS = 14;
const MISS_LIMIT = 5;
const NUM_COLORS = 6;
const MIN_AIM_ANGLE = -Math.PI + 0.14;
const MAX_AIM_ANGLE = -0.14;

// อ้างอิง DOM Elements
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('nextBubbleCanvas');
const nextCtx = nextCanvas.getContext('2d');

const legendBar = document.getElementById('legendBar');
const themeSubtitle = document.getElementById('themeSubtitle');
const scoreDisplay = document.getElementById('scoreDisplay');
const bestDisplay = document.getElementById('bestDisplay');
const comboDisplay = document.getElementById('comboDisplay');
const levelDisplay = document.getElementById('levelDisplay');
const missDotsEl = document.getElementById('missDots');
const bannerOverlay = document.getElementById('bannerOverlay');

const btnSwap = document.getElementById('btnSwap');
const btnSound = document.getElementById('btnSound');
const soundLabel = document.getElementById('soundLabel');
const btnRestart = document.getElementById('btnRestart');
const btnLeaderboard = document.getElementById('btnLeaderboard');

const leaderboardModal = document.getElementById('leaderboardModal');
const leaderboardStatus = document.getElementById('leaderboardStatus');
const leaderboardBody = document.getElementById('leaderboardBody');

const gameOverModal = document.getElementById('gameOverModal');
const gameOverTitle = document.getElementById('gameOverTitle');
const finalScoreEl = document.getElementById('finalScore');
const finalComboEl = document.getElementById('finalCombo');
const finalLevelEl = document.getElementById('finalLevel');
const scoreForm = document.getElementById('scoreForm');
const playerNameInput = document.getElementById('playerNameInput');
const btnSubmitScore = document.getElementById('btnSubmitScore');
const scoreSubmitMsg = document.getElementById('scoreSubmitMsg');
const btnPlayAgain = document.getElementById('btnPlayAgain');
const btnOpenLeaderboardFromOver = document.getElementById('btnOpenLeaderboardFromOver');

// สถานะเกมหลัก
const state = {
  themeId: 'avengers',
  grid: [], // Array of rows: each cell is null or { color: 0..5, popAnim: 0 }
  topRowParity: 0, // 0 = แถวบนสุดมี 10 ช่อง, 1 = แถวบนสุดมี 9 ช่อง
  currentColor: 0,
  nextColor: 1,
  aimAngle: -Math.PI / 2,
  isAimingTouch: false,
  touchCancelled: false,
  projectile: null, // { x, y, vx, vy, color }
  particles: [],
  lightningBolts: [],
  fallingBubbles: [],
  floatingTexts: [],
  score: 0,
  bestScore: Number(localStorage.getItem('bubble_best_score') || 0),
  combo: 0,
  maxCombo: 1,
  level: 1,
  missCount: 0,
  isGameOver: false,
  isTransitioningLevel: false,
  shakeTime: 0,
  shakeIntensity: 0,
  scoreSubmitted: false,
  bannerTimer: null,
};

// =========================================================
// ตั้งค่า High-DPI Canvas
// =========================================================
function setupCanvasResolution() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = CANVAS_W * dpr;
  canvas.height = CANVAS_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  nextCanvas.width = 52 * dpr;
  nextCanvas.height = 52 * dpr;
  nextCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// =========================================================
// คณิตศาสตร์ตารางหกเหลี่ยม (Hexagonal Grid)
// =========================================================
function rowParity(row) {
  return (row + state.topRowParity) % 2;
}

function colsInRow(row) {
  return rowParity(row) === 0 ? 10 : 9;
}

function cellToXY(row, col) {
  const parity = rowParity(row);
  const x = WALL_LEFT + RADIUS + (parity === 1 ? RADIUS : 0) + col * DIAMETER;
  const y = TOP_Y + RADIUS + row * ROW_H;
  return { x, y };
}

function getNeighbors(row, col) {
  const parity = rowParity(row);
  const dirs =
    parity === 0
      ? [
          [0, -1],
          [0, 1],
          [-1, -1],
          [-1, 0],
          [1, -1],
          [1, 0],
        ]
      : [
          [0, -1],
          [0, 1],
          [-1, 0],
          [-1, 1],
          [1, 0],
          [1, 1],
        ];

  const result = [];
  for (const [dr, dc] of dirs) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr >= 0 && nr < MAX_ROWS && nc >= 0 && nc < colsInRow(nr)) {
      result.push([nr, nc]);
    }
  }
  return result;
}

function ensureGridRows() {
  while (state.grid.length < MAX_ROWS) {
    const r = state.grid.length;
    state.grid.push(new Array(colsInRow(r)).fill(null));
  }
}

// =========================================================
// สร้างด่านและสุ่มสีอย่างชาญฉลาด
// =========================================================
function getAvailableColorsOnBoard() {
  const present = new Set();
  for (let r = 0; r < state.grid.length; r++) {
    for (let c = 0; c < state.grid[r].length; c++) {
      if (state.grid[r][c] !== null) {
        present.add(state.grid[r][c].color);
      }
    }
  }
  if (present.size === 0) {
    return [0, 1, 2, 3, 4, 5];
  }
  return Array.from(present);
}

function pickRandomBoardColor() {
  const colors = getAvailableColorsOnBoard();
  return colors[Math.floor(Math.random() * colors.length)];
}

function initLevel(levelNum) {
  state.level = levelNum;
  state.grid = [];
  state.topRowParity = 0;
  state.projectile = null;
  state.missCount = 0;
  state.isTransitioningLevel = false;

  const initialRows = Math.min(5 + Math.floor((levelNum - 1) / 2), 8);
  const activeColorCount = Math.min(NUM_COLORS, 5 + (levelNum >= 2 ? 1 : 0));

  for (let r = 0; r < MAX_ROWS; r++) {
    const cols = colsInRow(r);
    const rowArr = new Array(cols).fill(null);
    if (r < initialRows) {
      for (let c = 0; c < cols; c++) {
        // สร้างกลุ่มสีติดกันบ้างเพื่อให้เล็งทำคอมโบได้สนุก
        let color = Math.floor(Math.random() * activeColorCount);
        if (c > 0 && rowArr[c - 1] && Math.random() < 0.34) {
          color = rowArr[c - 1].color;
        } else if (r > 0 && state.grid[r - 1][c] && Math.random() < 0.25) {
          color = state.grid[r - 1][c].color;
        }
        rowArr[c] = { color };
      }
    }
    state.grid.push(rowArr);
  }

  state.currentColor = pickRandomBoardColor();
  state.nextColor = pickRandomBoardColor();
  updateHUD();
  renderNextPreview();
}

function startNewGame() {
  hideModal(gameOverModal);
  state.score = 0;
  state.combo = 0;
  state.maxCombo = 1;
  state.isGameOver = false;
  state.scoreSubmitted = false;
  state.particles = [];
  state.lightningBolts = [];
  state.fallingBubbles = [];
  state.floatingTexts = [];
  scoreSubmitMsg.textContent = '';
  scoreSubmitMsg.className = 'submit-msg';
  btnSubmitScore.disabled = false;

  initLevel(1);
  showBanner(`ด่าน 1 • เริ่มยิงเลย!`, 1200);
}

// =========================================================
// การสลับลูกบอล (3 วิธี: ปุ่ม, คลิกขวา, Spacebar)
// =========================================================
function swapBubbles() {
  if (state.isGameOver || state.isTransitioningLevel || state.projectile) return;
  const tmp = state.currentColor;
  state.currentColor = state.nextColor;
  state.nextColor = tmp;
  soundEngine.playSwap();
  renderNextPreview();
}

// =========================================================
// ระบบยิงและฟิสิกส์สะท้อนผนัง
// =========================================================
function clampAimAngle(angle) {
  let a = angle;
  if (a > 0) {
    a = a < Math.PI / 2 ? MAX_AIM_ANGLE : MIN_AIM_ANGLE;
  }
  return Math.max(MIN_AIM_ANGLE, Math.min(MAX_AIM_ANGLE, a));
}

function updateAimFromPoint(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * CANVAS_W;
  const y = ((clientY - rect.top) / rect.height) * CANVAS_H;

  if (y > SHOOTER_Y + 26) {
    state.touchCancelled = true;
    return;
  }
  state.touchCancelled = false;
  const angle = Math.atan2(y - SHOOTER_Y, x - SHOOTER_X);
  state.aimAngle = clampAimAngle(angle);
}

function fireBubble() {
  if (state.isGameOver || state.isTransitioningLevel || state.projectile) return;

  state.projectile = {
    x: SHOOTER_X,
    y: SHOOTER_Y,
    vx: Math.cos(state.aimAngle) * SHOOT_SPEED,
    vy: Math.sin(state.aimAngle) * SHOOT_SPEED,
    color: state.currentColor,
  };

  soundEngine.playShoot();

  // เลื่อนลูกถัดไปขึ้นมาเตรียมไว้
  state.currentColor = state.nextColor;
  state.nextColor = pickRandomBoardColor();
  renderNextPreview();
}

function computeAimTrajectory() {
  const points = [{ x: SHOOTER_X, y: SHOOTER_Y }];
  let x = SHOOTER_X;
  let y = SHOOTER_Y;
  let dx = Math.cos(state.aimAngle);
  let dy = Math.sin(state.aimAngle);

  const step = 6;
  let bounces = 0;
  const maxSteps = 260;

  for (let i = 0; i < maxSteps; i++) {
    x += dx * step;
    y += dy * step;

    // สะท้อนผนังซ้าย-ขวา
    if (x <= WALL_LEFT + RADIUS) {
      x = WALL_LEFT + RADIUS + (WALL_LEFT + RADIUS - x);
      dx = -dx;
      bounces++;
      points.push({ x: WALL_LEFT + RADIUS, y });
      if (bounces > 2) break;
    } else if (x >= WALL_RIGHT - RADIUS) {
      x = WALL_RIGHT - RADIUS - (x - (WALL_RIGHT - RADIUS));
      dx = -dx;
      bounces++;
      points.push({ x: WALL_RIGHT - RADIUS, y });
      if (bounces > 2) break;
    }

    // ชนเพดานบน
    if (y <= TOP_Y + RADIUS) {
      points.push({ x, y: TOP_Y + RADIUS });
      return points;
    }

    // ชนลูกบอลบนกระดาน
    if (hitsAnyGridBubble(x, y, RADIUS * 1.82)) {
      points.push({ x, y });
      return points;
    }
  }

  points.push({ x, y });
  return points;
}

function hitsAnyGridBubble(px, py, thresholdDist) {
  const tSq = thresholdDist * thresholdDist;
  for (let r = 0; r < state.grid.length; r++) {
    const row = state.grid[r];
    for (let c = 0; c < row.length; c++) {
      if (!row[c]) continue;
      const pos = cellToXY(r, c);
      const dx = px - pos.x;
      const dy = py - pos.y;
      if (dx * dx + dy * dy <= tSq) {
        return true;
      }
    }
  }
  return false;
}

function snapProjectileToGrid(proj) {
  let bestRow = -1;
  let bestCol = -1;
  let bestDistSq = Infinity;

  for (let r = 0; r < MAX_ROWS; r++) {
    const cols = colsInRow(r);
    for (let c = 0; c < cols; c++) {
      if (state.grid[r][c] !== null) continue;
      const pos = cellToXY(r, c);
      const dx = proj.x - pos.x;
      const dy = proj.y - pos.y;
      const dSq = dx * dx + dy * dy;

      // ต้องติดเพดานหรือติดกับลูกบอลที่มีอยู่แล้ว
      const hasSupport =
        r === 0 || getNeighbors(r, c).some(([nr, nc]) => state.grid[nr][nc] !== null);

      if (hasSupport && dSq < bestDistSq) {
        bestDistSq = dSq;
        bestRow = r;
        bestCol = c;
      }
    }
  }

  if (bestRow === -1) {
    triggerGameOver();
    return;
  }

  state.grid[bestRow][bestCol] = { color: proj.color };
  resolveBoardAfterSnap(bestRow, bestCol, proj.color);
}

// =========================================================
// ระบบจับคู่สี 3+ คอมโบ และทำลายลูกห้อยให้ร่วงลงมา
// =========================================================
function resolveBoardAfterSnap(startRow, startCol, color) {
  // 1. ค้นหากลุ่มสีเดียวกันที่ติดกัน (BFS)
  const cluster = [];
  const visited = new Set([`${startRow},${startCol}`]);
  const queue = [[startRow, startCol]];

  while (queue.length > 0) {
    const [r, c] = queue.shift();
    cluster.push([r, c]);

    for (const [nr, nc] of getNeighbors(r, c)) {
      const key = `${nr},${nc}`;
      if (visited.has(key)) continue;
      const cell = state.grid[nr][nc];
      if (cell && cell.color === color) {
        visited.add(key);
        queue.push([nr, nc]);
      }
    }
  }

  if (cluster.length >= 3) {
    state.combo += 1;
    state.maxCombo = Math.max(state.maxCombo, state.combo);

    let sumX = 0;
    let sumY = 0;
    for (const [r, c] of cluster) {
      const pos = cellToXY(r, c);
      sumX += pos.x;
      sumY += pos.y;
      spawnPopEffects(pos.x, pos.y, color, state.combo);
      state.grid[r][c] = null;
    }

    const matchPoints = cluster.length * 100 * state.combo;
    addScore(matchPoints);
    soundEngine.playPop(state.combo, cluster.length);

    const cx = sumX / cluster.length;
    const cy = sumY / cluster.length;
    spawnFloatingText(
      cx,
      cy,
      state.combo > 1 ? `+${matchPoints} (คอมโบ x${state.combo}!)` : `+${matchPoints}`,
      state.combo > 1 ? '#FDE047' : '#FFFFFF'
    );

    if (state.combo >= 2 || cluster.length >= 5) {
      triggerShake(0.22, Math.min(8, 3 + state.combo));
    }

    // 2. ตรวจสอบลูกที่ห้อยอยู่ด้านล่าง (ไม่เชื่อมกับเพดานแถว 0)
    const dropped = findAndDetachFloatingBubbles();
    if (dropped.length > 0) {
      const dropBonus = dropped.length * 150 * Math.max(1, state.combo);
      addScore(dropBonus);
      soundEngine.playDrop(dropped.length);
      spawnFloatingText(
        CANVAS_W / 2,
        Math.min(cy + 34, DANGER_Y - 40),
        `โบนัสร่วง ${dropped.length} ลูก! +${dropBonus}`,
        '#38BDF8'
      );
    }

    // ตรวจสอบว่าสีในมือยังมีอยู่บนกระดานหรือไม่
    const remaining = getAvailableColorsOnBoard();
    if (!remaining.includes(state.currentColor)) {
      state.currentColor = pickRandomBoardColor();
    }
    if (!remaining.includes(state.nextColor)) {
      state.nextColor = pickRandomBoardColor();
    }
    renderNextPreview();
  } else {
    // ยิงไม่แตก -> รีเซ็ตคอมโบและนับจำนวนครั้งพลาด
    state.combo = 0;
    state.missCount += 1;
    if (state.missCount >= MISS_LIMIT) {
      state.missCount = 0;
      pushNewRowFromTop();
    }
  }

  updateHUD();

  // ตรวจสอบเงื่อนไขชนะด่านหรือจบเกม
  if (isBoardEmpty()) {
    handleLevelClear();
  } else if (hasReachedDangerLine()) {
    triggerGameOver();
  }
}

function findAndDetachFloatingBubbles() {
  const anchored = new Set();
  const queue = [];

  // เริ่มจากทุกช่องที่มีลูกบอลในแถวบนสุด (row 0)
  for (let c = 0; c < state.grid[0].length; c++) {
    if (state.grid[0][c] !== null) {
      const key = `0,${c}`;
      anchored.add(key);
      queue.push([0, c]);
    }
  }

  while (queue.length > 0) {
    const [r, c] = queue.shift();
    for (const [nr, nc] of getNeighbors(r, c)) {
      const key = `${nr},${nc}`;
      if (anchored.has(key)) continue;
      if (state.grid[nr][nc] !== null) {
        anchored.add(key);
        queue.push([nr, nc]);
      }
    }
  }

  const dropped = [];
  for (let r = 0; r < state.grid.length; r++) {
    for (let c = 0; c < state.grid[r].length; c++) {
      if (state.grid[r][c] !== null && !anchored.has(`${r},${c}`)) {
        const pos = cellToXY(r, c);
        const bubble = state.grid[r][c];
        dropped.push(bubble);
        state.fallingBubbles.push({
          x: pos.x,
          y: pos.y,
          vx: (Math.random() - 0.5) * 140,
          vy: -70 - Math.random() * 80,
          color: bubble.color,
          alpha: 1,
        });
        state.grid[r][c] = null;
      }
    }
  }

  return dropped;
}

function pushNewRowFromTop() {
  state.topRowParity = state.topRowParity === 0 ? 1 : 0;
  const newCols = colsInRow(0);
  const avail = getAvailableColorsOnBoard();
  const newRow = [];
  for (let c = 0; c < newCols; c++) {
    const color = avail[Math.floor(Math.random() * avail.length)];
    newRow.push({ color });
  }

  state.grid.unshift(newRow);
  state.grid.length = MAX_ROWS;
  ensureGridRows();
  soundEngine.playRowDrop();
  triggerShake(0.16, 4);
}

function isBoardEmpty() {
  for (let r = 0; r < state.grid.length; r++) {
    for (let c = 0; c < state.grid[r].length; c++) {
      if (state.grid[r][c] !== null) return false;
    }
  }
  return true;
}

function hasReachedDangerLine() {
  for (let r = 0; r < state.grid.length; r++) {
    for (let c = 0; c < state.grid[r].length; c++) {
      if (state.grid[r][c] !== null) {
        const pos = cellToXY(r, c);
        if (pos.y + RADIUS >= DANGER_Y) {
          return true;
        }
      }
    }
  }
  return false;
}

function handleLevelClear() {
  state.isTransitioningLevel = true;
  const clearBonus = 1000 * state.level;
  addScore(clearBonus);
  soundEngine.playWin();
  showBanner(`🎉 เคลียร์ด่าน ${state.level}! โบนัส +${clearBonus}`, 1700);

  setTimeout(() => {
    if (!state.isGameOver) {
      initLevel(state.level + 1);
      showBanner(`ด่าน ${state.level} • ลุยต่อ!`, 1100);
    }
  }, 1750);
}

function triggerGameOver() {
  if (state.isGameOver) return;
  state.isGameOver = true;
  state.projectile = null;
  soundEngine.playGameOver();

  gameOverTitle.textContent = '💥 จบเกม!';
  finalScoreEl.textContent = state.score.toLocaleString('th-TH');
  finalComboEl.textContent = `x${state.maxCombo}`;
  finalLevelEl.textContent = String(state.level);

  const savedName = localStorage.getItem('bubble_player_name') || '';
  playerNameInput.value = savedName;
  scoreSubmitMsg.textContent = '';
  btnSubmitScore.disabled = false;

  showModal(gameOverModal);
}

function addScore(points) {
  state.score += points;
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
    localStorage.setItem('bubble_best_score', String(state.bestScore));
  }
}

// =========================================================
// เอฟเฟกต์อนุภาค (ประกายดาว Avengers / สายฟ้า+ดาว JLA / คอนเฟตติ ไข่)
// =========================================================
function spawnPopEffects(x, y, colorIndex, combo) {
  const theme = THEMES[state.themeId];
  const item = theme.items[colorIndex] || theme.items[0];
  const style = theme.particleStyle;
  const count = style === 'lightning-star' ? 14 : 12;

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.45;
    const speed = 70 + Math.random() * (140 + combo * 24);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 4 + Math.random() * 6,
      color: i % 2 === 0 ? item.base : item.accent,
      life: 0.48 + Math.random() * 0.35,
      maxLife: 0.8,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 10,
      kind: style === 'confetti' ? 'confetti' : 'star',
    });
  }

  // โหมด JLA: เพิ่มเอฟเฟกต์ประกายสายฟ้าตอนแตกคอมโบ
  if (style === 'lightning-star') {
    const boltCount = combo >= 2 ? 3 : 2;
    for (let b = 0; b < boltCount; b++) {
      const ang = Math.random() * Math.PI * 2;
      const len = 36 + Math.random() * 34 + combo * 6;
      const segments = [];
      let cx = x;
      let cy = y;
      const steps = 4;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const jitter = (Math.random() - 0.5) * 18;
        const perpX = -Math.sin(ang) * jitter;
        const perpY = Math.cos(ang) * jitter;
        cx = x + Math.cos(ang) * len * t + perpX;
        cy = y + Math.sin(ang) * len * t + perpY;
        segments.push({ x: cx, y: cy });
      }
      state.lightningBolts.push({
        startX: x,
        startY: y,
        segments,
        color: b % 2 === 0 ? '#FDE047' : '#38BDF8',
        life: 0.28,
        maxLife: 0.28,
      });
    }
  }
}

function spawnFloatingText(x, y, text, color = '#FFFFFF') {
  state.floatingTexts.push({
    x: Math.max(70, Math.min(CANVAS_W - 70, x)),
    y,
    text,
    color,
    life: 1.05,
    maxLife: 1.05,
  });
}

function triggerShake(duration, intensity) {
  state.shakeTime = Math.max(state.shakeTime, duration);
  state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
}

// =========================================================
// Game Loop (Update + Render 60fps)
// =========================================================
let lastTime = performance.now();

function gameLoop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.04);
  lastTime = now;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

function update(dt) {
  if (state.shakeTime > 0) {
    state.shakeTime = Math.max(0, state.shakeTime - dt);
  }

  // อัปเดตลูกบอลที่กำลังพุ่ง (แบ่ง sub-step เพื่อความแม่นยำในการชน)
  if (state.projectile) {
    const subSteps = 4;
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      const p = state.projectile;
      if (!p) break;

      p.x += p.vx * subDt;
      p.y += p.vy * subDt;

      // สะท้อนผนังซ้าย-ขวา
      if (p.x <= WALL_LEFT + RADIUS) {
        p.x = WALL_LEFT + RADIUS;
        p.vx = Math.abs(p.vx);
        soundEngine.playBounce();
      } else if (p.x >= WALL_RIGHT - RADIUS) {
        p.x = WALL_RIGHT - RADIUS;
        p.vx = -Math.abs(p.vx);
        soundEngine.playBounce();
      }

      // ชนเพดานหรือชนลูกบอลบนกระดาน
      if (p.y <= TOP_Y + RADIUS || hitsAnyGridBubble(p.x, p.y, RADIUS * 1.84)) {
        const snapped = p;
        state.projectile = null;
        snapProjectileToGrid(snapped);
        break;
      }
    }
  }

  // อัปเดตลูกบอลที่ร่วงหล่นลงมา
  for (let i = state.fallingBubbles.length - 1; i >= 0; i--) {
    const fb = state.fallingBubbles[i];
    fb.vy += 980 * dt;
    fb.x += fb.vx * dt;
    fb.y += fb.vy * dt;
    if (fb.y > CANVAS_H + RADIUS * 2) {
      state.fallingBubbles.splice(i, 1);
    }
  }

  // อัปเดตอนุภาคประกายดาว / คอนเฟตติ
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    pt.vy += 180 * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.rotation += pt.vRot * dt;
  }

  // อัปเดตสายฟ้า JLA
  for (let i = state.lightningBolts.length - 1; i >= 0; i--) {
    state.lightningBolts[i].life -= dt;
    if (state.lightningBolts[i].life <= 0) {
      state.lightningBolts.splice(i, 1);
    }
  }

  // อัปเดตข้อความคะแนนลอย
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.life -= dt;
    ft.y -= 42 * dt;
    if (ft.life <= 0) {
      state.floatingTexts.splice(i, 1);
    }
  }
}

function render() {
  const theme = THEMES[state.themeId];
  ctx.save();

  // แรงสั่นสะเทือนเมื่อคอมโบใหญ่
  if (state.shakeTime > 0) {
    const sx = (Math.random() - 0.5) * state.shakeIntensity * 2;
    const sy = (Math.random() - 0.5) * state.shakeIntensity * 2;
    ctx.translate(sx, sy);
  }

  // พื้นหลังสนามเกม
  const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  bg.addColorStop(0, theme.bgTop);
  bg.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // ผนังซ้าย-ขวาและเพดาน
  ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.fillRect(0, 0, WALL_LEFT, CANVAS_H);
  ctx.fillRect(WALL_RIGHT, 0, CANVAS_W - WALL_RIGHT, CANVAS_H);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(WALL_LEFT, TOP_Y);
  ctx.lineTo(WALL_LEFT, CANVAS_H);
  ctx.moveTo(WALL_RIGHT, TOP_Y);
  ctx.lineTo(WALL_RIGHT, CANVAS_H);
  ctx.moveTo(WALL_LEFT, TOP_Y);
  ctx.lineTo(WALL_RIGHT, TOP_Y);
  ctx.stroke();

  // เส้นเตือนเขตอันตราย (Danger Line)
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(WALL_LEFT + 2, DANGER_Y);
  ctx.lineTo(WALL_RIGHT - 2, DANGER_Y);
  ctx.stroke();
  ctx.restore();

  // วาดลูกบอลทั้งหมดบนกระดาน
  for (let r = 0; r < state.grid.length; r++) {
    const row = state.grid[r];
    for (let c = 0; c < row.length; c++) {
      const cell = row[c];
      if (!cell) continue;
      const pos = cellToXY(r, c);
      drawBubble(ctx, state.themeId, cell.color, pos.x, pos.y, RADIUS);
    }
  }

  // วาดเส้นประเล็งแบบสะท้อนผนัง
  if (!state.isGameOver && !state.isTransitioningLevel && !state.touchCancelled) {
    renderAimGuide(theme);
  }

  // วาดแท่นปืนยิงและลูกบอลปัจจุบัน
  renderShooterBase(theme);

  if (!state.projectile && !state.isGameOver) {
    drawBubble(ctx, state.themeId, state.currentColor, SHOOTER_X, SHOOTER_Y, RADIUS);
  }

  // วาดลูกบอลที่กำลังพุ่ง
  if (state.projectile) {
    drawBubble(
      ctx,
      state.themeId,
      state.projectile.color,
      state.projectile.x,
      state.projectile.y,
      RADIUS
    );
  }

  // วาดลูกบอลที่ร่วงหล่น
  for (const fb of state.fallingBubbles) {
    drawBubble(ctx, state.themeId, fb.color, fb.x, fb.y, RADIUS);
  }

  // วาดสายฟ้า (JLA)
  for (const bolt of state.lightningBolts) {
    const alpha = Math.max(0, bolt.life / bolt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = bolt.color;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = bolt.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(bolt.startX, bolt.startY);
    for (const seg of bolt.segments) {
      ctx.lineTo(seg.x, seg.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // วาดอนุภาคประกายดาว / คอนเฟตติ
  for (const pt of state.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rotation);
    ctx.fillStyle = pt.color;

    if (pt.kind === 'star') {
      drawSparkleStar(ctx, pt.size);
    } else {
      ctx.fillRect(-pt.size * 0.6, -pt.size * 0.35, pt.size * 1.2, pt.size * 0.7);
    }
    ctx.restore();
  }

  // วาดข้อความคะแนนลอย
  for (const ft of state.floatingTexts) {
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 18px Kanit, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();
}

function renderAimGuide(theme) {
  const pts = computeAimTrajectory();
  if (pts.length < 2) return;

  const item = theme.items[state.currentColor] || theme.items[0];
  const darkBases = new Set(['#311B52', '#272C35']);
  const lineColor = darkBases.has(item.base) ? item.accent : item.base;
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.lineDashOffset = -(performance.now() * 0.04) % 14;
  ctx.strokeStyle = lineColor;
  ctx.globalAlpha = 0.88;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.stroke();

  // จุดเป้าปลายทาง
  const end = pts[pts.length - 1];
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(end.x, end.y, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = item.base;
  ctx.stroke();
  ctx.restore();
}

function renderShooterBase(theme) {
  ctx.save();
  ctx.translate(SHOOTER_X, SHOOTER_Y);

  // ฐานวงแหวนเรืองแสง
  ctx.beginPath();
  ctx.arc(0, 0, RADIUS + 12, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.stroke();

  // ลำกล้องหมุนตามมุมเล็ง
  ctx.rotate(state.aimAngle + Math.PI / 2);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
  ctx.beginPath();
  ctx.roundRect(-8, -RADIUS - 22, 16, 22, 6);
  ctx.fill();
  ctx.restore();
}

function drawSparkleStar(ctx, size) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? size : size * 0.35;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
}

// =========================================================
// การอัปเดต UI, แถบแนะนำสีตัวละคร และลูกถัดไป
// =========================================================
function renderNextPreview() {
  nextCtx.clearRect(0, 0, 52, 52);
  drawBubble(nextCtx, state.themeId, state.nextColor, 26, 26, 20);
}

function renderLegendBar() {
  const theme = THEMES[state.themeId];
  legendBar.innerHTML = '';

  theme.items.forEach((item, idx) => {
    const el = document.createElement('div');
    el.className = 'legend-item';

    const mini = document.createElement('canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    mini.width = 32 * dpr;
    mini.height = 32 * dpr;
    const mctx = mini.getContext('2d');
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBubble(mctx, state.themeId, idx, 16, 16, 13);

    const info = document.createElement('div');
    info.className = 'legend-info';
    info.innerHTML = `<span class="legend-name">${item.name}</span><span class="legend-color">${item.colorLabel}</span>`;

    el.appendChild(mini);
    el.appendChild(info);
    legendBar.appendChild(el);
  });
}

function updateHUD() {
  scoreDisplay.textContent = state.score.toLocaleString('th-TH');
  bestDisplay.textContent = state.bestScore.toLocaleString('th-TH');
  comboDisplay.textContent = `x${Math.max(1, state.combo)}`;
  levelDisplay.textContent = String(state.level);

  missDotsEl.innerHTML = '';
  for (let i = 0; i < MISS_LIMIT; i++) {
    const dot = document.createElement('span');
    const isFilled = i < state.missCount;
    dot.className = 'miss-dot' + (isFilled ? (state.missCount >= MISS_LIMIT - 1 ? ' danger' : ' filled') : '');
    missDotsEl.appendChild(dot);
  }
}

function setTheme(themeId) {
  if (!THEMES[themeId]) return;
  state.themeId = themeId;
  document.body.dataset.theme = themeId;
  themeSubtitle.textContent = THEMES[themeId].subtitle;

  document.querySelectorAll('[data-theme-select]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.themeSelect === themeId);
  });

  renderLegendBar();
  renderNextPreview();
}

function showBanner(text, duration = 1400) {
  bannerOverlay.textContent = text;
  bannerOverlay.classList.remove('hidden');
  clearTimeout(state.bannerTimer);
  state.bannerTimer = setTimeout(() => {
    bannerOverlay.classList.add('hidden');
  }, duration);
}

function updateSoundButtonUI() {
  const muted = soundEngine.isMuted();
  btnSound.setAttribute('aria-pressed', String(!muted));
  btnSound.classList.toggle('muted', muted);
  btnSound.firstChild.textContent = muted ? '🔇 ' : '🔊 ';
  soundLabel.textContent = muted ? 'ปิดเสียง' : 'เสียง';
}

// =========================================================
// โมดอลและระบบ Leaderboard (Firebase Real-time)
// =========================================================
function showModal(modalEl) {
  modalEl.classList.remove('hidden');
}

function hideModal(modalEl) {
  modalEl.classList.add('hidden');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderLeaderboardTable(entries, mode) {
  if (mode === 'online') {
    leaderboardStatus.textContent = '🟢 เชื่อมต่อ Firebase แล้ว • อัปเดตแบบ Real-time';
  } else if (mode === 'error') {
    leaderboardStatus.textContent = '🟠 เชื่อมต่อ Firebase ไม่สำเร็จ • แสดงข้อมูลในเครื่องชั่วคราว';
  } else {
    leaderboardStatus.textContent = '🟡 โหมดทดสอบในเครื่อง (ใส่ค่า firebaseConfig เพื่อเปิดใช้งานออนไลน์)';
  }

  if (!entries || entries.length === 0) {
    leaderboardBody.innerHTML =
      '<tr><td colspan="4" class="empty-cell">ยังไม่มีคะแนนบันทึก ลองเล่นแล้วเป็นอันดับ 1 เลย!</td></tr>';
    return;
  }

  const medals = ['🥇', '🥈', '🥉'];
  leaderboardBody.innerHTML = entries
    .map((entry, i) => {
      const rank = i < 3 ? medals[i] : `#${i + 1}`;
      const themeLabel = THEMES[entry.theme]?.label || 'ทีม Avengers';
      return `
        <tr>
          <td><span class="rank-badge">${rank}</span></td>
          <td>${escapeHtml(entry.name)}</td>
          <td><span class="theme-pill">${escapeHtml(themeLabel)}</span></td>
          <td class="num"><strong>${Number(entry.score).toLocaleString('th-TH')}</strong></td>
        </tr>
      `;
    })
    .join('');
}

// =========================================================
// การผูกเหตุการณ์ (เมาส์, สัมผัส, คีย์บอร์ด, ปุ่มต่าง ๆ)
// =========================================================
function bindEvents() {
  // เปลี่ยนธีมได้ตลอดเวลา
  document.querySelectorAll('[data-theme-select]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setTheme(btn.dataset.themeSelect);
      soundEngine.playSwap();
    });
  });

  // ปุ่มสลับลูกบอล
  btnSwap.addEventListener('click', swapBubbles);

  // ปุ่มเปิด/ปิดเสียง
  btnSound.addEventListener('click', () => {
    soundEngine.toggleMute();
    updateSoundButtonUI();
  });

  // ปุ่มเริ่มเกมใหม่
  btnRestart.addEventListener('click', startNewGame);

  // ปุ่มเปิดตารางอันดับ
  btnLeaderboard.addEventListener('click', () => showModal(leaderboardModal));
  btnOpenLeaderboardFromOver.addEventListener('click', () => {
    hideModal(gameOverModal);
    showModal(leaderboardModal);
  });
  btnPlayAgain.addEventListener('click', startNewGame);

  // ปิดโมดอล
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.closeModal);
      if (target) hideModal(target);
    });
  });

  [leaderboardModal, gameOverModal].forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) hideModal(modal);
    });
  });

  // บันทึกคะแนนเมื่อจบเกม
  scoreForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (state.scoreSubmitted) return;

    const name = playerNameInput.value.trim();
    if (!name) {
      scoreSubmitMsg.textContent = 'กรุณากรอกชื่อผู้เล่นก่อนบันทึก';
      scoreSubmitMsg.className = 'submit-msg error';
      return;
    }

    btnSubmitScore.disabled = true;
    scoreSubmitMsg.textContent = 'กำลังบันทึกคะแนน...';
    scoreSubmitMsg.className = 'submit-msg';

    try {
      localStorage.setItem('bubble_player_name', name);
      const res = await leaderboardService.submitScore({
        name,
        score: state.score,
        theme: state.themeId,
      });
      state.scoreSubmitted = true;
      scoreSubmitMsg.textContent = res.savedOnline
        ? '✅ บันทึกคะแนนขึ้นตารางอันดับออนไลน์เรียบร้อย!'
        : '✅ บันทึกคะแนนในเครื่องเรียบร้อย (พร้อมซิงค์เมื่อใส่ firebaseConfig)';
    } catch (err) {
      btnSubmitScore.disabled = false;
      scoreSubmitMsg.textContent = `❌ บันทึกไม่สำเร็จ: ${err.message || 'ลองใหม่อีกครั้ง'}`;
      scoreSubmitMsg.className = 'submit-msg error';
    }
  });

  // เล็งด้วยเมาส์ + ยิงด้วยคลิกซ้าย + สลับลูกด้วยคลิกขวา
  canvas.addEventListener('mousemove', (e) => {
    if (state.isAimingTouch) return;
    updateAimFromPoint(e.clientX, e.clientY);
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
      updateAimFromPoint(e.clientX, e.clientY);
      if (!state.touchCancelled) {
        fireBubble();
      }
    }
  });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    swapBubbles();
  });

  // รองรับหน้าจอสัมผัส (แตะลากเพื่อเล็ง แล้วปล่อยเพื่อยิง)
  canvas.addEventListener(
    'touchstart',
    (e) => {
      e.preventDefault();
      if (e.touches.length === 0) return;
      state.isAimingTouch = true;
      updateAimFromPoint(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: false }
  );

  canvas.addEventListener(
    'touchmove',
    (e) => {
      e.preventDefault();
      if (!state.isAimingTouch || e.touches.length === 0) return;
      updateAimFromPoint(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: false }
  );

  canvas.addEventListener(
    'touchend',
    (e) => {
      e.preventDefault();
      if (!state.isAimingTouch) return;
      state.isAimingTouch = false;
      if (!state.touchCancelled) {
        fireBubble();
      }
      state.touchCancelled = false;
    },
    { passive: false }
  );

  // กด Spacebar เพื่อสลับลูก
  window.addEventListener('keydown', (e) => {
    if (document.activeElement === playerNameInput) return;
    if (e.code === 'Space') {
      e.preventDefault();
      swapBubbles();
    }
  });

  window.addEventListener('resize', () => {
    setupCanvasResolution();
    renderNextPreview();
  });
}

// =========================================================
// เริ่มต้นทำงาน
// =========================================================
async function bootstrap() {
  setupCanvasResolution();
  updateSoundButtonUI();
  bindEvents();
  setTheme('avengers'); // โหมดเริ่มต้น: ทีม Avengers

  leaderboardService.subscribe(renderLeaderboardTable);
  leaderboardService.init();

  startNewGame();
  requestAnimationFrame(gameLoop);
}

bootstrap();
