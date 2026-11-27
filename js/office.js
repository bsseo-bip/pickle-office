// 오피스 평면도: 레이아웃, 충돌, 구역 판정, 정적 배경 렌더링
export const W = 1280;
export const H = 800;

export const ROOMS = {
  meeting: { key: "meeting", name: "회의실", en: "MEETING", x: 24, y: 24, w: 560, h: 400, floor: "#e9eff9" },
  work:    { key: "work",    name: "작업실", en: "WORK",    x: 696, y: 24, w: 560, h: 400, floor: "#edf2f8" },
  lounge:  { key: "lounge",  name: "라운지", en: "LOUNGE",  x: 24, y: 520, w: 1232, h: 256, floor: "#f6ecdf" }
};

const WALK_RECTS = [
  { x: 32, y: 32, w: 544, h: 384 },      // 회의실 내부
  { x: 704, y: 32, w: 544, h: 384 },     // 작업실 내부
  { x: 32, y: 432, w: 1216, h: 80 },     // 복도
  { x: 32, y: 528, w: 1216, h: 240 },    // 라운지 내부
  { x: 260, y: 412, w: 80, h: 24 },      // 회의실 문
  { x: 960, y: 412, w: 80, h: 24 },      // 작업실 문
  { x: 600, y: 508, w: 80, h: 24 }       // 라운지 문
];

// 가구: solid 이면 캐릭터가 통과하지 못한다.
export const FURNITURE = [
  // --- 회의실 ---
  { type: "whiteboard", x: 70, y: 34, w: 250, h: 16 },
  { type: "screen", x: 402, y: 35, w: 116, h: 11 },
  { type: "clock", x: 556, y: 74 },
  { type: "table", x: 180, y: 142, w: 242, h: 148, solid: true, chairs: 8 },
  { type: "coffee", x: 446, y: 58, w: 72, h: 46, solid: true },
  { type: "cabinet", x: 496, y: 318, w: 66, h: 88, solid: true },
  { type: "plant", cx: 70, cy: 380, r: 19, solid: true },
  { type: "plant", cx: 548, cy: 200, r: 15, solid: true },

  // --- 작업실 ---
  { type: "whiteboard", x: 760, y: 34, w: 236, h: 16 },
  { type: "shelf", x: 1128, y: 40, w: 112, h: 34, solid: true },
  { type: "desk", x: 750, y: 100, w: 150, h: 64, solid: true },
  { type: "desk", x: 950, y: 100, w: 150, h: 64, solid: true },
  { type: "desk", x: 750, y: 240, w: 150, h: 64, solid: true },
  { type: "desk", x: 950, y: 240, w: 150, h: 64, solid: true },
  { type: "chair", cx: 825, cy: 180 },
  { type: "chair", cx: 1025, cy: 180 },
  { type: "chair", cx: 825, cy: 320 },
  { type: "chair", cx: 1025, cy: 320 },
  { type: "cooler", x: 1162, y: 178, w: 42, h: 52, solid: true },
  { type: "printer", x: 1146, y: 330, w: 76, h: 60, solid: true },
  { type: "plant", cx: 726, cy: 380, r: 17, solid: true },

  // --- 라운지 ---
  { type: "rug", cx: 330, cy: 662, rx: 232, ry: 88 },
  { type: "sofa", x: 118, y: 700, w: 214, h: 58, solid: true, dir: "up" },
  { type: "sofa", x: 340, y: 598, w: 60, h: 112, solid: true, dir: "right" },
  { type: "table", x: 198, y: 620, w: 102, h: 54, solid: true, chairs: 0, small: true },
  { type: "beanbag", cx: 700, cy: 700, r: 27, solid: true },
  { type: "beanbag", cx: 772, cy: 716, r: 24, solid: true },
  { type: "counter", x: 978, y: 538, w: 122, h: 46, solid: true },
  { type: "roundtable", cx: 1120, cy: 682, r: 38, solid: true },
  { type: "plant", cx: 60, cy: 742, r: 17, solid: true },
  { type: "plant", cx: 1202, cy: 560, r: 17, solid: true },
  { type: "plant", cx: 928, cy: 744, r: 15, solid: true }
];

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function inCircle(x, y, c, pad = 0) {
  const dx = x - c.cx, dy = y - c.cy, rr = c.r + pad;
  return dx * dx + dy * dy <= rr * rr;
}

function hitsFurniture(x, y) {
  for (const f of FURNITURE) {
    if (!f.solid) continue;
    if (f.r != null && f.cx != null) { if (inCircle(x, y, f, 1)) return true; continue; }
    if (f.cx != null) { if (inCircle(x, y, f, 1)) return true; continue; }
    if (inRect(x, y, { x: f.x - 1, y: f.y - 1, w: f.w + 2, h: f.h + 2 })) return true;
  }
  return false;
}

export function walkable(x, y) {
  if (x < 24 || y < 24 || x > 1256 || y > 776) return false;
  let ok = false;
  for (const r of WALK_RECTS) { if (inRect(x, y, r)) { ok = true; break; } }
  if (!ok) return false;
  return !hitsFurniture(x, y);
}

export function standable(x, y, r = 9) {
  return (
    walkable(x, y) &&
    walkable(x + r, y) && walkable(x - r, y) &&
    walkable(x, y + r) && walkable(x, y - r)
  );
}

export function zoneAt(x, y) {
  if (inRect(x, y, ROOMS.meeting)) return "회의실";
  if (inRect(x, y, ROOMS.work)) return "작업실";
  if (inRect(x, y, ROOMS.lounge)) return "라운지";
  return "복도";
}

// ---------- 이동 경로 (간단한 웨이포인트 그래프 + 다익스트라) ----------
const NAV = [
  { x: 300, y: 380 },  // 회의실 중앙 하단
  { x: 140, y: 372 },  // 회의실 좌측
  { x: 486, y: 200 },  // 회의실 우측
  { x: 300, y: 424 },  // 회의실 문
  { x: 300, y: 472 },
  { x: 150, y: 472 },
  { x: 640, y: 472 },
  { x: 1000, y: 472 },
  { x: 1160, y: 472 }, // 복도 우측 끝
  { x: 1000, y: 424 }, // 작업실 문
  { x: 1000, y: 340 }, // 작업실 하단 중앙
  { x: 822, y: 190 },  // 작업실 좌측 통로
  { x: 1160, y: 262 }, // 작업실 우측 통로
  { x: 640, y: 520 },  // 라운지 문
  { x: 640, y: 572 },
  { x: 420, y: 652 },  // 라운지 좌측
  { x: 900, y: 620 },  // 라운지 중앙
  { x: 1058, y: 742 }, // 라운지 우측
  { x: 200, y: 572 }
];

function lineClear(x1, y1, x2, y2) {
  const d = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(2, Math.ceil(d / 7));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (!standable(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 8)) return false;
  }
  return true;
}

const EDGES = [];
for (let i = 0; i < NAV.length; i++) {
  for (let j = i + 1; j < NAV.length; j++) {
    if (lineClear(NAV[i].x, NAV[i].y, NAV[j].x, NAV[j].y)) {
      const d = Math.hypot(NAV[i].x - NAV[j].x, NAV[i].y - NAV[j].y);
      EDGES.push([i, j, d], [j, i, d]);
    }
  }
}

/** 출발 → 도착 경로(웨이포인트 배열). 길이 없으면 빈 배열. */
export function findPath(sx, sy, tx, ty) {
  if (!standable(tx, ty, 8)) return [];
  if (lineClear(sx, sy, tx, ty)) return [{ x: tx, y: ty }];

  const nodes = NAV.map((n, i) => ({ ...n, i }));
  const startLinks = [], endLinks = [];
  nodes.forEach((n) => {
    if (lineClear(sx, sy, n.x, n.y)) startLinks.push([n.i, Math.hypot(sx - n.x, sy - n.y)]);
    if (lineClear(tx, ty, n.x, n.y)) endLinks.push([n.i, Math.hypot(tx - n.x, ty - n.y)]);
  });
  if (!startLinks.length || !endLinks.length) return [];

  const dist = new Array(nodes.length).fill(Infinity);
  const prev = new Array(nodes.length).fill(-1);
  const visited = new Array(nodes.length).fill(false);
  startLinks.forEach(([i, d]) => { dist[i] = Math.min(dist[i], d); });

  for (;;) {
    let u = -1, best = Infinity;
    for (let i = 0; i < nodes.length; i++) if (!visited[i] && dist[i] < best) { best = dist[i]; u = i; }
    if (u === -1) break;
    visited[u] = true;
    for (const [a, b, d] of EDGES) {
      if (a !== u) continue;
      if (dist[u] + d < dist[b]) { dist[b] = dist[u] + d; prev[b] = u; }
    }
  }

  let bestEnd = -1, bestTotal = Infinity;
  endLinks.forEach(([i, d]) => { if (dist[i] + d < bestTotal) { bestTotal = dist[i] + d; bestEnd = i; } });
  if (bestEnd === -1 || bestTotal === Infinity) return [];

  const chain = [];
  for (let c = bestEnd; c !== -1; c = prev[c]) chain.unshift(c);
  const path = chain.map((i) => ({ x: nodes[i].x, y: nodes[i].y }));
  path.push({ x: tx, y: ty });
  return path;
}

// ---------- 배경 그리기 ----------
function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function shadowOn(ctx, blur = 14, alpha = 0.16) {
  ctx.shadowColor = `rgba(24,38,60,${alpha})`;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetY = 4;
}
function shadowOff(ctx) { ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }

function floorPattern(ctx, room) {
  const r = room;
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x + 4, r.y + 4, r.w - 8, r.h - 8);
  ctx.clip();

  if (r.key === "meeting") {
    ctx.fillStyle = r.floor;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "rgba(120,150,200,0.11)";
    for (let x = r.x + 10; x < r.x + r.w; x += 22) {
      for (let y = r.y + 10; y < r.y + r.h; y += 22) ctx.fillRect(x, y, 2, 2);
    }
  } else if (r.key === "work") {
    ctx.fillStyle = r.floor;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = "rgba(150,168,196,0.20)";
    ctx.lineWidth = 1;
    for (let x = r.x + 20; x < r.x + r.w; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, r.y); ctx.lineTo(x, r.y + r.h); ctx.stroke();
    }
    for (let y = r.y + 20; y < r.y + r.h; y += 40) {
      ctx.beginPath(); ctx.moveTo(r.x, y); ctx.lineTo(r.x + r.w, y); ctx.stroke();
    }
  } else {
    ctx.fillStyle = r.floor;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = "rgba(176,146,110,0.30)";
    ctx.lineWidth = 1;
    for (let y = r.y + 16; y < r.y + r.h; y += 16) {
      ctx.beginPath(); ctx.moveTo(r.x, y); ctx.lineTo(r.x + r.w, y); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(176,146,110,0.16)";
    for (let i = 0, x = r.x + 40; x < r.x + r.w; x += 90, i++) {
      ctx.beginPath(); ctx.moveTo(x + (i % 2 ? 30 : 0), r.y); ctx.lineTo(x + (i % 2 ? 30 : 0), r.y + r.h); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPlant(ctx, f, s = 1) {
  ctx.save();
  ctx.translate(f.cx, f.cy);
  const r = f.r;
  shadowOn(ctx, 8, 0.16);
  ctx.fillStyle = "#b8764c";
  ctx.beginPath();
  ctx.moveTo(-r * 0.55, 0);
  ctx.lineTo(r * 0.55, 0);
  ctx.lineTo(r * 0.42, r * 0.72);
  ctx.lineTo(-r * 0.42, r * 0.72);
  ctx.closePath();
  ctx.fill();
  shadowOff(ctx);
  ctx.fillStyle = "#c98a5c";
  ctx.fillRect(-r * 0.6, -3, r * 1.2, 5);
  const leaves = [
    [0, -r * 0.9, r * 0.72, "#3f9c6d"],
    [-r * 0.6, -r * 0.55, r * 0.5, "#4bb27d"],
    [r * 0.6, -r * 0.55, r * 0.5, "#358a5f"],
    [-r * 0.25, -r * 1.35, r * 0.42, "#57c28c"],
    [r * 0.3, -r * 1.3, r * 0.4, "#45a876"]
  ];
  for (const [dx, dy, rad, col] of leaves) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(dx, dy, rad, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawChair(ctx, cx, cy, rot = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  shadowOn(ctx, 6, 0.14);
  ctx.fillStyle = "#4a5a72";
  rr(ctx, -11, -9, 22, 20, 6); ctx.fill();
  shadowOff(ctx);
  ctx.fillStyle = "#5b6c86";
  rr(ctx, -11, -14, 22, 8, 5); ctx.fill();
  ctx.restore();
}

function drawTable(ctx, f, chairCount) {
  ctx.save();
  // 의자 (테이블 둘레)
  if (chairCount) {
    const cx = f.x + f.w / 2, cy = f.y + f.h / 2;
    const rx = f.w / 2 + 22, ry = f.h / 2 + 22;
    for (let i = 0; i < chairCount; i++) {
      const a = (i / chairCount) * Math.PI * 2;
      const px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry;
      if (px > f.x - 42 && px < f.x + f.w + 42 && py > f.y - 42 && py < f.y + f.h + 42) {
        drawChair(ctx, px, py, a + Math.PI / 2);
      }
    }
  }
  shadowOn(ctx, 14, 0.18);
  ctx.fillStyle = "#cf9f6b";
  rr(ctx, f.x, f.y, f.w, f.h, Math.min(f.h / 2, 70));
  ctx.fill();
  shadowOff(ctx);
  ctx.strokeStyle = "#b98755";
  ctx.lineWidth = 2;
  rr(ctx, f.x + 2, f.y + 2, f.w - 4, f.h - 4, Math.min(f.h / 2, 68));
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  rr(ctx, f.x + 12, f.y + 10, f.w - 24, 12, 6);
  ctx.fill();
  // 회의용 노트북/컵
  ctx.fillStyle = "#37465c";
  rr(ctx, f.x + 22, f.y + 26, 34, 22, 3); ctx.fill();
  ctx.fillStyle = "#8fb3d9";
  rr(ctx, f.x + 25, f.y + 29, 28, 16, 2); ctx.fill();
  ctx.fillStyle = "#e9eef6";
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(f.x + 120 + i * 34, f.y + 34, 5, 0, 7); ctx.fill(); }
  // 서류
  ctx.fillStyle = "#ffffff";
  ctx.save(); ctx.translate(f.x + 170, f.y + 96); ctx.rotate(-0.12);
  ctx.fillRect(-16, -10, 32, 20);
  ctx.fillStyle = "#c9d6e6";
  for (let i = 0; i < 3; i++) ctx.fillRect(-12, -6 + i * 5, 24, 1.5);
  ctx.restore();
  ctx.restore();
}

function drawDesk(ctx, f) {
  ctx.save();
  shadowOn(ctx, 10, 0.16);
  ctx.fillStyle = "#c9a071";
  rr(ctx, f.x, f.y, f.w, f.h, 8); ctx.fill();
  shadowOff(ctx);
  ctx.fillStyle = "#dcb984";
  rr(ctx, f.x + 2, f.y + 2, f.w - 4, f.h * 0.58, 6); ctx.fill();
  // 모니터
  const mx = f.x + f.w / 2 - 24, my = f.y + 10;
  ctx.fillStyle = "#2b3648";
  rr(ctx, mx, my, 48, 28, 4); ctx.fill();
  ctx.fillStyle = "#6fa8dc";
  rr(ctx, mx + 3, my + 3, 42, 20, 3); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fillRect(mx + 7, my + 8, 18, 2);
  ctx.fillRect(mx + 7, my + 13, 26, 2);
  ctx.fillStyle = "#3a475d";
  ctx.fillRect(mx + 21, my + 28, 6, 5);
  // 키보드 / 서류 / 컵
  ctx.fillStyle = "#e8eef7";
  rr(ctx, f.x + 44, f.y + 40, 42, 12, 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.save(); ctx.translate(f.x + 108, f.y + 46); ctx.rotate(0.08);
  ctx.fillRect(-11, -7, 22, 14);
  ctx.strokeStyle = "#c7d3e4"; ctx.lineWidth = 1; ctx.strokeRect(-11, -7, 22, 14);
  ctx.restore();
  ctx.fillStyle = "#e9eef6";
  ctx.beginPath(); ctx.arc(f.x + 20, f.y + 44, 5, 0, 7); ctx.fill();
  ctx.fillStyle = "#8b5e3c";
  ctx.beginPath(); ctx.arc(f.x + 20, f.y + 44, 3, 0, 7); ctx.fill();
  // 다리
  ctx.fillStyle = "#9aa7ba";
  ctx.fillRect(f.x + 6, f.y + f.h - 2, 5, 6);
  ctx.fillRect(f.x + f.w - 11, f.y + f.h - 2, 5, 6);
  ctx.restore();
}

function drawSofa(ctx, f) {
  ctx.save();
  shadowOn(ctx, 12, 0.18);
  ctx.fillStyle = "#7d90ad";
  rr(ctx, f.x, f.y, f.w, f.h, 10); ctx.fill();
  shadowOff(ctx);
  const back = f.dir === "right"
    ? { x: f.x + f.w - 14, y: f.y, w: 14, h: f.h }
    : { x: f.x, y: f.y, w: f.w, h: 14 };
  ctx.fillStyle = "#647895";
  rr(ctx, back.x, back.y, back.w, back.h, 8); ctx.fill();
  ctx.fillStyle = "#93a6c1";
  if (f.dir === "right") {
    rr(ctx, f.x + 4, f.y + 6, 36, f.h - 12, 8); ctx.fill();
  } else {
    rr(ctx, f.x + 6, f.y + 18, f.w - 12, f.h - 24, 8); ctx.fill();
    ctx.strokeStyle = "#b3c3da"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(f.x + f.w / 2, f.y + 20); ctx.lineTo(f.x + f.w / 2, f.y + f.h - 8); ctx.stroke();
  }
  // 쿠션
  ctx.fillStyle = "#e5b06a";
  if (f.dir === "right") { rr(ctx, f.x + 10, f.y + 12, 24, 24, 6); ctx.fill(); }
  else { rr(ctx, f.x + 18, f.y + 22, 26, 24, 6); ctx.fill(); }
  ctx.restore();
}

function drawBeanbag(ctx, f) {
  ctx.save();
  shadowOn(ctx, 9, 0.16);
  ctx.fillStyle = "#c76f5f";
  ctx.beginPath(); ctx.ellipse(f.cx, f.cy, f.r, f.r * 0.82, 0, 0, 7); ctx.fill();
  shadowOff(ctx);
  ctx.fillStyle = "#d98775";
  ctx.beginPath(); ctx.ellipse(f.cx - f.r * 0.12, f.cy - f.r * 0.2, f.r * 0.68, f.r * 0.5, 0, 0, 7); ctx.fill();
  ctx.restore();
}

function drawRoundTable(ctx, f) {
  ctx.save();
  shadowOn(ctx, 12, 0.18);
  ctx.fillStyle = "#cfa475";
  ctx.beginPath(); ctx.arc(f.cx, f.cy, f.r, 0, 7); ctx.fill();
  shadowOff(ctx);
  ctx.fillStyle = "#e2bd90";
  ctx.beginPath(); ctx.arc(f.cx, f.cy, f.r - 6, 0, 7); ctx.fill();
  ctx.fillStyle = "#eef3fa";
  ctx.beginPath(); ctx.arc(f.cx + 4, f.cy - 4, 6, 0, 7); ctx.fill();
  ctx.fillStyle = "#8b5e3c";
  ctx.beginPath(); ctx.arc(f.cx + 4, f.cy - 4, 3.4, 0, 7); ctx.fill();
  // 의자 3개
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + i * 2.1;
    drawChair(ctx, f.cx + Math.cos(a) * (f.r + 18), f.cy + Math.sin(a) * (f.r + 18), a + Math.PI / 2);
  }
  ctx.restore();
}

function drawWhiteboard(ctx, f) {
  ctx.save();
  shadowOn(ctx, 8, 0.14);
  ctx.fillStyle = "#ffffff";
  rr(ctx, f.x, f.y, f.w, f.h, 3); ctx.fill();
  shadowOff(ctx);
  // 은은한 판면
  ctx.fillStyle = "rgba(232,240,250,0.9)";
  rr(ctx, f.x + 3, f.y + 3, f.w - 6, f.h - 6, 2); ctx.fill();
  // 판서
  const mid = f.y + f.h / 2;
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = "#6f8cff";
  ctx.beginPath();
  ctx.moveTo(f.x + 12, mid + 2);
  ctx.lineTo(f.x + 46, mid - 3);
  ctx.lineTo(f.x + 78, mid + 3);
  ctx.lineTo(f.x + 116, mid - 2);
  ctx.lineTo(f.x + 150, mid + 2);
  ctx.stroke();
  ctx.strokeStyle = "#e05f5f";
  ctx.beginPath();
  ctx.moveTo(f.x + 166, mid - 2);
  ctx.lineTo(f.x + 198, mid + 2);
  ctx.stroke();
  ctx.strokeStyle = "#62b48c";
  ctx.beginPath();
  ctx.moveTo(f.x + 212, mid + 1);
  ctx.lineTo(f.x + 240, mid - 1);
  ctx.stroke();
  ctx.strokeStyle = "#aebbcf";
  ctx.lineWidth = 1.4;
  rr(ctx, f.x, f.y, f.w, f.h, 3); ctx.stroke();
  ctx.restore();
}

function drawScreen(ctx, f) {
  ctx.save();
  ctx.fillStyle = "#e6ecf6";
  rr(ctx, f.x, f.y, f.w, f.h, 3); ctx.fill();
  ctx.fillStyle = "#8fa6c4";
  ctx.fillRect(f.x + 4, f.y + 3, f.w - 8, f.h - 6);
  ctx.restore();
}

function drawClock(ctx, f) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill();
  ctx.strokeStyle = "#9fb0c8"; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = "#46556e"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(5, 2); ctx.stroke();
  ctx.restore();
}

function drawCoffeeCorner(ctx, f) {
  ctx.save();
  shadowOn(ctx, 8, 0.14);
  ctx.fillStyle = "#cfd8e5";
  rr(ctx, f.x, f.y, f.w, f.h, 6); ctx.fill();
  shadowOff(ctx);
  ctx.fillStyle = "#3b475b";
  rr(ctx, f.x + 8, f.y + 6, 22, 30, 4); ctx.fill();
  ctx.fillStyle = "#8b5e3c";
  ctx.fillRect(f.x + 12, f.y + 20, 14, 8);
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(f.x + 44 + i * 9, f.y + 16, 3.4, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(f.x + 40, f.y + 30, f.w - 48, 4);
  ctx.restore();
}

function drawCabinet(ctx, f) {
  ctx.save();
  shadowOn(ctx, 10, 0.16);
  ctx.fillStyle = "#b9c6d8";
  rr(ctx, f.x, f.y, f.w, f.h, 5); ctx.fill();
  shadowOff(ctx);
  ctx.fillStyle = "#cdd8e6";
  for (let i = 0; i < 3; i++) rr(ctx, f.x + 5, f.y + 6 + i * 26, f.w - 10, 22, 3), ctx.fill();
  ctx.fillStyle = "#7f8fa6";
  for (let i = 0; i < 3; i++) ctx.fillRect(f.x + f.w / 2 - 7, f.y + 15 + i * 26, 14, 2);
  // 서류 더미
  ctx.fillStyle = "#ffffff";
  rr(ctx, f.x + 12, f.y - 8, 40, 9, 2); ctx.fill();
  ctx.restore();
}

function drawShelf(ctx, f) {
  ctx.save();
  shadowOn(ctx, 8, 0.14);
  ctx.fillStyle = "#b98f62";
  rr(ctx, f.x, f.y, f.w, f.h, 4); ctx.fill();
  shadowOff(ctx);
  const colors = ["#e05f5f", "#5f8ce0", "#5fc08a", "#e0b45f", "#9a6fe0", "#5fc0c8", "#d97ab5"];
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(f.x + 6 + i * 7.2, f.y + 6 + (i % 3) * 2, 5, f.h - 14 - (i % 3) * 3);
  }
  ctx.restore();
}

function drawPrinter(ctx, f) {
  ctx.save();
  shadowOn(ctx, 9, 0.16);
  ctx.fillStyle = "#d4dce8";
  rr(ctx, f.x, f.y, f.w, f.h, 6); ctx.fill();
  shadowOff(ctx);
  ctx.fillStyle = "#aab8cb";
  rr(ctx, f.x + 7, f.y + 6, f.w - 14, 14, 3); ctx.fill();
  ctx.fillStyle = "#ffffff";
  rr(ctx, f.x + 10, f.y + f.h - 18, f.w - 20, 12, 2); ctx.fill();
  ctx.fillStyle = "#62d2a2";
  ctx.beginPath(); ctx.arc(f.x + f.w - 12, f.y + 12, 3, 0, 7); ctx.fill();
  ctx.restore();
}

function drawCooler(ctx, f) {
  ctx.save();
  shadowOn(ctx, 8, 0.15);
  ctx.fillStyle = "#cbd6e3";
  rr(ctx, f.x, f.y + 18, f.w, f.h - 18, 5); ctx.fill();
  shadowOff(ctx);
  ctx.fillStyle = "#dde6f1";
  rr(ctx, f.x + 3, f.y + 21, f.w - 6, 8, 3); ctx.fill();
  // 생수통
  ctx.fillStyle = "#9fd0ee";
  rr(ctx, f.x + 9, f.y + 2, f.w - 18, 20, 7); ctx.fill();
  ctx.fillStyle = "#7fbde3";
  rr(ctx, f.x + 13, f.y + 6, f.w - 26, 12, 4); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  rr(ctx, f.x + 12, f.y + 4, 5, 12, 3); ctx.fill();
  // 꼭지
  ctx.fillStyle = "#8fb4d2";
  ctx.fillRect(f.x + f.w / 2 - 4, f.y, 8, 4);
  // 수도꼭지
  ctx.fillStyle = "#5aa7dc";
  ctx.fillRect(f.x + f.w / 2 - 3, f.y + f.h - 14, 6, 5);
  ctx.fillStyle = "#9fb0c4";
  ctx.fillRect(f.x + 6, f.y + f.h - 6, f.w - 12, 3);
  ctx.restore();
}

function drawCounter(ctx, f) {
  ctx.save();
  shadowOn(ctx, 9, 0.15);
  ctx.fillStyle = "#c9a071";
  rr(ctx, f.x, f.y, f.w, f.h, 6); ctx.fill();
  shadowOff(ctx);
  ctx.fillStyle = "#ffffff";
  rr(ctx, f.x + 10, f.y + 8, 26, 26, 4); ctx.fill();
  ctx.fillStyle = "#2f3746";
  rr(ctx, f.x + 40, f.y + 8, 24, 30, 4); ctx.fill();
  ctx.fillStyle = "#8b5e3c";
  ctx.fillRect(f.x + 44, f.y + 22, 16, 7);
  ctx.fillStyle = "#e9eef6";
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(f.x + 82 + i * 9, f.y + 18, 3.4, 0, 7); ctx.fill(); }
  ctx.restore();
}

function drawRug(ctx, f) {
  ctx.save();
  ctx.fillStyle = "rgba(215,180,140,0.55)";
  ctx.beginPath(); ctx.ellipse(f.cx, f.cy, f.rx, f.ry, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(196,152,104,0.6)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(f.cx, f.cy, f.rx - 12, f.ry - 12, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = "rgba(196,152,104,0.35)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(f.cx, f.cy, f.rx - 34, f.ry - 22, 0, 0, 7); ctx.stroke();
  ctx.restore();
}

function drawFurniture(ctx) {
  for (const f of FURNITURE) {
    switch (f.type) {
      case "rug": drawRug(ctx, f); break;
      case "plant": drawPlant(ctx, f); break;
      case "whiteboard": drawWhiteboard(ctx, f); break;
      case "screen": drawScreen(ctx, f); break;
      case "clock": drawClock(ctx, f); break;
      case "table": drawTable(ctx, f, f.chairs); break;
      case "desk": drawDesk(ctx, f); break;
      case "sofa": drawSofa(ctx, f); break;
      case "beanbag": drawBeanbag(ctx, f); break;
      case "roundtable": drawRoundTable(ctx, f); break;
      case "coffee": drawCoffeeCorner(ctx, f); break;
      case "cabinet": drawCabinet(ctx, f); break;
      case "shelf": drawShelf(ctx, f); break;
      case "printer": drawPrinter(ctx, f); break;
      case "cooler": drawCooler(ctx, f); break;
      case "counter": drawCounter(ctx, f); break;
      case "chair": drawChair(ctx, f.cx, f.cy); break;
    }
  }
}

function drawWalls(ctx) {
  ctx.save();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 8;
  ctx.lineJoin = "miter";
  ctx.shadowColor = "rgba(30,45,70,0.20)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 2;
  Object.values(ROOMS).forEach((r) => ctx.strokeRect(r.x, r.y, r.w, r.h));
  ctx.restore();

  // 벽 상단 하이라이트
  ctx.save();
  ctx.strokeStyle = "rgba(203,216,234,0.9)";
  ctx.lineWidth = 1;
  Object.values(ROOMS).forEach((r) => ctx.strokeRect(r.x + 4.5, r.y + 4.5, r.w - 9, r.h - 9));
  ctx.restore();

  // 문 개구부 (벽을 덮어 바닥과 이어 준다)
  ctx.save();
  ctx.fillStyle = "#e6ebf3";
  ctx.fillRect(260, 417, 80, 14);
  ctx.fillRect(960, 417, 80, 14);
  ctx.fillRect(600, 513, 80, 14);
  // 문턱 표시
  ctx.fillStyle = "rgba(150,170,196,0.55)";
  ctx.fillRect(262, 421, 76, 2);
  ctx.fillRect(962, 421, 76, 2);
  ctx.fillRect(602, 517, 76, 2);
  ctx.restore();
}

function drawLabels(ctx) {
  const labels = [
    { r: ROOMS.meeting, color: "#7f93c8" },
    { r: ROOMS.work, color: "#63ab8c" },
    { r: ROOMS.lounge, color: "#bf9f6c" }
  ];
  ctx.save();
  ctx.textAlign = "left";
  for (const { r, color } of labels) {
    const x = r.x + 22;
    const y = r.y + 40;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + 3, y - 4, 3.4, 0, 7);
    ctx.fill();
    ctx.fillStyle = "rgba(52,68,94,0.72)";
    ctx.font = "700 12.5px -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
    ctx.fillText(r.name, x + 13, y + 1);
    ctx.fillStyle = "rgba(120,140,170,0.75)";
    ctx.font = "600 8px -apple-system, 'Segoe UI', sans-serif";
    ctx.fillText(r.en, x + 13, y + 12);
  }
  // 복도 표시
  ctx.fillStyle = "rgba(110,132,164,0.7)";
  ctx.font = "600 10px -apple-system, 'Apple SD Gothic Neo', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("복도 · CORRIDOR", 640, 478);
  ctx.restore();
}

/** 정적 배경을 offscreen 캔버스로 한 번만 그린다. */
export function buildBackground(scale = 2) {
  const cv = document.createElement("canvas");
  cv.width = W * scale;
  cv.height = H * scale;
  const ctx = cv.getContext("2d");
  ctx.scale(scale, scale);

  // 건물 바닥
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#dfe6f1");
  g.addColorStop(1, "#d3dcea");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // 건물 외곽 그림자
  ctx.save();
  ctx.shadowColor = "rgba(20,32,50,0.25)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = "#e9eef6";
  ctx.fillRect(20, 20, W - 40, H - 40);
  ctx.restore();

  // 복도 바닥
  ctx.fillStyle = "#e4e9f2";
  ctx.fillRect(24, 424, W - 48, 96);
  ctx.strokeStyle = "rgba(160,178,202,0.35)";
  ctx.lineWidth = 1;
  for (let x = 60; x < W - 40; x += 60) {
    ctx.beginPath(); ctx.moveTo(x, 432); ctx.lineTo(x, 512); ctx.stroke();
  }

  Object.values(ROOMS).forEach((r) => floorPattern(ctx, r));
  drawWalls(ctx);
  drawFurniture(ctx);
  drawLabels(ctx);

  // 은은한 조명
  const glow = ctx.createRadialGradient(W * 0.5, 140, 80, W * 0.5, 300, 620);
  glow.addColorStop(0, "rgba(255,255,255,0.30)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  return cv;
}
