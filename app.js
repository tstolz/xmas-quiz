import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getDatabase, ref, set, get, update, onValue, remove } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { QUESTIONS, QUESTIONS_TEST, getQuestionCanvas } from "./questions.js";

const firebaseConfig = {
  apiKey: "AIzaSyAFkunjhn08SS5vv33UEDAEsHUJsxQHBzE",
  authDomain: "xmas-quiz-d8e0c.firebaseapp.com",
  databaseURL: "https://xmas-quiz-d8e0c-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "xmas-quiz-d8e0c",
  storageBucket: "xmas-quiz-d8e0c.firebasestorage.app",
  messagingSenderId: "986677296761",
  appId: "1:986677296761:web:2c8f9955bd223b97b85ea8"
};

const ROOT = "opticsQuiz";
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const stateRef = ref(db, `${ROOT}/state`);
const playersRef = ref(db, `${ROOT}/players`);

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (t) =>
  String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const TOTAL_QUESTIONS = QUESTIONS.length;

const activeQuestions = () => (gameState.dataset === "test" ? QUESTIONS_TEST : QUESTIONS);
const DRAW_SIZE = 300;
const APERTURE_RATIO = 0.42;

let gameState = { phase: "LOBBY", questionIndex: 0 };
let playersData = {};
let player = null;
let mode = "player";
let tool = { color: "#000000", size: 18 };
let lastDrawnQuestion = -1;
let editing = false;
let isDrawing = false;
let lastX = 0;
let lastY = 0;

const drawCanvas = $("#draw-canvas");
const guideCanvas = $("#guide-canvas");
const drawCtx = drawCanvas.getContext("2d");

const readyHooked = new WeakSet();

function stampCanvas(dst, src) {
  dst.width = src.width;
  dst.height = src.height;
  dst.getContext("2d").drawImage(src, 0, 0);
  if (src.ready && !src.loaded && !readyHooked.has(src)) {
    readyHooked.add(src);
    src.ready.then(() => renderAll());
  }
}

function showScreen(id) {
  $$("#player-app .screen").forEach((s) => s.classList.toggle("hidden", s.id !== id));
}

function showHostScreen(id) {
  $$("#host-main .host-screen").forEach((s) => s.classList.toggle("hidden", s.id !== id));
}

function getSubmission(pid, qi) {
  const p = playersData[pid];
  return p && p.submissions ? p.submissions[qi] : null;
}

function playerStats(p) {
  const subs = p.submissions || {};
  const entries = Object.keys(subs)
    .map((k) => ({ q: Number(k), score: subs[k].score, image: subs[k].image }))
    .filter((s) => typeof s.score === "number");
  let total = 0;
  for (let i = 0; i < TOTAL_QUESTIONS; i++) {
    if (subs[i] && typeof subs[i].score === "number") total += subs[i].score;
  }
  let best = null;
  let worst = null;
  entries.forEach((s) => {
    if (!best || s.score > best.score) best = s;
    if (!worst || s.score < worst.score) worst = s;
  });
  return {
    avg: entries.length ? total / TOTAL_QUESTIONS : 0,
    best,
    worst,
    count: entries.length,
    bestScore: best ? best.score : -1
  };
}

function rankedPlayers() {
  return Object.entries(playersData)
    .map(([id, p]) => ({ id, nickname: p.nickname, stats: playerStats(p) }))
    .sort((a, b) => b.stats.avg - a.stats.avg || b.stats.bestScore - a.stats.bestScore);
}

function compositeForScoring(srcCanvas, size, scale = 1, dx = 0, dy = 0) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const r = APERTURE_RATIO * size;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, size, size);
  if (scale !== 1 || dx !== 0 || dy !== 0) {
    ctx.save();
    ctx.translate(size / 2 + dx, size / 2 + dy);
    ctx.scale(scale, scale);
    ctx.translate(-size / 2, -size / 2);
    ctx.drawImage(srcCanvas, 0, 0, size, size);
    ctx.restore();
  } else {
    ctx.drawImage(srcCanvas, 0, 0, size, size);
  }
  ctx.globalCompositeOperation = "destination-in";
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
  ctx.fillStyle = "#000";
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  return c;
}

function blurCopy(src, size) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  try {
    ctx.filter = "blur(2.5px)";
  } catch (e) {}
  ctx.drawImage(src, 0, 0, size, size);
  ctx.filter = "none";
  return c;
}

function sampleLuminance(canvas) {
  const w = canvas.width;
  const h = canvas.height;
  const data = canvas.getContext("2d").getImageData(0, 0, w, h).data;
  const r = APERTURE_RATIO * w;
  const out = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - w / 2;
      const dy = y + 0.5 - h / 2;
      if (dx * dx + dy * dy > r * r) continue;
      const i = (y * w + x) * 4;
      const alpha = data[i + 3] / 255;
      const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      out.push(lum * alpha);
    }
  }
  return out;
}

function similarityFromVectors(a, b) {
  const n = Math.min(a.length, b.length);
  if (!n) return 0;
  let diff = 0;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < n; i++) {
    diff += Math.abs(a[i] - b[i]);
    ma += a[i];
    mb += b[i];
  }
  ma /= n;
  mb /= n;
  let cov = 0;
  let va = 0;
  let vb = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - ma;
    const db = b[i] - mb;
    cov += da * db;
    va += da * da;
    vb += db * db;
  }
  const mae = Math.pow(Math.max(0, 1 - diff / (n * 255)), 2.0);
  const ncc = Math.pow(Math.max(0, cov / Math.sqrt(va * vb || 1)), 1.5);
  return Math.max(0, Math.min(100, Math.round(50 * mae + 50 * ncc)));
}

function calculatePupilSimilarity(playerCanvas, solutionCanvas) {
  const b = sampleLuminance(blurCopy(solutionCanvas, 64));
  return bestAlignmentScore(playerCanvas, b);
}

const ALIGN_SCALES = [0.85, 1.0, 1.15];
const ALIGN_OFFSETS = [-4, -2, 0, 2, 4];

function bestAlignmentScore(playerCanvas, solutionVec) {
  let best = 0;
  for (const s of ALIGN_SCALES) {
    for (const dx of ALIGN_OFFSETS) {
      for (const dy of ALIGN_OFFSETS) {
        const comp = compositeForScoring(playerCanvas, 64, s, dx, dy);
        const a = sampleLuminance(blurCopy(comp, 64));
        const sc = similarityFromVectors(a, solutionVec);
        if (sc > best) best = sc;
      }
    }
  }
  return best;
}

function encodeImage(canvas) {
  let url = "";
  try {
    url = canvas.toDataURL("image/webp", 0.5);
  } catch (e) {}
  if (!url.startsWith("data:image/webp")) url = canvas.toDataURL("image/png");
  return url;
}

function drawGuide() {
  const ctx = guideCanvas.getContext("2d");
  ctx.clearRect(0, 0, DRAW_SIZE, DRAW_SIZE);
  ctx.fillStyle = "#0b1224";
  ctx.fillRect(0, 0, DRAW_SIZE, DRAW_SIZE);
  const c = DRAW_SIZE / 2;
  const r = APERTURE_RATIO * DRAW_SIZE;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.15)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(c - 8, c);
  ctx.lineTo(c + 8, c);
  ctx.moveTo(c, c - 8);
  ctx.lineTo(c, c + 8);
  ctx.stroke();
}

function clearDrawing() {
  drawCtx.clearRect(0, 0, DRAW_SIZE, DRAW_SIZE);
  drawCtx.beginPath();
  drawCtx.arc(DRAW_SIZE / 2, DRAW_SIZE / 2, APERTURE_RATIO * DRAW_SIZE, 0, Math.PI * 2);
  drawCtx.fillStyle = "#ffffff";
  drawCtx.fill();
}

function invertDrawing() {
  const img = drawCtx.getImageData(0, 0, DRAW_SIZE, DRAW_SIZE);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] > 0) {
      d[i] = 255 - d[i];
      d[i + 1] = 255 - d[i + 1];
      d[i + 2] = 255 - d[i + 2];
    }
  }
  drawCtx.putImageData(img, 0, 0);
}

function canvasPos(e) {
  const rect = drawCanvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) * DRAW_SIZE) / rect.width,
    y: ((e.clientY - rect.top) * DRAW_SIZE) / rect.height
  };
}

function canDraw() {
  return mode === "player" && gameState.phase === "Q_ACTIVE" && player;
}

function startStroke(e) {
  if (!canDraw()) return;
  if (e.cancelable) e.preventDefault();
  isDrawing = true;
  const p = canvasPos(e);
  lastX = p.x;
  lastY = p.y;
  strokeTo(p.x, p.y, p.x + 0.01, p.y + 0.01);
  if (drawCanvas.setPointerCapture && e.pointerId !== undefined) {
    try {
      drawCanvas.setPointerCapture(e.pointerId);
    } catch (err) {}
  }
}

function moveStroke(e) {
  if (!isDrawing || !canDraw()) return;
  if (e.cancelable) e.preventDefault();
  const p = canvasPos(e);
  strokeTo(lastX, lastY, p.x, p.y);
  lastX = p.x;
  lastY = p.y;
}

function endStroke() {
  isDrawing = false;
}

function strokeTo(x0, y0, x1, y1) {
  drawCtx.save();
  drawCtx.beginPath();
  drawCtx.arc(DRAW_SIZE / 2, DRAW_SIZE / 2, APERTURE_RATIO * DRAW_SIZE, 0, Math.PI * 2);
  drawCtx.clip();
  drawCtx.strokeStyle = tool.color;
  drawCtx.fillStyle = tool.color;
  drawCtx.lineWidth = tool.size;
  drawCtx.lineCap = "round";
  drawCtx.lineJoin = "round";
  drawCtx.beginPath();
  drawCtx.moveTo(x0, y0);
  drawCtx.lineTo(x1, y1);
  drawCtx.stroke();
  drawCtx.restore();
}

function updateToolUI() {
  $$(".swatch").forEach((b) => b.classList.toggle("active", b.dataset.color === tool.color));
  $$(".size-btn").forEach((b) => b.classList.toggle("active", Number(b.dataset.size) === tool.size));
}

async function joinQuiz() {
  const input = $("#nickname-input");
  const nick = input.value.trim();
  if (!nick) {
    input.focus();
    return;
  }
  if (!player || !player.id) player = { id: makePlayerId() };
  player.nickname = nick;
  try {
    localStorage.setItem("opticsQuizPlayer", JSON.stringify(player));
  } catch (e) {}
  try {
    await update(ref(db, `${ROOT}/players/${player.id}`), { nickname: nick });
  } catch (e) {
    console.error("Join failed", e);
  }
  renderPlayer();
}

function makePlayerId() {
  if (window.crypto && crypto.randomUUID) return "p_" + crypto.randomUUID();
  return "p_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

async function submitPupil() {
  if (gameState.phase !== "Q_ACTIVE" || !player) return;
  const qi = gameState.questionIndex;
  const btn = $("#submit-btn");
  btn.disabled = true;
  try {
    const comp64 = compositeForScoring(drawCanvas, 64);
    const comp150 = compositeForScoring(drawCanvas, 150);
    const solCanvas = getQuestionCanvas(activeQuestions()[qi], "solution", 64);
    await solCanvas.ready;
    const score = calculatePupilSimilarity(comp64, solCanvas);
    const image = encodeImage(comp150);
    await set(ref(db, `${ROOT}/players/${player.id}/submissions/${qi}`), { score, image });
    editing = false;
    renderPlayer();
  } catch (e) {
    console.error("Submit failed", e);
  } finally {
    btn.disabled = false;
  }
}

function setupDrawScreen(qi) {
  $("#draw-qnum").textContent = `Question ${qi + 1} / ${TOTAL_QUESTIONS}`;
  $("#draw-qtitle").textContent = activeQuestions()[qi].title;
  stampCanvas($("#psf-thumb"), getQuestionCanvas(activeQuestions()[qi], "psf", 240));
  if (lastDrawnQuestion !== qi) {
    clearDrawing();
    lastDrawnQuestion = qi;
    editing = false;
  }
  drawGuide();
  const sub = getSubmission(player.id, qi);
  const status = $("#submit-status");
  if (sub && !editing) {
    $("#submit-status-text").textContent = "Submitted! Waiting for reveal…";
    status.classList.remove("hidden");
  } else {
    status.classList.add("hidden");
  }
}

function renderWaitScreen(qi, phase) {
  $("#wait-phase-label").textContent =
    phase === "Q_GALLERY" ? "Gallery time — check the big screen!" : "The solution has been revealed — check the big screen!";
  $("#wait-solution-wrap").classList.toggle("hidden", phase !== "Q_REVEAL");
  if (phase === "Q_REVEAL") stampCanvas($("#wait-solution"), getQuestionCanvas(activeQuestions()[qi], "solution", 240));
  const sub = getSubmission(player.id, qi);
  const img = $("#my-submission-img");
  if (sub) {
    img.src = sub.image;
    img.classList.remove("hidden");
    $("#my-score").textContent =
      phase === "Q_REVEAL"
        ? `Your match: ${sub.score}%`
        : "Your score stays secret until the reveal on the big screen…";
  } else {
    img.removeAttribute("src");
    img.classList.add("hidden");
    $("#my-score").textContent = "You did not submit a drawing for this question.";
  }
}

function renderFinalScreen() {
  const ranking = rankedPlayers();
  const idx = ranking.findIndex((r) => r.id === player.id);
  if (idx === -1) {
    $("#final-rank").textContent = "—";
    $("#final-avg").textContent = "N/A";
    $("#final-best").textContent = "—";
    $("#final-worst").textContent = "—";
    return;
  }
  const r = ranking[idx];
  const s = r.stats;
  $("#final-rank").textContent = `#${idx + 1}`;
  $("#final-avg").textContent = s.count ? `${s.avg.toFixed(1)}%` : "N/A";
  $("#final-best").textContent = s.best ? `${s.best.score}%` : "—";
  $("#final-worst").textContent = s.worst ? `${s.worst.score}%` : "—";
}

function renderPlayer() {
  if (mode !== "player") return;
  if (!player) {
    showScreen("screen-nickname");
    return;
  }
  const { phase, questionIndex: qi } = gameState;
  if (phase === "LOBBY") {
    $("#lobby-nick").textContent = player.nickname;
    showScreen("screen-lobby");
  } else if (phase === "Q_ACTIVE") {
    setupDrawScreen(qi);
    showScreen("screen-draw");
  } else if (phase === "Q_GALLERY" || phase === "Q_REVEAL") {
    renderWaitScreen(qi, phase);
    showScreen("screen-wait");
  } else if (phase === "LEADERBOARD") {
    renderFinalScreen();
    showScreen("screen-final");
  } else {
    $("#lobby-nick").textContent = player.nickname;
    showScreen("screen-lobby");
  }
}

function sanitizeState(value) {
  const v = value || {};
  const validPhases = ["LOBBY", "Q_ACTIVE", "Q_GALLERY", "Q_REVEAL", "LEADERBOARD"];
  return {
    phase: validPhases.includes(v.phase) ? v.phase : "LOBBY",
    questionIndex:
      Number.isInteger(v.questionIndex) && v.questionIndex >= 0 && v.questionIndex < TOTAL_QUESTIONS
        ? v.questionIndex
        : 0,
    dataset: v.dataset === "test" ? "test" : "main"
  };
}

function stateLabel(phase, qi) {
  const test = gameState.dataset === "test" ? " · TEST" : "";
  if (phase === "LOBBY") return "LOBBY" + test;
  if (phase === "LEADERBOARD") return "FINAL LEADERBOARD" + test;
  const p = { Q_ACTIVE: "ACTIVE", Q_GALLERY: "GALLERY", Q_REVEAL: "REVEAL" }[phase] || phase;
  return `Q${qi + 1} / ${TOTAL_QUESTIONS} · ${p}${test}`;
}

function nextLabel(phase, qi) {
  switch (phase) {
    case "LOBBY":
      return "Start Question 1";
    case "Q_ACTIVE":
      return "Show Gallery";
    case "Q_GALLERY":
      return "Reveal Answer";
    case "Q_REVEAL":
      return qi < TOTAL_QUESTIONS - 1 ? "Next Question" : "Final Leaderboard";
    case "LEADERBOARD":
      return "Back to Lobby";
    default:
      return "Next";
  }
}

async function nextState() {
  const { phase, questionIndex: qi } = gameState;
  try {
    if (phase === "Q_ACTIVE") {
      await update(stateRef, { phase: "Q_GALLERY", questionIndex: qi });
    } else if (phase === "Q_GALLERY") {
      await update(stateRef, { phase: "Q_REVEAL", questionIndex: qi });
    } else if (phase === "Q_REVEAL") {
      if (qi < TOTAL_QUESTIONS - 1) await update(stateRef, { phase: "Q_ACTIVE", questionIndex: qi + 1 });
      else await update(stateRef, { phase: "LEADERBOARD", questionIndex: qi });
    } else {
      await update(stateRef, { phase: "Q_ACTIVE", questionIndex: 0 });
    }
  } catch (e) {
    console.error("State change failed", e);
  }
}

async function resetAll() {
  if (!confirm("Delete all players, drawings and reset the quiz for a new party?")) return;
  try {
    await remove(ref(db, ROOT));
  } catch (e) {
    console.error("Reset failed", e);
  }
}

function renderHostLobby() {
  const url = location.href.split("#")[0];
  $("#join-url").textContent = url;
  const qrTarget = $("#qr-code");
  if (window.QRCode) {
    if (qrTarget.dataset.url !== url) {
      qrTarget.dataset.url = url;
      qrTarget.innerHTML = "";
      try {
        new QRCode(qrTarget, {
          text: url,
          width: 220,
          height: 220,
          colorDark: "#0b1224",
          colorLight: "#ffffff",
          correctLevel: QRCode.CorrectLevel.M
        });
      } catch (e) {
        console.error("QR code generation failed", e);
      }
    }
  } else {
    qrTarget.innerHTML = '<p class="qr-caption" style="color:var(--muted);background:var(--panel);padding:12px;border-radius:8px">QR unavailable — type the link below</p>';
  }
  const test = gameState.dataset === "test";
  const tbtn = $("#testmode-btn");
  tbtn.textContent = test ? "Testing Mode: ON" : "Testing Mode: OFF";
  tbtn.classList.toggle("on", test);
  const names = Object.values(playersData).map((p) => p.nickname || "Anon");
  $("#host-badges").innerHTML = names.length
    ? names.map((n) => `<span class="badge">${esc(n)}</span>`).join("")
    : `<span class="empty-note">No players yet…</span>`;
}

function renderHostQuestion(qi) {
  $("#host-qnum").textContent = `Question ${qi + 1} of ${TOTAL_QUESTIONS}`;
  $("#host-qtitle").textContent = activeQuestions()[qi].title;
  stampCanvas($("#host-psf"), getQuestionCanvas(activeQuestions()[qi], "psf", 480));
  const total = Object.keys(playersData).length;
  const submitted = Object.values(playersData).filter((p) => p.submissions && p.submissions[qi]).length;
  $("#host-sub-count").textContent = `${submitted} / ${total} submitted`;
}

function renderHostGallery(qi) {
  const cards = Object.values(playersData)
    .filter((p) => p.submissions && p.submissions[qi])
    .map(
      (p) =>
        `<figure class="gallery-card"><img src="${p.submissions[qi].image}" alt=""><figcaption>${esc(
          p.nickname || "Anon"
        )}</figcaption></figure>`
    );
  $("#gallery-grid").innerHTML = cards.length
    ? cards.join("")
    : `<p class="empty-note">No submissions for this question.</p>`;
}

function renderHostReveal(qi) {
  const q = activeQuestions()[qi];
  $("#host-reveal-qtitle").textContent = `Question ${qi + 1}: ${q.title}`;
  $("#host-explanation").textContent = q.explanation;
  stampCanvas($("#host-psf2"), getQuestionCanvas(q, "psf", 480));
  stampCanvas($("#host-solution"), getQuestionCanvas(q, "solution", 480));
  const ranked = Object.entries(playersData)
    .map(([id, p]) => ({ id, nickname: p.nickname || "Anon", sub: p.submissions ? p.submissions[qi] : null }))
    .filter((r) => r.sub && typeof r.sub.score === "number")
    .sort((a, b) => b.sub.score - a.sub.score)
    .slice(0, 3);
  const slots = [0, 1, 2]
    .map((i) => {
      const r = ranked[i];
      if (!r)
        return `<div class="podium-card"><div class="rank-badge">#${i + 1}</div><div class="empty-note">—</div></div>`;
      return `<div class="podium-card place-${i + 1}"><div class="rank-badge">#${i + 1}</div><div class="podium-name">${esc(
        r.nickname
      )}</div><div class="podium-score">${r.sub.score}%</div><img src="${r.sub.image}" alt=""></div>`;
    })
    .join("");
  $("#podium").innerHTML = slots;
}

function renderHostLeaderboard() {
  const rows = rankedPlayers().map((p, i) => {
    const s = p.stats;
    const bestThumb = s.best ? `<img class="lb-thumb" src="${s.best.image}" alt="">` : "";
    const worstThumb = s.worst ? `<img class="lb-thumb" src="${s.worst.image}" alt="">` : "";
    return `<div class="lb-row${i === 0 ? " top" : ""}"><span class="lb-rank">#${i + 1}</span><span class="lb-name">${esc(
      p.nickname || "Anon"
    )}</span><span class="lb-avg">${s.count ? s.avg.toFixed(1) + "%" : "N/A"}</span><span class="lb-best">${
      s.best ? s.best.score + "%" : "—"
    } ${bestThumb}</span><span class="lb-worst">${
      s.worst ? s.worst.score + "%" : "—"
    } ${worstThumb}</span></div>`;
  });
  $("#leaderboard-rows").innerHTML = rows.length ? rows.join("") : `<p class="empty-note">No players yet.</p>`;
}

const HOST_SECTION = {
  LOBBY: "host-lobby",
  Q_ACTIVE: "host-question",
  Q_GALLERY: "host-gallery",
  Q_REVEAL: "host-reveal",
  LEADERBOARD: "host-leaderboard"
};

function renderHost() {
  if (mode !== "host") return;
  const { phase, questionIndex: qi } = gameState;
  const count = Object.keys(playersData).length;
  $("#host-player-count").textContent = `${count} player${count === 1 ? "" : "s"}`;
  $("#host-state-label").textContent = stateLabel(phase, qi);
  $("#next-btn").textContent = nextLabel(phase, qi);
  showHostScreen(HOST_SECTION[phase] || "host-lobby");
  if (phase === "LOBBY") renderHostLobby();
  else if (phase === "Q_ACTIVE") renderHostQuestion(qi);
  else if (phase === "Q_GALLERY") renderHostGallery(qi);
  else if (phase === "Q_REVEAL") renderHostReveal(qi);
  else if (phase === "LEADERBOARD") renderHostLeaderboard();
}

function renderAll() {
  renderPlayer();
  renderHost();
}

function applyMode() {
  mode = location.hash === "#host" ? "host" : "player";
  $("#host-app").classList.toggle("hidden", mode !== "host");
  $("#player-app").classList.toggle("hidden", mode !== "player");
  document.body.classList.toggle("host-mode", mode === "host");
  renderAll();
}

function spawnSnow() {
  const container = $("#snow");
  if (!container) return;
  const glyphs = ["❄", "❅", "❆"];
  for (let i = 0; i < 40; i++) {
    const flake = document.createElement("span");
    flake.className = "snowflake";
    flake.textContent = glyphs[i % glyphs.length];
    flake.style.left = Math.random() * 100 + "vw";
    flake.style.fontSize = 10 + Math.random() * 22 + "px";
    flake.style.opacity = (0.25 + Math.random() * 0.55).toFixed(2);
    flake.style.animationDuration = 9 + Math.random() * 14 + "s";
    flake.style.animationDelay = (-Math.random() * 22).toFixed(1) + "s";
    flake.style.setProperty("--sway", Math.round(Math.random() * 120 - 60) + "px");
    container.appendChild(flake);
  }
}

function bindEvents() {
  $("#join-btn").addEventListener("click", joinQuiz);
  $("#nickname-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") joinQuiz();
  });

  $$(".swatch").forEach((b) =>
    b.addEventListener("click", () => {
      tool.color = b.dataset.color;
      updateToolUI();
    })
  );
  $$(".size-btn").forEach((b) =>
    b.addEventListener("click", () => {
      tool.size = Number(b.dataset.size);
      updateToolUI();
    })
  );
  $("#clear-btn").addEventListener("click", clearDrawing);
  $("#invert-btn").addEventListener("click", invertDrawing);
  $("#submit-btn").addEventListener("click", submitPupil);
  $("#edit-btn").addEventListener("click", () => {
    editing = true;
    renderPlayer();
  });

  const hasPointer = "PointerEvent" in window;
  drawCanvas.addEventListener("pointerdown", startStroke);
  drawCanvas.addEventListener("pointermove", moveStroke);
  drawCanvas.addEventListener("pointerup", endStroke);
  drawCanvas.addEventListener("pointercancel", endStroke);
  drawCanvas.addEventListener(
    "touchstart",
    (e) => {
      if (e.cancelable) e.preventDefault();
      if (!hasPointer && e.touches.length) startStroke(e.touches[0]);
    },
    { passive: false }
  );
  drawCanvas.addEventListener(
    "touchmove",
    (e) => {
      if (e.cancelable) e.preventDefault();
      if (!hasPointer && e.touches.length) moveStroke(e.touches[0]);
    },
    { passive: false }
  );
  for (const type of ["touchend", "touchcancel"]) {
    drawCanvas.addEventListener(
      type,
      (e) => {
        if (e.cancelable) e.preventDefault();
        if (!hasPointer) endStroke();
      },
      { passive: false }
    );
  }

  $("#next-btn").addEventListener("click", nextState);
  $("#reset-btn").addEventListener("click", resetAll);
  $("#testmode-btn").addEventListener("click", async () => {
    const btn = $("#testmode-btn");
    btn.disabled = true;
    const next = gameState.dataset === "test" ? "main" : "test";
    gameState = { ...gameState, dataset: next };
    renderHost();
    try {
      await update(stateRef, {
        dataset: next,
        phase: gameState.phase || "LOBBY",
        questionIndex: Number.isInteger(gameState.questionIndex) ? gameState.questionIndex : 0
      });
    } catch (e) {
      console.error("Toggling test mode failed", e);
    } finally {
      btn.disabled = false;
    }
  });
}

function registerStoredPlayer() {
  try {
    const raw = localStorage.getItem("opticsQuizPlayer");
    if (raw) player = JSON.parse(raw);
  } catch (e) {
    player = null;
  }
  if (player && player.id && player.nickname) {
    update(ref(db, `${ROOT}/players/${player.id}`), { nickname: player.nickname }).catch(() => {});
  } else {
    player = null;
  }
}

[...QUESTIONS, ...QUESTIONS_TEST].forEach((q) => {
  getQuestionCanvas(q, "psf", 480);
  getQuestionCanvas(q, "solution", 480);
});
registerStoredPlayer();
spawnSnow();
bindEvents();
applyMode();

onValue(
  stateRef,
  (snap) => {
    gameState = sanitizeState(snap.val());
    renderAll();
  },
  (err) => console.error("State listener error", err)
);
onValue(
  playersRef,
  (snap) => {
    playersData = snap.val() || {};
    renderAll();
  },
  (err) => console.error("Players listener error", err)
);

window.addEventListener("hashchange", applyMode);
