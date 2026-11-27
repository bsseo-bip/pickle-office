// 합동 비서실 — 실시간 오피스 (Firebase Realtime Database)
import { db } from "./config.js?v=20261127f";
import {
  ref, set, onValue, onDisconnect, push, remove, update, query, limitToLast
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { W, H, ROOMS, buildBackground, zoneAt, standable, findPath } from "./office.js?v=20261127f";
import { drawCharacter, drawPreview, SUIT_COLORS } from "./character.js?v=20261127f";

const $ = (sel) => document.querySelector(sel);

/* ---------------- 상태 ---------------- */
const state = {
  joined: false,
  me: null,
  others: new Map(),
  chat: [],
  chatIds: new Set(),
  tasks: new Map(),
  agenda: "",
  keys: new Set(),
  connected: false,
  lastPush: 0,
  lastZone: "",
  bg: null,
  view: { scale: 1, ox: 0, oy: 0 },
  historyLoaded: false
};

const STATUS_PRESETS = ["근무 중", "회의 중", "작업 중", "커피 타는 중", "잠깐 자리 비움"];

const uid = (() => {
  let u = sessionStorage.getItem("office_uid");
  if (!u) {
    u = "u" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    sessionStorage.setItem("office_uid", u);
  }
  return u;
})();

const DEFAULT_PROFILE = {
  name: "", role: "", status: "근무 중",
  color: SUIT_COLORS[1], hair: "short", acc: "tie", skin: Math.floor(Math.random() * 3)
};

function loadProfile() {
  try {
    const raw = localStorage.getItem("office_profile");
    if (raw) return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch (_) {}
  return { ...DEFAULT_PROFILE };
}
function saveProfile(p) {
  try { localStorage.setItem("office_profile", JSON.stringify(p)); } catch (_) {}
}

/* ---------------- 캔버스 ---------------- */
const canvas = $("#map");
const ctx = canvas.getContext("2d");

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));
  state.view = { ...state.view, dpr, w: rect.width, h: rect.height };
  updateCamera();
}

// 화면이 좁으면 내 캐릭터를 따라가는 카메라(확대)로 보여 준다.
function updateCamera() {
  const { w, h, dpr } = state.view;
  if (!w || !h) return;
  let scale, ox, oy;
  if (w < 720 && state.me && state.joined) {
    scale = Math.max(0.72, Math.min(w / 440, h / 380));
    const cx = state.me.x, cy = state.me.y;
    ox = w / 2 - cx * scale;
    oy = h / 2 - cy * scale;
  } else {
    scale = Math.min(w / W, h / H);
    ox = (w - W * scale) / 2;
    oy = (h - H * scale) / 2;
  }
  const mw = W * scale, mh = H * scale;
  ox = mw <= w ? (w - mw) / 2 : Math.min(0, Math.max(w - mw, ox));
  oy = mh <= h ? (h - mh) / 2 : Math.min(0, Math.max(h - mh, oy));
  state.view = { ...state.view, dpr, w, h, scale, ox, oy };
}
window.addEventListener("resize", resize);

function toOffice(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const { scale, ox, oy } = state.view;
  return { x: (clientX - rect.left - ox) / scale, y: (clientY - rect.top - oy) / scale };
}

/* ---------------- 이동 ---------------- */
function moveBy(m, dx, dy) {
  const r = 9;
  const nx = m.x + dx, ny = m.y + dy;
  if (standable(nx, ny, r)) { m.x = nx; m.y = ny; return; }
  if (standable(nx, m.y, r)) { m.x = nx; return; }
  if (standable(m.x, ny, r)) { m.y = ny; return; }
  // 벽에 부딪히면 목표 지점 재계산
  if (m.path && m.path.length) {
    const goal = m.path[m.path.length - 1];
    m.path = findPath(m.x, m.y, goal.x, goal.y);
  }
}

function walkTo(x, y) {
  const me = state.me;
  if (!me) return;
  const path = findPath(me.x, me.y, x, y);
  if (!path.length) return;
  me.path = path;
}

/* ---------------- 실시간 데이터 ---------------- */
const myRef = () => ref(db, `presence/${uid}`);

function presencePayload() {
  const me = state.me;
  return {
    name: me.name, role: me.role, status: me.status,
    color: me.color, hair: me.hair, acc: me.acc, skin: me.skin,
    x: Math.round(me.x), y: Math.round(me.y),
    zone: zoneAt(me.x, me.y),
    t: Date.now()
  };
}

let presenceThrottle = 0;
function pushPresence(force = false) {
  if (!state.joined) return;
  const now = performance.now();
  if (!force && now - presenceThrottle < 110) return;
  presenceThrottle = now;
  state.lastPush = Date.now();
  set(myRef(), presencePayload()).catch(() => {});
}

function setupDatabase() {
  // 연결 상태
  onValue(ref(db, ".info/connected"), (snap) => {
    state.connected = snap.val() === true;
    updateConn();
    if (state.connected && state.joined) {
      onDisconnect(myRef()).remove().catch(() => {});
      pushPresence(true);
    }
  });

  // 접속자
  onValue(ref(db, "presence"), (snap) => {
    const val = snap.val() || {};
    const now = Date.now();
    const seen = new Set();
    for (const [id, p] of Object.entries(val)) {
      if (id === uid) continue;
      if (!p || !p.name) continue;
      if (p.t && now - p.t > 210000) continue;
      seen.add(id);
      const prev = state.others.get(id);
      if (!prev) {
        state.others.set(id, {
          id, data: p,
          x: p.x ?? 640, y: p.y ?? 572,
          tx: p.x ?? 640, ty: p.y ?? 572,
          phase: Math.random() * 6, bubble: null
        });
      } else {
        prev.data = p;
        prev.tx = p.x ?? prev.tx;
        prev.ty = p.y ?? prev.ty;
      }
    }
    for (const id of [...state.others.keys()]) if (!seen.has(id)) state.others.delete(id);
    renderPeople();
    renderPeopleDatalist();
    $("#onlineCount").textContent = `${state.others.size + (state.joined ? 1 : 0)}명 접속`;
  });

  // 회의실 채팅
  onValue(query(ref(db, "meeting/chat"), limitToLast(80)), (snap) => {
    const val = snap.val() || {};
    const list = Object.entries(val).map(([id, m]) => ({ id, ...m }))
      .sort((a, b) => (a.ts || 0) - (b.ts || 0));
    const first = !state.historyLoaded;
    state.chat = list;
    renderChat();
    const now = Date.now();
    for (const m of list) {
      if (state.chatIds.has(m.id)) continue;
      state.chatIds.add(m.id);
      if (first) continue;
      if (m.ts && now - m.ts > 12000) continue;
      const target = m.uid === uid ? state.me : state.others.get(m.uid);
      if (target) {
        target.bubble = { text: `${m.text}`, until: performance.now() + 7000 };
        if (m.uid !== uid) {
          $("#tabMeetingDot").hidden = false;
        }
      }
    }
    state.historyLoaded = true;
  });

  // 공유 안건
  onValue(ref(db, "meeting/agenda"), (snap) => {
    const val = snap.val();
    const text = val?.text || "";
    state.agenda = text;
    const el = $("#agendaText");
    if (document.activeElement !== el) el.value = text;
    $("#agendaBy").textContent = val?.by ? `${val.by} 님이 마지막으로 수정` : "아직 비어 있음";
  });

  // 작업 보드
  onValue(ref(db, "work/tasks"), (snap) => {
    const val = snap.val() || {};
    state.tasks = new Map(Object.entries(val));
    renderTasks();
  });
}

/* ---------------- 렌더 ---------------- */
let lastFrame = 0;

function frame(t) {
  const dt = Math.min(0.05, (t - lastFrame) / 1000 || 0.016);
  lastFrame = t;
  step(dt, t);
  render(t);
  requestAnimationFrame(frame);
}

function step(dt, t) {
  const me = state.me;
  if (me) {
    const k = state.keys;
    let vx = 0, vy = 0;
    if (k.has("up")) vy -= 1;
    if (k.has("down")) vy += 1;
    if (k.has("left")) vx -= 1;
    if (k.has("right")) vx += 1;

    let moving = false;
    if (vx || vy) {
      me.path = null;
      const len = Math.hypot(vx, vy);
      const speed = 168;
      moveBy(me, (vx / len) * speed * dt, (vy / len) * speed * dt);
      if (vx) me.dir = vx < 0 ? "left" : "right";
      moving = true;
    } else if (me.path && me.path.length) {
      const wp = me.path[0];
      const dx = wp.x - me.x, dy = wp.y - me.y;
      const d = Math.hypot(dx, dy);
      if (d < 5) {
        me.path.shift();
        if (!me.path.length) me.path = null;
      } else {
        const step = Math.min(d, 172 * dt);
        moveBy(me, (dx / d) * step, (dy / d) * step);
        if (Math.abs(dx) > 1) me.dir = dx < 0 ? "left" : "right";
      }
      moving = true;
    }
    me.moving = moving;
    me.phase += dt * (moving ? 1 : 0.5);

    const zone = zoneAt(me.x, me.y);
    if (zone !== state.lastZone) {
      const prev = state.lastZone;
      state.lastZone = zone;
      const chip = $("#myZone");
      chip.textContent = zone;
      chip.dataset.zone = zone;
      if (prev && state.joined) toast(`${zone}에 들어왔어요`);
      pushPresence(true);
      renderPeople();
    }
    if (moving) pushPresence();
  }

  for (const o of state.others.values()) {
    const k = 0.16;
    o.x += (o.tx - o.x) * k;
    o.y += (o.ty - o.y) * k;
    const dist = Math.hypot(o.tx - o.x, o.ty - o.y);
    o.moving = dist > 1.2;
    o.phase = (o.phase || 0) + dt * (o.moving ? 1 : 0.4);
  }

  // 접속 하트비트는 아래 setInterval이 담당한다 (백그라운드 탭에서도 유지)
}

function render(t) {
  updateCamera();
  const { scale, ox, oy, dpr } = state.view;
  if (!scale) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  if (!state.bg) state.bg = buildBackground(2);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(state.bg, 0, 0, W, H);

  const list = [];
  if (state.me && state.joined) list.push({ kind: "me", y: state.me.y, m: state.me });
  for (const o of state.others.values()) list.push({ kind: "other", y: o.y, m: o });
  list.sort((a, b) => a.y - b.y);

  for (const item of list) {
    if (item.kind === "me") {
      const me = state.me;
      drawCharacter(ctx, {
        x: me.x, y: me.y, appear: me, name: me.name, role: me.role, status: me.status,
        bubble: me.bubble && me.bubble.until > t ? me.bubble : null,
        dir: me.dir, phase: me.phase, moving: me.moving, isMe: true, t
      });
    } else {
      const o = item.m, d = o.data;
      drawCharacter(ctx, {
        x: o.x, y: o.y,
        appear: { color: d.color, hair: d.hair, acc: d.acc, skin: d.skin },
        name: d.name, role: d.role, status: d.status,
        bubble: o.bubble && o.bubble.until > t ? o.bubble : null,
        dir: o.tx >= o.x ? "right" : "left",
        phase: o.phase, moving: o.moving, isMe: false, t
      });
    }
  }
  ctx.restore();
}

/* ---------------- 접속자 목록 ---------------- */
function renderPeople() {
  const ul = $("#peopleList");
  const rows = [];
  if (state.me && state.joined) {
    rows.push({
      name: state.me.name, role: state.me.role, status: state.me.status,
      color: state.me.color, zone: zoneAt(state.me.x, state.me.y), me: true
    });
  }
  for (const o of state.others.values()) {
    rows.push({
      name: o.data.name, role: o.data.role, status: o.data.status,
      color: o.data.color, zone: zoneAt(o.x, o.y), me: false
    });
  }
  rows.sort((a, b) => (a.me === b.me ? a.name.localeCompare(b.name, "ko") : a.me ? -1 : 1));

  ul.innerHTML = rows.length ? rows.map((r) => `
    <li class="person ${r.me ? "is-me" : ""}">
      <span class="swatch" style="background:${r.color || "#31405c"}"></span>
      <span class="who">
        <strong>${esc(r.name)}${r.me ? " (나)" : ""}</strong>
        <small>${esc(r.role || "소속 미입력")}${r.status ? " · " + esc(r.status) : ""}</small>
      </span>
      <span class="zone-tag" data-zone="${esc(r.zone)}">${esc(r.zone)}</span>
    </li>`).join("") : `<li class="people-empty">아직 아무도 없어요. 링크를 공유해 보세요.</li>`;

  $("#tabPeopleCount").textContent = rows.length;
  $("#onlineCount").textContent = `${rows.length}명 접속`;
}

function renderPeopleDatalist() {
  const names = [];
  if (state.me && state.joined) names.push(state.me.name);
  for (const o of state.others.values()) names.push(o.data.name);
  $("#peopleNames").innerHTML = [...new Set(names)].map((n) => `<option value="${esc(n)}">`).join("");
}

/* ---------------- 채팅 ---------------- */
function renderChat() {
  const log = $("#chatLog");
  const nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
  if (!state.chat.length) {
    log.innerHTML = `<div class="chat-empty">첫 마디를 남겨 보세요. 말풍선으로도 잠깐 보여요.</div>`;
    return;
  }
  log.innerHTML = state.chat.map((m) => `
    <div class="msg ${m.uid === uid ? "me" : ""}">
      <div class="meta"><b>${esc(m.name || "익명")}</b><span>${timeOf(m.ts)}</span></div>
      <div class="txt">${esc(m.text)}</div>
    </div>`).join("");
  if (nearBottom) log.scrollTop = log.scrollHeight;
}

function timeOf(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return d.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
}

$("#chatForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("#chatInput");
  const text = input.value.trim();
  if (!text || !state.joined) return;
  input.value = "";
  const msg = push(ref(db, "meeting/chat"));
  set(msg, {
    uid, name: state.me.name, role: state.me.role,
    text: text.slice(0, 200), ts: Date.now()
  }).catch(() => {});
  state.me.bubble = { text, until: performance.now() + 7000 };
});

/* ---------------- 공유 안건 ---------------- */
let agendaTimer = null;
$("#agendaText").addEventListener("input", (e) => {
  const text = e.target.value;
  $("#agendaSaved").textContent = "저장 중…";
  clearTimeout(agendaTimer);
  agendaTimer = setTimeout(() => {
    set(ref(db, "meeting/agenda"), {
      text, by: state.me?.name || "", ts: Date.now()
    }).then(() => {
      $("#agendaSaved").textContent = "저장됨";
      setTimeout(() => { $("#agendaSaved").textContent = ""; }, 1600);
    }).catch(() => { $("#agendaSaved").textContent = "저장 실패"; });
  }, 700);
});

/* ---------------- 작업 보드 ---------------- */
const STATUS_ORDER = { "대기": 0, "진행중": 1, "완료": 2 };
const NEXT_STATUS = { "대기": "진행중", "진행중": "완료", "완료": "대기" };

function renderTasks() {
  const wrap = $("#taskList");
  const list = [...state.tasks.entries()]
    .map(([id, t]) => ({ id, ...t }))
    .sort((a, b) => {
      const s = (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9);
      return s !== 0 ? s : (a.ts || 0) - (b.ts || 0);
    });

  $("#tabWorkCount").textContent = list.filter((t) => t.status !== "완료").length;

  if (!list.length) {
    wrap.innerHTML = `<div class="tasks-empty">할 일이 없어요. 위에서 첫 업무를 추가해 보세요.</div>`;
    return;
  }
  wrap.innerHTML = list.map((t) => `
    <div class="task ${t.status === "완료" ? "is-done" : ""}" data-id="${t.id}">
      <div class="task-top">
        <span class="task-title">${esc(t.title)}</span>
        <button class="icon-btn" data-act="del" aria-label="삭제">✕</button>
      </div>
      <div class="task-bottom">
        <button class="status-btn" data-act="status" data-status="${esc(t.status)}">${esc(t.status)}</button>
        <span class="assignee">담당 <b>${esc(t.assignee || "미정")}</b></span>
        <span class="assignee" style="margin-left:auto">${esc(t.by || "")}</span>
      </div>
    </div>`).join("");
}

$("#taskList").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  const card = e.target.closest(".task");
  if (!btn || !card) return;
  const id = card.dataset.id;
  const cur = state.tasks.get(id);
  if (!cur) return;
  if (btn.dataset.act === "del") {
    remove(ref(db, `work/tasks/${id}`)).catch(() => {});
  } else if (btn.dataset.act === "status") {
    update(ref(db, `work/tasks/${id}`), { status: NEXT_STATUS[cur.status] || "대기" }).catch(() => {});
  }
});

$("#taskForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const title = $("#taskTitle").value.trim();
  if (!title) return;
  const assignee = $("#taskAssignee").value.trim();
  const id = push(ref(db, "work/tasks")).key;
  set(ref(db, `work/tasks/${id}`), {
    title: title.slice(0, 120), assignee: assignee.slice(0, 24),
    status: "대기", by: state.me?.name || "", ts: Date.now()
  }).catch(() => {});
  $("#taskTitle").value = "";
  $("#taskAssignee").value = "";
  $("#taskTitle").focus();
});

/* ---------------- 탭 ---------------- */
document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("is-active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("is-active"));
    tab.classList.add("is-active");
    $(`#panel-${tab.dataset.tab}`).classList.add("is-active");
    if (tab.dataset.tab === "meeting") $("#tabMeetingDot").hidden = true;
  });
});

/* ---------------- 연결 상태 / 토스트 ---------------- */
function updateConn() {
  const el = $("#conn");
  if (state.connected) {
    el.className = "conn conn--ok";
    el.innerHTML = "<i></i><em>실시간 연결</em>";
  } else {
    el.className = "conn conn--bad";
    el.innerHTML = "<i></i><em>오프라인</em>";
  }
}

let toastTimer = null;
function toast(text) {
  const el = $("#toast");
  el.textContent = text;
  el.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-on"), 2200);
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

/* ---------------- 입력 ---------------- */
const KEYMAP = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  w: "up", a: "left", s: "down", d: "right",
  W: "up", A: "left", S: "down", D: "right"
};

window.addEventListener("keydown", (e) => {
  if (e.target.matches("input, textarea, select")) return;
  const dir = KEYMAP[e.key];
  if (!dir) return;
  e.preventDefault();
  state.keys.add(dir);
});
window.addEventListener("keyup", (e) => {
  const dir = KEYMAP[e.key];
  if (dir) state.keys.delete(dir);
});
window.addEventListener("blur", () => state.keys.clear());

canvas.addEventListener("pointerdown", (e) => {
  if (!state.joined) return;
  const p = toOffice(e.clientX, e.clientY);
  walkTo(p.x, p.y);
});

// 모바일 방향 버튼
document.querySelectorAll("#dpad button").forEach((btn) => {
  const dir = btn.dataset.dir;
  const VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const on = (e) => {
    e.preventDefault();
    state.keys.add(dir);
    // 가볍게 탭해도 한 걸음 움직이도록
    if (state.me && VEC[dir]) {
      const [dx, dy] = VEC[dir];
      moveBy(state.me, dx * 20, dy * 20);
      state.me.dir = dx < 0 ? "left" : state.me.dir;
      pushPresence(true);
    }
  };
  const off = (e) => { e.preventDefault(); state.keys.delete(dir); };
  btn.addEventListener("pointerdown", on);
  btn.addEventListener("pointerup", off);
  btn.addEventListener("pointercancel", off);
  btn.addEventListener("pointerleave", off);
});

/* ---------------- 입장 모달 ---------------- */
const modal = $("#joinModal");
const swatches = $("#swatches");
let draft = loadProfile();

SUIT_COLORS.forEach((color, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "swatch-btn" + (draft.color === color ? " is-on" : "");
  b.style.background = color;
  b.dataset.color = color;
  b.setAttribute("aria-label", `정장 색 ${i + 1}`);
  b.addEventListener("click", () => {
    draft.color = color;
    swatches.querySelectorAll(".swatch-btn").forEach((x) => x.classList.remove("is-on"));
    b.classList.add("is-on");
    preview();
  });
  swatches.appendChild(b);
});

function preview() {
  $("#fName").value = draft.name;
  $("#fRole").value = draft.role;
  $("#fStatus").value = draft.status;
  $("#fHair").value = draft.hair;
  $("#fAcc").value = draft.acc;
  $("#previewName").textContent = draft.name || "이름";
  drawPreview($("#previewCanvas"), draft, draft.name || "이름");
}

function openModal(firstTime) {
  $("#joinTitle").textContent = firstTime ? "합동 비서실 입장" : "내 캐릭터 바꾸기";
  $("#joinSub").textContent = firstTime
    ? "닉네임과 캐릭터를 정하고 들어오세요. 링크만 공유하면 다른 피클도 바로 합류할 수 있어요."
    : "이름·소속·캐릭터를 바꾸면 사무실에 바로 반영됩니다.";
  $("#joinBtn").textContent = firstTime ? "입장하기" : "저장하기";
  draft = state.joined ? { ...state.me } : loadProfile();
  swatches.querySelectorAll(".swatch-btn").forEach((x) => {
    x.classList.toggle("is-on", x.dataset.color === draft.color);
  });
  $("#closeModal").hidden = !state.joined;
  preview();
  modal.hidden = false;
  setTimeout(() => $("#fName").focus(), 60);
}

["fName", "fRole", "fStatus"].forEach((id) => {
  $(`#${id}`).addEventListener("input", (e) => {
    draft[/fName/.test(id) ? "name" : /fRole/.test(id) ? "role" : "status"] = e.target.value;
    drawPreview($("#previewCanvas"), draft, draft.name || "이름");
    $("#previewName").textContent = draft.name || "이름";
  });
});
$("#fHair").addEventListener("change", (e) => { draft.hair = e.target.value; preview(); drawPreviewOnly(); });
$("#fAcc").addEventListener("change", (e) => { draft.acc = e.target.value; preview(); drawPreviewOnly(); });
function drawPreviewOnly() { drawPreview($("#previewCanvas"), draft, draft.name || "이름"); }

$("#joinBtn").addEventListener("click", () => {
  const name = $("#fName").value.trim();
  if (!name) {
    $("#joinError").textContent = "닉네임을 입력해 주세요.";
    $("#fName").focus();
    return;
  }
  $("#joinError").textContent = "";
  draft = {
    ...draft,
    name: name.slice(0, 16),
    role: $("#fRole").value.trim().slice(0, 24),
    status: $("#fStatus").value.trim().slice(0, 40) || "근무 중",
    hair: $("#fHair").value,
    acc: $("#fAcc").value
  };
  saveProfile(draft);
  modal.hidden = true;

  if (!state.joined) enterOffice(draft);
  else {
    Object.assign(state.me, draft);
    pushPresence(true);
    renderPeople();
    toast("캐릭터를 저장했어요");
  }
});

$("#meBtn").addEventListener("click", () => openModal(!state.joined));

$("#closeModal").addEventListener("click", () => { modal.hidden = true; });

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modal.hidden && state.joined) modal.hidden = true;
});

$("#shareBtn").addEventListener("click", async () => {
  const url = location.href.split("#")[0];
  try {
    await navigator.clipboard.writeText(url);
    toast("링크를 복사했어요. 피클들에게 붙여 주세요.");
  } catch (_) {
    window.prompt("이 링크를 복사해 주세요", url);
  }
});

$("#statusBtn").addEventListener("click", () => {
  if (!state.joined) return;
  const i = STATUS_PRESETS.indexOf(state.me.status);
  const next = STATUS_PRESETS[(i + 1) % STATUS_PRESETS.length];
  state.me.status = next;
  pushPresence(true);
  renderPeople();
  toast(`상태: ${next}`);
});

/* ---------------- 입장 ---------------- */
function enterOffice(profile) {
  const start = { x: 640, y: 572 };
  state.me = {
    ...profile,
    x: start.x, y: start.y, dir: "right", phase: 0, moving: false, path: null, bubble: null
  };
  state.joined = true;
  state.lastZone = zoneAt(state.me.x, state.me.y);
  const chip = $("#myZone");
  chip.textContent = state.lastZone;
  chip.dataset.zone = state.lastZone;

  onDisconnect(myRef()).remove().catch(() => {});
  pushPresence(true);
  renderPeople();
  renderPeopleDatalist();
  toast(`${profile.name} 님, 합동 비서실에 오셨어요`);
  window.__officeReady = true;
}

window.addEventListener("pagehide", () => {
  if (state.joined) remove(myRef()).catch(() => {});
});

// 백그라운드 탭에서도 접속 상태를 유지한다.
setInterval(() => {
  if (state.joined && state.connected) pushPresence(true);
}, 15000);

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && state.joined) pushPresence(true);
});

/* ---------------- 시작 ---------------- */
resize();
setupDatabase();
requestAnimationFrame(frame);
updateConn();

window.__officeReady = true;

const saved = loadProfile();
if (saved.name) {
  openModal(true);
  // 마지막에 쓰던 이름을 채워 두고 바로 입장할 수 있게
  draft = saved;
  preview();
} else {
  openModal(true);
}
