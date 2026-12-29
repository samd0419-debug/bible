// =============================================================================
// audio.js — 음성 낭독 엔진, TTS 텍스트 정규화, 배속·잠금화면·자동 스크롤 제어
// =============================================================================

const audio = new Audio();
audio.preload = "auto";
audio.preservesPitch = true;
audio.webkitPreservesPitch = true;
audio.setAttribute("playsinline", "");

const bgAudio = new Audio(SILENT_WAV);
bgAudio.loop = true;
bgAudio.volume = 0.01;
bgAudio.setAttribute("playsinline", "");

let wakeLock = null, audioUnlocked = false, resumeQueue = [];
let chapterAlertResolver = null;
let activeChunk = null;
let ignorePauseUntil = 0;
let isLoadingChunk = false;

let currentTtsCat = "etc";
function getMonitorUid() {
  try {
    let uid = localStorage.getItem("davar_anon_uid");
    if (!uid) {
      uid = "u_" + Math.random().toString(36).slice(2, 10);
      localStorage.setItem("davar_anon_uid", uid);
    }
    return uid;
  } catch {
    return "anon";
  }
}

function isNtBook(bookId = state.bookId) {
  return Number(bookId) >= 40;
}
function getOrigLang(bookId = state.bookId) {
  return isNtBook(bookId) ? "el" : "he";
}

// --- 재생 속도 제어 (0.85x ~ 2.0x) ---
function formatSpeed(spd) {
  const rounded = Math.round(Number(spd) * 100) / 100;
  if (Math.abs(rounded - Math.round(rounded * 10) / 10) < 0.001) {
    return rounded.toFixed(1) + "x";
  }
  return rounded.toFixed(2) + "x";
}

function applyAudioPlaybackRate() {
  try { audio.playbackRate = state.speed || 1.0; } catch {}
}
audio.addEventListener("loadedmetadata", applyAudioPlaybackRate);
audio.addEventListener("play", applyAudioPlaybackRate);

function setPlaybackSpeed(val, save = true) {
  let s = Math.round(Number(val) * 20) / 20;
  if (isNaN(s)) s = 1.0;
  s = Math.min(SPEED_MAX, Math.max(SPEED_MIN, s));
  state.speed = s;
  applyAudioPlaybackRate();
  const label = formatSpeed(s);
  if ($("btnSpeed")) $("btnSpeed").textContent = label;
  if ($("speedValLabel")) $("speedValLabel").textContent = label;
  if ($("speedRange")) $("speedRange").value = String(s);
  document.querySelectorAll("#speedPresets .sp-btn").forEach(btn => {
    btn.classList.toggle("active", Math.abs(Number(btn.dataset.spd) - s) < 0.01);
  });
  if (save) {
    try { localStorage.setItem(SPEED_KEY, String(s)); } catch {}
  }
}

function initPlaybackSpeed() {
  let savedSpd = 1.0;
  let clamped = false;
  try {
    const raw = parseFloat(localStorage.getItem(SPEED_KEY));
    if (!isNaN(raw)) {
      savedSpd = Math.min(SPEED_MAX, Math.max(SPEED_MIN, raw));
      if (Math.abs(savedSpd - raw) > 0.001) clamped = true;
    }
  } catch {}
  setPlaybackSpeed(savedSpd, clamped);
}

function expandBookAbbr(text) {
  if (!text) return "";
  return String(text).replace(BOOK_ABBR_RE, (_, pre, abbr) => pre + BOOK_ABBR_MAP[abbr] + " ");
}

// "1:4는" -> "1:4은", "1:4가" -> "1:4이" 등 조사 보정, '입다가의' 오기 정리 및 '뒤절 -> 뒷절' 사이시옷 보정
function fixVerseParticles(text) {
  if (!text) return "";
  const map = { "는": "은", "가": "이", "를": "을", "와": "과", "랑": "이랑", "으로": "로" };
  return String(text)
    .replace(/입다가(가|는|를|의|에게|와|도|만|라는|이)(?=[\s.,?!)'"”’]|$)/g, "입다$1")
    .replace(/뒤(절|장|구절|부분)/g, "뒷$1")
    .replace(
      /(\d+\s*[:：]\s*\d+(?:\s*[-~–]\s*\d+)?)\s*(으로|는|가|를|와|랑)(?=\s|[.,?!)'"”’]|$)/g,
      (_, ref, josa) => `${ref}${map[josa] || josa}`
    );
}

// 성경 장·절 및 한자어 단위 숫자를 한글로 변환 (예: 7 -> "칠", 119 -> "백십구", 1000 -> "천")
function numToSinoKo(numStr) {
  const n = parseInt(numStr, 10);
  if (isNaN(n) || n <= 0 || n >= 10000) return String(numStr);
  const d = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
  const th = Math.floor(n / 1000);
  const h = Math.floor((n % 1000) / 100);
  const t = Math.floor((n % 100) / 10);
  const o = n % 10;
  let out = "";
  if (th > 0) out += (th === 1 ? "" : d[th]) + "천";
  if (h > 0) out += (h === 1 ? "" : d[h]) + "백";
  if (t > 0) out += (t === 1 ? "" : d[t]) + "십";
  if (o > 0) out += d[o];
  return out;
}

// 고유어 수사 및 서수 변환 (예: 3째 -> "셋째", 3번째 -> "세 번째", 3가지 -> "세 가지")
function numToNativeKo(num, modifier = false) {
  const n = parseInt(num, 10);
  if (isNaN(n) || n <= 0 || n >= 100) return String(num);
  const ones = ["", "하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉"];
  const onesMod = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"];
  const tens = ["", "열", "스물", "서른", "마흔", "쉰", "예순", "일흔", "여든", "아흔"];
  const t = Math.floor(n / 10), o = n % 10;
  if (t === 0) return modifier ? onesMod[o] : ones[o];
  if (o === 0) return (modifier && t === 2) ? "스무" : tens[t];
  return tens[t] + (modifier ? onesMod[o] : ones[o]);
}

function fixKoreanOrdinals(text) {
  if (!text) return "";
  const ordMap = { 1: "첫째", 2: "둘째", 3: "셋째", 4: "넷째" };
  return String(text)
    .replace(/(\d+)\s*번\s*째/g, (_, n) => {
      const num = parseInt(n, 10);
      if (num === 1) return "첫 번째";
      return (num >= 2 && num <= 99 ? numToNativeKo(num, true) : n) + " 번째";
    })
    .replace(/(\d+)\s*째/g, (_, n) => {
      const num = parseInt(n, 10);
      if (ordMap[num]) return ordMap[num];
      if (num >= 5 && num <= 99) return numToNativeKo(num, true) + "째";
      return n + "째";
    })
    .replace(/(^|[\s'"‘“(])(일|이|삼|사)째/g, (_, pre, w) => pre + ({ "일": "첫", "이": "둘", "삼": "셋", "사": "넷" }[w]) + "째")
    .replace(/(^|[\s'"‘“(])(두|세|네)째/g, (_, pre, w) => pre + ({ "두": "둘", "세": "셋", "네": "넷" }[w]) + "째")
    .replace(/(\d+)\s*(가지|번|개|명|곳|마리|살)(?=\s|[.,?!'"”’]|$)/g, (_, n, unit) => {
      const num = parseInt(n, 10);
      return (num >= 1 && num <= 20 ? numToNativeKo(num, true) : n) + " " + unit;
    });
}

// 한자어 수사를 쓰는 단위(년, 월, 일, 주, 세기, 규빗 등) 발음 교정 (예: "7년"/"일곱년" -> "칠년", "40일" -> "사십일")
function fixKoreanCounters(text) {
  if (!text) return "";
  const nativeToSino = {
    "한": "일", "하나": "일", "두": "이", "둘": "이", "세": "삼", "셋": "삼",
    "네": "사", "넷": "사", "다섯": "오", "여섯": "육", "일곱": "칠",
    "여덟": "팔", "아홉": "구", "열": "십"
  };
  return String(text)
    .replace(/(\d+)\s*(년간|년도|년|월|일간|일|주간|주|세기|세|층|호|원|회|규빗|세겔|달란트|에바|호멜)(?=[\s.,?!'"”’은는이가을를의로와과도만에]|$)/g,
      (_, n, unit) => `${numToSinoKo(n)}${unit}`
    )
    .replace(/(^|[\s'"‘“(])(두|둘|세|셋|네|넷|다섯|여섯|일곱|여덟|아홉|열)\s*(년간|년도|년|월|일간|주간|세기|층|호|회)(?=[\s.,?!'"”’은는이가을를의로와과도만에]|$)/g,
  (full, pre, w, unit) => (w === "세" && unit === "월" ? full : `${pre}${nativeToSino[w] || w}${unit}`)
)
    .replace(/(^|[\s'"‘“(])(한|하나)\s*(년간|년도|년)(?=[\s.,?!'"”’은는이가을를의로와과도만에]|$)/g,
      (_, pre, _w, unit) => `${pre}일${unit}`
    );
}

// --- Wake Lock ---
async function setWakeLock(on) {
  if (!("wakeLock" in navigator)) return;
  try {
    if (on && !wakeLock) {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => { wakeLock = null; });
    } else if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch {}
}
// 현재 낭독 중인 본문 요소를 상단 고정 헤더와 하단 플레이어 사이 중앙으로 부드럽게 자동 스크롤
function scrollToReadingEl(el) {
  if (!el || document.hidden) return;
  const panel = el.closest(".panel");
  if (panel && !panel.classList.contains("active")) return;

  const stickyTop = document.querySelector(".sticky-top");
  let topSafe = stickyTop ? Math.max(stickyTop.offsetHeight, stickyTop.getBoundingClientRect().bottom) : 100;

  // 패널 상단에 고정된 제목·글자크기 바(.card-head) 높이까지 포함해 윗부분 잘림 방지
  const cardHead = panel?.querySelector(".card-head");
  if (cardHead && ["sticky", "fixed"].includes(getComputedStyle(cardHead).position)) {
    const stuckTop = parseFloat(getComputedStyle(cardHead).top);
    const baseTop = isNaN(stuckTop) ? topSafe : Math.max(topSafe, stuckTop);
    topSafe = baseTop + cardHead.offsetHeight;
  }

  const playerEl = document.querySelector(".player-wrap") || document.querySelector(".player");
  const playerH = playerEl ? playerEl.getBoundingClientRect().height : 120;
  const rect = el.getBoundingClientRect();
  const visibleH = Math.max(120, window.innerHeight - topSafe - playerH);
  const extraSpace = rect.height < visibleH ? Math.min(24, (visibleH - rect.height) * 0.25) : 0;
  const targetTop = window.scrollY + rect.top - topSafe - 16 - extraSpace;
  window.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
}
function markReading(el) {
  document.querySelectorAll(".reading-now").forEach(x => x.classList.remove("reading-now"));
  if (!el) return;
  el.classList.add("reading-now");
  scrollToReadingEl(el);
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && state.playing && !state.paused) {
    setWakeLock(true);
    const activeEl = document.querySelector(".panel.active .reading-now") || document.querySelector(".panel.active .v-item.playing");
    if (activeEl) scrollToReadingEl(activeEl);
  }
});

// --- 음성 엔진 ---
function unlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  try {
    bgAudio.play().then(() => {
      if (!state.playing || state.paused) bgAudio.pause();
    }).catch(() => { audioUnlocked = false; });
  } catch { audioUnlocked = false; }
}
// 잠금화면·제어센터 미디어 컨트롤(Media Session API) 연동
function updateMediaSession() {
  if (!("mediaSession" in navigator)) return;
  const modeNames = { korean: "성경 통독", paja: "핵심 원어", theology: "정통 주해" };
  const refLabel = `${getBook().name} ${state.chapter}장 ${state.verse}절`;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: refLabel,
      artist: "다바르 · 로고스 원어 성경",
      album: modeNames[state.playMode] || "성경 통독",
      artwork: [
        { src: "./icon.png", sizes: "512x512", type: "image/png" }
      ]
    });
  } catch {}
}

function initMediaSessionHandlers() {
  if (!("mediaSession" in navigator)) return;
  const set = (action, fn) => { try { navigator.mediaSession.setActionHandler(action, fn); } catch {} };
  set("play", () => {
    if (!state.playing) playLoop(state.playMode, state.verse);
    else if (state.paused) resumePlayback();
  });
  set("pause", () => {
    if (state.playing && !state.paused) pausePlayback();
  });
  set("stop", () => stopAudio());
  set("previoustrack", () => {
    if (state.verse > 1) {
      const active = state.playing && !state.paused;
      selectVerse(state.verse - 1, false, active && state.playMode === "korean");
      if (active) playLoop(state.playMode, state.verse);
    }
  });
  set("nexttrack", () => {
    if (state.verse < state.verses.length) {
      const active = state.playing && !state.paused;
      selectVerse(state.verse + 1, false, active && state.playMode === "korean");
      if (active) playLoop(state.playMode, state.verse);
    }
  });
}
initMediaSessionHandlers();

function setPlayMode(mode) {
  state.playMode = mode;
  document.querySelectorAll(".mp-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
}

function setPlayerUi(mode, sub) {
  $("pEq").className = "eq" + (mode === "playing" ? " playing" : mode === "paused" ? " paused" : "");
  $("btnPlay").className = "ctl-play" + (mode === "playing" ? " playing" : mode === "paused" ? " paused" : "");
  if (mode === "playing") {
    state.playing = true; state.paused = false;
    $("btnPlay").innerHTML = ICON_PAUSE;
    $("btnStop").classList.add("show");
    bgAudio.play().catch(() => {});
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "playing";
    updateMediaSession();
    setWakeLock(true);
  } else if (mode === "paused") {
    state.playing = true; state.paused = true;
    $("btnPlay").innerHTML = ICON_PLAY;
    $("btnStop").classList.add("show");
    bgAudio.pause();
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused";
    setWakeLock(false);
  } else {
    state.playing = false; state.paused = false;
    $("btnPlay").innerHTML = ICON_PLAY;
    $("btnStop").classList.remove("show");
    bgAudio.pause();
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "none";
    setWakeLock(false);
  }
  if (sub) $("pSub").textContent = sub;
}

function closeChapterAlert(result = false) {
  $("chapterAlertModal")?.classList.remove("open");
  if (chapterAlertResolver) {
    const fn = chapterAlertResolver;
    chapterAlertResolver = null;
    fn(Boolean(result));
  }
}

function askNextChapterConfirm(curBookName, curChNum, nextInfo) {
  return new Promise((resolve) => {
    closeChapterAlert(false);
    chapterAlertResolver = resolve;
    $("chAlertTitle").textContent = `${curBookName} ${curChNum}장 낭독 완료`;
    $("chAlertMsg").textContent = `${curBookName} ${curChNum}장 말씀을 모두 들으셨습니다.
다음 장인 ${nextInfo.book.name} ${nextInfo.chapter}장으로 넘어가 이어서 들으시겠습니까?`;
    $("btnChAlertNext").textContent = `${nextInfo.book.name} ${nextInfo.chapter}장 이어 듣기 ▶`;
    setPlayerUi("paused", `${curBookName} ${curChNum}장 완료 · 다음 장 이동 대기 중`);
    $("chapterAlertModal").classList.add("open");
  });
}

function pausePlayback(reason = "일시정지되었습니다") {
  if (!state.playing || state.paused) return;
  // state.paused를 먼저 true로 올려 진행 중인 audio.play()의 AbortError가 청크를 건너뛰지 않게 보호
  setPlayerUi("paused", reason);
  if (activeChunk && activeChunk.sid === state.session) {
    activeChunk.clearWatch();
    const curT = Number(audio.currentTime);
    if (!isNaN(curT) && curT > 0) activeChunk.savedTime = curT;
  }
  ignorePauseUntil = Date.now() + 400;
  try { audio.pause(); } catch {}
  try { window.speechSynthesis?.cancel(); } catch {}
}

function resumePlayback() {
  if (!state.playing) {
    playLoop(state.playMode, state.verse);
    return;
  }
  if (!state.paused) return;
  unlockAudio();
  ignorePauseUntil = Date.now() + 600;
  setPlayerUi("playing", "이어서 낭독하고 있습니다");
  const hadQueue = resumeQueue.length > 0;
  resumeQueue.splice(0).forEach(fn => fn());
  if (activeChunk && activeChunk.sid === state.session) {
    activeChunk.resume();
  } else if (!hadQueue) {
    // 대기 중인 루프나 활성 청크가 모두 사라진 예외 상태라면 현재 절부터 즉시 재시작
    playLoop(state.playMode, state.verse);
  }
}

// 전화 수신·블루투스 해제 등 OS 외부 요인으로 오디오가 실제로 멈췄을 때만 UI 상태 동기화
audio.addEventListener("playing", () => {
  isLoadingChunk = false;
  if (state.playing && state.paused && activeChunk && activeChunk.sid === state.session) {
    setPlayerUi("playing");
    resumeQueue.splice(0).forEach(fn => fn());
  }
});

audio.addEventListener("pause", () => {
  if (!audio.paused || audio.ended || !audio.onended || isLoadingChunk || audio.readyState < 2 || Date.now() < ignorePauseUntil) return;
  const dur = audio.duration;
  if (isFinite(dur) && dur > 0 && dur - (audio.currentTime || 0) <= 0.6) return;
  const sidAtPause = state.session;
  setTimeout(() => {
    if (!audio.paused || audio.ended || !audio.onended || isLoadingChunk || Date.now() < ignorePauseUntil) return;
    if (state.playing && !state.paused && activeChunk && activeChunk.sid === sidAtPause) {
      // 화면이 켜진 상태에서의 일시적 OS 튐은 1회 자동 복구 시도
      if (!document.hidden) {
        ignorePauseUntil = Date.now() + 1200;
        audio.play().catch(() => {
          if (state.paused || state.session !== sidAtPause || !activeChunk || activeChunk.sid !== sidAtPause) return;
          const curT = Number(audio.currentTime);
          if (!isNaN(curT) && curT > 0) activeChunk.savedTime = curT;
          setPlayerUi("paused", "일시정지되었습니다");
        });
        return;
      }
      const curT = Number(audio.currentTime);
      if (!isNaN(curT) && curT > 0) activeChunk.savedTime = curT;
      setPlayerUi("paused", "일시정지되었습니다");
    }
  }, 250);
});

function stopAudio() {
  state.session++;
  closeChapterAlert(false);
  ignorePauseUntil = Date.now() + 600;
  const prevChunk = activeChunk;
  activeChunk = null;
  if (prevChunk) prevChunk.abort();
  audio.onended = audio.onerror = audio.ontimeupdate = null;
  isLoadingChunk = false;
  try { audio.pause(); } catch {}
  try { window.speechSynthesis?.cancel(); } catch {}
  resumeQueue.splice(0).forEach(fn => fn());
  setPlayerUi("idle", "재생이 정지되었습니다");
  document.querySelectorAll(".v-item.playing").forEach(el => el.classList.remove("playing"));
  document.querySelectorAll(".reading-now").forEach(el => el.classList.remove("reading-now"));
}
async function waitPaused(sid) {
  while (state.paused && state.session === sid) await new Promise(r => resumeQueue.push(r));
}
async function sleep(ms, sid) {
  await new Promise(r => setTimeout(r, ms));
  await waitPaused(sid);
}

// 괄호 안의 한자 표기 제거 (예: "무(無)에서 유(有)로" -> "무에서 유로")
function stripParenHanja(text) {
  if (!text) return "";
  return String(text)
    .replace(/[（(]\s*[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\s·,\/\-~]+\s*[）)]/g, "")
    .replace(/[（(]([^()（）]*[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF][^()（）]*)[）)]/g, (_, inner) => {
      const rest = inner
        .replace(/[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]+/g, "")
        .replace(/^[\s·,\/\-~]+|[\s·,\/\-~]+$/g, "")
        .trim();
      return rest ? `(${rest})` : "";
    });
}

function splitTts(text, lang) {
  let t = (text || "").replace(/[•*]/g, " ").trim();
  if (lang === "ko") {
    // 괄호 안 한자 제거 및 "1:4는" -> "1:4은" 등 '절'(받침 ㄹ)에 맞게 조사 보정 후 "백십구장 백오절" 형태로 변환
    t = fixKoreanCounters(fixKoreanOrdinals(fixVerseParticles(expandBookAbbr(stripParenHanja(t)))))
      .replace(/시편\s*(\d+)\s*[:：]\s*(\d+)\s*[-~～–—−]\s*(\d+)\s*절?/g, (_, c, v1, v2) =>
        `시편 ${numToSinoKo(c)}편 ${numToSinoKo(v1)}절에서 ${numToSinoKo(v2)}절`
      )
      .replace(/시편\s*(\d+)\s*[:：]\s*(\d+)\s*절?/g, (_, c, v) =>
        `시편 ${numToSinoKo(c)}편 ${numToSinoKo(v)}절`
      )
      .replace(/(\d+)\s*[:：]\s*(\d+)\s*[-~～–—−]\s*(\d+)\s*절?/g, (_, c, v1, v2) =>
        `${numToSinoKo(c)}장 ${numToSinoKo(v1)}절에서 ${numToSinoKo(v2)}절`
      )
      .replace(/(\d+)\s*[:：]\s*(\d+)\s*절?/g, (_, c, v) =>
        `${numToSinoKo(c)}장 ${numToSinoKo(v)}절`
      )
      .replace(/(\d+)\s*(장|편)\s*(\d+)\s*[-~～–—−]\s*(\d+)\s*절/g, (_, c, unit, v1, v2) =>
        `${numToSinoKo(c)}${unit} ${numToSinoKo(v1)}절에서 ${numToSinoKo(v2)}절`
      )
      .replace(/(\d+)\s*[-~～–—−]\s*(\d+)\s*절/g, (_, v1, v2) =>
        `${numToSinoKo(v1)}절에서 ${numToSinoKo(v2)}절`
      )
      .replace(/(\d+)\s*(장|편|절)/g, (_, n, unit) => `${numToSinoKo(n)}${unit}`)
      .replace(/([가-힣]+절)(으로|는|가|를|와|랑)(?=\s|[.,?!)'"”’]|$)/g, (_, v, j) => {
        const m = { "는": "은", "가": "이", "를": "을", "와": "과", "랑": "이랑", "으로": "로" };
        return v + (m[j] || j);
      })
      .replace(/(\d+)\s*[~～]\s*(\d+)/g, "$1에서 $2")
      .replace(/[·ㆍ∙・]{2,}/g, "무엇")
      .replace(/(?:…|\.{3,})(?=[가-힣])/g, "무엇")
      .replace(/[~～]/g, "무엇")
      .replace(/뭍/g, "뭇")
          .replace(/앎이/g, "알미")
          .replace(/앎을/g, "알믈")
          .replace(/앎은/g, "알믄")
          .replace(/앎으로/g, "알므로")
          .replace(/앎에/g, "알메")
      .replace(/\s*[·ㆍ∙・]\s*/g, ", ")
          // 장로교 표기 기준: 음성 낭독에서 '침례'를 '세례'로 통일 (단, 고유명사 '침례교' 등 예외 필요 시 별도 분리)
    .replace(/침례(?!교)/g, "세례")
      // 괄호 안 한글 보충 설명은 쉼표(,)처럼 한 템포 쉬고 읽기 (뒤에 조사가 바로 붙으면 닫는 쉼표 생략)
      .replace(/[（(]\s*([^()（）]*[가-힣][^()（）]*)\s*[）)]/g, (m, inner, offset, full) => {
        const after = full.slice(offset + m.length);
        const hasJosa = /^(?:에서|으로|께서|부터|까지|처럼|보다|[은는이가을를의에로와과도만])(?=\s|[.,?!'"”’]|$)/.test(after);
        return hasJosa ? `, ${inner.trim()}` : `, ${inner.trim()}, `;
      })
          .replace(/([가-힣·-]+)\s*\[\s*\1\s*\]/g, "$1")
          .replace(/[()\[\]]/g, " ")
      .replace(/[()\[\]]/g, " ")
      .replace(/\s+,/g, ",")
      .replace(/,\s*,+/g, ", ")
      .replace(/^\s*,\s*/, "")
      .replace(/,\s*([.?!。])/g, "$1")
      .replace(/,\s*$/, "");
  } else if (lang === "he") {
    // 히브리어 음성에는 순수 히브리어 문자만 전달 (한국어 뜻·괄호·영문 등이 섞여 읽히는 현상 원천 차단)
    t = t.replace(/[^\u0590-\u05FF\s]/g, " ")
      .replace(/[\u0591-\u05AF\u05C0\u05C6]/g, "")
      .replace(/[\u05BE\u05C3]/g, " ");
  } else if (lang === "el") {
    // 헬라어 음성에는 순수 그리스어 문자만 전달
    t = t.replace(/[^\u0370-\u03FF\u1F00-\u1FFF\s]/g, " ");
  }
  t = t.replace(/\s+/g, " ").trim();
  if (!t) return [];
  const max = (lang === "he" || lang === "el") ? 95 : 140, out = [];
  for (const s of t.split(/(?<=[.?!。])\s+/)) {
    let r = s.trim();
    while (r.length > max) {
      let cut = r.lastIndexOf(" ", max);
      if (cut < 30) cut = max;
      out.push(r.slice(0, cut).trim());
      r = r.slice(cut).trim();
    }
    if (r) out.push(r);
  }
  return out;
}

// 95만 자 무료 한도 차단(503) 시 기기 내장 음성(Web Speech API)으로 자연스럽게 이어 읽기
let activeUtterance = null;
function speakWithDeviceTTS(text, lang, sid) {
  return new Promise((resolve) => {
    if (!text || state.session !== sid || !("speechSynthesis" in window)) return resolve();
    const synth = window.speechSynthesis;
    let done = false;
    let guardTimer = null;

    const finish = () => {
      if (done) return;
      done = true;
      if (guardTimer) { clearTimeout(guardTimer); guardTimer = null; }
      activeUtterance = null;
      resolve();
    };

    const startSpeak = () => {
      if (done || state.session !== sid || state.paused) return finish();
      try {
        const u = new SpeechSynthesisUtterance(text);
        const targetLang = lang === "he" ? "he-IL" : (lang === "el" ? "el-GR" : "ko-KR");
        u.lang = targetLang;
        u.rate = Math.min(2.0, Math.max(0.85, Number(state.speed) || 1.0));

        const voices = synth.getVoices ? synth.getVoices() : [];
        const prefix = targetLang.slice(0, 2).toLowerCase();
        const matched = voices.find((v) => v.localService && v.lang && v.lang.toLowerCase().startsWith(prefix))
          || voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(prefix));
        if (matched) u.voice = matched;

        u.onend = finish;
        u.onerror = finish;
        activeUtterance = u; // 크롬 메모리 자동 해제(중간 끊김) 방지
        if (synth.paused) synth.resume();
        synth.speak(u);
        guardTimer = setTimeout(finish, Math.max(6000, text.length * 320));
      } catch {
        finish();
      }
    };

    try {
      if (synth.speaking || synth.pending) {
        synth.cancel();
        setTimeout(startSpeak, 60); // 크롬 cancel 직후 speak 씹힘 방지
      } else {
        startSpeak();
      }
    } catch {
      finish();
    }
  });
}

function playChunk(text, lang, sid, retry = 0) {
  return new Promise(async (resolve) => {
    await waitPaused(sid);
    if (!text || state.session !== sid) return resolve();

    // 구약 한국어는 기존 R2 캐시(Aoede 여성) 100% 적중 유지, 신약 한국어만 ?voice=male(Charon 남성) 적용
    const voiceQs = (lang === "ko" && isNtBook(state.bookId)) ? "&voice=male" : "";
    const catParam = lang === "ko" ? currentTtsCat : "orig";
    const unQs = (typeof window.getDavarUserName === "function" && window.getDavarUserName()) ? `&un=${encodeURIComponent(window.getDavarUserName())}` : "";
    const bustQs = (window._ttsBust && window._ttsBust[text]) ? `&_r=${window._ttsBust[text]}` : "";
    const url = `${PROXY_URL}?lang=${encodeURIComponent(lang)}${voiceQs}&cat=${encodeURIComponent(catParam)}&b=${encodeURIComponent(state.bookId || 0)}&uid=${encodeURIComponent(getMonitorUid())}${unQs}&q=${encodeURIComponent(text)}${bustQs}`;
    let doneFlag = false;
    let errHandling = false;
    let watchTimer = null;
    let stallTimer = null;
    let lastProgressTime = -1;

    const clearWatch = () => {
      if (watchTimer) { clearTimeout(watchTimer); watchTimer = null; }
      if (stallTimer) { clearTimeout(stallTimer); stallTimer = null; }
    };

    const armStallWatch = (ms = 18000) => {
      if (stallTimer) clearTimeout(stallTimer);
      if (doneFlag || state.session !== sid || state.paused) return;
      stallTimer = setTimeout(() => {
        if (doneFlag || state.session !== sid || state.paused) return;
        if (audio.ended) { finish(); return; }
        handleErr(new Error("AUDIO_STALL_TIMEOUT"));
      }, ms);
    };

    const finish = () => {
      if (doneFlag) return;
      doneFlag = true;
      clearWatch();
      if (activeChunk && activeChunk.sid === sid && activeChunk.url === url) {
        activeChunk = null;
      }
      audio.onended = audio.onerror = audio.ontimeupdate = null;
      resolve();
    };

    const reloadAndPlay = (seekSec = 0) => {
      if (doneFlag || state.session !== sid || state.paused) return;
      clearWatch();
      chunkCtrl.needsReload = false;
      lastProgressTime = -1;
      isLoadingChunk = true;
      ignorePauseUntil = Date.now() + 2000;
      audio.onended = finish;
      audio.onerror = handleErr;
      audio.ontimeupdate = () => {
        if (doneFlag || state.session !== sid || state.paused) return;
        const curT = audio.currentTime || 0;
        if (Math.abs(curT - lastProgressTime) > 0.05) {
          lastProgressTime = curT;
          armStallWatch(18000);
        }
      };

      try { audio.pause(); } catch {}
      audio.src = url;
      audio.load();
      armStallWatch(18000);

      const startAfterSeek = () => {
        if (doneFlag || state.session !== sid || state.paused) return;
        ignorePauseUntil = Date.now() + 1500;
        if (seekSec > 0.35 && isFinite(audio.duration) && seekSec < audio.duration - 0.35) {
          try { audio.currentTime = seekSec; } catch {}
        }
        applyAudioPlaybackRate();
        audio.play().then(() => {
          isLoadingChunk = false;
          applyAudioPlaybackRate();
          armStallWatch(18000);
        }).catch(handleErr);
      };

      if (seekSec > 0.35) {
        let started = false;
        const onMeta = () => {
          if (started) return;
          started = true;
          audio.removeEventListener("loadedmetadata", onMeta);
          startAfterSeek();
        };
        audio.addEventListener("loadedmetadata", onMeta, { once: true });
        setTimeout(onMeta, 700);
      } else {
        startAfterSeek();
      }
    };

    const handleErr = async (err) => {
      if (doneFlag || errHandling) return;
      errHandling = true;
      clearWatch();
      if (state.paused && state.session === sid) {
        errHandling = false;
        chunkCtrl.needsReload = true;
        return;
      }
      audio.onended = audio.onerror = audio.ontimeupdate = null;
      ignorePauseUntil = Date.now() + 1500;
      isLoadingChunk = true;
      try { audio.pause(); } catch {}

      let quickReady = false;
      const isStall = err?.message === "AUDIO_STALL_TIMEOUT";

      // ★ 95만 자 무료 한도 차단(503) 감지 시 즉시 기기 기본 음성으로 자동 전환 (3.5초 제한)
      if (retry === 0 && !isStall && state.session === sid && !state.paused && navigator.onLine) {
        const ctrl = new AbortController();
        const tId = setTimeout(() => ctrl.abort(), 2000);
        try {
          const chk = await fetch(url, { signal: ctrl.signal });
          if (chk.status === 503) {
            clearTimeout(tId);
            doneFlag = true;
            if (activeChunk === chunkCtrl) activeChunk = null;
            if (state.session === sid) {
              $("pSub").textContent = "무료 한도 보호 중 · 기기 기본 음성으로 이어 읽습니다";
            }
            isLoadingChunk = false;
            await speakWithDeviceTTS(text, lang, sid);
            return resolve();
          }
          if (chk.ok) quickReady = true;
        } catch {} finally {
          clearTimeout(tId);
        }
        if (state.paused && state.session === sid) {
          isLoadingChunk = false;
          errHandling = false;
          chunkCtrl.needsReload = true;
          return;
        }
      }

      // ★ 5G 이동 중 순간 끊김 대비: 최대 2회 단계적 자동 재시도 (1.2초 -> 2.5초)
      if (retry < 2 && state.session === sid && !state.paused && navigator.onLine) {
        const waitMs = quickReady ? 350 : (retry === 0 ? 600 : 1500);
        $("pSub").textContent = `음성 연결 재시도 중... (${retry + 1}/2)`;
        await sleep(waitMs, sid);
        if (!doneFlag && state.session === sid) {
          doneFlag = true;
          if (activeChunk === chunkCtrl) activeChunk = null;
          await playChunk(text, lang, sid, retry + 1);
          return resolve();
        }
        isLoadingChunk = false;
        finish();
        return;
      }

      if (state.session === sid) {
        $("pSub").textContent = !navigator.onLine
          ? "오프라인 상태 · 인터넷 연결을 확인해 주세요"
          : "음성 연결이 불안정해 다음 구간으로 이동합니다";
      }
      isLoadingChunk = false;
      finish();
    };

    const chunkCtrl = {
      sid,
      url,
      savedTime: 0,
      needsReload: false,
      clearWatch,
      abort: () => finish(),
      resume: () => {
        if (doneFlag || errHandling || state.session !== sid || state.paused) return;
        clearWatch();
        if (audio.ended) {
          finish();
          return;
        }
        audio.onended = finish;
        audio.onerror = handleErr;
        const targetPos = chunkCtrl.savedTime || audio.currentTime || 0;

        if (chunkCtrl.needsReload || !audio.src || audio.error || audio.readyState < 2 || audio.networkState === 3) {
          reloadAndPlay(targetPos);
          return;
        }

        const beforeTime = audio.currentTime || 0;
        applyAudioPlaybackRate();
        armStallWatch(18000);
        audio.play().then(() => {
          applyAudioPlaybackRate();
          watchTimer = setTimeout(() => {
            if (doneFlag || state.session !== sid || state.paused) return;
            if (audio.ended) { finish(); return; }
            const moved = Math.abs((audio.currentTime || 0) - beforeTime);
            if (audio.paused || moved < 0.02) {
              reloadAndPlay(targetPos);
            }
          }, 900);
        }).catch(() => {
          if (!doneFlag && state.session === sid && !state.paused) {
            reloadAndPlay(targetPos);
          }
        });
      }
    };

    activeChunk = chunkCtrl;
    reloadAndPlay(0);
  });
}

// 문장 내 '한국어 단어(히브리어/헬라어)' 쌍을 추출하고, 한국어만 매끄럽게 이어지도록 정리
function extractSentenceHebrewPairs(sentence) {
  const pairs = [];
  const seenOrig = new Set();
  const origRe = /[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF][\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF\s\u05BE\u05C3]*[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF]|[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF]/g;

  const pickKoBefore = (prefix) => {
    const mCurly = prefix.match(/[‘“]([^‘“’”]{1,28})\s*$/);
    if (mCurly) return mCurly[1].trim();
    for (const q of ["'", '"']) {
      if ((prefix.split(q).length - 1) % 2 === 1) {
        const cand = prefix.slice(prefix.lastIndexOf(q) + 1).trim();
        if (cand.length >= 1 && cand.length <= 28) return cand;
      }
    }
    const mW = prefix.match(/([가-힣]+(?:\s+[가-힣]+){0,2})\s*$/);
    if (!mW) return "";
    const words = mW[1].trim().split(/\s+/);
    const last = words[words.length - 1];
    if (words.length >= 2 && /^(있었으며|있으며|있는|있고|하는|되는|하며|하고|했다|하였다|되어|되고|없이|없고)$/.test(last)) {
      if (words.length >= 3 && words[words.length - 2].length <= 2 && words[words.length - 3].length <= 2) {
        return words.slice(-3).join(" ");
      }
      return words.slice(-2).join(" ");
    }
    return last;
  };

  // "원어(한국어)" 순서가 있으면 "한국어(원어)"로 정규화
  const norm = sentence.replace(
    /(['"‘“]?)([\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF][\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF\s\u05BE\u05C3]*)\s*\(([^()]*[가-힣][^()]*)\)(['"’”]?)/g,
    (_, q1, orig, ko, q2) => `${q1}${ko}(${orig})${q2}`
  );

  const parenRe = /\(([^()]*[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF][^()]*)\)/g;
  let m;
  while ((m = parenRe.exec(norm)) !== null) {
    const inner = m[1];
    const list = inner.match(origRe) || [];
    const orig = list.map(h => h.trim()).filter(Boolean).join(" ").trim();
    if (!orig || seenOrig.has(orig)) continue;
    const koInParen = inner.replace(/[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF\s\u05BE\u05C3]+/g, " ").replace(/^[,·\s]+|[,·\s]+$/g, "").trim();
    const koBefore = pickKoBefore(norm.slice(0, m.index));
    const koLabel = koBefore || koInParen;
    seenOrig.add(orig);
    pairs.push({ ko: koLabel, heb: orig, lang: /[\u0370-\u03FF\u1F00-\u1FFF]/.test(orig) ? "el" : "he" });
  }

  const clean = norm
    .replace(/\([^()]*[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF][^()]*\)/g, "")
    .replace(/['"‘“]\s*['"’”]/g, "")
    .replace(/\(\s*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return { clean, pairs };
}

// 본문에 직접 포함된 히브리어·헬라어와 한국어가 섞여 있을 때 묵음 없이 교차 낭독
async function speakMixedKoHe(text, sid) {
  if (!text) return;
  if (!/[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF]/.test(text)) {
    for (const c of splitTts(text, "ko")) {
      await waitPaused(sid);
      if (state.session !== sid) break;
      await playChunk(c, "ko", sid);
    }
    return;
  }
  const parts = text.split(/([\u0590-\u05FF][\u0590-\u05FF\s\u05BE\u05C3]*[\u0590-\u05FF]|[\u0590-\u05FF]|[\u0370-\u03FF\u1F00-\u1FFF][\u0370-\u03FF\u1F00-\u1FFF\s]*[\u0370-\u03FF\u1F00-\u1FFF]|[\u0370-\u03FF\u1F00-\u1FFF])/g);
  for (const part of parts) {
    if (state.session !== sid) break;
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (/[\u0590-\u05FF]/.test(trimmed)) {
      for (const c of splitTts(trimmed, "he")) {
        await waitPaused(sid);
        if (state.session !== sid) break;
        await playChunk(c, "he", sid);
      }
    } else if (/[\u0370-\u03FF\u1F00-\u1FFF]/.test(trimmed)) {
      for (const c of splitTts(trimmed, "el")) {
        await waitPaused(sid);
        if (state.session !== sid) break;
        await playChunk(c, "el", sid);
      }
    } else {
      const cleaned = trimmed.replace(/^[()\[\]'"‘“’”.,:;\s]+|[()\[\]'"‘“’”\s]+$/g, "").trim();
      if (!cleaned) continue;
      for (const c of splitTts(cleaned, "ko")) {
        await waitPaused(sid);
        if (state.session !== sid) break;
        await playChunk(c, "ko", sid);
      }
    }
  }
}

// 해설 문장 안의 원어를 한국어 화자가 끊김(인터벌) 없이 한 호흡으로 읽을 수 있게 순수 한국어 발음으로 변환
// 해설 문장 안의 원어를 한국어 화자가 끊김(인터벌) 없이 한 호흡으로 읽을 수 있게 순수 한국어 발음으로 변환
function toKoreanSpokenOrig(text, data = null) {
  if (!text) return "";
  const origVerse = typeof getVerse === "function" ? (getVerse()?.hebrew || "") : "";
  let spoken = typeof formatInlineOrigWords === "function"
    ? formatInlineOrigWords(text, data, origVerse)
    : String(text);

  const joinPronKo = (pron, ko) => {
    const p = String(pron || "").trim();
    const k = String(ko || "").trim();
    if (!p) return k;
    if (!k) return p;
    const same = p.replace(/\s+/g, "") === k.replace(/\s+/g, "")
      || (typeof koPronSimilarity === "function" && koPronSimilarity(p, k) >= 0.85);
    return same ? p : `${p}, ${k}`;
  };

  // 1) 따옴표 안 '한국어 뜻(원어[한글 발음])' -> '한글 발음, 한국어 뜻' (중복 시 1회)
  spoken = spoken
    .replace(/([‘“'"])([^‘“'"()]{1,28}?)\s*\([^()]*[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF][^()]*\[([^\]]+)\][^()]*\)([’”'"])/g,
      (_, q1, ko, pron, q2) => `${q1}${joinPronKo(pron, ko)}${q2}`
    )
    // 2) 일반 '한국어(원어[한글 발음])' -> '한글 발음, 한국어' (중복 시 1회, 뒤 조사 보존)
    .replace(/([가-힣]+)\s*\([^()]*[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF][^()]*\[([^\]]+)\][^()]*\)/g,
      (_, ko, pron) => joinPronKo(pron, ko)
    )
    // 3) '원어[한글 발음](한글 뜻)' -> '한글 발음, 한글 뜻' (중복 시 1회)
    .replace(/[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF][\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF\s\u05BE\u05C3]*\s*\[([^\]]+)\]\s*\(([^()]+)\)/g,
      (_, pron, ko) => joinPronKo(pron, ko)
    )
    // 4) '원어[한글 발음]' -> '한글 발음'
    .replace(/[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF][\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF\s\u05BE\u05C3]*\s*\[([^\]]+)\]/g,
      (_, pron) => pron.trim()
    )
    // 5) 괄호 안에 발음 없이 원어만 남은 경우 제거
    .replace(/\([^()]*[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF][^()]*\)/g, "")
    // 6) 문장 속에 여전히 원어가 남아 있으면 한국어 발음으로 즉시 치환
    .replace(/(?:[\u0590-\u05FF]+(?:[\s\u05BE\u05C3]+[\u0590-\u05FF]+)*)|(?:[\u0370-\u03FF\u1F00-\u1FFF]+(?:\s+[\u0370-\u03FF\u1F00-\u1FFF]+)*)/g,
      (m) => (typeof origToKoreanPron === "function" ? origToKoreanPron(m) : "")
    )
    // 7) 원어 없이 '쉴라흐[쉴라흐]'처럼 한글 발음이 중복된 잔여 패턴 1회만 읽기
    .replace(/([가-힣·-]+)\s*\[\s*([가-힣\s·-]+)\s*\]/g, (m, w1, w2) => {
      const p1 = w1.trim(), p2 = w2.trim();
      const same = p1.replace(/\s+/g, "") === p2.replace(/\s+/g, "")
        || (typeof koPronSimilarity === "function" && koPronSimilarity(p1, p2) >= 0.72);
      return same ? p2 : m;
    })
    .replace(/\(\s*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return spoken;
}

async function speak(text, lang, sid, hebMode = "ko-first", ctxData = null) {
  if (!text) return;
  if (lang === "ko") text = stripParenHanja(text);

  // ko-pron / skip-he 모드 (모든 해설 문장): 원어민 TTS로 전환하지 않고 한국어 화자가 한글 발음으로 끊김 없이 한 호흡 낭독
  if (lang === "ko" && (hebMode === "ko-pron" || hebMode === "skip-he")) {
    const spoken = toKoreanSpokenOrig(text, ctxData);
    for (const c of splitTts(spoken, "ko")) {
      await waitPaused(sid);
      if (state.session !== sid) break;
      await playChunk(c, "ko", sid);
    }
    return;
  }

  // he-first 모드 (정통 주해 '2. 원어의 일반적인 의미')
  if (lang === "ko" && hebMode === "he-first" && /[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF]/.test(text)) {
    let normalized = text
      .replace(/\s*\[[^\]]*\]/g, "")
      .replace(/([\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF][\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF\s\u05BE\u05C3]*)\s*\(\s*[가-힣\s-]{1,18}\s*[,·ㆍ:/-]\s*([^()]+)\)/g, "$1 ($2)")
      .replace(
        /([가-힣]+(?:\s+[가-힣]+){0,2})\s*\(([^()]*[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF][^()]*)\)/g,
        (m, ko, inner) => {
          const orig = (inner.match(/[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF][\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF\s\u05BE\u05C3]*/g) || []).join(" ").trim();
          const rest = inner.replace(/[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF\s\u05BE\u05C3]+/g, " ").replace(/^[,·\s]+|[,·\s]+$/g, "").trim();
          if (!orig) return m;
          return rest ? `${orig} ${ko} (${rest})` : `${orig} ${ko}`;
        }
      );
    await speakMixedKoHe(normalized, sid);
    return;
  }

  // 기본 ko-first 모드: 한국어 문장을 끝까지 읽은 뒤, 문장 끝에서 '한국어 단어 -> 원어' 순으로 덧붙여 낭독
  if (lang === "ko" && /[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF]/.test(text)) {
    const sentences = text.split(/(?<=[.?!。])\s+|\n+/).map(s => s.trim()).filter(Boolean);
    for (const sent of sentences) {
      if (state.session !== sid) break;
      if (!/[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF]/.test(sent)) {
        for (const c of splitTts(sent, "ko")) {
          await waitPaused(sid);
          if (state.session !== sid) break;
          await playChunk(c, "ko", sid);
        }
        continue;
      }

      const { clean, pairs } = extractSentenceHebrewPairs(sent);
      if (clean) {
        await speakMixedKoHe(clean, sid);
      }
      if (state.session !== sid) break;

      if (pairs.length > 0) {
        await sleep(240, sid);
        for (const pair of pairs) {
          if (state.session !== sid) break;
          if (pair.ko) {
            for (const c of splitTts(pair.ko, "ko")) {
              await waitPaused(sid);
              if (state.session !== sid) break;
              await playChunk(c, "ko", sid);
            }
            if (state.session !== sid) break;
            await sleep(120, sid);
          }
          for (const c of splitTts(pair.heb, pair.lang || getOrigLang())) {
            await waitPaused(sid);
            if (state.session !== sid) break;
            await playChunk(c, pair.lang || getOrigLang(), sid);
          }
          if (state.session !== sid) break;
          await sleep(220, sid);
        }
      }
    }
    return;
  }

  for (const c of splitTts(text, lang)) {
    await waitPaused(sid);
    if (state.session !== sid) break;
    await playChunk(c, lang, sid);
  }
}

async function speakCardItems(subLabel, items, cardEl = null) {
  stopAudio();
  const sid = state.session;
  if (cardEl) markReading(cardEl);
  setPlayerUi("playing", subLabel || "선택한 카드를 낭독하고 있습니다");
  for (const item of items) {
    if (state.session !== sid) return;
    if (!item || !item.text) continue;
    if (item.el) markReading(item.el);
    await speak(item.text, item.lang || "ko", sid, item.hebMode || "ko-first");
    if (state.session !== sid) return;
    if (item.pauseMs) await sleep(item.pauseMs, sid);
  }
  if (state.session === sid) {
    stopAudio();
    $("pSub").textContent = "선택 구간 낭독을 마쳤습니다";
  }
}

// 원어 칸(w.hebrew)이 한글로 깨졌을 때 형태소(parts)에서 원어를 복원하거나, 없으면 한글 발음(pron)으로 폴백
function resolveWordOrigSpeech(w, origLang) {
  const re = origLang === "el" ? /[\u0370-\u03FF\u1F00-\u1FFF]/ : /[\u0590-\u05FF]/;
  if (w?.hebrew && re.test(w.hebrew) && !/[가-힣]/.test(w.hebrew)) {
    return { text: w.hebrew, lang: origLang };
  }
  if (Array.isArray(w?.parts) && w.parts.length) {
    const joined = w.parts.map(p => String(p?.hebrew || "").trim()).join("");
    if (joined && re.test(joined) && !/[가-힣]/.test(joined)) {
      return { text: joined, lang: origLang };
    }
  }
  const fallbackKo = (w?.pron || w?.hebrew || "").trim();
  return fallbackKo ? { text: fallbackKo, lang: "ko" } : null;
}

async function speakWord(w, cardEl = null) {
  currentTtsCat = "card";
  const origSpeech = resolveWordOrigSpeech(w, getOrigLang());
  await speakCardItems(
    `원어 '${w.pron}' 발음을 낭독하고 있습니다`,
    [
      origSpeech ? { text: origSpeech.text, lang: origSpeech.lang, pauseMs: 180 } : null,
      { text: `${w.meaning}. ${w.desc}`, lang: "ko", hebMode: "skip-he" }
    ].filter(Boolean),
    cardEl
  );
}

async function playLoop(mode, startV, startStep = null) {
  stopAudio();
  const sid = state.session;
  setPlayMode(mode);
  setPlayerUi("playing", "낭독을 준비하고 있습니다...");
  let curV = startV;
  let pendingStep = startStep;
  let announceChapter = (curV === 1 && !pendingStep);

  while (state.session === sid) {
    const idx = Math.max(0, state.verses.findIndex(v => v.verse === curV));
    for (let i = idx; i < state.verses.length; i++) {
      await waitPaused(sid);
      if (state.session !== sid) break;
      const v = state.verses[i];
      const step = pendingStep;
      pendingStep = null;
      selectVerse(v.verse, !step, true);

      if (mode === "korean") {
        currentTtsCat = "read";
        document.querySelectorAll(".v-item").forEach(el => el.classList.toggle("playing", Number(el.dataset.v) === v.verse));
        markReading($("v-" + v.verse));

        if (announceChapter) {
          $("pSub").textContent = `${getBook().name} ${state.chapter}장 통독`;
          await speak(`${getBook().name} ${state.chapter}장.`, "ko", sid);
          announceChapter = false;
          if (state.session !== sid) break;
          await sleep(220, sid);
        }

        $("pSub").textContent = "한국어로 통독하고 있습니다";
        await speak(v.korean, "ko", sid);
        if (state.session !== sid) break;
        await sleep(160, sid);
        continue;
      }

      let data = getSaved(mode, v);
      if (!data) {
        $("pSub").textContent = `${v.verse}절 분석 중...`;
        await runAi(mode, true);
        if (state.session !== sid) break;
        data = getSaved(mode, v);
      }
      prefetchNext(mode, v.verse);

      currentTtsCat = "read";
      // 특정 카드를 직접 탭해 시작한 경우에는 첫 구절 번호 안내를 생략하고 해당 카드부터 즉시 낭독
      if (!step) {
        const label = announceChapter ? `${getBook().name} ${state.chapter}장 ${v.verse}절.` : `${v.verse}절.`;
        announceChapter = false;
        await speak(label, "ko", sid);
        if (state.session !== sid) break;
        await sleep(120, sid);
      } else {
        announceChapter = false;
      }

      if (mode === "paja") {
        const playVerse = !step || step.type === "verse";
        const playMsg = !step || step.type === "verse" || step.type === "msg";
        const startWordIdx = (step && step.type === "word") ? Math.max(0, Number(step.idx) || 0) : 0;

        const origLang = getOrigLang(state.bookId);
        const origLabel = origLang === "el" ? "헬라어" : "히브리어";
        if (playVerse) {
          currentTtsCat = "read";
          markReading($("pajaVerseBox") || document.querySelector("#panel-paja .hero"));
          $("pSub").textContent = `${v.verse}절 본문 · ${origLabel} 낭독 중`;
          await speak(v.korean, "ko", sid);
          if (state.session !== sid) break;
          await sleep(200, sid);
          await speak(v.hebrew, origLang, sid);
          if (state.session !== sid) break;
          await sleep(200, sid);
        }
        if (playMsg && data?.coreMessage && state.session === sid) {
          currentTtsCat = "core";
          markReading($("pajaMsgBox") || document.querySelector("#panel-paja .msg-box"));
          $("pSub").textContent = `${v.verse}절 원어 핵심 메시지`;
          await speak(data.coreMessage, "ko", sid, "ko-pron", data);
          if (state.session !== sid) break;
          await sleep(200, sid);
        }
        const words = Array.isArray(data?.keyWords) ? data.keyWords : [];
        if (words.length && state.session === sid) {
          for (let wi = startWordIdx; wi < words.length; wi++) {
            currentTtsCat = "card";
            if (state.session !== sid) break;
            const w = words[wi];
            const cardEl = document.querySelector(`#pajaBody .w-card[data-w="${wi}"]`);
            markReading(cardEl);
           const koPron = typeof ensureKoreanPron === "function" ? ensureKoreanPron(w) : (w.pron || "");
            $("pSub").textContent = `${v.verse}절 원어 '${koPron || w.meaning || ""}' 풀이 중`;
            const origSpeech = resolveWordOrigSpeech(w, origLang);
            if (origSpeech) {
              await speak(origSpeech.text, origSpeech.lang, sid);
              if (state.session !== sid) break;
              await sleep(160, sid);
            }
            const koPart = [w.meaning, w.desc].filter(Boolean).join(". ");
            if (koPart) {
              await speak(koPart, "ko", sid, "ko-pron", data);
              if (state.session !== sid) break;
            }
            await sleep(200, sid);
          }
        }
      } else if (mode === "theology") {
        // 순서: verse(0) -> sec 0(1) -> sec 1 / grammar(2) -> sec 2(3) -> sec 3(4)
        let startOrder = 0;
        let startGramIdx = 0;
        if (step) {
          if (step.type === "verse") startOrder = 0;
          else if (step.type === "sec" && step.sec === 0) startOrder = 1;
          else if (step.type === "grammar" || (step.type === "sec" && step.sec === 1)) {
            startOrder = 2;
            startGramIdx = Math.max(0, Number(step.idx) || 0);
          } else if (step.type === "sec" && step.sec === 2) startOrder = 3;
          else if (step.type === "sec" && step.sec === 3) startOrder = 4;
        }

        if (startOrder <= 0) {
          currentTtsCat = "read";
          markReading($("theoVerseBox"));
          $("pSub").textContent = `${v.verse}절 성경 본문 낭독 중`;
          await speak(v.korean, "ko", sid);
          if (state.session !== sid) break;
          await sleep(220, sid);
        }
        if (data && state.session === sid) {
          currentTtsCat = "theology";
          if (startOrder <= 1 && data.intent && state.session === sid) {
            markReading($("theo-sec-0"));
            $("pSub").textContent = `${v.verse}절 1. 쉬운 말로 풀어 보기`;
            await speak(data.intent, "ko", sid, "ko-pron", data);
            if (state.session !== sid) break;
            await sleep(180, sid);
          }
          if (startOrder <= 3 && (data.context || data.historicalContext) && state.session === sid) {
            markReading($("theo-sec-2"));
            $("pSub").textContent = `${v.verse}절 2. 문맥에 따른 해석`;
            await speak(data.context || data.historicalContext, "ko", sid, "ko-pron", data);
            if (state.session !== sid) break;
            await sleep(180, sid);
          }
          if (startOrder <= 4 && data.application && state.session === sid) {
            markReading($("theo-sec-3"));
            $("pSub").textContent = `${v.verse}절 3. 개혁주의 신학적 관점`;
            await speak(data.application, "ko", sid, "ko-pron", data);
            if (state.session !== sid) break;
            await sleep(180, sid);
          }
        }
      }
      await sleep(280, sid);
    }

    if (state.session !== sid) break;
    setChapterRead(state.bookId, state.chapter, true);
    const curBookName = getBook().name;
    const curChNum = state.chapter;
    const nextInfo = getNextChapterInfo(state.bookId, state.chapter);
    if (!nextInfo) {
      if (!isAdmin) {
        currentTtsCat = "read";
        await speak(`${curBookName} ${curChNum}장 낭독을 마쳤습니다.`, "ko", sid);
      }
      break;
    }
    if (!isAdmin) {
      currentTtsCat = "read";
      $("pSub").textContent = `${curBookName} ${curChNum}장 낭독을 마쳤습니다`;
      await speak(`${curBookName} ${curChNum}장 낭독을 마쳤습니다.`, "ko", sid);
      if (state.session !== sid) break;
      const goNext = await askNextChapterConfirm(curBookName, curChNum, nextInfo);
      if (!goNext || state.session !== sid) {
        if (state.session === sid) {
          stopAudio();
          $("pSub").textContent = `${curBookName} ${curChNum}장 낭독을 마쳤습니다`;
        }
        return;
      }
      setPlayerUi("playing", `${nextInfo.book.name} ${nextInfo.chapter}장 준비 중...`);
    }
    if (!(await nextChapter(sid))) break;
    curV = 1;
    announceChapter = true;
    await sleep(320, sid);
  }
  if (state.session === sid) { stopAudio(); $("pSub").textContent = "낭독을 마쳤습니다"; }
}

// --- 관리자 전용: 현재 절 한국어 TTS 강제 재생성 (R2 덮어쓰기 + 브라우저 캐시 갱신) ---
async function regenCurrentVerseTts(targetTab = state.tab, btnEl = null) {
  if (!isAdmin || !adminToken) {
    alert("관리자 모드에서만 사용할 수 있습니다.");
    return;
  }
  const v = getVerse();
  if (!v) return;
  if (!navigator.onLine) {
    alert("오프라인 상태에서는 음성을 재생성할 수 없습니다.");
    return;
  }

  const items = [];
  const seen = new Set();
  const pushKo = (txt, cat) => {
    for (const c of splitTts(txt, "ko")) {
      const key = `${cat}|${c}`;
      if (c && !seen.has(key)) {
        seen.add(key);
        items.push({ text: c, cat });
      }
    }
  };

  // 1) 현재 절 성경 본문 (실제 재생과 동일하게 cat=read)
  pushKo(v.korean, "read");

  // 2) 핵심 원어 또는 정통 주해 해설 문장 (실제 재생과 동일한 cat 적용)
  if (targetTab === "theology") {
    const data = getSaved("theology", v);
    if (data) {
      if (data.intent) pushKo(toKoreanSpokenOrig(data.intent, data), "theology");
      if (data.context || data.historicalContext) {
        pushKo(toKoreanSpokenOrig(data.context || data.historicalContext, data), "theology");
      }
      if (data.application) pushKo(toKoreanSpokenOrig(data.application, data), "theology");
    }
  } else if (targetTab === "paja") {
    const data = getSaved("paja", v);
    if (data) {
      if (data.coreMessage) pushKo(toKoreanSpokenOrig(data.coreMessage, data), "core");
      if (Array.isArray(data.keyWords)) {
        data.keyWords.forEach((w) => {
          const koPart = [w?.meaning, w?.desc].filter(Boolean).join(". ");
          if (koPart) pushKo(toKoreanSpokenOrig(koPart, data), "card");
        });
      }
    }
  }

  if (!items.length) return;

  stopAudio();
  const origLabel = btnEl ? btnEl.textContent : "";
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = `재생성 중 (0/${items.length})`; }
  $("pSub").textContent = `${getBook().name} ${state.chapter}:${v.verse} 음성 재생성 중...`;

  const voiceQs = isNtBook(state.bookId) ? "&voice=male" : "";
  const unQs = (typeof window.getDavarUserName === "function" && window.getDavarUserName())
    ? `&un=${encodeURIComponent(window.getDavarUserName())}`
    : "";

  window._ttsBust = window._ttsBust || {};
  const nowTs = Date.now();
  let okCnt = 0;

  try {
    for (let i = 0; i < items.length; i++) {
      const { text, cat } = items[i];
      if (btnEl) btnEl.textContent = `재생성 중 (${i + 1}/${items.length})`;
      const baseQs = `lang=ko${voiceQs}&cat=${encodeURIComponent(cat)}&b=${encodeURIComponent(state.bookId || 0)}&uid=${encodeURIComponent(getMonitorUid())}${unQs}&q=${encodeURIComponent(text)}`;

      // 1) R2 강제 덮어쓰기 요청
      const r = await fetch(`${PROXY_URL}?${baseQs}&force=1`, {
        method: "GET",
        cache: "no-store",
        headers: {
          "X-Admin-Key": adminToken,
          "X-Admin-Bypass": "1"
        }
      });
      if (r.ok) {
        okCnt++;
        window._ttsBust[text] = nowTs;
        // 2) 브라우저에 남아있던 예전 MP3 캐시도 정확한 cat 주소로 즉시 교체
        await fetch(`${PROXY_URL}?${baseQs}`, { method: "GET", cache: "reload" }).catch(() => {});
      }
    }
    $("pSub").textContent = `${getBook().name} ${state.chapter}:${v.verse} 음성 ${okCnt}/${items.length}건 재생성 완료`;
  } catch (err) {
    alert("음성 재생성 중 오류가 발생했습니다: " + (err?.message || err));
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = origLabel || "음성 재생성"; }
  }
}
