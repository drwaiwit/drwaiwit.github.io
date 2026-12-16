// =========================================================
// ธีมและกราฟิกเวกเตอร์ Canvas 2D ทั้ง 3 โหมด:
// 1. ทีม Avengers  2. ทีม JLA  3. ยิงไข่
// =========================================================

export const THEMES = {
  avengers: {
    id: 'avengers',
    label: 'ทีม Avengers',
    subtitle: 'โหมดทีม Avengers • รวมพลังฮีโร่',
    bgTop: '#161128',
    bgBottom: '#080d1c',
    gridGlow: 'rgba(245, 158, 11, 0.12)',
    particleStyle: 'star',
    items: [
      { name: 'Spider-Man', colorLabel: 'แดง', base: '#E53935', accent: '#FFFFFF' },
      { name: 'Iron Man', colorLabel: 'ทอง/แดง', base: '#FFB300', accent: '#C62828' },
      { name: 'Capt. America', colorLabel: 'น้ำเงิน', base: '#1E88E5', accent: '#E3F2FD' },
      { name: 'Hulk', colorLabel: 'เขียว', base: '#43A047', accent: '#1B5E20' },
      { name: 'Black Panther', colorLabel: 'ดำ/ม่วง', base: '#311B52', accent: '#CE93D8' },
      { name: 'Thor', colorLabel: 'เงิน/ฟ้า', base: '#38BDF8', accent: '#E2E8F0' },
    ],
  },
  jla: {
    id: 'jla',
    label: 'ทีม JLA',
    subtitle: 'โหมดทีม JLA • พลังแห่งความยุติธรรม',
    bgTop: '#0d2240',
    bgBottom: '#050b18',
    gridGlow: 'rgba(56, 189, 248, 0.14)',
    particleStyle: 'lightning-star',
    items: [
      { name: 'Superman', colorLabel: 'น้ำเงิน/แดง', base: '#1565C0', accent: '#EF4444' },
      { name: 'Batman', colorLabel: 'ดำ/เทาเข้ม', base: '#272C35', accent: '#9CA3AF' },
      { name: 'Wonder Woman', colorLabel: 'แดง/ทอง', base: '#D81B60', accent: '#FFD54F' },
      { name: 'The Flash', colorLabel: 'แดงสด/เหลือง', base: '#FF1744', accent: '#FFEA00' },
      { name: 'Green Lantern', colorLabel: 'เขียวมรกต/ดำ', base: '#00C853', accent: '#111827' },
      { name: 'Aquaman', colorLabel: 'ส้มทอง/เขียว', base: '#FF9100', accent: '#00897B' },
    ],
  },
  eggs: {
    id: 'eggs',
    label: 'ยิงไข่',
    subtitle: 'โหมดยิงไข่ • ไข่หลากสีลายน่ารัก',
    bgTop: '#24183d',
    bgBottom: '#0d1226',
    gridGlow: 'rgba(236, 72, 153, 0.12)',
    particleStyle: 'confetti',
    items: [
      { name: 'ไข่แดงจุด', colorLabel: 'แดง/ขาว', base: '#EF4444', accent: '#FEF2F2' },
      { name: 'ไข่ทองซิกแซก', colorLabel: 'เหลือง/ส้ม', base: '#FACC15', accent: '#EA580C' },
      { name: 'ไข่ฟ้าคลื่น', colorLabel: 'ฟ้า/ขาว', base: '#0EA5E9', accent: '#E0F2FE' },
      { name: 'ไข่เขียวลายทาง', colorLabel: 'เขียว/มะนาว', base: '#22C55E', accent: '#DCFCE7' },
      { name: 'ไข่ม่วงดาว', colorLabel: 'ม่วง/ทอง', base: '#A855F7', accent: '#FDE047' },
      { name: 'ไข่ชมพูเพชร', colorLabel: 'ชมพู/ขาว', base: '#EC4899', accent: '#FCE7F3' },
    ],
  },
};

// แคชภาพเวกเตอร์ลง Offscreen Canvas เพื่อให้วาดลื่นไหล 60fps
const spriteCache = new Map();

export function getBubbleSprite(themeId, colorIndex, radius) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixelRadius = Math.max(12, Math.round(radius * dpr));
  const key = `${themeId}_${colorIndex}_${pixelRadius}`;
  if (spriteCache.has(key)) {
    return spriteCache.get(key);
  }

  const size = pixelRadius * 2 + 8;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const ctx = off.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  drawBubbleVector(ctx, themeId, colorIndex, cx, cy, pixelRadius);
  spriteCache.set(key, off);
  return off;
}

export function drawBubble(ctx, themeId, colorIndex, x, y, radius, alpha = 1) {
  const sprite = getBubbleSprite(themeId, colorIndex, radius);
  const drawSize = radius * 2 + (8 / Math.min(window.devicePixelRatio || 1, 2));
  ctx.save();
  if (alpha !== 1) ctx.globalAlpha = alpha;
  ctx.drawImage(sprite, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
  ctx.restore();
}

// =========================================================
// ตัววาดเวกเตอร์หลัก
// =========================================================
function drawBubbleVector(ctx, themeId, idx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);

  if (themeId === 'avengers') {
    drawAvenger(ctx, idx, r);
  } else if (themeId === 'jla') {
    drawJLA(ctx, idx, r);
  } else {
    drawEgg(ctx, idx, r);
  }

  ctx.restore();
}

// ช่วยวาดทรงกลมพื้นฐานพร้อมขอบแสงเงา
function drawBaseOrb(ctx, r, cLight, cMid, cDark, rimColor = 'rgba(255,255,255,0.45)') {
  const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.35, r * 0.08, 0, 0, r);
  grad.addColorStop(0, cLight);
  grad.addColorStop(0.55, cMid);
  grad.addColorStop(1, cDark);

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = Math.max(1.5, r * 0.08);
  ctx.strokeStyle = rimColor;
  ctx.stroke();
}

function drawGloss(ctx, r) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.42, r * 0.3, r * 0.16, -0.55, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  ctx.fill();
  ctx.restore();
}

// =========================================================
// 1. ทีม AVENGERS (6 ตัวละคร)
// =========================================================
function drawAvenger(ctx, idx, r) {
  switch (idx) {
    case 0: {
      // Spider-Man (แดง)
      drawBaseOrb(ctx, r, '#FF6B6B', '#E53935', '#991B1B', '#FCA5A5');
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.clip();

      // เส้นใยแมงมุม
      ctx.strokeStyle = 'rgba(20, 10, 10, 0.45)';
      ctx.lineWidth = Math.max(1, r * 0.045);
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.05);
        ctx.lineTo(Math.cos(ang) * r * 1.1, Math.sin(ang) * r * 1.1);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, -r * 0.05, r * 0.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.05, r * 0.8, 0, Math.PI * 2);
      ctx.stroke();

      // ตาสีขาวขอบดำทรงเฉียงเอกลักษณ์
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.12, r * 0.08);
        ctx.quadraticCurveTo(dir * r * 0.42, -r * 0.32, dir * r * 0.72, -r * 0.12);
        ctx.quadraticCurveTo(dir * r * 0.62, r * 0.34, dir * r * 0.12, r * 0.08);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = Math.max(2, r * 0.11);
        ctx.strokeStyle = '#111827';
        ctx.stroke();
      });
      ctx.restore();
      drawGloss(ctx, r);
      break;
    }

    case 1: {
      // Iron Man (ทอง/แดง)
      drawBaseOrb(ctx, r, '#EF4444', '#B91C1C', '#7F1D1D', '#FDE047');
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.clip();

      // หน้ากากสีทอง
      ctx.beginPath();
      ctx.moveTo(-r * 0.62, -r * 0.56);
      ctx.lineTo(-r * 0.24, -r * 0.56);
      ctx.lineTo(-r * 0.18, -r * 0.38);
      ctx.lineTo(r * 0.18, -r * 0.38);
      ctx.lineTo(r * 0.24, -r * 0.56);
      ctx.lineTo(r * 0.62, -r * 0.56);
      ctx.lineTo(r * 0.68, r * 0.25);
      ctx.lineTo(r * 0.38, r * 0.76);
      ctx.lineTo(-r * 0.38, r * 0.76);
      ctx.lineTo(-r * 0.68, r * 0.25);
      ctx.closePath();
      const gold = ctx.createLinearGradient(0, -r * 0.6, 0, r * 0.8);
      gold.addColorStop(0, '#FFF176');
      gold.addColorStop(0.5, '#FFB300');
      gold.addColorStop(1, '#D97706');
      ctx.fillStyle = gold;
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, r * 0.06);
      ctx.strokeStyle = '#78350F';
      ctx.stroke();

      // ดวงตาเรืองแสงสีฟ้า
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.14, -r * 0.02);
        ctx.lineTo(dir * r * 0.54, -r * 0.12);
        ctx.lineTo(dir * r * 0.48, r * 0.08);
        ctx.lineTo(dir * r * 0.16, r * 0.1);
        ctx.closePath();
        ctx.fillStyle = '#E0F7FA';
        ctx.fill();
        ctx.lineWidth = Math.max(1.2, r * 0.055);
        ctx.strokeStyle = '#0284C7';
        ctx.stroke();
      });

      // แนวปากเกราะ
      ctx.beginPath();
      ctx.moveTo(-r * 0.32, r * 0.44);
      ctx.lineTo(-r * 0.14, r * 0.36);
      ctx.lineTo(r * 0.14, r * 0.36);
      ctx.lineTo(r * 0.32, r * 0.44);
      ctx.lineWidth = Math.max(1.4, r * 0.07);
      ctx.strokeStyle = '#7F1D1D';
      ctx.stroke();

      ctx.restore();
      drawGloss(ctx, r);
      break;
    }

    case 2: {
      // Captain America (น้ำเงิน)
      drawBaseOrb(ctx, r, '#60A5FA', '#1D4ED8', '#1E3A8A', '#BFDBFE');
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.clip();

      // คางและช่วงปากสีเนื้อ
      ctx.beginPath();
      ctx.arc(0, r * 0.52, r * 0.52, Math.PI, 0, false);
      ctx.lineTo(r * 0.52, r);
      ctx.lineTo(-r * 0.52, r);
      ctx.closePath();
      ctx.fillStyle = '#FDBA8C';
      ctx.fill();

      // ตัวอักษร A บนหน้าผาก
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${Math.round(r * 0.52)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('A', 0, -r * 0.45);

      // ปีกเล็กด้านข้างหมวก
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.78, -r * 0.32);
        ctx.lineTo(dir * r * 0.95, -r * 0.48);
        ctx.lineTo(dir * r * 0.92, -r * 0.16);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      });

      // ดวงตา
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.ellipse(dir * r * 0.32, r * 0.02, r * 0.17, r * 0.11, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(dir * r * 0.32, r * 0.02, r * 0.06, 0, Math.PI * 2);
        ctx.fillStyle = '#1E3A8A';
        ctx.fill();
      });

      // รอยยิ้มมั่นใจ
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, r * 0.52);
      ctx.quadraticCurveTo(0, r * 0.62, r * 0.2, r * 0.52);
      ctx.lineWidth = Math.max(1.5, r * 0.07);
      ctx.strokeStyle = '#7C2D12';
      ctx.stroke();

      ctx.restore();
      drawGloss(ctx, r);
      break;
    }

    case 3: {
      // Hulk (เขียว)
      drawBaseOrb(ctx, r, '#86EFAC', '#22C55E', '#14532D', '#BBF7D0');
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.clip();

      // ผมหยักสีดำด้านบน
      ctx.beginPath();
      ctx.moveTo(-r, -r * 0.35);
      ctx.lineTo(-r * 0.62, -r * 0.22);
      ctx.lineTo(-r * 0.42, -r * 0.46);
      ctx.lineTo(-r * 0.12, -r * 0.24);
      ctx.lineTo(r * 0.15, -r * 0.48);
      ctx.lineTo(r * 0.46, -r * 0.22);
      ctx.lineTo(r * 0.72, -r * 0.44);
      ctx.lineTo(r, -r * 0.3);
      ctx.lineTo(r, -r);
      ctx.lineTo(-r, -r);
      ctx.closePath();
      ctx.fillStyle = '#111827';
      ctx.fill();

      // คิ้วขมวดดุดัน
      ctx.strokeStyle = '#052E16';
      ctx.lineWidth = Math.max(2.2, r * 0.12);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, -r * 0.14);
      ctx.lineTo(-r * 0.12, -r * 0.02);
      ctx.moveTo(r * 0.56, -r * 0.14);
      ctx.lineTo(r * 0.12, -r * 0.02);
      ctx.stroke();

      // ดวงตา
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.ellipse(dir * r * 0.34, r * 0.08, r * 0.14, r * 0.09, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(dir * r * 0.34, r * 0.08, r * 0.055, 0, Math.PI * 2);
        ctx.fillStyle = '#14532D';
        ctx.fill();
      });

      // ปากแยกเขี้ยว
      ctx.beginPath();
      ctx.roundRect(-r * 0.36, r * 0.34, r * 0.72, r * 0.24, r * 0.08);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, r * 0.07);
      ctx.strokeStyle = '#052E16';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-r * 0.34, r * 0.46);
      ctx.lineTo(r * 0.34, r * 0.46);
      ctx.lineWidth = Math.max(1, r * 0.045);
      ctx.stroke();

      ctx.restore();
      drawGloss(ctx, r);
      break;
    }

    case 4: {
      // Black Panther (ดำ/ม่วง)
      drawBaseOrb(ctx, r, '#4C1D95', '#1E1432', '#090612', '#C084FC');
      ctx.save();

      // หูเสือดำชี้ขึ้นด้านบน
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.34, -r * 0.72);
        ctx.lineTo(dir * r * 0.68, -r * 0.98);
        ctx.lineTo(dir * r * 0.72, -r * 0.48);
        ctx.closePath();
        ctx.fillStyle = '#1E1432';
        ctx.fill();
        ctx.lineWidth = Math.max(1.2, r * 0.06);
        ctx.strokeStyle = '#C084FC';
        ctx.stroke();
      });

      // ลวดลายไวเบรเนียมสีม่วงเรืองแสง
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = Math.max(1.3, r * 0.06);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.72);
      ctx.lineTo(0, -r * 0.25);
      ctx.moveTo(-r * 0.28, -r * 0.56);
      ctx.lineTo(0, -r * 0.34);
      ctx.lineTo(r * 0.28, -r * 0.56);
      ctx.stroke();

      // ตาสีขาวเรืองแสงทรงเสือ
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.14, r * 0.06);
        ctx.lineTo(dir * r * 0.58, -r * 0.1);
        ctx.lineTo(dir * r * 0.48, r * 0.12);
        ctx.closePath();
        ctx.fillStyle = '#F5F3FF';
        ctx.fill();
      });

      // สร้อยเขี้ยวไวเบรเนียมด้านล่าง
      ctx.fillStyle = '#E9D5FF';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * r * 0.22 - r * 0.05, r * 0.54);
        ctx.lineTo(i * r * 0.22 + r * 0.05, r * 0.54);
        ctx.lineTo(i * r * 0.22, r * 0.74);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
      drawGloss(ctx, r);
      break;
    }

    case 5:
    default: {
      // Thor (เงิน/ฟ้า)
      drawBaseOrb(ctx, r, '#7DD3FC', '#0284C7', '#0C4A6E', '#E2E8F0');
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.clip();

      // ใบหน้าสีเนื้อตรงกลาง
      ctx.beginPath();
      ctx.arc(0, r * 0.14, r * 0.54, 0, Math.PI * 2);
      ctx.fillStyle = '#FED7AA';
      ctx.fill();

      // หมวกเหล็กสีเงิน
      ctx.beginPath();
      ctx.arc(0, -r * 0.05, r * 0.68, Math.PI, 0, false);
      ctx.lineTo(r * 0.68, -r * 0.02);
      ctx.lineTo(r * 0.14, -r * 0.02);
      ctx.lineTo(0, r * 0.12);
      ctx.lineTo(-r * 0.14, -r * 0.02);
      ctx.lineTo(-r * 0.68, -r * 0.02);
      ctx.closePath();
      const silver = ctx.createLinearGradient(0, -r * 0.8, 0, 0);
      silver.addColorStop(0, '#F8FAFC');
      silver.addColorStop(0.6, '#CBD5E1');
      silver.addColorStop(1, '#64748B');
      ctx.fillStyle = silver;
      ctx.fill();

      // ปีกหมวกสีขาวเงิน
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.58, -r * 0.18);
        ctx.lineTo(dir * r * 0.96, -r * 0.62);
        ctx.lineTo(dir * r * 0.92, -r * 0.12);
        ctx.closePath();
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
      });

      // ดวงตาสายฟ้าสีฟ้าสว่าง
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.arc(dir * r * 0.25, r * 0.12, r * 0.1, 0, Math.PI * 2);
        ctx.fillStyle = '#38BDF8';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(dir * r * 0.25, r * 0.12, r * 0.045, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      });

      // เคราสีทอง
      ctx.beginPath();
      ctx.arc(0, r * 0.36, r * 0.44, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.lineWidth = Math.max(2.5, r * 0.16);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.restore();
      drawGloss(ctx, r);
      break;
    }
  }
}

// =========================================================
// 2. ทีม JLA (6 ตัวละคร)
// =========================================================
function drawJLA(ctx, idx, r) {
  switch (idx) {
    case 0: {
      // Superman (น้ำเงิน/แดง)
      drawBaseOrb(ctx, r, '#3B82F6', '#1565C0', '#0D2F6E', '#EF4444');
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.clip();

      // ผ้าคลุมคอสีแดงด้านล่าง
      ctx.beginPath();
      ctx.arc(0, r * 1.05, r * 0.72, Math.PI, 0, false);
      ctx.fillStyle = '#DC2626';
      ctx.fill();

      // ใบหน้า
      ctx.beginPath();
      ctx.arc(0, r * 0.08, r * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = '#FDBA8C';
      ctx.fill();

      // ทรงผมสีดำพร้อมปอยผมม้วนเอกลักษณ์
      ctx.beginPath();
      ctx.arc(0, -r * 0.18, r * 0.58, Math.PI, 0, false);
      ctx.fillStyle = '#111827';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(-r * 0.02, -r * 0.22, r * 0.14, -0.3, Math.PI * 1.15);
      ctx.lineWidth = Math.max(2, r * 0.09);
      ctx.strokeStyle = '#111827';
      ctx.lineCap = 'round';
      ctx.stroke();

      // ดวงตา
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.arc(dir * r * 0.23, r * 0.08, r * 0.08, 0, Math.PI * 2);
        ctx.fillStyle = '#1E3A8A';
        ctx.fill();
      });

      // รอยยิ้มฮีโร่
      ctx.beginPath();
      ctx.moveTo(-r * 0.18, r * 0.34);
      ctx.quadraticCurveTo(0, r * 0.44, r * 0.18, r * 0.34);
      ctx.lineWidth = Math.max(1.5, r * 0.065);
      ctx.strokeStyle = '#7C2D12';
      ctx.stroke();

      ctx.restore();
      drawGloss(ctx, r);
      break;
    }

    case 1: {
      // Batman (ดำ/เทาเข้ม)
      drawBaseOrb(ctx, r, '#4B5563', '#1F2937', '#090D16', '#9CA3AF');
      ctx.save();

      // หูค้างคาวแหลม
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.38, -r * 0.65);
        ctx.lineTo(dir * r * 0.64, -r * 1.02);
        ctx.lineTo(dir * r * 0.76, -r * 0.42);
        ctx.closePath();
        ctx.fillStyle = '#111827';
        ctx.fill();
        ctx.lineWidth = Math.max(1.2, r * 0.05);
        ctx.strokeStyle = '#9CA3AF';
        ctx.stroke();
      });

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
      ctx.clip();

      // ช่วงคางสีเนื้อ
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, r * 0.24);
      ctx.lineTo(r * 0.44, r * 0.24);
      ctx.lineTo(r * 0.34, r * 0.72);
      ctx.lineTo(-r * 0.34, r * 0.72);
      ctx.closePath();
      ctx.fillStyle = '#E5B89B';
      ctx.fill();

      // ดวงตาขาวเฉียบคม
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.14, r * 0.04);
        ctx.lineTo(dir * r * 0.56, -r * 0.1);
        ctx.lineTo(dir * r * 0.48, r * 0.09);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      });

      // ปากขรึม
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, r * 0.48);
      ctx.lineTo(r * 0.2, r * 0.48);
      ctx.lineWidth = Math.max(1.6, r * 0.07);
      ctx.strokeStyle = '#374151';
      ctx.stroke();

      ctx.restore();
      drawGloss(ctx, r);
      break;
    }

    case 2: {
      // Wonder Woman (แดง/ทอง)
      drawBaseOrb(ctx, r, '#F43F5E', '#BE123C', '#881337', '#FDE047');
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.clip();

      // ผมดำยาวล้อมกรอบ
      ctx.beginPath();
      ctx.arc(0, r * 0.06, r * 0.78, 0, Math.PI * 2);
      ctx.fillStyle = '#18181B';
      ctx.fill();

      // ใบหน้า
      ctx.beginPath();
      ctx.arc(0, r * 0.14, r * 0.54, 0, Math.PI * 2);
      ctx.fillStyle = '#FDBA8C';
      ctx.fill();

      // มงกุฎรัดเกล้าสีทอง
      ctx.beginPath();
      ctx.moveTo(-r * 0.58, -r * 0.12);
      ctx.lineTo(0, -r * 0.56);
      ctx.lineTo(r * 0.58, -r * 0.12);
      ctx.lineTo(r * 0.52, -r * 0.02);
      ctx.lineTo(0, -r * 0.34);
      ctx.lineTo(-r * 0.52, -r * 0.02);
      ctx.closePath();
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.strokeStyle = '#B45309';
      ctx.stroke();

      // ดาวสีแดงกลางมงกุฎ
      drawTinyStar(ctx, 0, -r * 0.34, r * 0.12, '#DC2626');

      // ดวงตา
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.arc(dir * r * 0.22, r * 0.14, r * 0.085, 0, Math.PI * 2);
        ctx.fillStyle = '#1E3A8A';
        ctx.fill();
      });

      // ริมฝีปากสีแดง
      ctx.beginPath();
      ctx.moveTo(-r * 0.15, r * 0.4);
      ctx.quadraticCurveTo(0, r * 0.48, r * 0.15, r * 0.4);
      ctx.lineWidth = Math.max(2, r * 0.085);
      ctx.strokeStyle = '#E11D48';
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.restore();
      drawGloss(ctx, r);
      break;
    }

    case 3: {
      // The Flash (แดงสด/เหลือง)
      drawBaseOrb(ctx, r, '#FF5252', '#FF1744', '#B71C1C', '#FFEA00');
      ctx.save();

      // สายฟ้าข้างหูสีเหลืองทอง
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.72, -r * 0.06);
        ctx.lineTo(dir * r * 1.04, -r * 0.42);
        ctx.lineTo(dir * r * 0.88, -r * 0.04);
        ctx.lineTo(dir * r * 1.0, r * 0.08);
        ctx.lineTo(dir * r * 0.72, r * 0.24);
        ctx.closePath();
        ctx.fillStyle = '#FFEA00';
        ctx.fill();
        ctx.lineWidth = Math.max(1, r * 0.05);
        ctx.strokeStyle = '#B45309';
        ctx.stroke();
      });

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
      ctx.clip();

      // ช่วงคางสีเนื้อ
      ctx.beginPath();
      ctx.arc(0, r * 0.56, r * 0.44, Math.PI, 0, false);
      ctx.lineTo(r * 0.44, r);
      ctx.lineTo(-r * 0.44, r);
      ctx.closePath();
      ctx.fillStyle = '#FDBA8C';
      ctx.fill();

      // สายฟ้าสีเหลืองเล็กบนหน้าผาก
      ctx.beginPath();
      ctx.moveTo(r * 0.06, -r * 0.62);
      ctx.lineTo(-r * 0.14, -r * 0.34);
      ctx.lineTo(r * 0.02, -r * 0.34);
      ctx.lineTo(-r * 0.08, -r * 0.12);
      ctx.lineTo(r * 0.16, -r * 0.4);
      ctx.lineTo(0, -r * 0.4);
      ctx.closePath();
      ctx.fillStyle = '#FFEA00';
      ctx.fill();

      // ดวงตาความเร็วแสง
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.14, r * 0.06);
        ctx.lineTo(dir * r * 0.54, -r * 0.06);
        ctx.lineTo(dir * r * 0.46, r * 0.14);
        ctx.closePath();
        ctx.fillStyle = '#FFFDE7';
        ctx.fill();
      });

      ctx.restore();
      drawGloss(ctx, r);
      break;
    }

    case 4: {
      // Green Lantern (เขียวมรกต/ดำ)
      drawBaseOrb(ctx, r, '#4ADE80', '#00C853', '#064E3B', '#A7F3D0');
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.clip();

      // วงแหวนพลังงานสีดำ-เขียวมรกต
      ctx.beginPath();
      ctx.arc(0, r * 0.12, r * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = '#FDBA8C';
      ctx.fill();

      // ผมสีน้ำตาลเข้ม
      ctx.beginPath();
      ctx.arc(0, -r * 0.2, r * 0.58, Math.PI, 0, false);
      ctx.fillStyle = '#1F2937';
      ctx.fill();

      // หน้ากากโดมิโนสีเขียวมรกต
      ctx.beginPath();
      ctx.moveTo(-r * 0.64, -r * 0.1);
      ctx.quadraticCurveTo(0, -r * 0.24, r * 0.64, -r * 0.1);
      ctx.lineTo(r * 0.56, r * 0.22);
      ctx.quadraticCurveTo(0, r * 0.08, -r * 0.56, r * 0.22);
      ctx.closePath();
      ctx.fillStyle = '#059669';
      ctx.fill();
      ctx.lineWidth = Math.max(1.3, r * 0.06);
      ctx.strokeStyle = '#064E3B';
      ctx.stroke();

      // ดวงตาเรืองแสงสีขาวอมเขียว
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.ellipse(dir * r * 0.28, r * 0.04, r * 0.16, r * 0.09, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#ECFDF5';
        ctx.fill();
      });

      // รอยยิ้ม
      ctx.beginPath();
      ctx.moveTo(-r * 0.16, r * 0.4);
      ctx.quadraticCurveTo(0, r * 0.48, r * 0.16, r * 0.4);
      ctx.lineWidth = Math.max(1.5, r * 0.065);
      ctx.strokeStyle = '#7C2D12';
      ctx.stroke();

      ctx.restore();
      drawGloss(ctx, r);
      break;
    }

    case 5:
    default: {
      // Aquaman (ส้มทอง/เขียว)
      drawBaseOrb(ctx, r, '#FDBA74', '#FF9100', '#C2410C', '#2DD4BF');
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.clip();

      // ปกเสื้อสีเขียวมหาสมุทรด้านล่าง
      ctx.beginPath();
      ctx.arc(0, r * 1.05, r * 0.72, Math.PI, 0, false);
      ctx.fillStyle = '#00897B';
      ctx.fill();

      // ผมทองสยาย
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fillStyle = '#FDE047';
      ctx.fill();

      // ใบหน้า
      ctx.beginPath();
      ctx.arc(0, r * 0.12, r * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FDBA8C';
      ctx.fill();

      // มงกุฎตรีศูลบนหน้าผาก
      ctx.strokeStyle = '#00897B';
      ctx.lineWidth = Math.max(1.8, r * 0.08);
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, -r * 0.44);
      ctx.lineTo(-r * 0.2, -r * 0.24);
      ctx.lineTo(r * 0.2, -r * 0.24);
      ctx.lineTo(r * 0.2, -r * 0.44);
      ctx.moveTo(0, -r * 0.52);
      ctx.lineTo(0, -r * 0.24);
      ctx.stroke();

      // ดวงตา
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.arc(dir * r * 0.21, r * 0.1, r * 0.08, 0, Math.PI * 2);
        ctx.fillStyle = '#0F766E';
        ctx.fill();
      });

      // เคราสีทอง
      ctx.beginPath();
      ctx.arc(0, r * 0.34, r * 0.4, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.lineWidth = Math.max(2.4, r * 0.15);
      ctx.strokeStyle = '#D97706';
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.restore();
      drawGloss(ctx, r);
      break;
    }
  }
}

// =========================================================
// 3. โหมดยิงไข่ (6 ลวดลายหลากสี)
// =========================================================
function drawEgg(ctx, idx, r) {
  const palettes = [
    { light: '#FCA5A5', mid: '#EF4444', dark: '#991B1B', pat: '#FEF2F2' },
    { light: '#FEF08A', mid: '#FACC15', dark: '#CA8A04', pat: '#EA580C' },
    { light: '#7DD3FC', mid: '#0EA5E9', dark: '#0369A1', pat: '#E0F2FE' },
    { light: '#86EFAC', mid: '#22C55E', dark: '#15803D', pat: '#DCFCE7' },
    { light: '#D8B4FE', mid: '#A855F7', dark: '#6B21A8', pat: '#FDE047' },
    { light: '#F9A8D4', mid: '#EC4899', dark: '#9D174D', pat: '#FCE7F3' },
  ];
  const p = palettes[idx % palettes.length];

  // วาดรูปไข่ (ทรงรีเรียวด้านบนเล็กน้อย)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.98);
  ctx.bezierCurveTo(r * 0.72, -r * 0.94, r * 0.92, -r * 0.08, r * 0.82, r * 0.46);
  ctx.bezierCurveTo(r * 0.72, r * 0.94, -r * 0.72, r * 0.94, -r * 0.82, r * 0.46);
  ctx.bezierCurveTo(-r * 0.92, -r * 0.08, -r * 0.72, -r * 0.94, 0, -r * 0.98);
  ctx.closePath();

  const grad = ctx.createRadialGradient(-r * 0.28, -r * 0.36, r * 0.08, 0, 0, r * 1.05);
  grad.addColorStop(0, p.light);
  grad.addColorStop(0.55, p.mid);
  grad.addColorStop(1, p.dark);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // ลวดลายเฉพาะของไข่แต่ละสี
  ctx.fillStyle = p.pat;
  ctx.strokeStyle = p.pat;
  if (idx === 0) {
    // ลายจุด Polka Dots
    const dots = [
      [-0.36, -0.32, 0.16],
      [0.34, -0.26, 0.15],
      [0, 0.06, 0.19],
      [-0.42, 0.34, 0.16],
      [0.4, 0.38, 0.16],
      [0, -0.64, 0.13],
    ];
    dots.forEach(([dx, dy, dr]) => {
      ctx.beginPath();
      ctx.arc(dx * r, dy * r, dr * r, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (idx === 1) {
    // ลายซิกแซก
    ctx.lineWidth = Math.max(2.4, r * 0.14);
    ctx.lineJoin = 'round';
    [-0.18, 0.28].forEach((yOff) => {
      ctx.beginPath();
      for (let i = -4; i <= 4; i++) {
        const px = i * r * 0.26;
        const py = (yOff + (i % 2 === 0 ? -0.1 : 0.1)) * r;
        if (i === -4) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });
  } else if (idx === 2) {
    // ลายคลื่น
    ctx.lineWidth = Math.max(2.2, r * 0.13);
    [-0.28, 0.12, 0.52].forEach((yOff) => {
      ctx.beginPath();
      for (let x = -r; x <= r; x += r * 0.15) {
        const y = yOff * r + Math.sin((x / r) * Math.PI * 2.2) * r * 0.12;
        if (x === -r) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
  } else if (idx === 3) {
    // ลายทางเฉียง
    ctx.lineWidth = Math.max(2.8, r * 0.17);
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.42 - r, -r);
      ctx.lineTo(i * r * 0.42 + r, r);
      ctx.stroke();
    }
  } else if (idx === 4) {
    // ลายดาว
    drawTinyStar(ctx, 0, -r * 0.34, r * 0.22, p.pat);
    drawTinyStar(ctx, -r * 0.36, r * 0.22, r * 0.19, p.pat);
    drawTinyStar(ctx, r * 0.36, r * 0.22, r * 0.19, p.pat);
  } else {
    // ลายข้าวหลามตัด/เพชร
    const diamonds = [
      [0, -0.38, 0.22],
      [-0.38, 0.12, 0.2],
      [0.38, 0.12, 0.2],
      [0, 0.52, 0.2],
    ];
    diamonds.forEach(([dx, dy, s]) => {
      ctx.beginPath();
      ctx.moveTo(dx * r, (dy - s) * r);
      ctx.lineTo((dx + s * 0.8) * r, dy * r);
      ctx.lineTo(dx * r, (dy + s) * r);
      ctx.lineTo((dx - s * 0.8) * r, dy * r);
      ctx.closePath();
      ctx.fill();
    });
  }

  ctx.restore();

  // ขอบไข่และแสงเงามันวาว
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.stroke();

  drawGloss(ctx, r * 0.92);
  ctx.restore();
}

function drawTinyStar(ctx, x, y, radius, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}
