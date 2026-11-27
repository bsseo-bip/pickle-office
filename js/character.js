// 회사원 캐릭터 렌더링 (정장 · 넥타이 · 사원증 · 서류가방 · 커피컵)
const SKINS = ["#f7d0ab", "#eec096", "#dda87c"];
const HAIR_COLORS = ["#2b2622", "#3b2f28", "#1f1b19", "#4a3a2e", "#54443a"];

export const SUIT_COLORS = [
  "#31405c", "#3f5c78", "#2c6e63", "#5a4a72", "#7a4a52", "#4a5570", "#2f7d8c", "#6b5b3e"
];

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

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

function hairColorFor(name = "") {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % HAIR_COLORS.length;
  return HAIR_COLORS[h];
}

function drawHair(ctx, style, color) {
  ctx.save();
  ctx.fillStyle = color;
  if (style === "bald") {
    ctx.beginPath();
    ctx.arc(-9.5, -48, 3, 0, 7);
    ctx.arc(9.5, -48, 3, 0, 7);
    ctx.fill();
  } else if (style === "long") {
    ctx.beginPath();
    ctx.moveTo(-11, -50);
    ctx.quadraticCurveTo(-13, -60, 0, -60);
    ctx.quadraticCurveTo(13, -60, 11, -50);
    ctx.lineTo(11, -34);
    ctx.quadraticCurveTo(8, -38, 8, -48);
    ctx.quadraticCurveTo(0, -52, -8, -48);
    ctx.quadraticCurveTo(-8, -38, -11, -34);
    ctx.closePath();
    ctx.fill();
  } else if (style === "bun") {
    ctx.beginPath();
    ctx.arc(0, -62, 5.5, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-11, -50);
    ctx.quadraticCurveTo(-12, -61, 0, -61);
    ctx.quadraticCurveTo(12, -61, 11, -50);
    ctx.quadraticCurveTo(4, -54, -11, -50);
    ctx.closePath();
    ctx.fill();
  } else if (style === "side") {
    ctx.beginPath();
    ctx.moveTo(-11, -49);
    ctx.quadraticCurveTo(-12, -61, 1, -60.5);
    ctx.quadraticCurveTo(12, -60, 11, -51);
    ctx.quadraticCurveTo(6, -56, -1, -55);
    ctx.quadraticCurveTo(-8, -55, -11, -49);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-11, -49);
    ctx.quadraticCurveTo(-12, -61, 0, -61);
    ctx.quadraticCurveTo(12, -61, 11, -49);
    ctx.quadraticCurveTo(7, -55, 2, -53.5);
    ctx.quadraticCurveTo(-4, -52, -11, -49);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function wrapText(ctx, text, maxChars) {
  const lines = [];
  let line = "";
  for (const ch of text) {
    if (ch === "\n") { lines.push(line); line = ""; continue; }
    line += ch;
    if (line.length >= maxChars) { lines.push(line); line = ""; }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

/**
 * 캐릭터 한 명 그리기.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} p { x, y, appear:{color,hair,acc,skin,name}, name, role, status, bubble, dir, phase, moving, isMe, t }
 */
export function drawCharacter(ctx, p) {
  const { x, y } = p;
  const appear = p.appear || {};
  const color = appear.color || SUIT_COLORS[0];
  const hair = appear.hair || "short";
  const acc = appear.acc || "tie";
  const skin = SKINS[(appear.skin ?? 0) % SKINS.length];
  const hc = hairColorFor(p.name || "");

  const phase = p.phase || 0;
  const moving = !!p.moving;
  const bob = moving ? Math.sin(phase * 9) * 1.5 : Math.sin(phase * 1.6) * 0.5;
  const swing = moving ? Math.sin(phase * 9) : 0;
  const face = p.dir === "left" ? -1 : 1;

  ctx.save();
  ctx.translate(x, y + bob * 0.3);

  // 바닥 그림자
  ctx.fillStyle = "rgba(28,42,64,0.18)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 15, 5.5, 0, 0, 7);
  ctx.fill();

  // 내 캐릭터 표시 링
  if (p.isMe) {
    ctx.strokeStyle = "rgba(98,210,162,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 19, 7.5, 0, 0, 7);
    ctx.stroke();
  }

  ctx.translate(0, bob);
  ctx.scale(face, 1);

  // 다리
  ctx.fillStyle = "#2b3a52";
  const legA = swing * 2.2, legB = -swing * 2.2;
  rr(ctx, -7.5 + legA * 0.5, -19, 6, 16, 3); ctx.fill();
  rr(ctx, 1.5 + legB * 0.5, -19, 6, 16, 3); ctx.fill();
  // 구두
  ctx.fillStyle = "#16202e";
  rr(ctx, -8.5 + legA * 0.5, -5, 8, 5, 2.5); ctx.fill();
  rr(ctx, 0.5 + legB * 0.5, -5, 8, 5, 2.5); ctx.fill();

  // 팔 (뒤쪽)
  ctx.fillStyle = shade(color, -18);
  ctx.save();
  ctx.translate(-11, -35);
  ctx.rotate(-0.12 + swing * 0.18);
  rr(ctx, -4, 0, 5.5, 17, 2.7); ctx.fill();
  ctx.restore();

  // 몸통 (정장)
  ctx.fillStyle = color;
  rr(ctx, -12, -40, 24, 24, 6.5); ctx.fill();
  // 라펠
  ctx.fillStyle = shade(color, -22);
  ctx.beginPath();
  ctx.moveTo(-9, -40); ctx.lineTo(-2, -31); ctx.lineTo(-6, -26); ctx.lineTo(-11, -36); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(9, -40); ctx.lineTo(2, -31); ctx.lineTo(6, -26); ctx.lineTo(11, -36); ctx.closePath(); ctx.fill();
  // 셔츠
  ctx.fillStyle = "#fbfdff";
  ctx.beginPath();
  ctx.moveTo(-4.5, -40.5); ctx.lineTo(4.5, -40.5); ctx.lineTo(0, -30); ctx.closePath(); ctx.fill();
  // 벨트
  ctx.fillStyle = "#1d2736";
  ctx.fillRect(-11, -19, 22, 2.4);

  // 액세서리: 넥타이
  if (acc === "tie") {
    ctx.fillStyle = "#d9534f";
    ctx.beginPath();
    ctx.moveTo(-2.2, -39); ctx.lineTo(2.2, -39); ctx.lineTo(1.4, -34.5); ctx.lineTo(-1.4, -34.5);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-1.8, -34); ctx.lineTo(1.8, -34); ctx.lineTo(0, -27.5);
    ctx.closePath(); ctx.fill();
  }

  // 팔 (앞쪽)
  ctx.fillStyle = color;
  ctx.save();
  ctx.translate(11, -35);
  ctx.rotate(0.12 - swing * 0.18);
  rr(ctx, -1.5, 0, 5.5, 17, 2.7); ctx.fill();
  // 손
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(1.2, 17.5, 2.8, 0, 7); ctx.fill();
  ctx.restore();

  // 사원증 / 가방 / 커피
  if (acc === "badge") {
    ctx.strokeStyle = "#d9534f"; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-5, -40); ctx.lineTo(4, -34); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    rr(ctx, 1.5, -35, 8, 10, 1.6); ctx.fill();
    ctx.fillStyle = color;
    ctx.fillRect(2.6, -33.6, 5.8, 3.2);
    ctx.fillStyle = "#c8d2e0";
    ctx.fillRect(2.6, -29, 5.8, 1);
    ctx.fillRect(2.6, -27, 4, 1);
  } else if (acc === "bag") {
    ctx.fillStyle = "#7c4f2f";
    rr(ctx, 12, -24, 12, 10, 2.4); ctx.fill();
    ctx.strokeStyle = "#5d3a22"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(18, -24, 3.6, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = "#d9b46a";
    ctx.fillRect(16.6, -20.5, 2.6, 2);
  } else if (acc === "coffee") {
    ctx.fillStyle = "#f6f9fc";
    rr(ctx, 12, -26, 8, 10, 2); ctx.fill();
    ctx.fillStyle = "#a9714a";
    ctx.fillRect(12, -26, 8, 3);
    ctx.strokeStyle = "#e2e9f2"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(20.5, -21, 3, -1.2, 1.2); ctx.stroke();
  }

  // 목
  ctx.fillStyle = shade(skin, -8);
  ctx.fillRect(-3.4, -43, 6.8, 5);
  // 머리
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(0, -49.5, 10.6, 0, 7); ctx.fill();
  // 귀
  ctx.beginPath(); ctx.arc(-10.3, -49, 2.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(10.3, -49, 2.4, 0, 7); ctx.fill();

  drawHair(ctx, hair, hc);

  // 눈 (가끔 깜빡임)
  const blink = (Math.sin(phase * 2.2) > 0.985) ? 0.25 : 1;
  ctx.fillStyle = "#243244";
  ctx.beginPath(); ctx.ellipse(-3.6, -49.8, 1.35, 1.55 * blink, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(3.6, -49.8, 1.35, 1.55 * blink, 0, 0, 7); ctx.fill();
  // 볼 / 입
  ctx.fillStyle = "rgba(233,140,130,0.35)";
  ctx.beginPath(); ctx.arc(-6.4, -46.6, 1.9, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(6.4, -46.6, 1.9, 0, 7); ctx.fill();
  ctx.strokeStyle = "#b57b62"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0.4, -46, 1.9, 0.25, Math.PI - 0.25); ctx.stroke();

  ctx.restore();

  // ---------- 이름표 ----------
  const name = p.name || "이름";
  const role = p.role || "";
  const status = p.status || "";
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const fName = "700 12.5px -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
  const fRole = "500 9.5px -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
  const fStatus = "400 9.5px -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

  ctx.font = fName; const nw = ctx.measureText(name).width;
  ctx.font = fRole; const rw = role ? ctx.measureText(role).width : 0;
  ctx.font = fStatus; const sw = status ? Math.min(ctx.measureText(status).width, 138) : 0;
  const bw = Math.max(nw + 14, rw, sw, 34) + 16;
  const lines = (role ? 1 : 0) + (status ? 1 : 0);
  const bh = 19 + lines * 11.5;

  const plateBottom = y - 66 - (lines * 11.5) * 0.35 + (moving ? bob * 0.5 : 0);
  const plateTop = plateBottom - bh;
  const bx = Math.max(8, Math.min(1272 - bw, x - bw / 2));

  // ---------- 말풍선 (이름표 위) ----------
  const bubble = p.bubble;
  if (bubble && bubble.text) {
    ctx.font = "500 10.5px -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
    const bLines = wrapText(ctx, bubble.text, 14);
    const bwid = Math.min(156, Math.max(...bLines.map((l) => ctx.measureText(l).width)) + 22);
    const bhei = 9 + bLines.length * 13;
    const alpha = Math.max(0, Math.min(1, (bubble.until - p.t) / 500));
    ctx.globalAlpha = alpha;
    const bbx = Math.max(10, Math.min(1270 - bwid, x - bwid / 2));
    const bby = plateTop - bhei - 9;
    ctx.fillStyle = "rgba(255,255,255,0.97)";
    ctx.strokeStyle = "rgba(120,140,170,0.45)";
    ctx.lineWidth = 1;
    rr(ctx, bbx, bby, bwid, bhei, 8); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 5, bby + bhei - 0.5);
    ctx.lineTo(x + 1.5, bby + bhei + 6);
    ctx.lineTo(x + 7, bby + bhei - 0.5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#25313f";
    bLines.forEach((l, i) => ctx.fillText(l, bbx + bwid / 2, bby + 10.5 + i * 13));
    ctx.globalAlpha = 1;
  }

  // ---------- 이름표 ----------
  ctx.fillStyle = p.isMe ? "rgba(233,255,245,0.97)" : "rgba(255,255,255,0.94)";
  ctx.strokeStyle = p.isMe ? "rgba(47,143,107,0.9)" : "rgba(140,158,182,0.6)";
  ctx.lineWidth = p.isMe ? 1.5 : 1;
  rr(ctx, bx, plateTop, bw, bh, 7); ctx.fill(); ctx.stroke();

  ctx.fillStyle = p.isMe ? "rgba(233,255,245,0.97)" : "rgba(255,255,255,0.94)";
  ctx.beginPath();
  ctx.moveTo(x - 4.5, plateBottom - 1);
  ctx.lineTo(x, plateBottom + 5);
  ctx.lineTo(x + 4.5, plateBottom - 1);
  ctx.closePath(); ctx.fill();

  // 정장 색 점
  ctx.fillStyle = color;
  rr(ctx, bx + 6, plateTop + 8, 4, 8, 2); ctx.fill();

  ctx.fillStyle = "#1b2433";
  ctx.font = fName;
  ctx.fillText(name, bx + bw / 2 + 4, plateTop + 10.5);

  let ty = plateTop + 22.5;
  if (role) {
    ctx.fillStyle = "#63718a";
    ctx.font = fRole;
    ctx.fillText(role.length > 22 ? role.slice(0, 21) + "…" : role, bx + bw / 2 + 4, ty);
    ty += 11;
  }
  if (status) {
    ctx.fillStyle = "#2f8f6b";
    ctx.font = fStatus;
    ctx.fillText(status.length > 26 ? status.slice(0, 25) + "…" : status, bx + bw / 2 + 4, ty);
  }

  ctx.restore();
}

/** 입장 모달 미리보기용 */
export function drawPreview(canvas, appear, name) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = 220, h = 200;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  drawCharacter(ctx, {
    x: w / 2,
    y: h - 42,
    appear: { ...appear },
    name: name || "이름",
    role: "",
    status: "",
    dir: "right",
    phase: 0.4,
    moving: false,
    isMe: false,
    t: performance.now()
  });
}
