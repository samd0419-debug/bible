// =============================================================================
// app.js — 다바르 메인 상태 관리, 렌더링, 형광펜, 통독 기록, AI 연동 및 이벤트
// =============================================================================

const $ = (id) => document.getElementById(id);

const inFlight = { paja: new Map(), theology: new Map(), map: new Map() };
const chapterCache = {};
const syncedSharedKeys = new Set();
let autoTimer = null;
let isAdmin = false;
let adminToken = "";
let preferredNtTrans = "TR";
let progFilter = "all"; // "all" | "ot" | "nt"

const state = {
  testament: "ot",
  bookId: 1, chapter: 1, verse: 1, verses: [],
  tab: "read", playMode: "korean", speed: 1.0,
  playing: false, paused: false, session: 0
};

// --- 관리자 모드 (URL ?admin=비밀번호 또는 커버 배지 5회 탭 / 로고 길게 누르기) ---
function applyAdminUi() {
  document.body.classList.toggle("is-admin", isAdmin);
  syncStickyHeaderOffset();
  if (state.verses.length) {
    renderPaja();
    renderTheo();
    if ($("mapModal")?.classList.contains("open")) renderMapModal();
  }
}

async function verifyAdminWithWorker(passcode) {
  const key = String(passcode || "").trim();
  if (!key) return { ok: false, error: "비밀번호를 입력해 주세요." };
  if (!navigator.onLine) return { ok: false, error: "오프라인 상태에서는 관리자 인증을 확인할 수 없습니다." };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const r = await fetch(`${PROXY_URL}/admin-verify`, {
      method: "POST",
      headers: { "X-Admin-Key": key },
      cache: "no-store",
      signal: ctrl.signal
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.ok) return { ok: true };
    return { ok: false, error: j.error || "비밀번호가 일치하지 않습니다.", status: r.status };
  } catch {
    return { ok: false, error: "인증 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  } finally {
    clearTimeout(timer);
  }
}

function setAdminMode(on, token = "") {
  const cleanToken = String(token || "").trim();
  isAdmin = Boolean(on && cleanToken);
  adminToken = isAdmin ? cleanToken : "";
  try {
    if (isAdmin) {
      localStorage.setItem(ADMIN_KEY, "1");
      localStorage.setItem(ADMIN_TOKEN_KEY, adminToken);
    } else {
      localStorage.removeItem(ADMIN_KEY);
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch {}
  applyAdminUi();
}

function initAdminMode() {
  try {
    const params = new URLSearchParams(window.location.search);
    const paramAdmin = params.get("admin");
    if (paramAdmin !== null) {
      params.delete("admin");
      const cleanUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : "") + window.location.hash;
      history.replaceState(null, "", cleanUrl);
      if (paramAdmin === "off" || paramAdmin === "0" || paramAdmin === "false") {
        setAdminMode(false);
        return;
      }
      verifyAdminWithWorker(paramAdmin).then(res => {
        if (res.ok) setAdminMode(true, paramAdmin);
      });
      return;
    }
    const savedFlag = localStorage.getItem(ADMIN_KEY) === "1";
    const savedToken = String(localStorage.getItem(ADMIN_TOKEN_KEY) || "").trim();
    if (savedFlag && savedToken) {
      isAdmin = true;
      adminToken = savedToken;
      if (navigator.onLine) {
        verifyAdminWithWorker(savedToken).then(res => {
          if (!res.ok && res.status === 403) setAdminMode(false);
        });
      }
    } else {
      if (savedFlag) localStorage.removeItem(ADMIN_KEY);
      isAdmin = false;
      adminToken = "";
    }
  } catch {
    isAdmin = false;
    adminToken = "";
  }
  applyAdminUi();
}

function openAdminModal() {
  $("adminPassInput").value = "";
  $("adminErrMsg").textContent = "";
  $("adminModal").classList.add("open");
  setTimeout(() => $("adminPassInput").focus(), 60);
}

function closeAdminModal() {
  $("adminModal").classList.remove("open");
}

async function submitAdminLogin() {
  const val = ($("adminPassInput").value || "").trim();
  const btn = $("btnAdminConfirm");
  if (!val) {
    $("adminErrMsg").textContent = "비밀번호를 입력해 주세요.";
    $("adminPassInput").focus();
    return;
  }
  if (btn) { btn.disabled = true; btn.textContent = "확인 중..."; }
  $("adminErrMsg").textContent = "";
  try {
    const res = await verifyAdminWithWorker(val);
    if (res.ok) {
      setAdminMode(true, val);
      closeAdminModal();
      $("pSub").textContent = "관리자 모드가 활성화되었습니다";
    } else {
      $("adminErrMsg").textContent = res.error || "비밀번호가 일치하지 않습니다.";
      $("adminPassInput").select();
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "확인"; }
  }
}

// --- 커버 화면 제어 ---
function closeCover(targetTab = null) {
  $("coverScreen").classList.add("hidden");
  document.body.classList.remove("cover-open");
  if (targetTab) switchTab(targetTab);
  maybeOpenFirstGuide();
}
function openCover() {
  $("coverScreen").classList.remove("hidden");
  document.body.classList.add("cover-open");
}
$("btnEnterApp").addEventListener("click", () => closeCover());
$("btnEnterOT")?.addEventListener("click", () => {
  const pos = loadTestamentPos("ot");
  switchTab(pos.t, false);
  closeCover();
  loadChapter(pos.b, pos.c, pos.v, true, false);
});
$("btnEnterNT")?.addEventListener("click", () => {
  const pos = loadTestamentPos("nt");
  switchTab(pos.t, false);
  closeCover();
  loadChapter(pos.b, pos.c, pos.v, true, false);
});
// 상단 다바르 로고: 짧게 탭하면 커버 화면, 1.2초 길게 누르면 관리자 인증
let homePressTimer = null;
let homeLongPressed = false;
const startHomePress = () => {
  homeLongPressed = false;
  clearTimeout(homePressTimer);
  homePressTimer = setTimeout(() => {
    homeLongPressed = true;
    if (isAdmin) {
      if (confirm("관리자 모드를 해제할까요?")) setAdminMode(false);
    } else {
      openAdminModal();
    }
  }, 1200);
};
const cancelHomePress = () => clearTimeout(homePressTimer);
$("btnShowCover").addEventListener("pointerdown", startHomePress);
$("btnShowCover").addEventListener("pointerup", cancelHomePress);
$("btnShowCover").addEventListener("pointerleave", cancelHomePress);
$("btnShowCover").addEventListener("pointercancel", cancelHomePress);
$("btnShowCover").addEventListener("click", () => {
  if (homeLongPressed) { homeLongPressed = false; return; }
  openCover();
});

// 커버 화면 상단 배지 5회 연속 탭으로 관리자 인증
let badgeTapCount = 0;
let badgeTapTimer = null;
document.querySelector(".cover-badge")?.addEventListener("click", () => {
  badgeTapCount++;
  clearTimeout(badgeTapTimer);
  badgeTapTimer = setTimeout(() => { badgeTapCount = 0; }, 2200);
  if (badgeTapCount >= 5) {
    badgeTapCount = 0;
    if (isAdmin) {
      if (confirm("관리자 모드를 해제할까요?")) setAdminMode(false);
    } else {
      openAdminModal();
    }
  }
});

$("btnAdminBadge").addEventListener("click", () => {
  if (confirm("관리자 모드를 해제하고 일반 사용자 모드로 전환할까요?")) {
    setAdminMode(false);
    $("pSub").textContent = "일반 사용자 모드로 전환되었습니다";
  }
});
$("btnCloseAdmin").addEventListener("click", closeAdminModal);
$("btnAdminCancel").addEventListener("click", closeAdminModal);
$("adminModal").addEventListener("click", (e) => { if (e.target === $("adminModal")) closeAdminModal(); });
$("btnAdminConfirm").addEventListener("click", submitAdminLogin);
$("adminPassInput").addEventListener("keydown", (e) => { if (e.key === "Enter") submitAdminLogin(); });
document.querySelectorAll("[data-enter-tab]").forEach(btn => {
  btn.addEventListener("click", () => closeCover(btn.dataset.enterTab));
});

// --- 유틸 & 저장 ---
const getBook = (id = state.bookId) => BOOKS.find(b => b.id === Number(id)) || BOOKS[0];
const getVerse = (n = state.verse) => state.verses.find(v => v.verse === Number(n)) || null;
const cacheKey = (mode, b, c, v) => `davar_v34_${mode}_${b}-${c}-${v}`;


// --- AI 프롬프트 안내 문구 유출/손상 응답 감지기 (R2 캐시 오염 원천 차단) ---
const PROMPT_ECHO_RE = /(?:^\s*[1-4]\.\s*(?:쉬운 말로 풀어 보기|성경 본문 자체의 사실|원어의 일반적인 의미|이 구절의 신학적 핵심 용어|문맥에 따른 해석|개혁주의 신학적 관점)\s*[—–\-:]|본문 그대로 복사 금지|결말 날조 금지|영문 로마자(?:·발음기호)?\s*(?:절대\s*)?금지|영어 단어(?:\s*절대)?\s*금지|필수:\s*순수\s*한글|존댓말\s*\d+~\d+문장|실제 반영한 정통 주석서|원문에서 그대로 복사|현재 구절의 쉬운 현대어 설명|앞뒤 문맥과 역사적 배경|개혁주의 신학적 의미와 적용)/;

function isPromptEchoText(str) {
  if (typeof str !== "string") return false;
  const t = str.trim();
  if (!t) return false;
  if (/^<[^<>]{2,48}>$/.test(t)) return true;
  return PROMPT_ECHO_RE.test(t);
}

function isCorruptedAiResponse(mode, data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return true;
  if (mode === "theology") {
    const intent = String(data.intent || "").trim();
    const ctx = String(data.context || data.historicalContext || "").trim();
    const app = String(data.application || "").trim();
    if (intent.length < 10 || isPromptEchoText(intent)) return true;
    if (isPromptEchoText(ctx) || isPromptEchoText(app)) return true;
    if (Array.isArray(data.grammarWords)) {
      for (const w of data.grammarWords) {
        if (!w || typeof w !== "object") continue;
        if (isPromptEchoText(w.hebrew) || isPromptEchoText(w.pron) || isPromptEchoText(w.meaning) || isPromptEchoText(w.desc)) {
          return true;
        }
      }
    }
    return false;
  }
  if (mode === "paja") {
    const msg = String(data.coreMessage || "").trim();
    if (msg.length < 10 || isPromptEchoText(msg) || isPromptEchoText(data.fullPronunciation)) return true;
    if (Array.isArray(data.keyWords)) {
      for (const w of data.keyWords) {
        if (!w || typeof w !== "object") continue;
        if (isPromptEchoText(w.hebrew) || isPromptEchoText(w.pron) || isPromptEchoText(w.meaning) || isPromptEchoText(w.desc)) {
          return true;
        }
      }
    }
    return false;
  }
  if (mode === "map") {
    const ov = String(data.overview || "").trim();
    if (isPromptEchoText(ov)) return true;
    if (Array.isArray(data.places)) {
      for (const p of data.places) {
        if (p && (isPromptEchoText(p.name) || isPromptEchoText(p.event) || isPromptEchoText(p.historicalBackground))) {
          return true;
        }
      }
    }
    return false;
  }
  return false;
}

function getSaved(mode, vObj, b = state.bookId, c = state.chapter) {
  if (!vObj) return null;
  const k = `${b}-${c}-${vObj.verse}`;
  try {
    const key = cacheKey(mode, b, c, vObj.verse);
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      // 프롬프트 안내 문구가 유출된 손상 캐시는 즉시 폐기하고 새로 받아오도록 처리
      if (isCorruptedAiResponse(mode, parsed)) {
        localStorage.removeItem(key);
      } else {
        return parsed;
      }
    }
  } catch {}
  if (mode === "paja") return BUILTIN_PAJA[k] || null;
  if (mode === "theology") return BUILTIN_THEO[k] || null;
  return null;
}

function savePos() {
  const obj = { b: state.bookId, c: state.chapter, v: state.verse, t: state.tab || "read" };
  try {
    localStorage.setItem("davar_pos", JSON.stringify(obj));
    localStorage.setItem(isNtBook(state.bookId) ? "davar_pos_nt" : "davar_pos_ot", JSON.stringify(obj));
  } catch {}
}

function loadTestamentPos(testament) {
  const key = testament === "nt" ? "davar_pos_nt" : "davar_pos_ot";
  const def = testament === "nt" ? { b: 40, c: 1, v: 1, t: "read" } : { b: 1, c: 1, v: 1, t: "read" };
  try {
    const r = JSON.parse(localStorage.getItem(key));
    if (r && Number(r.b)) {
      const bObj = getBook(r.b);
      const validTab = ["read", "paja", "theology"].includes(r.t) ? r.t : "read";
      if (bObj && bObj.testament === testament) return { b: bObj.id, c: Number(r.c) || 1, v: Number(r.v) || 1, t: validTab };
    }
  } catch {}
  return def;
}

// --- 글자 크기 조절 ---
let fontStep = 1;
try {
  const sf = parseInt(localStorage.getItem("davar_font_step"), 10);
  if (!isNaN(sf) && sf >= 0 && sf < FONT_STEPS.length) fontStep = sf;
} catch {}

function applyFontStep() {
  const s = FONT_STEPS[fontStep] || FONT_STEPS[1];
  document.documentElement.style.setProperty("--fs", String(s.scale));
  document.documentElement.style.setProperty("--read-size", s.read);
  document.documentElement.style.setProperty("--heb-size", s.heb);
  document.documentElement.style.setProperty("--body-size", s.body);
  document.querySelectorAll('[data-font-act="down"]').forEach(btn => { btn.disabled = (fontStep <= 0); });
  document.querySelectorAll('[data-font-act="up"]').forEach(btn => { btn.disabled = (fontStep >= FONT_STEPS.length - 1); });
  try { localStorage.setItem("davar_font_step", String(fontStep)); } catch {}
}

// --- localStorage AI 캐시 정리 (통독 기록과 위치는 절대 삭제하지 않음) ---
function pruneOldCache(force = false) {
  try {
    const aiKeys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (/^davar_v([1-9]|1[0-9]|2[0-9]|3[0-3])_/.test(k)) {
        localStorage.removeItem(k);
        i--;
      } else if (k.startsWith("davar_v34_")) {
        aiKeys.push(k);
      }
    }
    const limit = force ? 60 : 160;
    if (aiKeys.length > limit) {
      aiKeys.slice(0, aiKeys.length - limit).forEach(k => localStorage.removeItem(k));
    }
  } catch {}
}
pruneOldCache(false);

// --- 구약 39권 통독 기록 및 전역 형광펜 ---
let readProgress = {};
let expandedProgBook = null;

function loadProgress() {
  try {
    const raw = localStorage.getItem(PROG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") readProgress = parsed;
    }
  } catch { readProgress = {}; }
}
loadProgress();

// --- 전역 자유 형광펜 · 밑줄 기록 (기기 내 자동 저장) ---
let freeHighlights = {};
let hlMode = false;
let hlColor = "yellow";
let isMousePainting = false;

function loadHighlights() {
  try {
    const raw = localStorage.getItem(FREE_HL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") freeHighlights = parsed;
    }
  } catch { freeHighlights = {}; }
}
loadHighlights();

function saveHighlights() {
  try { localStorage.setItem(FREE_HL_KEY, JSON.stringify(freeHighlights)); } catch {}
}

function setWordHighlight(blockId, wordIdx, color, toggleSame = true) {
  if (!blockId) return "";
  const idxKey = String(wordIdx);
  const cur = freeHighlights[blockId]?.[idxKey] || "";
  let next = "";
  if (!color || color === "clear" || (toggleSame && cur === color)) {
    if (freeHighlights[blockId]) {
      delete freeHighlights[blockId][idxKey];
      if (Object.keys(freeHighlights[blockId]).length === 0) delete freeHighlights[blockId];
    }
    next = "";
  } else {
    if (!freeHighlights[blockId]) freeHighlights[blockId] = {};
    freeHighlights[blockId][idxKey] = color;
    next = color;
  }
  saveHighlights();
  return next;
}

function renderHlText(text, blockId) {
  if (!text) return "";
  const savedMap = freeHighlights[blockId] || {};
  const tokens = String(text).split(/(\s+)/);
  const out = [];
  let wi = 0;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (!tok) continue;
    if (/^\s+$/.test(tok)) {
      if (tok.includes("\n")) {
        out.push(tok);
      } else {
        const prevC = wi > 0 ? (savedMap[String(wi - 1)] || "") : "";
        const nextC = savedMap[String(wi)] || "";
        const spC = (prevC && prevC === nextC) ? prevC : "";
        out.push(`<span class="${spC ? `hl-sp hl-c-${spC}` : "hl-sp"}">${tok}</span>`);
      }
    } else {
      const c = savedMap[String(wi)] || "";
      const prevC = wi > 0 ? (savedMap[String(wi - 1)] || "") : "";
      const nextC = savedMap[String(wi + 1)] || "";
      const cls = ["hl-w"];
      if (c) {
        cls.push(`hl-c-${c}`);
        if (prevC === c) cls.push("hl-join-l");
        if (nextC === c) cls.push("hl-join-r");
      }
      out.push(`<span class="${cls.join(" ")}" data-hl-b="${escapeHtml(blockId)}" data-wi="${wi}">${escapeHtml(tok)}</span>`);
      wi++;
    }
  }
  return out.join("");
}

function getHlSpanColor(el) {
  if (!el || !el.classList) return "";
  for (const c of ["yellow", "mint", "pink", "blue"]) {
    if (el.classList.contains(`hl-c-${c}`)) return c;
  }
  return "";
}

function syncHlConnectors(span) {
  if (!span) return;
  const c = getHlSpanColor(span);
  const prevSp = span.previousElementSibling?.classList.contains("hl-sp") ? span.previousElementSibling : null;
  const prevW = prevSp?.previousElementSibling?.classList.contains("hl-w") ? prevSp.previousElementSibling : null;
  const nextSp = span.nextElementSibling?.classList.contains("hl-sp") ? span.nextElementSibling : null;
  const nextW = nextSp?.nextElementSibling?.classList.contains("hl-w") ? nextSp.nextElementSibling : null;

  const prevC = getHlSpanColor(prevW);
  const nextC = getHlSpanColor(nextW);

  const joinL = Boolean(c && prevC === c && prevSp);
  const joinR = Boolean(c && nextC === c && nextSp);

  span.classList.toggle("hl-join-l", joinL);
  span.classList.toggle("hl-join-r", joinR);

  if (prevSp) {
    prevSp.classList.remove("hl-c-yellow", "hl-c-mint", "hl-c-pink", "hl-c-blue");
    if (joinL) prevSp.classList.add(`hl-c-${c}`);
  }
  if (prevW) prevW.classList.toggle("hl-join-r", joinL);

  if (nextSp) {
    nextSp.classList.remove("hl-c-yellow", "hl-c-mint", "hl-c-pink", "hl-c-blue");
    if (joinR) nextSp.classList.add(`hl-c-${c}`);
  }
  if (nextW) nextW.classList.toggle("hl-join-l", joinR);
}

function applyHlSpanClass(span, color) {
  span.classList.remove("hl-c-yellow", "hl-c-mint", "hl-c-pink", "hl-c-blue");
  if (color) span.classList.add(`hl-c-${color}`);
  syncHlConnectors(span);
}

function setHlMode(on) {
  hlMode = Boolean(on);
  document.body.classList.toggle("hl-mode", hlMode);
  $("btnHlMode")?.classList.toggle("active", hlMode);
}
function saveProgress() {
  try { localStorage.setItem(PROG_KEY, JSON.stringify(readProgress)); } catch {}
}

function isChapterRead(bookId, chapter) {
  const arr = readProgress[String(bookId)];
  return Array.isArray(arr) && arr.includes(Number(chapter));
}

function setChapterRead(bookId, chapter, done) {
  const key = String(bookId);
  const ch = Number(chapter);
  const set = new Set(Array.isArray(readProgress[key]) ? readProgress[key] : []);
  if (done) set.add(ch);
  else set.delete(ch);
  if (set.size > 0) readProgress[key] = Array.from(set).sort((a, b) => a - b);
  else delete readProgress[key];
  saveProgress();
  updateProgressUi();
}

function getProgressStats() {
  let otDone = 0, ntDone = 0;
  for (const b of BOOKS) {
    const arr = readProgress[String(b.id)];
    if (!Array.isArray(arr)) continue;
    const cnt = arr.filter(c => c >= 1 && c <= b.chapters).length;
    if (b.testament === "nt") ntDone += cnt;
    else otDone += cnt;
  }
  const done = otDone + ntDone;
  const pct = TOTAL_BIBLE_CHAPTERS ? (done / TOTAL_BIBLE_CHAPTERS) * 100 : 0;
  return {
    done, total: TOTAL_BIBLE_CHAPTERS, left: TOTAL_BIBLE_CHAPTERS - done, pct,
    otDone, otTotal: TOTAL_OT_CHAPTERS,
    ntDone, ntTotal: TOTAL_NT_CHAPTERS
  };
}

function updateChapterCompleteBtn() {
  const btn = $("btnToggleComplete");
  if (!btn) return;
  const done = isChapterRead(state.bookId, state.chapter);
  btn.classList.toggle("done", done);
  btn.textContent = done
    ? `✓ ${getBook().name} ${state.chapter}장 읽기 완료됨 (취소)`
    : `✓ ${getBook().name} ${state.chapter}장 읽기 완료`;
}

function updateProgressUi() {
  const st = getProgressStats();
  const pctStr = st.pct >= 10 || st.pct === 0 ? st.pct.toFixed(0) : st.pct.toFixed(1);
  if ($("hdrProgPct")) $("hdrProgPct").textContent = `${pctStr}%`;
  if ($("coverProgText")) $("coverProgText").textContent = `${st.done.toLocaleString()} / ${st.total.toLocaleString()}장 (${st.pct.toFixed(1)}%) ›`;
  if ($("coverOtProg")) $("coverOtProg").textContent = `${st.otDone} / ${st.otTotal}장`;
  if ($("coverNtProg")) $("coverNtProg").textContent = `${st.ntDone} / ${st.ntTotal}장`;
  updateChapterCompleteBtn();
  if ($("progModal")?.classList.contains("open")) renderProgressModal();
}

function renderProgressModal() {
  const st = getProgressStats();
  $("progPctBig").textContent = `${st.pct.toFixed(1)}%`;
  $("progCounts").textContent = `읽은 장 ${st.done.toLocaleString()} / 전체 ${st.total.toLocaleString()}장 · 남은 장 ${st.left.toLocaleString()}장`;
  if ($("progSubStats")) {
    $("progSubStats").textContent = `구약 ${st.otDone} / ${st.otTotal}장 · 신약 ${st.ntDone} / ${st.ntTotal}장`;
  }
  $("progBarFill").style.width = `${Math.min(100, st.pct)}%`;
  $("btnProgResume").textContent = `마지막 위치에서 이어 읽어 보세요 (${getBook().name} ${state.chapter}:${state.verse})`;

  document.querySelectorAll("#progFilterTabs .pf-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.pfilter === progFilter);
  });

  const filteredBooks = progFilter === "all"
    ? BOOKS
    : BOOKS.filter(b => b.testament === progFilter);

  $("bookProgList").innerHTML = filteredBooks.map(b => {
    const arr = Array.isArray(readProgress[String(b.id)]) ? readProgress[String(b.id)] : [];
    const doneCnt = arr.filter(c => c >= 1 && c <= b.chapters).length;
    const leftCnt = b.chapters - doneCnt;
    const pct = (doneCnt / b.chapters) * 100;
    const isExp = expandedProgBook === b.id;
    const cells = isExp ? Array.from({ length: b.chapters }, (_, i) => {
      const ch = i + 1;
      const done = arr.includes(ch);
      return `<button class="ch-cell${done ? " done" : ""}" data-b="${b.id}" data-c="${ch}">${ch}</button>`;
    }).join("") : "";

    return `
      <div class="bp-item${isExp ? " expanded" : ""}" data-book="${b.id}">
        <button class="bp-head" data-toggle-book="${b.id}">
          <div class="bp-row">
            <span class="bp-name">${b.name}</span>
            <span class="bp-stat${doneCnt === b.chapters ? " done" : ""}">${doneCnt} / ${b.chapters}장 (남은 ${leftCnt}장)</span>
          </div>
          <div class="bp-mini-bar"><div class="bp-mini-fill" style="width:${pct}%"></div></div>
        </button>
        <div class="bp-chapters">
          <div class="bp-ch-tools">
            <span class="bp-ch-hint">장 번호를 탭해 읽음 표시를 켜거나 끌 수 있습니다.</span>
            <div class="bp-ch-btns">
              <button class="bp-tool-btn" data-book-act="go" data-b="${b.id}">1장 보기</button>
              <button class="bp-tool-btn" data-book-act="all" data-b="${b.id}">전체 완료</button>
              <button class="bp-tool-btn" data-book-act="clear" data-b="${b.id}">초기화</button>
            </div>
          </div>
          <div class="ch-grid">${cells}</div>
        </div>
      </div>`;
  }).join("");
}

function openProgressModal() {
  renderProgressModal();
  $("progModal").classList.add("open");
}
function closeProgressModal() {
  $("progModal").classList.remove("open");
}

// --- 오프라인 상태 감지 ---
function updateOnlineStatus() {
  $("offlineBar")?.classList.toggle("show", !navigator.onLine);
}
window.addEventListener("online", updateOnlineStatus);
window.addEventListener("offline", updateOnlineStatus);

// 외부 본문·AI 응답 출력 시 HTML 특수문자 이스케이프 (XSS 및 레이아웃 깨짐 방지)
function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// --- 히브리어 모음(니쿠드) → 한글 발음 자동 변환기 (빈 발음·영문 발음기호 완벽 차단) ---
function hebrewToKoreanPron(heb) {
  if (!heb) return "";
  const clean = String(heb).replace(/[\u0591-\u05AF\u05C0\u05C6\u05C3]/g, "");
  const words = clean.split(/[\s\u05BE\-]+/).filter(Boolean);
  if (!words.length) return "";

  const DAGESH = "\u05BC";
  const SIN_DOT = "\u05C2";
  const VOWELS = {
    "\u05B0": "e", "\u05B1": "e", "\u05B2": "a", "\u05B3": "o",
    "\u05B4": "i", "\u05B5": "e", "\u05B6": "e", "\u05B7": "a",
    "\u05B8": "a", "\u05B9": "o", "\u05BA": "o", "\u05BB": "u"
  };
  const CONSONANTS = new Set("אבגדהוזחטיךכלםמןנסעףפץצקרשת".split(""));
  const CHO = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  const JUNG = ["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"];
  const JONG = ["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];

  const makeH = (cho, jung, jong = "") =>
    String.fromCharCode(0xAC00 + CHO.indexOf(cho) * 21 * 28 + JUNG.indexOf(jung) * 28 + JONG.indexOf(jong));

  const consSound = (ch, sin) => {
    if (ch === "א" || ch === "ע") return "";
    if (ch === "ב" || ch === "ו") return "ㅂ";
    if (ch === "ג") return "ㄱ";
    if (ch === "ד") return "ㄷ";
    if (ch === "ה" || ch === "ח") return "ㅎ";
    if (ch === "ז") return "ㅈ";
    if (ch === "ט" || ch === "ת") return "ㅌ";
    if (ch === "י") return "y";
    if (ch === "כ" || ch === "ך" || ch === "ק") return "ㅋ";
    if (ch === "ל" || ch === "ר") return "ㄹ";
    if (ch === "מ" || ch === "ם") return "ㅁ";
    if (ch === "נ" || ch === "ן") return "ㄴ";
    if (ch === "ס") return "ㅅ";
    if (ch === "פ" || ch === "ף") return "ㅍ";
    if (ch === "צ" || ch === "ץ") return "ㅊ";
    if (ch === "ש") return sin ? "ㅅ" : "sh";
    return "";
  };

  const codaSound = (ch, isEnd) => {
    if (ch === "ל" || ch === "ר") return "ㄹ";
    if (ch === "מ" || ch === "ם") return "ㅁ";
    if (ch === "נ" || ch === "ן") return "ㄴ";
    if (isEnd && ch === "ב") return "ㅂ";
    return "";
  };

  const vMap = { a: "ㅏ", e: "ㅔ", i: "ㅣ", o: "ㅗ", u: "ㅜ" };
  const yMap = { a: "ㅑ", e: "ㅖ", i: "ㅣ", o: "ㅛ", u: "ㅠ" };
  const shMap = { a: "ㅑ", e: "ㅔ", i: "ㅟ", o: "ㅛ", u: "ㅠ" };

  const translitWord = (word) => {
    const clusters = [];
    for (const ch of word) {
      if (CONSONANTS.has(ch)) {
        clusters.push({ c: ch, d: false, si: false, v: null, shva: false });
      } else if (clusters.length) {
        const cur = clusters[clusters.length - 1];
        if (ch === DAGESH) cur.d = true;
        else if (ch === SIN_DOT) cur.si = true;
        else if (VOWELS[ch]) {
          cur.v = VOWELS[ch];
          if (ch === "\u05B0") cur.shva = true;
        }
      }
    }
    const out = [];
    const n = clusters.length;
    for (let i = 0; i < n; i++) {
      const cur = clusters[i];
      let nxt = i + 1 < n ? clusters[i + 1] : null;
      const c = cur.c;
      let v = cur.v;

      if (c === "ו" && cur.d && v === null && i > 0) {
        out.push(makeH("ㅇ", "ㅜ"));
        continue;
      }
      if (i === n - 1 && (c === "ה" || c === "א") && v === null) continue;
      if (c === "י" && v === null && i > 0) {
        const prevV = clusters[i - 1].v;
        if (prevV === "i") continue;
        if (prevV === "e") { out.push(makeH("ㅇ", "ㅣ")); continue; }
      }
      if (v === null && nxt && nxt.c === "ו") {
        if (nxt.v === "o") { v = "o"; i++; nxt = i + 1 < n ? clusters[i + 1] : null; }
        else if (nxt.d && nxt.v === null) { v = "u"; i++; nxt = i + 1 < n ? clusters[i + 1] : null; }
      }
      if (cur.shva && i === n - 1) v = null;
      const isCodaShva = cur.shva && i > 0 && i < n - 1 && !cur.d && !clusters[i - 1].shva && clusters[i - 1].v !== null;
      const cs = consSound(c, cur.si);

      if (v === null || isCodaShva) {
        const coda = codaSound(c, i === n - 1);
        if (out.length && coda) {
          const prevCode = out[out.length - 1].charCodeAt(0);
          if (prevCode >= 0xAC00 && prevCode <= 0xD7A3 && (prevCode - 0xAC00) % 28 === 0) {
            out[out.length - 1] = String.fromCharCode(prevCode + JONG.indexOf(coda));
            continue;
          }
        }
        if (cs === "") continue;
        else if (cs === "y") out.push(makeH("ㅇ", "ㅣ"));
        else if (cs === "sh") out.push(makeH("ㅅ", "ㅟ"));
        else out.push(makeH(cs, "ㅡ"));
        continue;
      }

      if (cs === "y") out.push(makeH("ㅇ", yMap[v]));
      else if (cs === "sh") out.push(makeH("ㅅ", shMap[v]));
      else if (cs === "") out.push(makeH("ㅇ", vMap[v]));
      else out.push(makeH(cs, vMap[v]));
    }
    return out.join("");
  };

  return words.map(translitWord).filter(Boolean).join(" ");
}


// --- 코이네 헬라어 → 한글 발음 자동 변환기 (빈 발음·영문 발음기호 완벽 차단) ---
function greekToKoreanPron(grk) {
  if (!grk) return "";
  const s = String(grk).normalize("NFD");
  const words = s.split(/[\s,;·.!?«»"'()\[\]—–-]+/).filter(Boolean);
  if (!words.length) return "";

  const ROUGH = "\u0314";
  const CHO = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  const JUNG = ["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"];
  const JONG = ["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  const makeH = (cho, jung, jong = "") =>
    String.fromCharCode(0xAC00 + CHO.indexOf(cho) * 21 * 28 + JUNG.indexOf(jung) * 28 + JONG.indexOf(jong));

  const VOWELS = new Set(["α","ε","η","ι","ο","υ","ω"]);
  const CONS_MAP = {
    "β":"ㅂ","γ":"ㄱ","δ":"ㄷ","ζ":"ㅈ","θ":"ㅌ",
    "κ":"ㅋ","λ":"ㄹ","μ":"ㅁ","ν":"ㄴ","π":"ㅍ",
    "ρ":"ㄹ","σ":"ㅅ","ς":"ㅅ","τ":"ㅌ","φ":"ㅍ","χ":"ㅋ"
  };
  const V_MAP = { "α":"ㅏ","ε":"ㅔ","η":"ㅔ","ι":"ㅣ","ο":"ㅗ","υ":"ㅜ","ω":"ㅗ" };

  const translitWord = (word) => {
    const letters = [];
    for (const ch of word) {
      if (ch >= "\u0370" && ch <= "\u03FF") {
        letters.push([ch.toLowerCase(), false]);
      } else if (ch === ROUGH && letters.length) {
        letters[letters.length - 1][1] = true;
      }
    }
    if (!letters.length) return "";

    const tokens = [];
    const n = letters.length;
    for (let i = 0; i < n; i++) {
      const [ch, rough] = letters[i];
      const nxt = i + 1 < n ? letters[i + 1][0] : "";
      const nxtRough = i + 1 < n ? letters[i + 1][1] : false;
      const pair = ch + nxt;

      if (pair === "αι" || pair === "ει" || pair === "οι" || pair === "ου" || pair === "αυ" || pair === "ευ" || pair === "ηυ" || pair === "υι") {
        if (rough || nxtRough) tokens.push(["C", "ㅎ"]);
        if (pair === "αι") { tokens.push(["V", "ㅏ"]); tokens.push(["V", "ㅣ"]); }
        else if (pair === "ει") { tokens.push(["V", "ㅔ"]); tokens.push(["V", "ㅣ"]); }
        else if (pair === "οι") { tokens.push(["V", "ㅗ"]); tokens.push(["V", "ㅣ"]); }
        else if (pair === "ου") { tokens.push(["V", "ㅜ"]); }
        else if (pair === "αυ") { tokens.push(["V", "ㅏ"]); tokens.push(["V", "ㅜ"]); }
        else if (pair === "ευ" || pair === "ηυ") { tokens.push(["V", "ㅔ"]); tokens.push(["V", "ㅜ"]); }
        else if (pair === "υι") tokens.push(["V", "ㅟ"]);
        i++;
        continue;
      }

      if (ch === "γ" && (nxt === "γ" || nxt === "κ" || nxt === "χ" || nxt === "ξ")) {
        tokens.push(["NG", "ㅇ"]);
        continue;
      }
      if (ch === "ξ") { tokens.push(["C", "ㅋ"]); tokens.push(["C", "ㅅ"]); continue; }
      if (ch === "ψ") { tokens.push(["C", "ㅍ"]); tokens.push(["C", "ㅅ"]); continue; }
      if (VOWELS.has(ch)) {
        if (rough) tokens.push(["C", "ㅎ"]);
        tokens.push(["V", V_MAP[ch]]);
        continue;
      }
      if (CONS_MAP[ch]) tokens.push(["C", CONS_MAP[ch]]);
    }

    const out = [];
    const m = tokens.length;
    for (let j = 0; j < m; j++) {
      const [kind, val] = tokens[j];
      const nxt = j + 1 < m ? tokens[j + 1] : null;
      if (kind === "NG") {
        if (out.length) {
          const prevCode = out[out.length - 1].charCodeAt(0);
          if (prevCode >= 0xAC00 && prevCode <= 0xD7A3 && (prevCode - 0xAC00) % 28 === 0) {
            out[out.length - 1] = String.fromCharCode(prevCode + JONG.indexOf("ㅇ"));
          }
        }
        continue;
      }
      if (kind === "C") {
        if (nxt && nxt[0] === "V") {
          out.push(makeH(val, nxt[1]));
          j++;
          continue;
        }
        if ((val === "ㄴ" || val === "ㅁ" || val === "ㄹ") && out.length) {
          const prevCode = out[out.length - 1].charCodeAt(0);
          if (prevCode >= 0xAC00 && prevCode <= 0xD7A3 && (prevCode - 0xAC00) % 28 === 0) {
            out[out.length - 1] = String.fromCharCode(prevCode + JONG.indexOf(val));
            continue;
          }
        }
        out.push(makeH(val, "ㅡ"));
        continue;
      }
      if (kind === "V") out.push(makeH("ㅇ", val));
    }
    return out.join("");
  };

  return words.map(translitWord).filter(Boolean).join(" ");
}

function origToKoreanPron(origText) {
  if (!origText) return "";
  if (/[\u0370-\u03FF\u1F00-\u1FFF]/.test(origText)) return greekToKoreanPron(origText);
  return hebrewToKoreanPron(origText);
}

// 단어 객체에서 순수 한글 발음을 보장 (빈칸이나 영문 로마자 자동 한글화 · 히브리어/헬라어 공통)
function ensureKoreanPron(wordObj) {
  if (!wordObj) return "";
  const raw = String(
    wordObj.pron ?? wordObj.pronunciation ?? wordObj.koreanPron ?? wordObj.reading ?? ""
  ).trim();
  if (/[가-힣]/.test(raw)) {
    const koOnly = raw
      .replace(/\([^)]*[A-Za-z][^)]*\)/g, "")
      .replace(/\[[^\]]*[A-Za-z][^\]]*\]/g, "")
      .replace(/[A-Za-zʻʼʾʿˈˌāēīōūṣṭḥšś]+/g, "")
      .replace(/^[\[\]()\s·,-]+|[\[\]()\s·,-]+$/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (/[가-힣]/.test(koOnly)) return koOnly;
  }
  if (wordObj.hebrew) {
    return origToKoreanPron(wordObj.hebrew);
  }
  return raw;
}


// --- 해설 문장 속 원어 자동 표기 보정 (원어[한글 발음] / 문맥에 뜻 없으면 (한글 뜻) 추가) ---
function normalizeOrigLookupKey(str) {
  if (!str) return "";
  return String(str)
    .normalize("NFD")
    .replace(/[\u0591-\u05C7\u0300-\u036F]/g, "")
    .toLowerCase()
    .replace(/ς/g, "σ")
    .replace(/[^\u05D0-\u05EA\u0370-\u03FF]+/g, " ")
    .trim();
}

function harmonizeKoreanJosa(prevWord, josa) {
  if (!prevWord || !josa) return josa || "";
  const m = String(prevWord).match(/([가-힣])[^가-힣]*$/);
  if (!m) return josa;
  const code = m[1].charCodeAt(0) - 0xAC00;
  if (code < 0 || code > 11171) return josa;
  const jong = code % 28;
  const hasBatchim = jong !== 0;
  const isRieul = jong === 8;
  if (josa === "은" || josa === "는") return hasBatchim ? "은" : "는";
  if (josa === "이" || josa === "가") return hasBatchim ? "이" : "가";
  if (josa === "을" || josa === "를") return hasBatchim ? "을" : "를";
  if (josa === "과" || josa === "와") return hasBatchim ? "과" : "와";
  if (josa === "으로" || josa === "로") return (hasBatchim && !isRieul) ? "으로" : "로";
  if (josa === "이라는" || josa === "라는") return hasBatchim ? "이라는" : "라는";
  if (josa === "이라고" || josa === "라고") return hasBatchim ? "이라고" : "라고";
  if (josa === "이란" || josa === "란") return hasBatchim ? "이란" : "란";
  return josa;
}

function hasMeaningInSentence(sentenceWithoutOrig, meaning) {
  if (!meaning || !sentenceWithoutOrig) return false;
  const cleanM = String(meaning).replace(/[()\[\]'"“”‘’·ㆍ/,]+/g, " ");
  const tokens = cleanM.split(/\s+/).map(t => t.trim()).filter(t => /[가-힣]/.test(t));
  const stop1 = new Set("그이한것수등때안위로에의와과도만은는이가을를".split(""));
  for (const tok of tokens) {
    let stem = tok.replace(/(하였|했|았|었|하|이)?다$/, "");
    stem = stem.replace(/(에서|으로|에게|께서|[의에로와과도만은는이가을를])$/, "");
    for (const cand of [tok, stem]) {
      if (cand.length >= 2 && sentenceWithoutOrig.includes(cand)) return true;
      if (cand.length === 1 && !stop1.has(cand) && sentenceWithoutOrig.includes(cand)) return true;
    }
  }
  return false;
}

function getShortMeaning(meaning) {
  if (!meaning) return "";
  const noParen = String(meaning).replace(/\([^)]*\)/g, "").trim();
  const first = noParen.split(/[,;/·]/)[0].trim();
  return first || String(meaning).trim();
}

// 한글 발음 자모 분해·정규화 (히브리어 겹자음·음차 변이 비교용: 예 '쉴라흐' vs '쉬라흐', '에트' vs '앳')
function normalizeKoPronJamo(str) {
  if (!str) return "";
  const CHO = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  const JUNG = ["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"];
  const JONG = ["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  const mapJamo = (j, isJong = false) => {
    if (isJong && (j === "ㄷ" || j === "ㅅ" || j === "ㅆ" || j === "ㅈ" || j === "ㅊ" || j === "ㅌ")) return "ㅌ";
    if (j === "ㄲ" || j === "ㅋ") return "ㅋ";
    if (j === "ㄸ" || j === "ㅌ") return "ㅌ";
    if (j === "ㅃ" || j === "ㅍ") return "ㅂ";
    if (j === "ㅆ") return "ㅅ";
    if (j === "ㅉ" || j === "ㅊ") return "ㅈ";
    if (j === "ㅐ" || j === "ㅔ" || j === "ㅒ" || j === "ㅖ") return "ㅔ";
    if (j === "ㅟ" || j === "ㅢ") return "ㅣ";
    if (j === "ㅘ") return "ㅏ";
    if (j === "ㅝ") return "ㅓ";
    if (j === "ㅙ" || j === "ㅞ" || j === "ㅚ") return "ㅔ";
    return j;
  };
  const out = [];
  for (const ch of String(str)) {
    const code = ch.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) {
      const idx = code - 0xAC00;
      const c = CHO[Math.floor(idx / 588)];
      const v = JUNG[Math.floor((idx % 588) / 28)];
      const f = JONG[idx % 28];
      if (c && c !== "ㅇ") out.push(mapJamo(c, false));
      // 자음 뒤 받침 없는 'ㅡ'(예: 에트·야드)는 음차 보조 모음이므로 비교 시 생략
      if (v && !(v === "ㅡ" && c && c !== "ㅇ" && !f)) out.push(mapJamo(v, false));
      if (f) out.push(mapJamo(f, true));
    }
  }
  let collapsed = "";
  for (let i = 0; i < out.length; i++) {
    if (i > 0 && out[i] === out[i - 1]) continue;
    collapsed += out[i];
  }
  return collapsed;
}

function koPronSimilarity(a, b) {
  const s1 = normalizeKoPronJamo(a);
  const s2 = normalizeKoPronJamo(b);
  if (!s1 || !s2) return 0;
  if (s1 === s2) return 1;
  if (Math.min(s1.length, s2.length) <= 2) return 0;
  const m = s1.length, n = s2.length;
  const maxLen = Math.max(m, n);
  if (Math.abs(m - n) > Math.ceil(maxLen * 0.45)) return 0;
  const dp = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = tmp;
    }
  }
  return 1 - dp[n] / maxLen;
}

function findOrigByKoreanPron(pron, hintMeaning, pronEntries, origTokens, opts = {}) {
  if (!pron) return "";
  const minCardScore = opts.minCardScore ?? 0.78;
  const minTokenScore = opts.minTokenScore ?? 0.78;
  const allowTokens = opts.allowTokens !== false;

  let bestOrig = "";
  let bestScore = 0;

  // 1순위: 현재 절의 단어 카드(keyWords · grammarWords · root)에서 대조
  for (const e of pronEntries) {
    const sim = koPronSimilarity(pron, e.pron);
    let score = sim;
    if (hintMeaning && e.meaning && sim >= 0.55) {
      if (hasMeaningInSentence(hintMeaning, e.meaning) || hasMeaningInSentence(e.meaning, hintMeaning)) {
        score += 0.15;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestOrig = e.hebrew;
    }
  }
  if (bestScore >= minCardScore) return bestOrig;

  // 2순위: 현재 절의 히브리어/헬라어 원문 단어와 자동 발음 대조
  if (allowTokens && origTokens.length) {
    bestOrig = "";
    bestScore = 0;
    const isMulti = /\s/.test(pron.trim());
    for (let i = 0; i < origTokens.length; i++) {
      const cands = [origTokens[i]];
      if (isMulti && i + 1 < origTokens.length) cands.push(`${origTokens[i]} ${origTokens[i + 1]}`);
      for (const tok of cands) {
        const sim = koPronSimilarity(pron, origToKoreanPron(tok));
        if (sim > bestScore) {
          bestScore = sim;
          bestOrig = tok;
        }
      }
    }
    if (bestScore >= minTokenScore) return bestOrig;
  }

  return "";
}

const META_KO_WORDS = new Set([
  "원어", "원문", "본문", "단어", "동사", "명사", "형용사", "부사", "전치사", "접속사",
  "어근", "원형", "표현", "의미", "풀이", "해석", "분석", "발음", "문법", "성경", "말씀",
  "구절", "문맥", "배경", "신학", "히브리어", "헬라어", "개역한글", "하나님", "여호와", "예수님", "성령님"
]);

function formatInlineOrigWords(text, data = null, origVerseText = "") {
  if (!text) return "";
  let str = String(text);
  const hasCandidate =
    /[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF\[\('"‘’“”]/.test(str) ||
    /(?:히브리어|헬라어|원어|어근|원형)/.test(str);
  if (!hasCandidate) return str;

  const wordMap = new Map();
  const pronEntries = [];
  if (data && typeof data === "object") {
    for (const list of [data.keyWords, data.grammarWords]) {
      if (!Array.isArray(list)) continue;
      for (const w of list) {
        if (!w || !w.hebrew) continue;
        const heb = String(w.hebrew).trim();
        const pron = ensureKoreanPron(w);
        const meaning = String(w.meaning || "").trim();
        const key = normalizeOrigLookupKey(heb);
        if (key && !wordMap.has(key)) {
          wordMap.set(key, { pron, meaning });
        }
        if (pron) pronEntries.push({ hebrew: heb, pron, meaning });
        if (w.root) {
          const rm = String(w.root).match(/([\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF]+)\s*\(\s*([가-힣\s·-]+?)(?:\s*[·ㆍ,:/-]\s*([^)]+))?\)/);
          if (rm) pronEntries.push({ hebrew: rm[1].trim(), pron: rm[2].trim(), meaning: (rm[3] || "").trim() });
        }
      }
    }
  }

  const origTokens = origVerseText
    ? String(origVerseText)
        .split(/[\s\u05BE\u05C3,;·.!?«»"'()\[\]—–-]+/)
        .map(t => t.replace(/^[^\u0590-\u05FF\u0300-\u03FF\u1F00-\u1FFF]+|[^\u0590-\u05FF\u0300-\u03FF\u1F00-\u1FFF]+$/g, "").trim())
        .filter(Boolean)
    : [];

  // 0-A단계: '쉴라흐[쉴라흐](보내다)'처럼 원어가 빠지고 한글 발음이 중복된 표기 자동 복원/정리
  if (/\[[가-힣]/.test(str)) {
    const koDupRe = /((?:[가-힣·-]+\s+){0,2}[가-힣·-]+)(['"’”]?)\s*\[\s*([가-힣][가-힣\s·-]{0,30})\s*\](?=\s*(\([^)]*\))?)/g;
    str = str.replace(koDupRe, (full, beforeChunk, closeQ = "", brPron = "", nextParen = "") => {
      const cleanPron = brPron.trim();
      const parts = beforeChunk.split(/(\s+)/);
      const wordIndices = [];
      for (let i = 0; i < parts.length; i += 2) wordIndices.push(i);

      // 가장 유사도가 높은 뒤쪽 단어 구간만 선택 (앞의 '원어인 ', '와 ' 등을 삼키지 않도록 보호)
      let bestStart = -1;
      let bestSim = 0;
      for (const idx of wordIndices) {
        const cand = parts.slice(idx).join("");
        const sim = koPronSimilarity(cand, cleanPron);
        if (sim > bestSim || (sim === bestSim && idx > bestStart)) {
          bestSim = sim;
          bestStart = idx;
        }
      }
      if (bestSim < 0.72 || bestStart < 0) return full;

      const prefix = parts.slice(0, bestStart).join("");
      const matchedCand = parts.slice(bestStart).join("").trim();
      const hintMeaning = nextParen ? nextParen.slice(1, -1).trim() : "";
      const foundOrig =
        findOrigByKoreanPron(cleanPron, hintMeaning, pronEntries, origTokens) ||
        findOrigByKoreanPron(matchedCand, hintMeaning, pronEntries, origTokens);
      if (foundOrig) {
        return `${prefix}${foundOrig}[${matchedCand || cleanPron}]${closeQ}`;
      }
      // 원어를 찾을 수 없는 경우에도 중복 대괄호([앳])를 제거해 깔끔하게 표기
      return `${prefix}${matchedCand || cleanPron}${closeQ}`;
    });
  }

  // 0-B단계: 대괄호 없이 '쉴라흐(보내다)'처럼 한글 발음과 뜻만 단독 표기된 경우 단어 카드 대조 후 원어 보강
  if (pronEntries.length && /\(/.test(str)) {
    const koParenRe = /(^|[\s'"‘“(·,])([가-힣·-]{2,14})\s*\(([^()]{1,24})\)/g;
    str = str.replace(koParenRe, (full, pre, ko, mTxt) => {
      const cleanKo = ko.trim();
      const cleanM = mTxt.trim();
      if (!/[가-힣]/.test(cleanM) || /[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF]/.test(cleanM)) return full;
      for (const e of pronEntries) {
        if (
          koPronSimilarity(cleanKo, e.pron) >= 0.9 &&
          e.meaning &&
          (hasMeaningInSentence(cleanM, e.meaning) || hasMeaningInSentence(e.meaning, cleanM))
        ) {
          return `${pre}${e.hebrew}[${cleanKo}](${cleanM})`;
        }
      }
      return full;
    });
  }

  // 0-C단계: '나타타', ‘바라’처럼 따옴표 안에 한글 원어 발음만 단독 표기된 경우 원어 자동 복원
  if ((pronEntries.length || origTokens.length) && /['"‘“]/.test(str)) {
    const koQuoteRe = /‘([^‘’\n]+)’|“([^“”\n]+)”|'([^'\n]+)'|"([^"\n]+)"/g;
    str = str.replace(koQuoteRe, (full, q1, q2, q3, q4, offset) => {
      const inner = q1 ?? q2 ?? q3 ?? q4 ?? "";
      const openQ = full[0];
      const closeQ = full[full.length - 1];
      const cleanKo = inner.trim();
      if (!/^[가-힣][가-힣\s·-]{0,24}$/.test(cleanKo) || META_KO_WORDS.has(cleanKo)) return full;

      const after = str.slice(offset + full.length);
      if (/^\s*\[/.test(after)) return full;

      const before = str.slice(Math.max(0, offset - 26), offset);
      if (/[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF]\s*[\(\[]?\s*$/.test(before)) return full;

      const hasOrigCue =
        /(?:히브리어|헬라어|원어|어근|원형|단어|동사|명사|형용사|전치사|접속사|표현)\s*(?:인|는|은|의)?\s*$/.test(before) ||
        /^\s*(?:라는|이라는|라고|이라고|이란|란)?\s*(?:원어|단어|동사|명사|어근|원형|표현)/.test(after);

      if (cleanKo.length === 1) {
        if (!hasOrigCue) return full;
        const exact = pronEntries.find(e => e.pron === cleanKo);
        return exact ? `${openQ}${exact.hebrew}[${cleanKo}]${closeQ}` : full;
      }

      if (!hasOrigCue) {
        const isPlainMeaning = pronEntries.some(
          e => e.meaning && e.pron !== cleanKo && hasMeaningInSentence(e.meaning, cleanKo)
        );
        if (isPlainMeaning) return full;
      }

      const nextParenMatch = after.match(/^\s*\(([^()]{1,30})\)/);
      const hintMeaning = nextParenMatch ? nextParenMatch[1].trim() : "";

      const foundOrig = findOrigByKoreanPron(cleanKo, hintMeaning, pronEntries, origTokens, {
        minCardScore: hasOrigCue ? 0.78 : (cleanKo.length === 2 ? 0.90 : 0.85),
        minTokenScore: hasOrigCue ? 0.80 : 0.92,
        allowTokens: hasOrigCue || cleanKo.length >= 3
      });

      if (!foundOrig) return full;
      return `${openQ}${foundOrig}[${cleanKo}]${closeQ}`;
    });
  }

  // 0-D단계: 따옴표 없이 '히브리어 원어 나타타를', '원어 바라가'처럼 지시어 뒤 한글 발음만 적힌 경우 복원
  if ((pronEntries.length || origTokens.length) && /(?:히브리어|헬라어|원어|어근|원형)/.test(str)) {
    const koCueRe = /(히브리어\s*원어|헬라어\s*원어|히브리어|헬라어|원어인|원어|어근|원형)(\s+)([가-힣·-]{2,16})(?!\s*[\[\(])/g;
    str = str.replace(koCueRe, (full, cue, sp, rawWord) => {
      if (!META_KO_WORDS.has(rawWord)) {
        const wholeOrig = findOrigByKoreanPron(rawWord, "", pronEntries, origTokens, {
          minCardScore: 0.82,
          minTokenScore: 0.84,
          allowTokens: true
        });
        if (wholeOrig) return `${cue}${sp}${wholeOrig}[${rawWord}]`;
      }

      const jm = rawWord.match(/^([가-힣·-]{2,14}?)(이라는|이라고|이란|에서|으로|에게|께서|라는|라고|란|은|는|이|가|을|를|의|와|과|로|도|만)$/);
      if (!jm) return full;
      const stem = jm[1];
      const josa = jm[2] || "";
      if (!stem || META_KO_WORDS.has(stem)) return full;

      const foundOrig = findOrigByKoreanPron(stem, "", pronEntries, origTokens, {
        minCardScore: 0.80,
        minTokenScore: 0.82,
        allowTokens: true
      });
      if (!foundOrig) return full;
      return `${cue}${sp}${foundOrig}[${stem}]${josa}`;
    });
  }

  if (!/[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF]/.test(str)) return str;

  const origRe = /((?:[\u0590-\u05FF]+(?:[\s\u05BE\u05C3]+[\u0590-\u05FF]+)*)|(?:[\u0370-\u03FF\u1F00-\u1FFF]+(?:\s+[\u0370-\u03FF\u1F00-\u1FFF]+)*))(\s*\[[^\]]*\])?(\s*\([^)]*\))?(['"’”]?)((?:이라는|이라고|이란|으로|은|는|이|가|을|를|과|와|로|라는|라고|란)(?=[\s.,?!)'"”’]|$))?/g;
  const parts = str.split(/([.?!。\n]+)/);

  let result = parts.map(seg => {
    if (!seg || !/[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF]/.test(seg)) return seg;
    return seg.replace(origRe, (full, orig, br = "", pr = "", closeQ = "", josa = "", pos) => {
      const before = seg.slice(0, pos);
      const openCnt = (before.match(/\(/g) || []).length;
      const closeCnt = (before.match(/\)/g) || []).length;
      const inParens = openCnt > closeCnt;

      const info = wordMap.get(normalizeOrigLookupKey(orig));
      let pron = "";
      if (br) {
        const innerBr = br.trim().slice(1, -1).trim();
        if (/[가-힣]/.test(innerBr)) {
          pron = innerBr
            .replace(/[A-Za-zʻʼʾʿˈˌāēīōūṣṭḥšś]+/g, "")
            .replace(/^[\[\]()\s·,-]+|[\[\]()\s·,-]+$/g, "")
            .replace(/\s+/g, " ")
            .trim();
        }
      }
      if (!pron && info?.pron) pron = info.pron;
      if (!pron) pron = origToKoreanPron(orig);
      if (!pron) return full;

      // 괄호 내부의 '뜻(원어[발음])' 구조는 이미 뜻이 앞에 있으므로 발음만 정리
      if (inParens) {
        return `${orig}[${pron}]${pr || ""}${closeQ || ""}${josa || ""}`;
      }

      let parenStr = pr || "";
      if (parenStr) {
        const innerPr = parenStr.trim().slice(1, -1).trim();
        // 괄호 안이 발음과 완전히 중복되면 제거
        if (innerPr === pron) parenStr = "";
      }

      // 괄호 뜻이 아직 없고 단어 사전에 뜻이 있을 때, 문장 앞뒤에 뜻이 안 나오면 (한글 뜻) 자동 보충
      let addedMeaning = "";
      const hasFollowingParen = /^\s*\(/.test(seg.slice(pos + full.length));
      if (!parenStr && !hasFollowingParen && info?.meaning) {
        const rest = seg.slice(0, pos) + " " + seg.slice(pos + full.length);
        if (!hasMeaningInSentence(rest, info.meaning)) {
          const sm = getShortMeaning(info.meaning);
          if (sm && sm !== pron) {
            parenStr = `(${sm})`;
            addedMeaning = sm;
          }
        }
      }

      let finalJosa = josa || "";
      if (finalJosa) {
        const anchorWord = addedMeaning
          || (parenStr ? parenStr.trim().slice(1, -1).trim() : pron);
        finalJosa = harmonizeKoreanJosa(anchorWord, finalJosa);
      }

      return `${orig}[${pron}]${parenStr}${closeQ || ""}${finalJosa}`;
    });
  }).join("");

  // '쉴라흐(שִׁלַּח[쉴라흐])'처럼 괄호 앞 한글이 발음과 중복되는 경우 'שִׁלַּח[쉴라흐]'로 정리
  result = result.replace(
    /([가-힣·-]+)\s*\(\s*((?:[\u0590-\u05FF]+(?:[\s\u05BE\u05C3]+[\u0590-\u05FF]+)*)|(?:[\u0370-\u03FF\u1F00-\u1FFF]+(?:\s+[\u0370-\u03FF\u1F00-\u1FFF]+)*))\[([^\]]+)\]\s*\)/g,
    (full, ko, orig, pron) => (koPronSimilarity(ko, pron) >= 0.85 ? `${orig}[${pron}]` : full)
  );

  return result;
}

// AI 응답 저장 전 발음 필드 및 해설 문장 속 원어 표기 일관성 정규화
function normalizeAiResult(mode, data, vObj) {
  if (!data || typeof data !== "object") return data;
  const origVerse = vObj?.hebrew || "";
  if (mode === "paja") {
    if (!/[가-힣]/.test(String(data.fullPronunciation || "")) && origVerse) {
      data.fullPronunciation = origToKoreanPron(origVerse);
    }
    if (Array.isArray(data.keyWords)) {
      data.keyWords.forEach(w => {
        if (w && typeof w === "object") w.pron = ensureKoreanPron(w);
      });
    }
    if (typeof data.coreMessage === "string") {
      data.coreMessage = formatInlineOrigWords(data.coreMessage, data, origVerse);
    }
    if (Array.isArray(data.keyWords)) {
      data.keyWords.forEach(w => {
        if (w && typeof w.desc === "string") w.desc = formatInlineOrigWords(w.desc, data, origVerse);
      });
    }
  } else if (mode === "theology") {
    if (Array.isArray(data.grammarWords)) {
      data.grammarWords.forEach(w => {
        if (w && typeof w === "object") w.pron = ensureKoreanPron(w);
      });
    }
    for (const field of ["intent", "context", "historicalContext", "application"]) {
      if (typeof data[field] === "string") {
        data[field] = formatInlineOrigWords(data[field], data, origVerse);
      }
    }
    if (Array.isArray(data.grammarWords)) {
      data.grammarWords.forEach(w => {
        if (w && typeof w.desc === "string") w.desc = formatInlineOrigWords(w.desc, data, origVerse);
      });
    }
  }
  return data;
}


function getRefUrl(refText, bObj, chapter, verse) {
  const t = String(refText || "").toLowerCase();
  const slug = bObj.slug;
  if (t.includes("칼빈") || t.includes("calvin")) {
    return `https://biblehub.com/commentaries/calvin/${slug}/${chapter}.htm`;
  }
  if (t.includes("매튜") || t.includes("헨리") || t.includes("henry")) {
    return `https://biblehub.com/commentaries/mhcw/${slug}/${chapter}.htm`;
  }
  if (t.includes("카일") || t.includes("델리취") || t.includes("keil") || t.includes("delitzsch")) {
    return `https://biblehub.com/commentaries/kad/${slug}/${chapter}.htm`;
  }
  if (t.includes("길") && (t.includes("존") || t.includes("gill"))) {
    return `https://biblehub.com/commentaries/gill/${slug}/${chapter}.htm`;
  }
  if (t.includes("반즈") || t.includes("barnes")) {
    return `https://biblehub.com/commentaries/barnes/${slug}/${chapter}.htm`;
  }
  if (t.includes("제이미슨") || t.includes("포셋") || t.includes("jfb")) {
    return `https://biblehub.com/commentaries/jfb/${slug}/${chapter}.htm`;
  }
  if (t.includes("nicot") || t.includes("wbc") || t.includes("틴데일") || t.includes("tyndale") || t.includes("totc")) {
    return `https://www.google.com/search?q=${encodeURIComponent(`${refText} ${bObj.name} ${chapter}:${verse}`)}`;
  }
  return `https://biblehub.com/commentaries/${slug}/${chapter}-${verse}.htm`;
}

function getVerifyLinks(bObj, chapter, verse) {
  const isNt = bObj?.testament === "nt" || Number(bObj?.id) >= 40;
  const bhUrl = `https://biblehub.com/interlinear/${bObj.slug}/${chapter}-${verse}.htm`;
  const bhCom = `https://biblehub.com/commentaries/${bObj.slug}/${chapter}-${verse}.htm`;
  const langLbl = isNt ? "헬라어" : "히브리어";
  const commLbl = isNt ? "Matthew Henry · Calvin 등" : "Keil &amp; Delitzsch 등";
  return `
    <div class="ext-links">
      <a class="ext-link" href="${bhUrl}" target="_blank" rel="noopener">📖 BibleHub ${langLbl} 원어·스트롱 대조 ↗</a>
      <a class="ext-link" href="${bhCom}" target="_blank" rel="noopener">📚 정통 주석서 원문 대조(${commLbl}) ↗</a>
    </div>`;
}

// --- 성경 로드 (구약 39권 WLC + 신약 27권 헬라어 TR/TISCH 자동 지원) ---
function fillBooks(testament, selectedBookId = null) {
  const t = testament === "nt" ? "nt" : "ot";
  state.testament = t;
  document.body.classList.toggle("is-nt", t === "nt");
  document.querySelectorAll("#testamentToggle .tt-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.testament === t);
  });
  const list = BOOKS.filter(b => b.testament === t);
  $("selBook").innerHTML = list.map(b => `<option value="${b.id}">${b.name}</option>`).join("");
  if (selectedBookId && list.some(b => b.id === Number(selectedBookId))) {
    $("selBook").value = String(selectedBookId);
  }
  if ($("chkHebLabel")) {
    $("chkHebLabel").textContent = t === "nt" ? "헬라어 함께 보기" : "히브리어 함께 보기";
  }
}

function fillChapters(bookId) {
  const b = getBook(bookId);
  $("selChapter").innerHTML = Array.from({ length: b.chapters }, (_, i) => `<option value="${i+1}">${i+1}장</option>`).join("");
}

function fillVerses(cnt, target) {
  $("selVerse").innerHTML = Array.from({ length: cnt }, (_, i) => `<option value="${i+1}">${i+1}절</option>`).join("");
  $("selVerse").value = Math.min(Math.max(1, target), cnt);
}

async function fetchOriginalChapter(bookId, chapter) {
  if (Number(bookId) < 40) {
    const r = await fetch(`https://bolls.life/get-text/WLC/${bookId}/${chapter}/`);
    if (r.status === 429) throw new Error("RATE_LIMIT_429");
    if (!r.ok) throw new Error("WLC fetch failed");
    return await r.json();
  }
  // 신약 헬라어 원문: TR 우선, 429 수신 시 연쇄 폴백 즉시 중단(추가 차단 방지)
  const candidates = Array.from(new Set([preferredNtTrans, "TR", "TISCH", "SBLGNT"]));
  for (const code of candidates) {
    const r = await fetch(`https://bolls.life/get-text/${code}/${bookId}/${chapter}/`);
    if (r.status === 429) throw new Error("RATE_LIMIT_429");
    if (r.ok) {
      const list = await r.json();
      if (Array.isArray(list) && list.length > 0) {
        preferredNtTrans = code;
        return list;
      }
    }
  }
  return [];
}

// Cloudflare Worker R2 성경 본문 공유 캐시 우선 조회 (1회 요청으로 개역한글+원문 동시 확보)
async function fetchChapterViaR2Proxy(bookId, chapter) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 11000);
  try {
    

const _un = isAdmin ? "관리자" : String(localStorage.getItem("davar_invite_name_v1") || "").trim();
    const _unQs = _un ? `&un=${encodeURIComponent(_un)}` : "";
    const r = await fetch(`${PROXY_URL}/bible-cache?b=${bookId}&c=${chapter}${_unQs}`, { signal: ctrl.signal });


    if (r.status === 429) return { status: "rate_limit" };
    if (!r.ok) return { status: "fallback" };
    const j = await r.json();
    if (j && Array.isArray(j.verses) && j.verses.length > 0) {
      return { status: "ok", verses: j.verses, cache: r.headers.get("X-Bible-Cache") || "" };
    }
    return { status: "fallback" };
  } catch {
    return { status: "fallback" };
  } finally {
    clearTimeout(timer);
  }
}

async function loadChapter(bookId, chapter, targetVerse = 1, autoAi = true, keepPlay = false) {
  if (!keepPlay) stopAudio();
  state.bookId = Number(bookId);
  state.chapter = Number(chapter);
  const b = getBook();

  fillBooks(b.testament, state.bookId);
  $("selBook").value = String(state.bookId);
  fillChapters(state.bookId);
  $("selChapter").value = String(state.chapter);
  $("readTitle").textContent = `${b.name} ${state.chapter}장`;
  $("stickyBibleLabel").textContent = `${b.name} ${state.chapter}장`;

  const ck = `${state.bookId}-${state.chapter}`;
  if (!chapterCache[ck]) {
    $("verseList").innerHTML = `<div class="empty-box"><span class="spin"></span>성경 본문을 불러오고 있습니다...</div>`;
    try {
      // 1) Cloudflare R2 본문 캐시 우선 조회 (HIT 시 0.1초 즉시 로드, bolls.life 429 완전 회피)
      const proxyRes = await fetchChapterViaR2Proxy(state.bookId, state.chapter);
      if (proxyRes.status === "rate_limit") {
        throw new Error("RATE_LIMIT_429");
      }

      if (proxyRes.status === "ok") {
        chapterCache[ck] = proxyRes.verses;
      } else {
        // 2) 워커 미배포 등 비상 시에만 bolls.life 직접 조회 (429 수신 시 연쇄 재시도 즉시 중단)
        const kRes = await fetch(`https://bolls.life/get-text/KRV/${state.bookId}/${state.chapter}/`);
        if (kRes.status === 429) throw new Error("RATE_LIMIT_429");
        if (!kRes.ok) throw new Error(`HTTP_${kRes.status}`);
        const kList = await kRes.json();

        let hList = [];
        try {
          hList = await fetchOriginalChapter(state.bookId, state.chapter);
        } catch (origErr) {
          if (origErr?.message !== "RATE_LIMIT_429") hList = [];
        }

        const clean = s => (s || "").replace(/<[^>]*>?/gm, "").replace(/\s+/g, " ").trim();
        const cleanOrig = s => clean(s).replace(/\b[GH]\d+\b/g, "").replace(/\s+/g, " ").trim();
        chapterCache[ck] = kList.map((k, i) => {
          const h = (Array.isArray(hList) ? hList.find(x => x.verse === k.verse) || hList[i] : null) || {};
          return { verse: k.verse, hebrew: cleanOrig(h.text), korean: clean(k.text) };
        });
      }
    } catch (err) {
      const is429 = err?.message === "RATE_LIMIT_429";
      const msg = !navigator.onLine
        ? "오프라인 상태라 새 성경 본문을 불러올 수 없습니다. 인터넷 연결 후 다시 시도해 주세요."
        : is429
          ? "성경 본문 서버 요청이 일시적으로 제한되었습니다(429). 1~2분 뒤 다시 시도해 주세요."
          : "성경 본문을 불러오지 못했습니다. 네트워크 상태를 확인한 뒤 다시 시도해 주세요.";
      $("verseList").innerHTML = `<div class="empty-box" style="color:#fca5a5">${msg}<br/><button class="btn-primary btn-teal" id="btnRetryChapter" style="margin-top:12px;">다시 시도</button></div>`;
      $("btnRetryChapter")?.addEventListener("click", (e) => {
        e.currentTarget.disabled = true;
        loadChapter(state.bookId, state.chapter, targetVerse, autoAi, keepPlay);
      });
      return false;
    }
  }

  state.verses = chapterCache[ck];
  $("readCount").textContent = `총 ${state.verses.length}절`;
  const v = Math.min(Math.max(1, Number(targetVerse) || 1), state.verses.length);
  fillVerses(state.verses.length, v);
  renderList();
  selectVerse(v, true, !autoAi);
  return true;
}

function getNextChapterInfo(bookId = state.bookId, chapter = state.chapter) {
  const idx = BOOKS.findIndex(b => b.id === Number(bookId));
  if (idx < 0) return null;
  let nb = BOOKS[idx].id, nc = Number(chapter) + 1;
  if (nc > BOOKS[idx].chapters) {
    if (idx + 1 >= BOOKS.length) return null;
    nb = BOOKS[idx + 1].id;
    nc = 1;
  }
  return { book: getBook(nb), chapter: nc };
}

async function nextChapter(sid) {
  const next = getNextChapterInfo(state.bookId, state.chapter);
  if (!next) return false;
  if (state.session !== sid) return false;
  return (await loadChapter(next.book.id, next.chapter, 1, false, true)) && state.session === sid;
}

// --- 렌더링 ---
function renderList() {
  const showHeb = $("chkHeb").checked;
  const isNt = isNtBook(state.bookId);
  const origLang = isNt ? "el" : "he";
  const origDir = isNt ? "ltr" : "rtl";
  const origCls = isNt ? "v-heb is-greek" : "v-heb";
  $("verseList").innerHTML = state.verses.map(v => {
    const isSel = v.verse === state.verse;
    const isPlaying = state.playing && state.playMode === "korean" && v.verse === state.verse;
    const cls = ["v-item", isSel ? "selected" : "", isPlaying ? "playing" : ""].filter(Boolean).join(" ");
    const koId = `read-${state.bookId}-${state.chapter}-${v.verse}-ko`;
    const heId = `read-${state.bookId}-${state.chapter}-${v.verse}-he`;
    return `
    <div class="${cls}" id="v-${v.verse}" data-v="${v.verse}">
      <div class="v-top">
        <span class="v-num">${v.verse}절</span>
        <div class="v-btns">
          <button class="v-mini" data-act="play">▶ 듣기</button>
          <button class="v-mini" data-act="paja">원어</button>
        </div>
      </div>
      <div class="v-kor">${renderHlText(v.korean, koId)}</div>
      ${showHeb && v.hebrew ? `<div class="${origCls}" lang="${origLang}" dir="${origDir}">${renderHlText(v.hebrew, heId)}</div>` : ""}
    </div>`;
  }).join("");
}

$("verseList").addEventListener("click", (e) => {
  if (hlMode && e.target.closest(".hl-w")) return;
  const item = e.target.closest(".v-item");
  if (!item) return;
  const vNum = Number(item.dataset.v);
  const btn = e.target.closest(".v-mini");
  if (btn) {
    if (btn.dataset.act === "play") {
      unlockAudio();
      setPlayMode("korean");
      selectVerse(vNum, false, true);
      playLoop("korean", vNum);
    } else if (btn.dataset.act === "paja") {
      selectVerse(vNum, false, false);
      switchTab("paja");
    }
    return;
  }
  if (!hlMode) {
    unlockAudio();
    setPlayMode("korean");
    selectVerse(vNum, false, true);
    playLoop("korean", vNum);
  }
});
function selectVerse(vNum, scroll = false, skipAi = false) {
  state.verse = Number(vNum);
  $("selVerse").value = state.verse;
  savePos();
  const refLabel = `${getBook().name} ${state.chapter}장 ${state.verse}절`;
  $("pTitle").textContent = refLabel;
  $("coverCtaText").innerHTML = `이어서 묵상하기<br/><span style="display:block;font-size:0.84em;font-weight:600;opacity:0.85;margin-top:3px;">${refLabel}</span>`;

  document.querySelectorAll(".v-item").forEach(el => {
    el.classList.toggle("selected", Number(el.dataset.v) === state.verse);
  });
  if (state.playing) updateMediaSession();
  if (scroll && !document.hidden) {
    if (state.tab === "read") scrollToReadingEl($("v-" + state.verse));
  }

  renderPaja();
  renderTheo();
  updateChapterCompleteBtn();
  if (!skipAi) scheduleAutoAi();
}

function updateBadges() {}

function renderPaja() {
  const v = getVerse();
  if (!v) return;
  const b = getBook(), k = `${state.bookId}-${state.chapter}-${v.verse}`;
  const isNt = b.testament === "nt";
  const origLang = isNt ? "el" : "he";
  const origDir = isNt ? "ltr" : "rtl";
  const origName = isNt ? "헬라어" : "히브리어";
  const srcTag = isNt ? `${preferredNtTrans || "TR"} · KRV` : "WLC · KRV";
  const grkCls = isNt ? " is-greek" : "";

  const _pajaSaved = getSaved("paja", v);
  $("pajaTitle").innerHTML = `${escapeHtml(b.name)} ${state.chapter}:${v.verse} 핵심 원어${_pajaSaved?.verifiedByAdmin ? `<span class="verified-badge">✓ 검수 완료</span>` : ""}`;
  $("pajaKor").innerHTML = renderHlText(v.korean, `paja-${k}-kor`);
  $("pajaHeb").className = `hero-heb${grkCls}`;
  $("pajaHeb").setAttribute("lang", origLang);
  $("pajaHeb").setAttribute("dir", origDir);
  $("pajaHeb").innerHTML = renderHlText(v.hebrew, `paja-${k}-heb`);

  const loading = inFlight.paja.has(k);
  $("btnRePaja").disabled = loading;
  $("btnRePaja").textContent = loading ? "분석 중..." : "다시 분석";

  const data = getSaved("paja", v);
  if (data) {
    const fullPron = /[가-힣]/.test(String(data.fullPronunciation || ""))
      ? data.fullPronunciation
      : origToKoreanPron(v.hebrew);
    $("pajaPron").textContent = fullPron || "";
    const words = Array.isArray(data.keyWords) ? data.keyWords : [];

    $("pajaBody").innerHTML = `
      <div class="msg-box tap-speak" id="pajaMsgBox" title="탭하면 핵심 메시지부터 이어서 자동으로 들을 수 있습니다">
        <h4>
          <span>원어로 보는 하나님의 핵심 메시지</span>
          <span class="tap-badge">${ICON_SPK} 이어 듣기</span>
        </h4>
        <p>${renderHlText(fixVerseParticles(formatInlineOrigWords(data.coreMessage, data, v.hebrew)), `paja-${k}-msg`)}</p>
      </div>
      <div style="font-size:.76rem;color:var(--sub);margin-bottom:8px;">구절·핵심 메시지·단어 카드를 탭하면 해당 카드부터 이어서 자동으로 들을 수 있습니다.</div>
      <div class="w-grid">
        ${words.map((w, i) => {
          const koPron = ensureKoreanPron(w);
          return `
          <div class="w-card" data-w="${i}">
            <div class="w-head">
              <span class="w-pron">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
                ${escapeHtml(koPron)}
              </span>
              <span class="w-heb${grkCls}" lang="${origLang}" dir="${origDir}">${escapeHtml(w.hebrew)}</span>
            </div>
            <div class="w-mean">${renderHlText(w.meaning, `paja-${k}-w${i}-m`)}</div>
            ${Array.isArray(w.parts) && w.parts.length ? `
              <div class="w-paja-box">
                <div class="w-paja-lbl">어근 · 형태소 분해</div>
                <div class="w-parts">
                  ${w.parts.map((pt, pi) => `${pi > 0 ? `<span class="w-plus">+</span>` : ""}<span class="w-part"><span class="w-part-he${grkCls}" lang="${origLang}" dir="${origDir}">${escapeHtml(pt.hebrew || "")}</span><span class="w-part-ko">${escapeHtml(pt.meaning || "")}</span>${pt.role ? `<span class="w-part-role">(${escapeHtml(pt.role)})</span>` : ""}</span>`).join("")}
                </div>
              </div>` : ""}
            ${w.root ? `<div class="w-root">${escapeHtml(w.root)}</div>` : ""}
            <div class="w-desc">${renderHlText(fixVerseParticles(formatInlineOrigWords(w.desc, data, v.hebrew)), `paja-${k}-w${i}-d`)}</div>
          </div>`;
        }).join("")}
      </div>
      <div class="basis-box">
        <h4>학습 안내 및 원문 대조 (${srcTag})</h4>
        <p>이 원어 풀이는 ${origName} 원문과 개역한글(KRV)을 바탕으로 AI가 일반 성도의 이해를 돕기 위해 정리한 학습 보조 자료입니다. 사본과 번역본의 차이로 일부 절 번호·표현이 다를 수 있으며, 원어 음성은 현대 ${origName} TTS 기준이라 성경 시대 발음과 다소 차이가 있을 수 있습니다. 사전 원문이나 스트롱 번호를 직접 대조하려면 아래 링크를 참고하세요.</p>
        ${getVerifyLinks(b, state.chapter, v.verse)}
      </div>`;
  } else if (loading) {
    $("pajaPron").innerHTML = `<span class="spin"></span>핵심 원어 정리 중...`;
    $("pajaBody").innerHTML = `<div class="empty-box"><span class="spin"></span>${origName} 원문에서 핵심 단어를 선별해 쉽게 정리하고 있습니다...</div>`;
  } else {
    $("pajaPron").textContent = "";
    $("pajaBody").innerHTML = isAdmin
      ? `<div class="empty-box">상단의 <strong>다시 분석</strong> 버튼을 눌러 주세요.</div>`
      : `<div class="empty-box">아직 불러오지 않은 구절입니다.<br/><button class="btn-primary btn-teal" data-load-once="paja" style="margin-top:10px;">핵심 원어 불러오기</button></div>`;
  }
  updateBadges();
}

$("pajaVerseBox").addEventListener("click", (e) => {
  if (hlMode && e.target.closest(".hl-w")) return;
  if (hlMode) return;
  const v = getVerse();
  if (!v) return;
  unlockAudio();
  playLoop("paja", v.verse, { type: "verse" });
});

$("pajaBody").addEventListener("click", (e) => {
  if (e.target.closest("a")) return;
  const loadBtn = e.target.closest('[data-load-once="paja"]');
  if (loadBtn) { runAi("paja", false); return; }
  if (hlMode) return;

  const v = getVerse();
  if (!v) return;

  const msgBox = e.target.closest("#pajaMsgBox");
  if (msgBox) {
    unlockAudio();
    playLoop("paja", v.verse, { type: "msg" });
    return;
  }

  const card = e.target.closest(".w-card");
  if (!card) return;
  const wIdx = Number(card.dataset.w);
  unlockAudio();
  playLoop("paja", v.verse, { type: "word", idx: wIdx });
});

function renderTheo() {
  const v = getVerse();
  if (!v) return;
  const b = getBook(), k = `${state.bookId}-${state.chapter}-${v.verse}`;
  const isNt = b.testament === "nt";
  const origLang = isNt ? "el" : "he";
  const origDir = isNt ? "ltr" : "rtl";
  const srcTag = isNt ? `${preferredNtTrans || "TR"} · KRV` : "WLC · KRV";
  const grkCls = isNt ? " is-greek" : "";
  const _theoSaved = getSaved("theology", v);
  $("theoTitle").innerHTML = `${escapeHtml(b.name)} ${state.chapter}:${v.verse} 정통 주해${_theoSaved?.verifiedByAdmin ? `<span class="verified-badge">✓ 검수 완료</span>` : ""}`;
  $("theoKor").innerHTML = renderHlText(v.korean, `theo-${k}-kor`);

  const loading = inFlight.theology.has(k);
  $("btnReTheo").disabled = loading;
  $("btnReTheo").textContent = loading ? "생성 중..." : "다시 생성";

  const data = getSaved("theology", v);
  if (data) {
    const appSec = data.application
      ? `<div class="theo-sec tap-speak" id="theo-sec-3" data-tsec="3" title="탭하면 이 항목부터 이어서 자동으로 들을 수 있습니다"><h4><span>3. 개혁주의 신학적 관점</span><span class="tap-badge">${ICON_SPK} 이어 듣기</span></h4><p>${renderHlText(fixVerseParticles(formatInlineOrigWords(data.application, data, v.hebrew)), `theo-${k}-s3`)}</p></div>`
      : "";
    $("theoBody").innerHTML = `
      <div style="font-size:.76rem;color:var(--sub);margin-bottom:8px;">본문이나 주해 카드를 탭하면 해당 카드부터 이어서 자동으로 들을 수 있습니다.</div>
      <div class="theo-list">
        <div class="theo-sec tap-speak" id="theo-sec-0" data-tsec="0" title="탭하면 이 항목부터 이어서 자동으로 들을 수 있습니다">
          <h4><span>1. 쉬운 말로 풀어 보기</span><span class="tap-badge">${ICON_SPK} 이어 듣기</span></h4>
          <p>${renderHlText(fixVerseParticles(formatInlineOrigWords(data.intent, data, v.hebrew)), `theo-${k}-s0`)}</p>
        </div>
        <div class="theo-sec tap-speak" id="theo-sec-2" data-tsec="2" title="탭하면 이 항목부터 이어서 자동으로 들을 수 있습니다">
          <h4><span>2. 문맥에 따른 해석</span><span class="tap-badge">${ICON_SPK} 이어 듣기</span></h4>
          <p>${renderHlText(fixVerseParticles(formatInlineOrigWords(data.context || data.historicalContext || "", data, v.hebrew)), `theo-${k}-s2`)}</p>
        </div>
        ${appSec}
        <div class="basis-box" style="margin-top:0;">
          <h4>참고 주석 및 문헌 · 원문 대조 (${srcTag})</h4>
          ${Array.isArray(data.references) && data.references.length
            ? `<div style="margin:2px 0 9px;">${data.references.map(r => `<a class="badge" href="${getRefUrl(r, b, state.chapter, v.verse)}" target="_blank" rel="noopener">📚 ${escapeHtml(r)} ↗</a>`).join("")}</div>`
            : ""}
          <p>${Array.isArray(data._liveSources) && data._liveSources.length
            ? `이 주해는 공개 성경 주석 DB(HelloAO)에서 실시간으로 불러온 <strong>${escapeHtml(data._liveSources.join(" · "))}</strong> 원문과 개역한글 장 전체 본문을 대조하여 일반 성도가 이해하기 쉽게 정리한 자료입니다. 각 주석 배지나 아래 링크에서 원문을 직접 확인해 보실 수 있습니다.`
            : "위 목록은 정통 개혁주의 주석 전통을 바탕으로 정리할 때 반영한 대표 주석서입니다. 각 주석 배지나 아래 링크를 눌러 실제 원문과 대조해 보실 수 있습니다."}</p>
          ${getVerifyLinks(b, state.chapter, v.verse)}
        </div>
      </div>`;
  } else if (loading) {
    $("theoBody").innerHTML = `<div class="empty-box"><span class="spin"></span>공개 주석 원문 대조 및 2단계 사실 검증을 거쳐 주해를 정리하고 있습니다...</div>`;
  } else {
    $("theoBody").innerHTML = isAdmin
      ? `<div class="empty-box">상단의 <strong>다시 생성</strong> 버튼을 눌러 주세요.</div>`
      : `<div class="empty-box">아직 불러오지 않은 구절입니다.<br/><button class="btn-primary btn-blue" data-load-once="theology" style="margin-top:10px;">정통 주해 불러오기</button></div>`;
  }
  updateBadges();
}

$("theoVerseBox").addEventListener("click", (e) => {
  if (hlMode && e.target.closest(".hl-w")) return;
  if (hlMode) return;
  const v = getVerse();
  if (!v) return;
  unlockAudio();
  playLoop("theology", v.verse, { type: "verse" });
});

$("theoBody").addEventListener("click", (e) => {
  if (e.target.closest("a")) return;
  const loadBtn = e.target.closest('[data-load-once="theology"]');
  if (loadBtn) { runAi("theology", false); return; }
  if (hlMode) return;

  const v = getVerse();
  const data = getSaved("theology", v);
  if (!v || !data) return;

  const gItem = e.target.closest(".g-item");
  if (gItem) {
    const idx = Number(gItem.dataset.gidx);
    unlockAudio();
    playLoop("theology", v.verse, { type: "grammar", idx });
    return;
  }

  const sec = e.target.closest(".theo-sec[data-tsec]");
  if (!sec) return;
  const secId = Number(sec.dataset.tsec);
  unlockAudio();
  if (secId === 1) {
    playLoop("theology", v.verse, { type: "grammar", idx: 0 });
  } else {
    playLoop("theology", v.verse, { type: "sec", sec: secId });
  }
});

// --- 학술 근거 중심 프롬프트 & 프리페칭 ---
async function callAi(prompt) {
  const res = await fetch(PROXY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt })
  });
  const raw = await res.text();
  if (!res.ok) {
    let msg = "";
    try { const j = JSON.parse(raw); msg = j.error?.message || j.error || ""; } catch {}
    throw new Error(`오류 (${res.status})${msg ? `: ${msg}` : ""}`);
  }
  const j = JSON.parse(raw);
  const txt = (j.candidates?.[0]?.content?.parts?.[0]?.text || "").replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  return JSON.parse(txt);
}

// --- Cloudflare R2 AI 해설 공유 캐시 연동 (기기 간 100% 텍스트·오디오 일치) ---
function saveLocalAi(mode, b, c, verseNum, obj) {
  try {
    localStorage.setItem(cacheKey(mode, b, c, verseNum), JSON.stringify(obj));
  } catch {
    pruneOldCache(true);
    try { localStorage.setItem(cacheKey(mode, b, c, verseNum), JSON.stringify(obj)); } catch {}
  }
}

async function fetchSharedAi(mode, b, c, verseNum) {
  if (!navigator.onLine) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4500);
  try {
    const r = await fetch(
      `${PROXY_URL}/ai-cache?mode=${encodeURIComponent(mode)}&b=${b}&c=${c}&v=${verseNum}`,
      { method: "GET", cache: "no-store", signal: ctrl.signal }
    );
    if (!r.ok) return null;
    const j = await r.json();
    return j && typeof j === "object" && !Array.isArray(j) ? j : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function saveSharedAi(mode, b, c, verseNum, data, force = false, verifiedByAdmin = undefined) {
  if (!navigator.onLine) return { ok: false, data };
  const headers = { "Content-Type": "application/json" };
  if (force && isAdmin && adminToken) headers["X-Admin-Key"] = adminToken;
  const payload = { mode, b: Number(b), c: Number(c), v: Number(verseNum), data, force: Boolean(force) };
  if (verifiedByAdmin !== undefined) payload.verifiedByAdmin = Boolean(verifiedByAdmin);

  const r = await fetch(`${PROXY_URL}/ai-cache`, {
    method: "PUT",
    headers,
    body: JSON.stringify(payload)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    throw new Error(j.error || `R2 저장 실패 (${r.status})`);
  }
  return { ok: true, data: j.data || data, status: r.headers.get("X-AI-Cache") || "" };
}

// 이미 기기에 캐시된 구절도 세션당 1회 백그라운드로 R2 최신/관리자 수정본과 동기화
function syncSharedAiInBg(mode, b, c, vObj) {
  if (!vObj || !navigator.onLine) return;
  const sk = `${mode}:${b}-${c}-${vObj.verse}`;
  if (syncedSharedKeys.has(sk)) return;
  syncedSharedKeys.add(sk);

  fetchSharedAi(mode, b, c, vObj.verse).then(remote => {
    if (!remote) return;
    const norm = normalizeAiResult(mode, remote, vObj);
    if (isCorruptedAiResponse(mode, norm)) return;
    const local = getSaved(mode, vObj, b, c);
    const changed = !local
      || (norm._updatedAt && norm._updatedAt !== local._updatedAt)
      || (Boolean(norm.verifiedByAdmin) !== Boolean(local.verifiedByAdmin));
    if (changed) {
      saveLocalAi(mode, b, c, vObj.verse, norm);
      if (state.bookId === b && state.chapter === c && state.verse === vObj.verse) {
        if (mode === "paja") renderPaja();
        else if (mode === "theology") renderTheo();
        else if (mode === "map" && $("mapModal")?.classList.contains("open")) renderMapModal();
      }
    }
  }).catch(() => {});
}


// --- 공개 정통 주석 원문 실시간 연동 (HelloAO Free Use Bible API · 무료) ---

const commentaryCache = {};

function extractHelloAoText(node) {
  if (!node) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(extractHelloAoText).filter(Boolean).join(" ");
  if (typeof node === "object") {
    if (typeof node.text === "string") return node.text;
    if (node.content) return extractHelloAoText(node.content);
  }
  return "";
}

async function fetchHelloAoChapter(commId, usfm, chapter) {
  const ck = `${commId}-${usfm}-${chapter}`;
  if (commentaryCache[ck] !== undefined) return commentaryCache[ck];
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3500);
  try {
    const res = await fetch(`https://bible.helloao.org/api/c/${commId}/${usfm}/${chapter}.json`, { signal: ctrl.signal });
    if (!res.ok) { commentaryCache[ck] = null; return null; }
    const data = await res.json();
    commentaryCache[ck] = data;
    return data;
  } catch {
    commentaryCache[ck] = null;
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function pickVerseCommentary(chapterData, verseNum) {
  const ch = chapterData?.chapter;
  if (!ch) return "";
  const items = Array.isArray(ch.content) ? ch.content : [];
  const vNum = Number(verseNum);
  const verseItems = items.filter(it => it && it.type === "verse" && typeof it.number === "number");
  let matched = verseItems.find(it => it.number === vNum);
  // 여러 절을 묶어 해설한 경우(예: 1~7절을 1절에 묶음) 바로 앞 시작 절 해설을 참고
  if (!matched && verseItems.length > 0) {
    const prevs = verseItems.filter(it => it.number < vNum);
    if (prevs.length > 0) {
      const nearest = prevs[prevs.length - 1];
      if (vNum - nearest.number <= 8) matched = nearest;
    }
  }
  let raw = matched ? extractHelloAoText(matched.content) : "";
  if (!raw && typeof ch.introduction === "string") raw = ch.introduction;
  return raw.replace(/\s+/g, " ").trim().slice(0, 1100);
}

async function fetchPublicCommentary(bookId, chapter, verseNum) {
  if (!navigator.onLine) return { text: "", sources: [] };
  const usfm = OT_USFM[Number(bookId)];
  if (!usfm) return { text: "", sources: [] };
  const results = await Promise.all(
    PUBLIC_COMMENTARIES.map(async (c) => {
      const data = await fetchHelloAoChapter(c.id, usfm, chapter);
      const excerpt = data ? pickVerseCommentary(data, verseNum) : "";
      return excerpt ? { label: c.label, excerpt } : null;
    })
  );
  const valid = results.filter(Boolean);
  if (!valid.length) return { text: "", sources: [] };
  const text = valid.map(x => `[${x.label}]\n${x.excerpt}`).join("\n\n");
  return { text, sources: valid.map(x => x.label) };
}

// 현재 장 전체 성경 본문 문맥 추출 (인물·지명·숫자·사건 순서 교차 검증 기준)
function getChapterContext(b, c, vNum) {
  const list = chapterCache[`${b}-${c}`] || (state.bookId === Number(b) && state.chapter === Number(c) ? state.verses : []);
  if (!Array.isArray(list) || list.length === 0) return "";
  const cur = Number(vNum);
  let target = list;
  // 시편 119편(176절) 등 80절을 넘는 초대형 장만 토큰 보호를 위해 앞뒤 30절 + 서두 5절로 제한
  if (list.length > 80) {
    const start = Math.max(1, cur - 30);
    const end = cur + 30;
    target = list.filter(x => x.verse <= 5 || (x.verse >= start && x.verse <= end));
  }
  return target
    .map(x => `${x.verse === cur ? "▶ [현재 구절] " : ""}${c}:${x.verse} ${x.korean}`)
    .join("\n");
}

function requestAi(mode, b, c, vObj, opts = {}) {
  const k = `${b}-${c}-${vObj.verse}`;
  const force = Boolean(opts?.force && isAdmin);
  const instruction = String(opts?.instruction || "").trim();

  if (!force && inFlight[mode].has(k)) return inFlight[mode].get(k);

  const ref = `${getBook(b).name} ${c}:${vObj.verse}`;
  const ctxText = getChapterContext(b, c, vObj.verse);
  const p = (async () => {
    let repairCorruptedR2 = false;

    // 1) 일반 조회: R2 공유 캐시에서 먼저 가져오기 (HIT 시 AI 호출 0건, 전 기기 동일 텍스트)
    if (!force) {
      const shared = await fetchSharedAi(mode, b, c, vObj.verse);
      if (shared) {
        const normShared = normalizeAiResult(mode, shared, vObj);
        if (!isCorruptedAiResponse(mode, normShared)) {
          syncedSharedKeys.add(`${mode}:${k}`);
          return normShared;
        }
        // R2에 과거 프롬프트 유출 오류본이 들어 있으면 무시하고 새로 생성 (관리자 접속 시 R2 자동 복구)
        repairCorruptedR2 = true;
      }
    }

    // 2) R2에 아직 없거나 손상되었거나 관리자가 강제 재분석한 경우: AI 생성 (+ 2단계 검증)
    const comm = mode === "theology"
      ? await fetchPublicCommentary(b, c, vObj.verse).catch(() => ({ text: "", sources: [] }))
      : { text: "", sources: [] };
    const isNt = isNtBook(b);
    let res = await callAi(makePrompt(mode, ref, vObj, ctxText, comm.text, instruction, isNt));

    // 1차 응답에 프롬프트 안내 문구가 유출된 경우 즉시 1회 자동 재시도
    if (isCorruptedAiResponse(mode, res)) {
      const retryNote = [
        instruction,
        "이전 응답에 안내 문구(<...>, 번호 제목, 작성 규칙 등)가 그대로 출력되었습니다. 안내 문구를 절대 복사하지 말고 이 성경 구절의 실제 내용만 순수 한국어로 작성하세요."
      ].filter(Boolean).join(" ");
      res = await callAi(makePrompt(mode, ref, vObj, ctxText, comm.text, retryNote, isNt));
    }

    // 정통 주해 2단계 교차 검증 (검증 결과가 정상이면 채택, 실패·손상 시 1단계 초안 유지)
    if (mode === "theology" && res && ctxText) {
      try {
        const verified = await callAi(makeVerifyPrompt(ref, vObj, ctxText, res, isNt));
        if (verified && !isCorruptedAiResponse("theology", verified)) {
          res = verified;
          res._verified = true;
        }
      } catch {}
    }

    res = normalizeAiResult(mode, res, vObj);
    if (isCorruptedAiResponse(mode, res)) {
      throw new Error("AI 해설이 올바르게 생성되지 않았습니다. 잠시 후 다시 시도해 주세요.");
    }
    if (comm.sources.length) res._liveSources = comm.sources;

    // 3) 검증을 통과한 정상 결과만 R2 공유 캐시에 저장 (손상본은 R2 저장 원천 차단)
    const shouldForceR2 = force || (repairCorruptedR2 && isAdmin);
    try {
      const savedRes = await saveSharedAi(mode, b, c, vObj.verse, res, shouldForceR2);
      if (savedRes?.data) {
        const candidate = normalizeAiResult(mode, savedRes.data, vObj);
        if (!isCorruptedAiResponse(mode, candidate)) {
          res = candidate;
          syncedSharedKeys.add(`${mode}:${k}`);
        }
      }
    } catch (e) {
      console.warn("R2 AI cache save skipped:", e?.message || e);
    }
    return res;
  })()
    .then(res => {
      saveLocalAi(mode, b, c, vObj.verse, res);
      return res;
    })
    .finally(() => {
      if (inFlight[mode].get(k) === p) inFlight[mode].delete(k);
      if (mode === "paja") renderPaja();
      else if (mode === "theology") renderTheo();
      else if (mode === "map" && $("mapModal")?.classList.contains("open")) renderMapModal();
    });

  inFlight[mode].set(k, p);
  updateBadges();
  return p;
}

function prefetchNext(mode, vNum = state.verse) {
  const nextV = getVerse(vNum + 1);
  if (!nextV || getSaved(mode, nextV)) { updateBadges(); return; }
  requestAi(mode, state.bookId, state.chapter, nextV).catch(() => {});
}

async function runAi(mode, isAuto = false, opts = {}) {
  const v = getVerse();
  if (!v) return;
  const b = state.bookId, c = state.chapter;
  const existing = getSaved(mode, v);
  if (existing && (isAuto || !isAdmin)) {
    if (isAuto) {
      syncSharedAiInBg(mode, b, c, v);
      prefetchNext(mode, v.verse);
    } else {
      alert("다시 생성 기능은 관리자만 사용할 수 있습니다.");
    }
    return;
  }
  const force = Boolean((opts?.force || (!isAuto && existing)) && isAdmin);
  try {
    const p = requestAi(mode, b, c, v, { force, instruction: opts?.instruction || "" });
    mode === "paja" ? renderPaja() : renderTheo();
    await p;
    if (state.bookId === b && state.chapter === c && state.verse === v.verse) prefetchNext(mode, v.verse);
  } catch (err) {
    if (!isAuto) alert(err.message);
  }
}

function scheduleAutoAi() {
  clearTimeout(autoTimer);
  if (state.tab === "read") return;
  autoTimer = setTimeout(() => runAi(state.tab, true), 120);
}

// --- 이벤트 ---
function switchTab(tab, shouldSave = true) {
  state.tab = tab;
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  document.querySelectorAll(".panel").forEach(p => p.classList.toggle("active", p.id === `panel-${tab}`));
  setPlayMode(tab === "read" ? "korean" : tab);
  if (shouldSave) savePos();
  scheduleAutoAi();
}

document.querySelectorAll(".tab-btn").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.tab)));
document.querySelectorAll(".mp-btn").forEach(b => b.addEventListener("click", () => {
  setPlayMode(b.dataset.mode);
  if (state.playing && !state.paused) playLoop(state.playMode, state.verse);
}));

$("chkHeb").addEventListener("change", renderList);
$("testamentToggle")?.addEventListener("click", (e) => {
  const btn = e.target.closest(".tt-btn");
  if (!btn) return;
  const target = btn.dataset.testament;
  if (target === state.testament) return;
  const pos = loadTestamentPos(target);
  loadChapter(pos.b, pos.c, pos.v, true, false);
});
$("selBook").addEventListener("change", () => { fillChapters($("selBook").value); loadChapter($("selBook").value, 1, 1); });
$("selChapter").addEventListener("change", () => loadChapter($("selBook").value, $("selChapter").value, 1));
$("selVerse").addEventListener("change", () => selectVerse($("selVerse").value, true, false));
$("btnPrevCh").addEventListener("click", () => { if (state.chapter > 1) loadChapter(state.bookId, state.chapter - 1, 1); });
$("btnNextCh").addEventListener("click", () => { if (state.chapter < getBook().chapters) loadChapter(state.bookId, state.chapter + 1, 1); });

$("btnPajaPrev").addEventListener("click", () => { if (state.verse > 1) selectVerse(state.verse - 1); });
$("btnPajaNext").addEventListener("click", () => { if (state.verse < state.verses.length) selectVerse(state.verse + 1); });
$("btnTheoPrev").addEventListener("click", () => { if (state.verse > 1) selectVerse(state.verse - 1); });
$("btnTheoNext").addEventListener("click", () => { if (state.verse < state.verses.length) selectVerse(state.verse + 1); });

$("btnRePaja").addEventListener("click", () => runAi("paja", false, { force: true }));
$("btnReTheo").addEventListener("click", () => runAi("theology", false, { force: true }));
$("btnEditPaja").addEventListener("click", () => openAdminEditModal("paja"));
$("btnEditTheo").addEventListener("click", () => openAdminEditModal("theology"));
$("btnPlayPaja").addEventListener("click", () => { unlockAudio(); setPlayMode("paja"); playLoop("paja", state.verse); });
$("btnPlayTheo").addEventListener("click", () => { unlockAudio(); setPlayMode("theology"); playLoop("theology", state.verse); });

$("btnPlay").addEventListener("click", () => {
  unlockAudio();
  if (!state.playing) playLoop(state.playMode, state.verse);
  else if (state.paused) resumePlayback();
  else pausePlayback();
});
$("btnStop").addEventListener("click", stopAudio);

$("btnSpeed").addEventListener("click", (e) => {
  e.stopPropagation();
  $("speedPopover").classList.toggle("open");
});
$("speedRange").addEventListener("input", (e) => {
  setPlaybackSpeed(e.target.value);
});
$("btnSpeedReset").addEventListener("click", () => {
  setPlaybackSpeed(1.0);
});
$("speedPresets").addEventListener("click", (e) => {
  const btn = e.target.closest(".sp-btn");
  if (!btn) return;
  setPlaybackSpeed(btn.dataset.spd);
});
document.addEventListener("click", (e) => {
  const pop = $("speedPopover");
  if (pop?.classList.contains("open") && !pop.contains(e.target) && e.target !== $("btnSpeed")) {
    pop.classList.remove("open");
  }
});
document.addEventListener("keydown", (e) => {
  if ($("guideModal")?.classList.contains("open")) {
    if (e.key === "Escape") closeGuideModal(true);
    else if (e.key === "ArrowRight") { setGuideAuto(false); stepGuide(1); }
    else if (e.key === "ArrowLeft") { setGuideAuto(false); stepGuide(-1); }
    return;
  }
  if (e.key === "Escape") {
    $("speedPopover")?.classList.remove("open");
    if ($("adminEditModal")?.classList.contains("open")) closeAdminEditModal();
    if ($("adminModal")?.classList.contains("open")) closeAdminModal();
  }
});

// 1장 완료 알림 모달 버튼 이벤트
$("btnChAlertNext").addEventListener("click", () => {
  unlockAudio();
  closeChapterAlert(true);
});
$("btnChAlertStop").addEventListener("click", () => closeChapterAlert(false));
$("btnCloseChAlert").addEventListener("click", () => closeChapterAlert(false));
$("chapterAlertModal").addEventListener("click", (e) => {
  if (e.target === $("chapterAlertModal")) closeChapterAlert(false);
});

$("btnPrevV").addEventListener("click", () => {
  if (state.verse > 1) {
    const active = state.playing && !state.paused;
    selectVerse(state.verse - 1, true, active && state.playMode === "korean");
    if (active) playLoop(state.playMode, state.verse);
  }
});
$("btnNextV").addEventListener("click", () => {
  if (state.verse < state.verses.length) {
    const active = state.playing && !state.paused;
    selectVerse(state.verse + 1, true, active && state.playMode === "korean");
    if (active) playLoop(state.playMode, state.verse);
  }
});

// 전역 형광펜 모드 & 터치/드래그 밑줄 이벤트
$("btnHlMode").addEventListener("click", () => setHlMode(!hlMode));
$("btnHlDone").addEventListener("click", () => setHlMode(false));
$("hlToolbar").addEventListener("click", (e) => {
  const dot = e.target.closest(".hl-dot");
  if (!dot) return;
  hlColor = dot.dataset.hl;
  document.querySelectorAll("#hlToolbar .hl-dot").forEach(d => d.classList.toggle("active", d === dot));
});

const mainEl = document.querySelector("main");
let touchSwipeState = null; // null | "pending" | "swipe" | "scroll"
let touchStartX = 0, touchStartY = 0;
let touchStartSpan = null;
let lastSwipedKey = "";
let suppressHlClick = false;

function paintHlSpan(span, toggleSame) {
  if (!span) return;
  const key = `${span.dataset.hlB}:${span.dataset.wi}`;
  if (!toggleSame && key === lastSwipedKey) return;
  lastSwipedKey = key;
  const next = setWordHighlight(span.dataset.hlB, span.dataset.wi, hlColor, toggleSame);
  applyHlSpanClass(span, next);
}

// 형광펜 모드에서 단어 터치(클릭)로 밑줄 긋기/지우기
mainEl.addEventListener("click", (e) => {
  if (!hlMode) return;
  if (suppressHlClick) { suppressHlClick = false; return; }
  const span = e.target.closest(".hl-w");
  if (!span) return;
  e.preventDefault();
  e.stopPropagation();
  paintHlSpan(span, true);
});

// 모바일 한 손가락 가로 스와이프로 연속 밑줄 긋기 (세로 스크롤은 정상 유지)
mainEl.addEventListener("touchstart", (e) => {
  if (!hlMode || e.touches.length !== 1) { touchSwipeState = null; return; }
  const t = e.touches[0];
  touchStartX = t.clientX;
  touchStartY = t.clientY;
  touchStartSpan = e.target.closest(".hl-w");
  touchSwipeState = "pending";
  lastSwipedKey = "";
}, { passive: true });

mainEl.addEventListener("touchmove", (e) => {
  if (!hlMode || e.touches.length !== 1 || !touchSwipeState || touchSwipeState === "scroll") return;
  const t = e.touches[0];
  const dx = Math.abs(t.clientX - touchStartX);
  const dy = Math.abs(t.clientY - touchStartY);

  if (touchSwipeState === "pending") {
    if (dx > 8 && dx > dy * 1.15) {
      touchSwipeState = "swipe";
      if (touchStartSpan) paintHlSpan(touchStartSpan, false);
    } else if (dy > 10 && dy > dx) {
      touchSwipeState = "scroll";
      return;
    } else {
      return;
    }
  }

  if (touchSwipeState === "swipe") {
    e.preventDefault();
    const el = document.elementFromPoint(t.clientX, t.clientY);
    const span = el?.closest?.(".hl-w");
    if (span) paintHlSpan(span, false);
  }
}, { passive: false });

const endTouchSwipe = () => {
  if (touchSwipeState === "swipe") {
    suppressHlClick = true;
    setTimeout(() => { suppressHlClick = false; }, 350);
  }
  touchSwipeState = null;
  touchStartSpan = null;
  lastSwipedKey = "";
};
mainEl.addEventListener("touchend", endTouchSwipe, { passive: true });
mainEl.addEventListener("touchcancel", endTouchSwipe, { passive: true });

// PC 마우스 드래그로 여러 단어 연속 밑줄 긋기
mainEl.addEventListener("pointerdown", (e) => {
  if (!hlMode || e.pointerType !== "mouse") return;
  const span = e.target.closest(".hl-w");
  if (!span) return;
  isMousePainting = true;
  lastSwipedKey = "";
});
mainEl.addEventListener("pointermove", (e) => {
  if (!hlMode || !isMousePainting) return;
  const span = e.target.closest(".hl-w");
  if (!span) return;
  paintHlSpan(span, false);
});
window.addEventListener("pointerup", () => { isMousePainting = false; lastSwipedKey = ""; });

// 글자 크기 조절 이벤트 (통독 · 핵심원어 · 정통주해 통합 동기화)
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-font-act]");
  if (!btn) return;
  if (btn.dataset.fontAct === "down" && fontStep > 0) {
    fontStep--;
    applyFontStep();
  } else if (btn.dataset.fontAct === "up" && fontStep < FONT_STEPS.length - 1) {
    fontStep++;
    applyFontStep();
  }
});

// 장 하단 읽기 완료 / 다음 장 이동 이벤트
$("btnToggleComplete").addEventListener("click", () => {
  const nextDone = !isChapterRead(state.bookId, state.chapter);
  setChapterRead(state.bookId, state.chapter, nextDone);
});
$("btnFootNextCh").addEventListener("click", () => {
  const idx = BOOKS.findIndex(b => b.id === state.bookId);
  if (state.chapter < getBook().chapters) {
    loadChapter(state.bookId, state.chapter + 1, 1);
  } else if (idx + 1 < BOOKS.length) {
    loadChapter(BOOKS[idx + 1].id, 1, 1);
  }
});

// 통독 기록 모달 이벤트
$("btnOpenProg").addEventListener("click", openProgressModal);
$("btnCoverProg").addEventListener("click", openProgressModal);
$("btnCloseProg").addEventListener("click", closeProgressModal);
$("progModal").addEventListener("click", (e) => { if (e.target === $("progModal")) closeProgressModal(); });
$("btnProgResume").addEventListener("click", () => { closeProgressModal(); closeCover("read"); });
$("progFilterTabs")?.addEventListener("click", (e) => {
  const btn = e.target.closest(".pf-btn");
  if (!btn) return;
  progFilter = btn.dataset.pfilter || "all";
  renderProgressModal();
});
$("btnResetAllProg").addEventListener("click", () => {
  if (confirm("성경 66권 통독 기록을 모두 초기화할까요?")) {
    readProgress = {};
    saveProgress();
    updateProgressUi();
  }
});

// --- 통독 기록 · 형광펜 JSON 백업 저장 & 불러오기 ---
$("btnExportBackup")?.addEventListener("click", async () => {
  const payload = {
    app: "davar-logos",
    version: 1,
    exportedAt: new Date().toISOString(),
    readProgress,
    freeHighlights,
    pos: { b: state.bookId, c: state.chapter, v: state.verse, t: state.tab }
  };
  const jsonText = JSON.stringify(payload, null, 2);
  const day = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  const fileName = `davar-logos-backup-${day}.json`;
  const isKakao = /KAKAOTALK/i.test(navigator.userAgent || "");

  const copyFallback = async (reason) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(jsonText);
      } else {
        const ta = document.createElement("textarea");
        ta.value = jsonText;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      alert(`${reason}\n백업 데이터(JSON)를 클립보드에 복사했습니다.\n메모장이나 카카오톡 '나에게 보내기'에 붙여넣어 보관하거나, Safari/Chrome에서 다시 저장해 주세요.`);
    } catch {
      alert("이 브라우저에서는 파일 저장이 제한됩니다. Safari 또는 Chrome에서 열어 백업 저장을 진행해 주세요.");
    }
  };

  try {
    if (isKakao) {
      const file = new File([jsonText], fileName, { type: "application/json" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "다바르·로고스 통독 백업" });
          return;
        } catch (err) {
          if (err?.name === "AbortError") return;
        }
      }
      await copyFallback("카카오톡 인앱 브라우저에서는 파일 다운로드가 제한될 수 있습니다.");
      return;
    }

    const blob = new Blob([jsonText], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    await copyFallback("파일 저장 중 브라우저 제한이 발생했습니다.");
  }
});

function importBackupJsonText(text) {
  if (typeof text !== "string" || !text.trim()) {
    alert("복원할 백업 데이터가 비어 있습니다.");
    return;
  }
  if (text.length > 2 * 1024 * 1024) {
    alert("백업 데이터 크기가 너무 큽니다(최대 2MB). 올바른 백업 내용인지 확인해 주세요.");
    return;
  }
  try {
    const data = JSON.parse(text);
    if (!data || typeof data !== "object" || Array.isArray(data) || (!data.readProgress && !data.freeHighlights)) {
      alert("올바른 다바르·로고스 백업 데이터(JSON)가 아닙니다.");
      return;
    }

    const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
    const nextProg = JSON.parse(JSON.stringify(readProgress || {}));
    const nextHl = JSON.parse(JSON.stringify(freeHighlights || {}));
    let importedCh = 0;
    let importedHl = 0;

    if (data.readProgress && typeof data.readProgress === "object" && !Array.isArray(data.readProgress)) {
      for (const [bk, arr] of Object.entries(data.readProgress)) {
        const bNum = Number(bk);
        if (!Number.isInteger(bNum) || bNum < 1 || bNum > 66 || !Array.isArray(arr)) continue;
        const set = new Set(Array.isArray(nextProg[String(bNum)]) ? nextProg[String(bNum)] : []);
        for (const ch of arr) {
          const cNum = Number(ch);
          if (Number.isInteger(cNum) && cNum >= 1 && cNum <= 150) {
            if (!set.has(cNum)) importedCh++;
            set.add(cNum);
          }
        }
        if (set.size > 0) nextProg[String(bNum)] = Array.from(set).sort((a, b) => a - b);
      }
    }

    if (data.freeHighlights && typeof data.freeHighlights === "object" && !Array.isArray(data.freeHighlights)) {
      const validColors = new Set(["yellow", "mint", "pink", "blue"]);
      for (const [blockId, words] of Object.entries(data.freeHighlights)) {
        if (!blockId || blockId.length > 80 || FORBIDDEN_KEYS.has(blockId) || !words || typeof words !== "object" || Array.isArray(words)) continue;
        for (const [wi, color] of Object.entries(words)) {
          if (!/^\d{1,4}$/.test(String(wi))) continue;
          const cStr = String(color);
          if (!validColors.has(cStr)) continue;
          if (!nextHl[blockId]) nextHl[blockId] = {};
          if (nextHl[blockId][String(wi)] !== cStr) importedHl++;
          nextHl[blockId][String(wi)] = cStr;
        }
      }
    }

    if (!confirm(`백업 기록(신규 통독 ${importedCh}장 · 형광펜 ${importedHl}단어)을 현재 기기 기록과 합칠까요?`)) return;

    readProgress = nextProg;
    freeHighlights = nextHl;
    saveProgress();
    saveHighlights();

    updateProgressUi();
    renderList();
    renderPaja();
    renderTheo();
    alert("백업 기록을 성공적으로 불러왔습니다.");
  } catch {
    alert("백업 데이터를 읽지 못했습니다. 손상되지 않은 JSON 형식인지 확인해 주세요.");
  }
}

$("btnImportBackup")?.addEventListener("click", () => {
  const input = $("backupFileInput");
  if (input) {
    input.value = "";
    input.click();
  }
});

$("backupFileInput")?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) {
    alert("백업 파일 크기가 너무 큽니다(최대 2MB). 올바른 백업 파일인지 확인해 주세요.");
    return;
  }
  try {
    importBackupJsonText(await file.text());
  } catch {
    alert("백업 파일을 읽지 못했습니다.");
  }
});

$("btnPasteBackup")?.addEventListener("click", async () => {
  let pasted = "";
  try {
    if (navigator.clipboard?.readText) {
      pasted = await navigator.clipboard.readText();
    }
  } catch {}
  if (!pasted || !pasted.trim().startsWith("{")) {
    const manual = prompt("복사해 둔 백업 JSON 텍스트를 붙여넣어 주세요:");
    if (!manual) return;
    pasted = manual;
  }
  importBackupJsonText(pasted);
});
$("bookProgList").addEventListener("click", (e) => {
  const toggleBtn = e.target.closest("[data-toggle-book]");
  if (toggleBtn) {
    const bId = Number(toggleBtn.dataset.toggleBook);
    expandedProgBook = (expandedProgBook === bId) ? null : bId;
    renderProgressModal();
    return;
  }
  const cell = e.target.closest(".ch-cell");
  if (cell) {
    const bId = Number(cell.dataset.b), ch = Number(cell.dataset.c);
    setChapterRead(bId, ch, !isChapterRead(bId, ch));
    return;
  }
  const actBtn = e.target.closest("[data-book-act]");
  if (actBtn) {
    const bId = Number(actBtn.dataset.b);
    const bObj = getBook(bId);
    const act = actBtn.dataset.bookAct;
    if (act === "go") {
      closeProgressModal();
      closeCover("read");
      loadChapter(bId, 1, 1);
    } else if (act === "all") {
      readProgress[String(bId)] = Array.from({ length: bObj.chapters }, (_, i) => i + 1);
      saveProgress();
      updateProgressUi();
    } else if (act === "clear") {
      delete readProgress[String(bId)];
      saveProgress();
      updateProgressUi();
    }
  }
});


// --- 초기 사용 안내 플래시 (최초 진입 시 1회 자동 실행 · 상단 ? 버튼으로 재열람) ---
const GUIDE_LABELS = [
  "1 / 4 · 바로 듣기",
  "2 / 4 · 묵상 탭 · 글자 크기",
  "3 / 4 · 자유 형광펜",
  "4 / 4 · 성경 지도 · 통독 기록"
];
let guideIdx = 0;
let guideAuto = true;
let guideTimer = null;
let guideOpenedOnce = false;

function hasSeenGuide() {
  try { return localStorage.getItem(GUIDE_SEEN_KEY) === "1"; } catch { return false; }
}

function clearGuideTimer() {
  clearTimeout(guideTimer);
  guideTimer = null;
}

function renderGuideSlide() {
  const slides = document.querySelectorAll("#guideSlides .guide-slide");
  const segs = document.querySelectorAll("#guideSegs .guide-seg");
  const total = slides.length;
  guideIdx = Math.max(0, Math.min(total - 1, guideIdx));

  slides.forEach((el, i) => el.classList.toggle("active", i === guideIdx));
  segs.forEach((seg, i) => {
    seg.classList.remove("done", "current", "running");
    if (i < guideIdx) {
      seg.classList.add("done");
    } else if (i === guideIdx) {
      seg.classList.add("current");
      if (guideAuto) {
        // 애니메이션 재시작을 위한 reflow
        void seg.offsetWidth;
        seg.classList.add("running");
      }
    }
  });

  if ($("guideStepBadge")) $("guideStepBadge").textContent = GUIDE_LABELS[guideIdx] || `${guideIdx + 1} / ${total}`;
  if ($("btnGuidePrev")) $("btnGuidePrev").disabled = (guideIdx === 0);
  if ($("btnGuideNext")) {
    $("btnGuideNext").textContent = (guideIdx === total - 1) ? "말씀 묵상 시작하기" : "다음 ▶";
  }
  if ($("btnGuideAuto")) {
    $("btnGuideAuto").classList.toggle("active", guideAuto);
    $("btnGuideAuto").textContent = guideAuto ? "자동 ▶" : "수동 ⏸";
  }

  clearGuideTimer();
  if (guideAuto && $("guideModal")?.classList.contains("open")) {
    guideTimer = setTimeout(() => {
      if (guideIdx < total - 1) {
        guideIdx++;
        renderGuideSlide();
      } else {
        setGuideAuto(false);
      }
    }, 5500);
  }
}

function setGuideAuto(on) {
  guideAuto = Boolean(on);
  renderGuideSlide();
}

function stepGuide(delta) {
  const total = document.querySelectorAll("#guideSlides .guide-slide").length;
  const next = guideIdx + delta;
  if (next >= total) {
    closeGuideModal(true);
    return;
  }
  if (next < 0) return;
  guideIdx = next;
  renderGuideSlide();
}

function openGuideModal(autoPlay = true) {
  guideIdx = 0;
  guideAuto = Boolean(autoPlay);
  if ($("chkGuideDontShow")) $("chkGuideDontShow").checked = true;
  $("guideModal").classList.add("open");
  renderGuideSlide();
}

function closeGuideModal(savePreference = true) {
  clearGuideTimer();
  $("guideModal")?.classList.remove("open");
  if (savePreference) {
    try {
      if ($("chkGuideDontShow")?.checked) localStorage.setItem(GUIDE_SEEN_KEY, "1");
      else localStorage.removeItem(GUIDE_SEEN_KEY);
    } catch {}
  }
}

function maybeOpenFirstGuide() {
  if (guideOpenedOnce || hasSeenGuide()) return;
  guideOpenedOnce = true;
  setTimeout(() => openGuideModal(true), 240);
}

function initGuideEvents() {
  $("btnOpenGuide")?.addEventListener("click", () => openGuideModal(true));
  $("btnCoverGuide")?.addEventListener("click", () => openGuideModal(true));
  $("btnGuideSkip")?.addEventListener("click", () => closeGuideModal(true));
  $("btnGuidePrev")?.addEventListener("click", () => { setGuideAuto(false); stepGuide(-1); });
  $("btnGuideNext")?.addEventListener("click", () => {
    const total = document.querySelectorAll("#guideSlides .guide-slide").length;
    if (guideIdx === total - 1) {
      closeGuideModal(true);
    } else {
      setGuideAuto(false);
      stepGuide(1);
    }
  });
  $("btnGuideAuto")?.addEventListener("click", () => setGuideAuto(!guideAuto));
  $("guideModal")?.addEventListener("click", (e) => {
    if (e.target === $("guideModal")) closeGuideModal(true);
  });

  document.querySelectorAll("#guideSegs .guide-seg").forEach((seg, idx) => {
    seg.addEventListener("click", () => {
      guideIdx = idx;
      setGuideAuto(false);
    });
  });

  // 모바일 좌우 스와이프로 슬라이드 넘기기
  let gStartX = 0, gStartY = 0;
  $("guideSlides")?.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    gStartX = e.touches[0].clientX;
    gStartY = e.touches[0].clientY;
  }, { passive: true });
  $("guideSlides")?.addEventListener("touchend", (e) => {
    if (e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - gStartX;
    const dy = e.changedTouches[0].clientY - gStartY;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      setGuideAuto(false);
      stepGuide(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
}


// --- 관리자 전용 해설 직접 수정 & 수정 지시 재분석 모달 ---
let adminEditCtx = null;

function setAeStatus(msg, isErr = false) {
  const el = $("aeStatus");
  if (!el) return;
  el.textContent = msg || "";
  el.classList.toggle("err", Boolean(isErr));
}

function openAdminEditModal(mode) {
  if (!isAdmin) {
    alert("직접 수정 기능은 관리자만 사용할 수 있습니다.");
    return;
  }
  const v = getVerse();
  if (!v) return;
  const b = getBook();
  const data = getSaved(mode, v) || {};
  adminEditCtx = { mode, bookId: state.bookId, chapter: state.chapter, verse: v.verse, vObj: v, orig: JSON.parse(JSON.stringify(data)) };

  const isNt = b.testament === "nt";
  const origLang = isNt ? "el" : "he";
  const origDir = isNt ? "ltr" : "rtl";
  const origPh = isNt ? "헬라어" : "히브리어";
  const modeLabel = mode === "paja" ? "핵심 원어" : "정통 주해";
  $("adminEditTitle").textContent = `${b.name} ${state.chapter}:${v.verse} ${modeLabel} 수정`;
  $("aeInstrInput").value = "";
  $("chkAeVerified").checked = true;
  setAeStatus("");

  const container = $("aeFormFields");
  if (mode === "theology") {
    const gWords = Array.isArray(data.grammarWords) ? data.grammarWords : [];
    const refs = Array.isArray(data.references) ? data.references.join(", ") : "";
    container.innerHTML = `
      <div class="ae-group">
        <label class="ae-label" for="aeTheoIntent">1. 쉬운 말로 풀어 보기</label>
        <textarea id="aeTheoIntent" class="ae-textarea" rows="3">${escapeHtml(data.intent || "")}</textarea>
      </div>
      <div class="ae-group">
        <label class="ae-label" for="aeTheoContext">2. 문맥에 따른 해석</label>
        <textarea id="aeTheoContext" class="ae-textarea" rows="4">${escapeHtml(data.context || data.historicalContext || "")}</textarea>
      </div>
      <div class="ae-group">
        <label class="ae-label" for="aeTheoApp">3. 개혁주의 신학적 관점</label>
        <textarea id="aeTheoApp" class="ae-textarea" rows="3">${escapeHtml(data.application || "")}</textarea>
      </div>
      <div class="ae-group">
        <label class="ae-label" for="aeTheoRefs">참고 주석 (쉼표로 구분)</label>
        <input id="aeTheoRefs" class="ae-input" value="${escapeHtml(refs)}" placeholder="매튜 헨리 주석, JFB 주석" />
      </div>
    `;
  } else {
    const kWords = Array.isArray(data.keyWords) ? data.keyWords : [];
    container.innerHTML = `
      <div class="ae-group">
        <label class="ae-label" for="aePajaPron">구절 전체 한글 발음</label>
        <input id="aePajaPron" class="ae-input" value="${escapeHtml(data.fullPronunciation || "")}" />
      </div>
      <div class="ae-group">
        <label class="ae-label" for="aePajaMsg">원어로 보는 하나님의 핵심 메시지</label>
        <textarea id="aePajaMsg" class="ae-textarea" rows="3">${escapeHtml(data.coreMessage || "")}</textarea>
      </div>
      <div class="ae-group">
        <label class="ae-label">핵심 단어 카드 (${kWords.length}개)</label>
        ${kWords.length ? kWords.map((w, i) => `
          <div class="ae-word-box" data-ae-kw="${i}">
            <div class="ae-word-row">
              <input class="ae-input" data-f="hebrew" dir="${origDir}" lang="${origLang}" value="${escapeHtml(w.hebrew || "")}" placeholder="${origPh}" />
              <input class="ae-input" data-f="pron" value="${escapeHtml(ensureKoreanPron(w))}" placeholder="한글 발음" />
              <input class="ae-input" data-f="meaning" value="${escapeHtml(w.meaning || "")}" placeholder="한글 뜻" />
            </div>
            <input class="ae-input" data-f="root" value="${escapeHtml(w.root || "")}" placeholder="어근 요약 1줄" />
            <textarea class="ae-textarea" data-f="desc" rows="2" style="min-height:54px;" placeholder="단어 설명">${escapeHtml(w.desc || "")}</textarea>
          </div>
        `).join("") : `<div style="font-size:.78rem;color:var(--sub);">저장된 단어 카드가 없습니다. 먼저 원어 분석을 실행하세요.</div>`}
      </div>
    `;
  }

  $("adminEditModal").classList.add("open");
}

function closeAdminEditModal() {
  $("adminEditModal")?.classList.remove("open");
  adminEditCtx = null;
}

async function saveAdminDirectEdit() {
  if (!adminEditCtx || !isAdmin) return;
  const { mode, bookId, chapter, verse, vObj, orig } = adminEditCtx;
  const updated = JSON.parse(JSON.stringify(orig || {}));
  const verified = Boolean($("chkAeVerified")?.checked);

  if (mode === "theology") {
    updated.intent = ($("aeTheoIntent")?.value || "").trim();
    updated.context = ($("aeTheoContext")?.value || "").trim();
    updated.application = ($("aeTheoApp")?.value || "").trim();
    const refsRaw = ($("aeTheoRefs")?.value || "").trim();
    updated.references = refsRaw ? refsRaw.split(",").map(s => s.trim()).filter(Boolean) : [];
    const gwBoxes = document.querySelectorAll("#aeFormFields [data-ae-gw]");
    if (gwBoxes.length) {
      updated.grammarWords = Array.from(gwBoxes).map((box, idx) => {
        const base = Array.isArray(orig.grammarWords) && orig.grammarWords[idx] ? orig.grammarWords[idx] : {};
        return {
          ...base,
          hebrew: (box.querySelector('[data-f="hebrew"]')?.value || "").trim(),
          pron: (box.querySelector('[data-f="pron"]')?.value || "").trim(),
          meaning: (box.querySelector('[data-f="meaning"]')?.value || "").trim(),
          desc: (box.querySelector('[data-f="desc"]')?.value || "").trim(),
        };
      });
    }
  } else {
    updated.fullPronunciation = ($("aePajaPron")?.value || "").trim();
    updated.coreMessage = ($("aePajaMsg")?.value || "").trim();
    const kwBoxes = document.querySelectorAll("#aeFormFields [data-ae-kw]");
    if (kwBoxes.length) {
      updated.keyWords = Array.from(kwBoxes).map((box, idx) => {
        const base = Array.isArray(orig.keyWords) && orig.keyWords[idx] ? orig.keyWords[idx] : {};
        return {
          ...base,
          hebrew: (box.querySelector('[data-f="hebrew"]')?.value || "").trim(),
          pron: (box.querySelector('[data-f="pron"]')?.value || "").trim(),
          meaning: (box.querySelector('[data-f="meaning"]')?.value || "").trim(),
          root: (box.querySelector('[data-f="root"]')?.value || "").trim(),
          desc: (box.querySelector('[data-f="desc"]')?.value || "").trim(),
        };
      });
    }
  }

  updated.verifiedByAdmin = verified;
  const norm = normalizeAiResult(mode, updated, vObj);

  const btnSave = $("btnAeSave");
  btnSave.disabled = true;
  btnSave.textContent = "R2에 저장 중...";
  setAeStatus("Cloudflare R2 공유 캐시에 저장하고 있습니다...");
  try {
    const res = await saveSharedAi(mode, bookId, chapter, verse, norm, true, verified);
    const finalObj = normalizeAiResult(mode, res.data || norm, vObj);
    saveLocalAi(mode, bookId, chapter, verse, finalObj);
    syncedSharedKeys.add(`${mode}:${bookId}-${chapter}-${verse}`);
    closeAdminEditModal();
    if (mode === "paja") renderPaja();
    else renderTheo();
  } catch (err) {
    setAeStatus(err.message || "R2 저장 중 오류가 발생했습니다.", true);
  } finally {
    btnSave.disabled = false;
    btnSave.textContent = "R2에 저장하기";
  }
}

async function runAdminGuidedReanalyze() {
  if (!adminEditCtx || !isAdmin) return;
  const { mode } = adminEditCtx;
  const instruction = ($("aeInstrInput")?.value || "").trim();
  if (!instruction) {
    setAeStatus("AI에게 전달할 수정 지시 내용을 한 줄 입력해 주세요.", true);
    $("aeInstrInput")?.focus();
    return;
  }
  closeAdminEditModal();
  await runAi(mode, false, { force: true, instruction });
}

function initAdminEditEvents() {
  $("btnCloseAdminEdit")?.addEventListener("click", closeAdminEditModal);
  $("btnAeCancel")?.addEventListener("click", closeAdminEditModal);
  $("adminEditModal")?.addEventListener("click", (e) => {
    if (e.target === $("adminEditModal")) closeAdminEditModal();
  });
  $("btnAeSave")?.addEventListener("click", saveAdminDirectEdit);
  $("btnAeReanalyze")?.addEventListener("click", runAdminGuidedReanalyze);
  $("aeInstrInput")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); runAdminGuidedReanalyze(); }
  });
}

function syncStickyHeaderOffset() {
  const el = document.querySelector(".sticky-top");
  const h = el ? Math.ceil(el.getBoundingClientRect().height) : 118;
  document.documentElement.style.setProperty("--sticky-top-h", `${h}px`);
}
window.addEventListener("load", syncStickyHeaderOffset);
window.addEventListener("resize", syncStickyHeaderOffset);
if (typeof ResizeObserver !== "undefined") {
  const _stickyEl = document.querySelector(".sticky-top");
  if (_stickyEl) new ResizeObserver(syncStickyHeaderOffset).observe(_stickyEl);
}
// 초기화
initMapEvents();
initGuideEvents();
initAdminEditEvents();
initAdminMode();
syncStickyHeaderOffset();
initPlaybackSpeed();
applyFontStep();
updateOnlineStatus();
updateProgressUi();
let saved = { b: 1, c: 1, v: 1 };
try { const r = JSON.parse(localStorage.getItem("davar_pos")); if (r && Number(r.b)) saved = r; } catch {}
const savedBookObj = getBook(saved.b);
if (saved.t && ["read", "paja", "theology"].includes(saved.t)) {
  switchTab(saved.t, false);
}
fillBooks(savedBookObj.testament, savedBookObj.id);
loadChapter(savedBookObj.id, saved.c || 1, saved.v || 1, true, false);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("SW 등록 실패:", err);
    });
  });
}

// --- 관리자 전용 '음성 재생성' 버튼 자동 배치 (통독 · 핵심 원어 · 정통 주해) ---
(function initAdminTtsRegenButtons() {
  const addBtnAfter = (anchorId, newId, mode) => {
    const anchor = $(anchorId);
    if (!anchor || $(newId)) return;
    const btn = document.createElement("button");
    btn.id = newId;
    btn.type = "button";
    btn.className = anchor.className;
    if (!btn.classList.contains("admin-only")) btn.classList.add("admin-only");
    btn.textContent = "음성 재생성";
    btn.title = "현재 절의 한국어 음성을 원래 목소리로 다시 생성합니다";
    btn.addEventListener("click", () => regenCurrentVerseTts(mode, btn));
    anchor.insertAdjacentElement("afterend", btn);
  };

  addBtnAfter("btnRePaja", "btnRegenTtsPaja", "paja");
  addBtnAfter("btnReTheo", "btnRegenTtsTheo", "theology");
  addBtnAfter("btnToggleComplete", "btnRegenTtsRead", "read");
})();

// --- 사용자 체류 시간 · 열람 장 수 · 음성 청취 시간 측정 (5초 이상 머문 고유 장만 1일 1회 카운트) ---
(function initUsageTracker() {
  let staySec = 0;
  let audioSec = 0;
  let curChKey = "";
  let curChStay = 0;
  let unsentChapters = 0;

  const getTodayKey = () => "davar_seen_ch_" + new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  const loadSeenToday = () => {
    try { return new Set(JSON.parse(localStorage.getItem(getTodayKey()) || "[]")); } catch { return new Set(); }
  };
  const saveSeenToday = (set) => {
    try { localStorage.setItem(getTodayKey(), JSON.stringify(Array.from(set))); } catch {}
  };

  setInterval(() => {
    const isPlayingNow = Boolean(state.playing && !state.paused);
    const isVisible = document.visibilityState === "visible";

    if (isVisible || isPlayingNow) staySec += 1;
    if (isPlayingNow) audioSec += 1;

    if ((isVisible || isPlayingNow) && state.bookId && state.chapter) {
      const ck = `${state.bookId}-${state.chapter}`;
      if (ck !== curChKey) {
        curChKey = ck;
        curChStay = 1;
      } else {
        curChStay += 1;
      }
      if (curChStay === 5) {
        const seen = loadSeenToday();
        if (!seen.has(ck)) {
          seen.add(ck);
          saveSeenToday(seen);
          unsentChapters += 1;
        }
      }
    }
  }, 1000);

  function flushUsage() {
    if (staySec < 5 && audioSec < 5 && unsentChapters === 0) return;
    if (typeof PROXY_URL === "undefined" || !navigator.onLine) return;

    const un = isAdmin ? "관리자" : String(localStorage.getItem("davar_invite_name_v1") || "").trim();
    const payload = JSON.stringify({ un, staySec, audioSec, chaptersRead: unsentChapters });

    staySec = 0;
    audioSec = 0;
    unsentChapters = 0;

    try {
      const blob = new Blob([payload], { type: "text/plain;charset=UTF-8" });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(`${PROXY_URL}/usage-ping`, blob);
      } else {
        fetch(`${PROXY_URL}/usage-ping`, { method: "POST", body: payload, keepalive: true }).catch(() => {});
      }
    } catch {}
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushUsage();
  });
  window.addEventListener("pagehide", flushUsage);
})();

