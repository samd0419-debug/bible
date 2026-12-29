// =============================================================================
// invite.js — 다바르 · 로고스 초대 관리 · 안심 안내 · 1회 인증 유지 · R2 클라우드 백업 · 줌 잠금
// =============================================================================
(function () {
  const INVITE_WORKER_URL = "https://davar-bible-proxy.samd0419.workers.dev";

  const LS_DEVICE_ID = "davar_device_id_v1";
  const LS_INVITE_CODE = "davar_invite_code_v1";
  const LS_INVITE_NAME = "davar_invite_name_v1";
  const LS_BANNER_DISMISSED = "davar_install_banner_hide_v1";
  const LS_ADMIN_PASS = "davar_invite_admin_pass_v1";
  const SS_ADMIN_PASS_LEGACY = "davar_invite_admin_pass";
  const LS_SYNC_PROFILE = "davar_sync_profile_v1";
  const LS_POS_TS = "davar_pos_ts_v1";
  const SS_SYNC_LATER = "davar_sync_prompt_later";
  const LS_SYNC_PENDING = "davar_sync_pending_v1";

  let deferredInstallPrompt = null;

  // 안드로이드 원클릭 홈 화면 추가 이벤트 선점
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const btn = document.getElementById("btnInvBannerAct");
    if (btn) btn.textContent = "홈 화면에 추가";
  });

  function escapeHtml(str) {
    return String(str || "").replace(/[&<>"']/g, (ch) => {
      const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
      return map[ch];
    });
  }

  function formatAddressee(name, fallback = "초대 손님") {
    const raw = String(name || fallback).trim() || fallback;
    return /님$/.test(raw) ? raw : `${raw}님`;
  }

  function isStandaloneMode() {
    return (
      window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches)
    );
  }

  function getDeviceId() {
    let id = localStorage.getItem(LS_DEVICE_ID);
    if (!id) {
      id = "dev_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(LS_DEVICE_ID, id);
    }
    return id;
  }

  function getSavedAdminPass() {
    let pw = localStorage.getItem(LS_ADMIN_PASS) || "";
    if (!pw) {
      const legacy = sessionStorage.getItem(SS_ADMIN_PASS_LEGACY) || "";
      if (legacy) {
        localStorage.setItem(LS_ADMIN_PASS, legacy);
        sessionStorage.removeItem(SS_ADMIN_PASS_LEGACY);
        pw = legacy;
      }
    }
    if (!pw) {
      try {
        if (typeof adminToken !== "undefined" && adminToken) {
          pw = String(adminToken).trim();
          if (pw) localStorage.setItem(LS_ADMIN_PASS, pw);
        }
      } catch {}
    }
    return pw.trim();
  }

  function saveAdminPass(pw, syncToApp = true) {
    const clean = String(pw || "").trim();
    if (!clean) return;
    localStorage.setItem(LS_ADMIN_PASS, clean);
    sessionStorage.setItem(SS_ADMIN_PASS_LEGACY, clean);
    if (syncToApp) {
      try {
        if (typeof window.setAdminMode === "function" && (typeof isAdmin === "undefined" || !isAdmin)) {
          window.setAdminMode(true, clean);
        }
      } catch {}
    }
  }

  function clearAdminPass(syncToApp = true) {
    localStorage.removeItem(LS_ADMIN_PASS);
    sessionStorage.removeItem(SS_ADMIN_PASS_LEGACY);
    if (syncToApp) {
      try {
        if (typeof window.setAdminMode === "function" && typeof isAdmin !== "undefined" && isAdmin) {
          window.setAdminMode(false);
        }
      } catch {}
    }
  }

  function extractInviteCode(input) {
    const raw = String(input || "").trim();
    if (!raw) return "";
    const match = raw.match(/[?&]gift=([^&\s]+)/i);
    let candidate = match ? match[1] : raw;
    try {
      candidate = decodeURIComponent(candidate);
    } catch {}
    return candidate
      .trim()
      .replace(/\s+/g, "")
      .replace(/[^a-zA-Z0-9가-힣_-]/g, "")
      .toLowerCase()
      .slice(0, 20);
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch {}
    ta.remove();
  }

  function copyTextFallback(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => {
        fallbackCopy(text);
      });
    }
    fallbackCopy(text);
    return Promise.resolve();
  }

  async function makeSyncHash(name, phone4) {
    const normName = String(name || "").trim().replace(/\s+/g, "").toLowerCase();
    const normPhone = String(phone4 || "").replace(/\D/g, "").slice(-4);
    const data = new TextEncoder().encode(`davar-sync-v1|${normName}|${normPhone}`);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  function getSyncProfile() {
    try {
      const raw = localStorage.getItem(LS_SYNC_PROFILE);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.hash && parsed.name) return parsed;
    } catch {}
    return null;
  }

  function saveSyncProfile(profile) {
    try {
      localStorage.setItem(LS_SYNC_PROFILE, JSON.stringify(profile));
    } catch {}
  }

  const style = document.createElement("style");
  style.textContent = `
    .inv-gate-backdrop {
      position: fixed; inset: 0; z-index: 99999;
      background: rgba(8, 12, 18, 0.96);
      backdrop-filter: blur(10px);
      display: flex; align-items: center; justify-content: center;
      padding: 20px; color: #e6edf3; font-family: 'Noto Sans KR', sans-serif;
    }
    .inv-gate-card {
      width: 100%; max-width: 390px; max-height: 90vh; overflow-y: auto;
      background: #121923; border: 1px solid rgba(226, 176, 122, 0.28);
      border-radius: 18px; padding: 26px 22px; text-align: center;
      box-shadow: 0 20px 50px rgba(0,0,0,0.6);
    }
    .inv-gate-badge {
      display: inline-block; font-size: 11px; font-weight: 700; letter-spacing: 0.6px;
      color: #e2b07a; background: rgba(226, 176, 122, 0.12);
      padding: 4px 11px; border-radius: 999px; margin-bottom: 12px;
    }
    .inv-gate-title { font-size: 1.18rem; font-weight: 700; margin: 0 0 10px; color: #fff; word-break: keep-all; }
    .inv-gate-desc { font-size: 0.87rem; line-height: 1.65; color: #9fb0c3; margin: 0 0 14px; word-break: keep-all; }
    .inv-gate-desc strong { color: #e6edf3; font-weight: 600; }
    .inv-safe-box {
      text-align: left;
      background: rgba(45, 212, 191, 0.07);
      border: 1px solid rgba(45, 212, 191, 0.24);
      border-radius: 12px;
      padding: 11px 13px;
      margin: 0 0 14px;
      font-size: 0.78rem;
      line-height: 1.62;
      color: #cbd5e1;
      word-break: keep-all;
    }
    .inv-safe-title {
      font-size: 0.76rem;
      font-weight: 700;
      color: #2dd4bf;
      margin-bottom: 4px;
    }
    .inv-gate-input {
      width: 100%; padding: 13px 14px; border-radius: 11px; text-align: center;
      background: #0a0e14; border: 1px solid rgba(45, 212, 191, 0.35);
      color: #fff; font-size: 16px; font-weight: 600; letter-spacing: 1px;
      box-sizing: border-box;
    }
    .inv-gate-input::placeholder { font-weight: 400; letter-spacing: 0; color: #64748b; }
    .inv-gate-err {
      min-height: 20px; margin: 8px 0;
      font-size: 0.8rem; color: #fca5a5; text-align: center;
    }
    .inv-gate-admin-btn {
      background: none; border: none; color: #94a3b8; font-size: 0.82rem;
      cursor: pointer; text-decoration: underline; margin-top: 14px;
    }
    .inv-welcome-pill {
      display: inline-block; margin-bottom: 10px; padding: 5px 12px;
      border-radius: 999px; font-size: 0.78rem; font-weight: 600;
      color: #2dd4bf; background: rgba(45, 212, 191, 0.12);
      border: 1px solid rgba(45, 212, 191, 0.3);
    }
    .inv-install-banner {
      position: fixed; left: 50%; transform: translateX(-50%);
      top: calc(env(safe-area-inset-top, 0px) + 10px);
      z-index: 99980; width: calc(100% - 24px); max-width: 440px;
      background: rgba(18, 25, 35, 0.96);
      border: 1px solid rgba(45, 212, 191, 0.38);
      border-radius: 14px; padding: 10px 12px;
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      box-shadow: 0 10px 28px rgba(0,0,0,0.45);
      color: #e6edf3; font-family: 'Noto Sans KR', sans-serif;
    }
    .inv-ib-txt { font-size: 0.8rem; line-height: 1.4; color: #cbd5e1; }
    .inv-ib-txt strong { color: #f3cfa2; }
    .inv-ib-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .inv-ib-btn {
      padding: 7px 11px; border-radius: 9px; border: none;
      background: linear-gradient(135deg, #2dd4bf, #0d9488);
      color: #06201d; font-size: 0.78rem; font-weight: 700; cursor: pointer;
    }
    .inv-ib-close {
      background: none; border: none; color: #94a3b8;
      font-size: 1.15rem; padding: 2px 6px; cursor: pointer;
    }
    .inv-modal-backdrop {
      position: fixed; inset: 0; z-index: 99990;
      background: rgba(5, 8, 14, 0.82); backdrop-filter: blur(6px);
      display: none; align-items: center; justify-content: center; padding: 16px;
    }
    .inv-modal-backdrop.open { display: flex; }
    .inv-modal-backdrop.sync-top { z-index: 99995; }
    .inv-modal {
      width: 100%; max-width: 460px; max-height: 86vh; overflow-y: auto;
      background: #121923; border: 1px solid rgba(255,255,255,0.12);
      border-radius: 16px; padding: 18px; color: #e6edf3;
      font-family: 'Noto Sans KR', sans-serif;
    }
    .inv-m-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
    .inv-m-title { font-size: 1.02rem; font-weight: 700; color: #f3cfa2; margin: 0; }
    .inv-m-close { background: none; border: none; color: #94a3b8; font-size: 1.4rem; cursor: pointer; }
    .inv-presets { display: flex; gap: 8px; margin-bottom: 12px; }
    .inv-preset-btn {
      flex: 1; padding: 8px; border-radius: 10px; font-size: 0.8rem; font-weight: 600;
      background: rgba(45,212,191,0.1); color: #2dd4bf;
      border: 1px solid rgba(45,212,191,0.3); cursor: pointer;
    }
    .inv-row { display: flex; gap: 8px; margin-bottom: 10px; }
    .inv-label { font-size: 0.74rem; color: #94a3b8; margin: 0 0 4px 2px; display: block; text-align: left; }
    .inv-field { flex: 1; }
    .inv-input {
      width: 100%; padding: 10px 12px; border-radius: 9px;
      background: #0a0e14; border: 1px solid rgba(255,255,255,0.16);
      color: #fff; font-size: 15px; box-sizing: border-box;
    }
    .inv-btn-create {
      width: 100%; padding: 12px; border-radius: 10px; border: none;
      background: linear-gradient(135deg, #2dd4bf, #0d9488);
      color: #06201d; font-weight: 700; font-size: 0.92rem; cursor: pointer;
    }
    .inv-btn-create:disabled { opacity: 0.6; cursor: default; }
    .inv-btn-secondary {
      width: 100%; padding: 10px; border-radius: 10px; margin-top: 8px;
      background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.14);
      color: #cbd5e1; font-weight: 600; font-size: 0.85rem; cursor: pointer;
    }
    .inv-result-box {
      display: none; margin-top: 12px; padding: 12px; border-radius: 10px;
      background: rgba(45,212,191,0.08); border: 1px solid rgba(45,212,191,0.28);
      font-size: 0.82rem; line-height: 1.5;
    }
    .inv-list { margin-top: 14px; display: flex; flex-direction: column; gap: 8px; }
    .inv-item {
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
      padding: 10px 12px; border-radius: 10px; background: #0d131c;
      border: 1px solid rgba(255,255,255,0.08); font-size: 0.8rem;
    }
    .inv-item.revoked { opacity: 0.6; }
    .inv-btn-mini {
      padding: 5px 9px; border-radius: 7px; border: none; font-size: 0.74rem;
      font-weight: 600; cursor: pointer; white-space: nowrap;
    }
    .inv-btn-copy { background: rgba(96,165,250,0.18); color: #93c5fd; }
    .inv-btn-revoke { background: rgba(251,191,36,0.18); color: #fcd34d; }
    .inv-btn-del { background: rgba(248,113,113,0.2); color: #fca5a5; }
    .inv-m-foot {
      margin-top: 14px; padding-top: 10px;
      border-top: 1px solid rgba(255,255,255,0.08); text-align: right;
    }
    .inv-btn-logout {
      background: none; border: none; color: #94a3b8;
      font-size: 0.76rem; text-decoration: underline; cursor: pointer;
    }
    .inv-guide-box {
      text-align: left; background: #0b1018; border-radius: 12px;
      padding: 14px; margin: 12px 0; font-size: 0.85rem; line-height: 1.7; color: #cbd5e1;
    }
    .inv-guide-box strong { color: #f3cfa2; }
    .inv-sync-bar {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 10px 12px; margin-bottom: 10px; border-radius: 11px;
      background: rgba(45, 212, 191, 0.08);
      border: 1px solid rgba(45, 212, 191, 0.25);
      font-size: 0.78rem; color: #cbd5e1;
    }
    .inv-sync-bar.unlinked {
      background: rgba(226, 176, 122, 0.08);
      border-color: rgba(226, 176, 122, 0.28);
    }
    .inv-sync-info { line-height: 1.4; }
    .inv-sync-info strong { color: #2dd4bf; }
    .inv-sync-bar.unlinked .inv-sync-info strong { color: #f3cfa2; }
    .inv-sync-sub { font-size: 0.7rem; color: #94a3b8; display: block; margin-top: 2px; }
    .inv-sync-btns { display: flex; gap: 5px; flex-shrink: 0; }
    .inv-sync-found {
      background: #0b1018; border: 1px solid rgba(45, 212, 191, 0.3);
      border-radius: 12px; padding: 14px; margin: 12px 0;
      font-size: 0.84rem; line-height: 1.65; color: #cbd5e1; text-align: left;
    }
    .inv-sync-found strong { color: #2dd4bf; }
    #btnOpenInviteMgr.inv-force-show { display: inline-flex !important; }
  `;
  document.head.appendChild(style);

  // ===========================================================================
  // 0. R2 클라우드 백업 엔진 (통독 기록 · 형광펜 밑줄 · 마지막 읽은 위치)
  // ===========================================================================
  let syncApplying = false;
  let syncInitialDone = false;
  let syncPushTimer = null;
  let syncLastSavedText = "";
  const pendingRemovedChapters = new Set();
  const pendingRemovedHighlights = new Map(); // key "b::w" -> { b, w }
  const pendingAddedChapters = new Set();
  const pendingAddedHighlights = new Map(); // key "b::w" -> { b, w }

  function loadPendingSyncQueues() {
    try {
      const raw = JSON.parse(localStorage.getItem(LS_SYNC_PENDING) || "null");
      if (!raw || typeof raw !== "object") return;
      (raw.remCh || []).forEach((k) => pendingRemovedChapters.add(String(k)));
      (raw.addCh || []).forEach((k) => pendingAddedChapters.add(String(k)));
      (raw.remHl || []).forEach((it) => { if (it?.b && it?.w !== undefined) pendingRemovedHighlights.set(`${it.b}::${it.w}`, { b: String(it.b), w: String(it.w) }); });
      (raw.addHl || []).forEach((it) => { if (it?.b && it?.w !== undefined) pendingAddedHighlights.set(`${it.b}::${it.w}`, { b: String(it.b), w: String(it.w) }); });
    } catch {}
  }

  function savePendingSyncQueues() {
    try {
      const hasAny = pendingRemovedChapters.size || pendingRemovedHighlights.size || pendingAddedChapters.size || pendingAddedHighlights.size;
      if (!hasAny) {
        localStorage.removeItem(LS_SYNC_PENDING);
        return;
      }
      localStorage.setItem(LS_SYNC_PENDING, JSON.stringify({
        remCh: Array.from(pendingRemovedChapters),
        addCh: Array.from(pendingAddedChapters),
        remHl: Array.from(pendingRemovedHighlights.values()),
        addHl: Array.from(pendingAddedHighlights.values()),
      }));
    } catch {}
  }
  loadPendingSyncQueues();

  function cloneObj(obj) {
    try {
      return JSON.parse(JSON.stringify(obj || {}));
    } catch {
      return {};
    }
  }

  function getAppProgress() {
    try {
      return typeof readProgress !== "undefined" && readProgress ? readProgress : {};
    } catch {
      return {};
    }
  }

  function getAppHighlights() {
    try {
      return typeof freeHighlights !== "undefined" && freeHighlights ? freeHighlights : {};
    } catch {
      return {};
    }
  }

  function getAppPositions() {
    const readJson = (k) => {
      try {
        return JSON.parse(localStorage.getItem(k));
      } catch {
        return null;
      }
    };
    return {
      main: readJson("davar_pos"),
      ot: readJson("davar_pos_ot"),
      nt: readJson("davar_pos_nt"),
      updatedAt: Number(localStorage.getItem(LS_POS_TS) || 0),
    };
  }

  function countProgressChapters(prog) {
    let total = 0;
    if (!prog || typeof prog !== "object") return 0;
    for (const arr of Object.values(prog)) {
      if (Array.isArray(arr)) total += arr.length;
    }
    return total;
  }

  function countHighlightWords(hl) {
    let total = 0;
    if (!hl || typeof hl !== "object") return 0;
    for (const words of Object.values(hl)) {
      if (words && typeof words === "object") total += Object.keys(words).length;
    }
    return total;
  }

  function formatKstShort(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return "";
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${m}/${day} ${hh}:${mm}`;
  }

  let prevProgSnapshot = cloneObj(getAppProgress());
  let prevHlSnapshot = cloneObj(getAppHighlights());

  function getSyncAuth() {
    const adminPw = getSavedAdminPass();
    if (adminPw) {
      return { mode: "admin", adminPw };
    }
    const profile = getSyncProfile();
    const code = extractInviteCode(localStorage.getItem(LS_INVITE_CODE) || "");
    if (profile && profile.hash && code) {
      return { mode: "user", code, deviceId: getDeviceId(), userHash: profile.hash, profile };
    }
    return null;
  }

  function mergeClientData(remote, localProg, localHl) {
    const tombCh = remote?.tombstones?.chapters && typeof remote.tombstones.chapters === "object" ? remote.tombstones.chapters : {};
    const tombHl = remote?.tombstones?.highlights && typeof remote.tombstones.highlights === "object" ? remote.tombstones.highlights : {};

    const mergedProg = {};
    const addProg = (obj, isRemote) => {
      if (!obj || typeof obj !== "object") return;
      for (const [bk, arr] of Object.entries(obj)) {
        if (!Array.isArray(arr)) continue;
        if (!mergedProg[bk]) mergedProg[bk] = new Set();
        arr.forEach((c) => {
          const cNum = Number(c);
          const key = `${bk}-${cNum}`;
          if (isRemote && pendingRemovedChapters.has(key)) return;
          if (!isRemote && tombCh[key] && !pendingAddedChapters.has(key)) return;
          mergedProg[bk].add(cNum);
        });
      }
    };
    addProg(remote?.readProgress, true);
    addProg(localProg, false);
    const outProg = {};
    for (const [bk, set] of Object.entries(mergedProg)) {
      if (set.size > 0) outProg[bk] = Array.from(set).sort((a, b) => a - b);
    }

    const outHl = {};
    if (remote?.freeHighlights && typeof remote.freeHighlights === "object") {
      for (const [blockId, words] of Object.entries(remote.freeHighlights)) {
        if (!words || typeof words !== "object") continue;
        for (const [wi, color] of Object.entries(words)) {
          if (!color || pendingRemovedHighlights.has(`${blockId}::${wi}`)) continue;
          if (!outHl[blockId]) outHl[blockId] = {};
          outHl[blockId][wi] = color;
        }
      }
    }
    if (localHl && typeof localHl === "object") {
      for (const [blockId, words] of Object.entries(localHl)) {
        if (!words || typeof words !== "object") continue;
        for (const [wi, color] of Object.entries(words)) {
          const key = `${blockId}::${wi}`;
          if (!color) continue;
          if (tombHl[key] && !pendingAddedHighlights.has(key)) continue;
          if (!outHl[blockId]) outHl[blockId] = {};
          outHl[blockId][wi] = color;
        }
      }
    }
    return { readProgress: outProg, freeHighlights: outHl };
  }

  function applySyncedDataToApp(data, allowMovePos = false) {
    if (!data || typeof data !== "object") return;
    syncApplying = true;
    try {
      if (typeof readProgress !== "undefined" && data.readProgress && typeof data.readProgress === "object") {
        readProgress = cloneObj(data.readProgress);
        if (typeof window.saveProgress === "function") window.saveProgress();
        if (typeof window.updateProgressUi === "function") window.updateProgressUi();
      }
      
if (typeof freeHighlights !== "undefined" && data.freeHighlights && typeof data.freeHighlights === "object") {
        const nextHlStr = JSON.stringify(data.freeHighlights);
        const prevHlStr = JSON.stringify(freeHighlights);
        if (nextHlStr !== prevHlStr) {
          freeHighlights = cloneObj(data.freeHighlights);
          if (typeof window.saveHighlights === "function") window.saveHighlights();
          if (typeof state !== "undefined" && Array.isArray(state.verses) && state.verses.length) {
            if (typeof window.renderList === "function") window.renderList();
            if (typeof window.renderPaja === "function") window.renderPaja();
            if (typeof window.renderTheo === "function") window.renderTheo();
          }
        }
      }

      if (data.positions && typeof data.positions === "object") {
        const remoteTs = Number(data.positions.updatedAt || 0);
        const localTs = Number(localStorage.getItem(LS_POS_TS) || 0);
        if (data.positions.ot) localStorage.setItem("davar_pos_ot", JSON.stringify(data.positions.ot));
        if (data.positions.nt) localStorage.setItem("davar_pos_nt", JSON.stringify(data.positions.nt));
        if (data.positions.main && Number(data.positions.main.b) && (!localTs || remoteTs > localTs)) {
          localStorage.setItem("davar_pos", JSON.stringify(data.positions.main));
          localStorage.setItem(LS_POS_TS, String(remoteTs || Date.now()));
          if (
            allowMovePos &&
            document.body.classList.contains("cover-open") &&
            typeof window.loadChapter === "function"
          ) {
            window.loadChapter(
              data.positions.main.b,
              data.positions.main.c || 1,
              data.positions.main.v || 1,
              true,
              false
            );
          }
        }
      }
      prevProgSnapshot = cloneObj(getAppProgress());
      prevHlSnapshot = cloneObj(getAppHighlights());
    } finally {
      syncApplying = false;
    }
  }

  async function apiSyncRequest(endpoint, auth, extraBody = {}, keepalive = false) {
    const headers = { "Content-Type": "application/json" };
    const body = { ...extraBody };
    if (auth.mode === "admin") {
      headers["X-Admin-Key"] = auth.adminPw;
    } else {
      body.code = auth.code;
      body.deviceId = auth.deviceId;
      body.userHash = auth.userHash;
    }
    const res = await fetch(`${INVITE_WORKER_URL}${endpoint}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      keepalive: Boolean(keepalive),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && data.ok, status: res.status, data };
  }

  async function pushSyncNow(keepalive = false, extraOpts = {}) {
    clearTimeout(syncPushTimer);
    syncPushTimer = null;
    if (!navigator.onLine) return false;
    const auth = getSyncAuth();
    if (!auth) return false;

    const delChapters = Array.from(pendingRemovedChapters);
    const delHighlights = Array.from(pendingRemovedHighlights.values());
    const addChapters = Array.from(pendingAddedChapters);
    const addHighlights = Array.from(pendingAddedHighlights.values());

    pendingRemovedChapters.clear();
    pendingRemovedHighlights.clear();
    pendingAddedChapters.clear();
    pendingAddedHighlights.clear();
    savePendingSyncQueues();

    const payload = {
      readProgress: getAppProgress(),
      freeHighlights: getAppHighlights(),
      positions: getAppPositions(),
      deletions: { chapters: delChapters, highlights: delHighlights },
      readded: { chapters: addChapters, highlights: addHighlights },
      ...(extraOpts.switching ? { switching: true } : {}),
    };

    const restoreQueues = () => {
      delChapters.forEach((c) => pendingRemovedChapters.add(c));
      delHighlights.forEach((h) => pendingRemovedHighlights.set(`${h.b}::${h.w}`, h));
      addChapters.forEach((c) => pendingAddedChapters.add(c));
      addHighlights.forEach((h) => pendingAddedHighlights.set(`${h.b}::${h.w}`, h));
      savePendingSyncQueues();
    };

    try {
      const r = await apiSyncRequest("/sync-save", auth, payload, keepalive);
      if (r.ok && r.data?.data) {
        if (!keepalive) {
          applySyncedDataToApp(r.data.data, false);
        }
        syncLastSavedText = `최근 백업: ${formatKstShort(r.data.data.updatedAt) || "방금"}`;
        renderSyncStatusBar();
        return true;
      }
      restoreQueues();
    } catch {
      restoreQueues();
    }
    return false;
  }

  function scheduleSyncPush(delayMs = 1200) {
    if (!getSyncAuth()) return;
    clearTimeout(syncPushTimer);
    syncPushTimer = setTimeout(() => {
      pushSyncNow(false);
    }, delayMs);
  }

  async function pullAndMergeSync(allowMovePos = true) {
    if (!navigator.onLine) {
      syncInitialDone = true;
      renderSyncStatusBar();
      return;
    }
    const auth = getSyncAuth();
    if (!auth) {
      syncInitialDone = true;
      renderSyncStatusBar();
      return;
    }

    try {
      const r = await apiSyncRequest("/sync-get", auth);
      if (!r.ok) {
        syncInitialDone = true;
        renderSyncStatusBar();
        return;
      }

      const localProg = getAppProgress();
      const localHl = getAppHighlights();
      const localHasData = countProgressChapters(localProg) > 0 || countHighlightWords(localHl) > 0;

      if (r.data?.exists && r.data?.data) {
        const remote = r.data.data;
        const merged = mergeClientData(remote, localProg, localHl);
        applySyncedDataToApp(
          {
            readProgress: merged.readProgress,
            freeHighlights: merged.freeHighlights,
            positions: remote.positions,
          },
          allowMovePos
        );
        syncLastSavedText = `최근 백업: ${formatKstShort(remote.updatedAt) || "완료"}`;

        const remoteJson = JSON.stringify({
          p: remote.readProgress || {},
          h: remote.freeHighlights || {},
        });
        const mergedJson = JSON.stringify({
          p: merged.readProgress || {},
          h: merged.freeHighlights || {},
        });
        if (remoteJson !== mergedJson) {
          await pushSyncNow(false);
        }
      } else if (localHasData || auth.mode === "admin") {
        await pushSyncNow(false);
      }
    } catch {}
    syncInitialDone = true;
    renderSyncStatusBar();
  }

  // 앱 저장 함수 후킹 (app.js 수정 없이 통독·형광펜·위치·관리자 모드 자동 감지)
  function installAppHooks() {
    if (typeof window.saveProgress === "function") {
      const origSaveProgress = window.saveProgress;
      window.saveProgress = function () {
        origSaveProgress.apply(this, arguments);
        if (syncApplying) return;

        const cur = getAppProgress();
        for (const [bk, prevArr] of Object.entries(prevProgSnapshot)) {
          if (!Array.isArray(prevArr)) continue;
          const curSet = new Set(Array.isArray(cur[bk]) ? cur[bk] : []);
          for (const ch of prevArr) {
            if (!curSet.has(ch)) {
              pendingRemovedChapters.add(`${bk}-${ch}`);
              pendingAddedChapters.delete(`${bk}-${ch}`);
            }
          }
        }
        for (const [bk, curArr] of Object.entries(cur)) {
          if (!Array.isArray(curArr)) continue;
          const prevSet = new Set(Array.isArray(prevProgSnapshot[bk]) ? prevProgSnapshot[bk] : []);
          for (const ch of curArr) {
            pendingRemovedChapters.delete(`${bk}-${ch}`);
            if (!prevSet.has(ch)) pendingAddedChapters.add(`${bk}-${ch}`);
          }
        }
        savePendingSyncQueues();
        prevProgSnapshot = cloneObj(cur);
        scheduleSyncPush(900);
      };
    }

    

    if (typeof window.saveHighlights === "function") {
      const origSaveHighlights = window.saveHighlights;
      window.saveHighlights = function () {
        origSaveHighlights.apply(this, arguments);
        if (syncApplying) return;

        const cur = getAppHighlights();
        for (const [blockId, prevWords] of Object.entries(prevHlSnapshot)) {
          if (!prevWords || typeof prevWords !== "object") continue;
          const curWords = cur[blockId] || {};
          for (const wi of Object.keys(prevWords)) {
            if (!curWords[wi]) {
              pendingRemovedHighlights.set(`${blockId}::${wi}`, { b: blockId, w: wi });
            }
          }
        }
        for (const [blockId, curWords] of Object.entries(cur)) {
          if (!curWords || typeof curWords !== "object") continue;
          for (const wi of Object.keys(curWords)) {
            if (curWords[wi]) pendingRemovedHighlights.delete(`${blockId}::${wi}`);
          }
        }
        prevHlSnapshot = cloneObj(cur);
        scheduleSyncPush(1200);
      };
    }

    if (typeof window.savePos === "function") {
      const origSavePos = window.savePos;
      window.savePos = function () {
        origSavePos.apply(this, arguments);
        if (syncApplying || !syncInitialDone) return;
        try {
          localStorage.setItem(LS_POS_TS, String(Date.now()));
        } catch {}
        scheduleSyncPush(2500);
      };
    }

    if (typeof window.setAdminMode === "function") {
      const origSetAdmin = window.setAdminMode;
      window.setAdminMode = function (on, token) {
        origSetAdmin.apply(this, arguments);
        if (on && token) {
          saveAdminPass(token, false);
          revealGiftButton();
          pullAndMergeSync(false);
        } else if (!on) {
          clearAdminPass(false);
          hideGiftButton();
          renderSyncStatusBar();
        }
      };
    }

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && syncPushTimer) {
        pushSyncNow(true);
      }
    });
  }

  // 통독 기록 모달(#progModal) 상단 클라우드 백업 상태 바
  function renderSyncStatusBar() {
    const modalBody = document.querySelector("#progModal .modal-body");
    if (!modalBody) return;

    let bar = document.getElementById("invSyncBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "invSyncBar";
      modalBody.insertBefore(bar, modalBody.firstChild);
    }

    const adminPw = getSavedAdminPass();
    if (adminPw) {
      bar.className = "inv-sync-bar";
      bar.innerHTML = `
        <div class="inv-sync-info">
          <strong>☁️ 관리자 클라우드 자동 백업</strong>
          <span class="inv-sync-sub">${escapeHtml(syncLastSavedText || "통독 기록·밑줄·위치 자동 저장 중")}</span>
        </div>
        <div class="inv-sync-btns">
          <button class="inv-btn-mini inv-btn-copy" id="btnInvSyncNow">지금 동기화</button>
        </div>
      `;
      document.getElementById("btnInvSyncNow")?.addEventListener("click", async (e) => {
        e.currentTarget.textContent = "동기화 중...";
        await pullAndMergeSync(false);
        await pushSyncNow(false);
      });
      return;
    }

    const profile = getSyncProfile();
    if (profile) {
      bar.className = "inv-sync-bar";
      bar.innerHTML = `
        <div class="inv-sync-info">
          <strong>☁️ 백업 연결됨: ${escapeHtml(profile.name)} (${escapeHtml(profile.phone4 || "****")})</strong>
          <span class="inv-sync-sub">${escapeHtml(syncLastSavedText || "통독 기록·밑줄·위치 자동 저장 중")}</span>
        </div>
        <div class="inv-sync-btns">
          <button class="inv-btn-mini inv-btn-copy" id="btnInvSyncNow">동기화</button>
          <button class="inv-btn-mini inv-btn-revoke" id="btnInvSyncChange">변경</button>
        </div>
      `;
      document.getElementById("btnInvSyncNow")?.addEventListener("click", async (e) => {
        e.currentTarget.textContent = "중...";
        await pullAndMergeSync(false);
        await pushSyncNow(false);
      });
      document.getElementById("btnInvSyncChange")?.addEventListener("click", () => {
        openSyncRegisterModal(true);
      });
      return;
    }

    bar.className = "inv-sync-bar unlinked";
    bar.innerHTML = `
      <div class="inv-sync-info">
        <strong>☁️ 선택 백업 미설정 (이 기기에는 자동 저장됨)</strong>
        <span class="inv-sync-sub">별명과 숫자 4자리만 등록하면 폰을 바꿔도 기록이 이어집니다</span>
      </div>
      <div class="inv-sync-btns">
        <button class="inv-btn-mini inv-btn-copy" id="btnInvSyncSetup">선택 등록</button>
      </div>
    `;
    document.getElementById("btnInvSyncSetup")?.addEventListener("click", () => {
      openSyncRegisterModal(true);
    });
  }

  // 일반 사용자용 선택 백업 등록 모달 (별명 + 구분용 숫자 4자리)
  function openSyncRegisterModal(forceOpen = false) {
    if (getSavedAdminPass()) return;
    if (!forceOpen && (getSyncProfile() || sessionStorage.getItem(SS_SYNC_LATER))) return;
    const code = extractInviteCode(localStorage.getItem(LS_INVITE_CODE) || "");
    if (!code) return;
    if (document.getElementById("invSyncModal")) return;

    const existingProfile = getSyncProfile();
    const wrap = document.createElement("div");
    wrap.id = "invSyncModal";
    wrap.className = "inv-modal-backdrop sync-top open";
    wrap.innerHTML = `
      <div class="inv-modal" style="text-align:center;">
        <div class="inv-m-head">
          <h3 class="inv-m-title">통독 기록 · 밑줄 백업 (선택 사항)</h3>
          <button class="inv-m-close" id="btnCloseSyncModal">×</button>
        </div>

        <div id="invSyncStepInput">
          <p class="inv-gate-desc" style="margin-bottom:12px;text-align:left;">
            휴대폰을 바꾸거나 다른 기기에서도 <strong>통독 기록·형광펜 밑줄·읽던 위치</strong>를 이어 보고 싶을 때만 등록하시면 됩니다. 원하지 않으시면 <strong>「나중에 하기」</strong>로 바로 이용하실 수 있습니다.
          </p>
          <div class="inv-safe-box">
            <div class="inv-safe-title">안심 안내</div>
            • 회원가입·비밀번호·전체 전화번호는 묻지 않습니다.<br/>
            • 본인 기록을 구분하는 용도로 <strong>별명과 숫자 4자리</strong>(휴대폰 뒷자리 등)만 사용합니다.
          </div>
          <div class="inv-row">
            <div class="inv-field">
              <label class="inv-label" for="invSyncName">이름 (또는 별명)</label>
              <input id="invSyncName" class="inv-input" placeholder="예: 홍길동" value="${escapeHtml(existingProfile?.name || "")}" />
            </div>
            <div class="inv-field" style="max-width:140px;">
              <label class="inv-label" for="invSyncPhone4">구분용 숫자 4자리</label>
              <input id="invSyncPhone4" class="inv-input" type="tel" inputmode="numeric" maxlength="4" placeholder="예: 4829" value="${escapeHtml(existingProfile?.phone4 || "")}" />
            </div>
          </div>
          <div id="invSyncErr" class="inv-gate-err"></div>
          <button class="inv-btn-create" id="btnInvSyncSubmit">선택 백업 시작하기</button>
          <button class="inv-btn-secondary" id="btnInvSyncLater">나중에 하기 (바로 사용)</button>
        </div>

        <div id="invSyncStepConfirm" style="display:none;">
          <div class="inv-sync-found" id="invSyncFoundInfo"></div>
          <button class="inv-btn-create" id="btnInvSyncUseExisting">내 기록 불러와 이어 쓰기</button>
          <button class="inv-btn-secondary" id="btnInvSyncOtherPerson">다른 분 기록이에요 (별명·숫자 다르게 입력)</button>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);

    const stepInput = document.getElementById("invSyncStepInput");
    const stepConfirm = document.getElementById("invSyncStepConfirm");
    const nameEl = document.getElementById("invSyncName");
    const phoneEl = document.getElementById("invSyncPhone4");
    const errEl = document.getElementById("invSyncErr");
    const submitBtn = document.getElementById("btnInvSyncSubmit");

    let pendingCandidate = null;

    const closeModal = (rememberLater) => {
      if (rememberLater) sessionStorage.setItem(SS_SYNC_LATER, "1");
      wrap.remove();
    };

    document.getElementById("btnCloseSyncModal").addEventListener("click", () => closeModal(true));
    document.getElementById("btnInvSyncLater").addEventListener("click", () => closeModal(true));

    const finishConnect = async (candidate, remoteData) => {
      saveSyncProfile({
        name: candidate.name,
        phone4: candidate.phone4,
        hash: candidate.hash,
      });
      if (remoteData) {
        const merged = mergeClientData(remoteData, getAppProgress(), getAppHighlights());
        applySyncedDataToApp(
          {
            readProgress: merged.readProgress,
            freeHighlights: merged.freeHighlights,
            positions: remoteData.positions,
          },
          true
        );
      }
      await pushSyncNow(false, { switching: true });
      syncInitialDone = true;
      renderSyncStatusBar();
      closeModal(false);
    };

    submitBtn.addEventListener("click", async () => {
      const name = (nameEl.value || "").trim();
      const phone4 = (phoneEl.value || "").replace(/\D/g, "");
      if (name.length < 1) {
        errEl.textContent = "이름(또는 별명)을 입력해 주세요.";
        nameEl.focus();
        return;
      }
      if (phone4.length !== 4) {
        errEl.textContent = "구분용 숫자 4자리(휴대폰 뒷자리 등)를 입력해 주세요.";
        phoneEl.focus();
        return;
      }

      errEl.textContent = "";
      submitBtn.disabled = true;
      submitBtn.textContent = "확인 중...";
      try {
        const hash = await makeSyncHash(name, phone4);
        const auth = { mode: "user", code, deviceId: getDeviceId(), userHash: hash };
        const res = await apiSyncRequest("/sync-get", auth, { switching: true });
        if (!res.ok) {
          errEl.textContent = res.data?.error || "서버 연결에 실패했습니다. 잠시 후 다시 시도해 주세요.";
          submitBtn.disabled = false;
          submitBtn.textContent = "선택 백업 시작하기";
          return;
        }

        const candidate = { name, phone4, hash };
        if (res.data?.exists && res.data?.data) {
          pendingCandidate = { candidate, remoteData: res.data.data };
          const chCnt = countProgressChapters(res.data.data.readProgress);
          const hlCnt = countHighlightWords(res.data.data.freeHighlights);
          const dt = formatKstShort(res.data.data.updatedAt);
          document.getElementById("invSyncFoundInfo").innerHTML = `
            <strong>기존 백업 기록을 찾았습니다!</strong><br/>
            • 통독 완료: <strong>${chCnt}장</strong><br/>
            • 형광펜 밑줄: <strong>${hlCnt}단어</strong><br/>
            ${dt ? `• 최근 저장: ${escapeHtml(dt)}<br/>` : ""}
            <span style="font-size:0.78rem;color:#94a3b8;">본인 기록이 맞으면 현재 기기의 기록과 안전하게 합쳐집니다.</span>
          `;
          stepInput.style.display = "none";
          stepConfirm.style.display = "block";
        } else {
          await finishConnect(candidate, null);
          alert("선택 백업이 시작되었습니다! 이제 기기를 바꿔도 통독 기록과 밑줄이 유지됩니다.");
        }
      } catch {
        errEl.textContent = "인터넷 연결을 확인한 뒤 다시 시도해 주세요.";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "선택 백업 시작하기";
      }
    });

    document.getElementById("btnInvSyncUseExisting").addEventListener("click", async (e) => {
      if (!pendingCandidate) return;
      e.currentTarget.disabled = true;
      e.currentTarget.textContent = "불러오는 중...";
      await finishConnect(pendingCandidate.candidate, pendingCandidate.remoteData);
      alert("기존 통독 기록과 밑줄을 불러와 연결했습니다!");
    });

    document.getElementById("btnInvSyncOtherPerson").addEventListener("click", () => {
      pendingCandidate = null;
      stepConfirm.style.display = "none";
      stepInput.style.display = "block";
      errEl.textContent = "이름 뒤에 별명(예: 홍길동2)을 붙이거나 다른 숫자 4자리를 입력해 주세요.";
      nameEl.focus();
    });
  }

  function bindSyncTriggers() {
    document.getElementById("btnToggleComplete")?.addEventListener("click", () => {
      setTimeout(() => openSyncRegisterModal(false), 180);
    });
    document.getElementById("btnOpenProg")?.addEventListener("click", () => {
      renderSyncStatusBar();
      setTimeout(() => openSyncRegisterModal(false), 120);
    });
    document.getElementById("btnCoverProg")?.addEventListener("click", () => {
      renderSyncStatusBar();
      setTimeout(() => openSyncRegisterModal(false), 120);
    });
    document.getElementById("btnHlDone")?.addEventListener("click", () => {
      if (countHighlightWords(getAppHighlights()) > 0) {
        setTimeout(() => openSyncRegisterModal(false), 150);
      }
    });
  }

  // ===========================================================================
  // 1. 관리자 검증 · 안심 입장 화면 · 홈 화면 바로가기 배너 · 카톡 브라우저 전환
  // ===========================================================================
  async function checkAdminPassStatus(pw) {
    try {
      const res = await fetch(`${INVITE_WORKER_URL}/admin-verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Key": pw },
      });
      if (res.ok) return "ok";
      if (res.status === 401 || res.status === 403) return "invalid";
      return "error";
    } catch {
      return "error";
    }
  }

  async function verifyAdminPass(pw) {
    return (await checkAdminPassStatus(pw)) === "ok";
  }

  function revealGiftButton() {
    const b = document.getElementById("btnOpenInviteMgr");
    if (b) b.classList.add("inv-force-show");
  }

  function hideGiftButton() {
    const b = document.getElementById("btnOpenInviteMgr");
    if (b) b.classList.remove("inv-force-show");
  }

  function showGateScreen(title, desc) {
    const old = document.getElementById("invGateBackdrop");
    if (old) old.remove();

    const div = document.createElement("div");
    div.id = "invGateBackdrop";
    div.className = "inv-gate-backdrop";
    div.innerHTML = `
      <div class="inv-gate-card">
        <span class="inv-gate-badge">다바르 · 로고스 무료 웹 성경</span>
        <h2 class="inv-gate-title">${escapeHtml(title)}</h2>
        <p class="inv-gate-desc">${escapeHtml(desc)}</p>

        <div class="inv-safe-box">
          <div class="inv-safe-title">안심하고 이용하셔도 됩니다</div>
          • 앱 파일(.apk) 설치·결제·회원가입·본인인증 번호 없이 바로 열리는 웹 페이지입니다.<br/>
          • 비밀번호·신분증·카드 정보는 묻지 않습니다.<br/>
          • 보낸 분께 안내받으신 입장 번호만 한 번 입력하시면 다음부터는 자동으로 열립니다.
        </div>

        <input
          id="invGateCodeInput"
          class="inv-gate-input"
          type="text"
          placeholder="안내받으신 입장 번호 입력 (예: 0909)"
          autocomplete="off"
          autocapitalize="none"
        />
        <div id="invGateErr" class="inv-gate-err"></div>
        <button class="inv-btn-create" id="btnInvGateEnter">입장하기</button>

        <button class="inv-gate-admin-btn" id="btnInvGateAdmin">관리자 입장</button>
      </div>
    `;
    document.body.appendChild(div);

    const inputEl = document.getElementById("invGateCodeInput");
    const errEl = document.getElementById("invGateErr");
    const enterBtn = document.getElementById("btnInvGateEnter");

    const submitCode = async () => {
      const code = extractInviteCode(inputEl.value);
      if (!code) {
        errEl.textContent = "안내받으신 입장 번호를 입력해 주세요.";
        return;
      }
      errEl.textContent = "";
      enterBtn.disabled = true;
      enterBtn.textContent = "확인 중...";
      await claimAndEnter(code, "", {
        onSuccess: () => div.remove(),
        onError: (msg) => {
          errEl.textContent = msg;
          enterBtn.disabled = false;
          enterBtn.textContent = "입장하기";
        },
      });
    };

    enterBtn.addEventListener("click", submitCode);
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submitCode();
    });

    document.getElementById("btnInvGateAdmin").addEventListener("click", async () => {
      const pw = prompt("관리자 비밀번호를 입력하세요 (한 번만 입력하면 이 기기에 저장됩니다):");
      if (!pw) return;
      const ok = await verifyAdminPass(pw);
      if (ok) {
        saveAdminPass(pw, true);
        revealGiftButton();
        div.remove();
        pullAndMergeSync(true);
      } else {
        alert("비밀번호가 일치하지 않습니다.");
      }
    });
  }

  function showWelcomeBadge(name) {
    const coverBadge = document.querySelector(".cover-badge");
    if (!coverBadge) return;
    let pill = document.getElementById("invWelcomePill");
    if (!pill) {
      pill = document.createElement("div");
      pill.id = "invWelcomePill";
      pill.className = "inv-welcome-pill";
      coverBadge.parentNode.insertBefore(pill, coverBadge);
    }
    pill.textContent = `${formatAddressee(name)}을 위해 준비한 말씀 선물`;
  }

  function showOptionalInstallBanner(code) {
    if (isStandaloneMode() || localStorage.getItem(LS_BANNER_DISMISSED)) return;
    if (document.getElementById("invInstallBanner")) return;

    const ua = navigator.userAgent || "";
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const isAndroid = /Android/i.test(ua);
    if (!isIOS && !isAndroid) return;

    const banner = document.createElement("div");
    banner.id = "invInstallBanner";
    banner.className = "inv-install-banner";
    banner.innerHTML = `
      <div class="inv-ib-txt">
        <strong>홈 화면에 바로가기 추가</strong> (선택)<br/>설치 파일 없이 다음부터 바로 열 수 있어요
      </div>
      <div class="inv-ib-actions">
        <button class="inv-ib-btn" id="btnInvBannerAct">${deferredInstallPrompt ? "홈 화면에 추가" : "추가 방법"}</button>
        <button class="inv-ib-close" id="btnInvBannerClose" aria-label="닫기">×</button>
      </div>
    `;
    document.body.appendChild(banner);

    document.getElementById("btnInvBannerClose").addEventListener("click", () => {
      localStorage.setItem(LS_BANNER_DISMISSED, "1");
      banner.remove();
    });

    document.getElementById("btnInvBannerAct").addEventListener("click", async (e) => {
      if (deferredInstallPrompt) {
        try {
          await deferredInstallPrompt.prompt();
          const choice = await deferredInstallPrompt.userChoice.catch(() => null);
          deferredInstallPrompt = null;
          if (choice && choice.outcome === "accepted") {
            localStorage.setItem(LS_BANNER_DISMISSED, "1");
            banner.remove();
            return;
          }
          e.currentTarget.textContent = "추가 방법";
          return;
        } catch {
          deferredInstallPrompt = null;
          e.currentTarget.textContent = "추가 방법";
        }
      }

      const modal = document.createElement("div");
      modal.className = "inv-modal-backdrop open";
      const guideHtml = isIOS
        ? `
          <strong>[아이폰 홈 화면 바로가기 추가]</strong><br/>
          1. Safari 하단 <strong>공유 버튼(□↑)</strong>을 누릅니다.<br/>
          2. 공유 창에서 <strong>화면을 위로 올려</strong> <strong>「홈 화면에 추가」 → 「추가」</strong>를 누르세요.<br/>
          3. 추가된 아이콘을 처음 열 때 입장 번호 <strong>${escapeHtml(code)}</strong>만 한 번 입력하면 다음부터 바로 열립니다.
        `
        : `
          <strong>[안드로이드 홈 화면 바로가기 추가]</strong><br/>
          1. Chrome 우측 상단 <strong>점 3개(⋮)</strong>를 누릅니다.<br/>
          2. <strong>「설치 및 바로가기 만들기」</strong>(또는 <strong>「홈 화면에 추가」</strong>)를 누른 뒤 <strong>「설치」</strong>(또는 <strong>「바로가기 만들기」</strong>)를 선택하세요.<br/>
          <span style="font-size:0.78rem;color:#94a3b8;">※ 삼성 인터넷에서는 하단 <strong>줄 3개(≡) → 현재 페이지 추가 → 홈 화면</strong>을 누르시면 됩니다.</span>
        `;
      modal.innerHTML = `
        <div class="inv-modal" style="text-align:center;">
          <h3 class="inv-m-title" style="margin-bottom:8px;">홈 화면에 바로가기 두기</h3>
          <div class="inv-guide-box">${guideHtml}</div>
          <button class="inv-btn-create" id="btnCloseOptGuide">확인</button>
        </div>
      `;
      document.body.appendChild(modal);
      document.getElementById("btnCloseOptGuide").addEventListener("click", () => modal.remove());
    });
   }

  function handleKakaoAutoEscape(onProceedHere) {
    const externalUrl = `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}`;
    const ua = navigator.userAgent || "";
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const browserName = isIOS ? "Safari" : "Chrome";

    window.location.href = externalUrl;

    setTimeout(() => {
      if (document.getElementById("invGateBackdrop")) return;
      const div = document.createElement("div");
      div.id = "invGateBackdrop";
      div.className = "inv-gate-backdrop";
      div.innerHTML = `
        <div class="inv-gate-card">
          <span class="inv-gate-badge">다바르 · 로고스 · 안전 안내</span>
          <h2 class="inv-gate-title">${browserName}로 이어서 열어 주세요</h2>
          <p class="inv-gate-desc">
            카카오톡 기본 창에서는 <strong>음성 낭독이 중간에 끊길 수 있어</strong>, 휴대폰 기본 브라우저(${browserName})로 연결합니다.
          </p>
          <div class="inv-safe-box">
            <div class="inv-safe-title">안심 안내</div>
            • 앱 파일(.apk) 다운로드나 결제·회원가입 화면이 아닙니다.<br/>
            • 방금 누르신 같은 성경 웹 페이지가 그대로 열리며, 이동 없이 여기서 바로 보셔도 됩니다.
          </div>
          <button class="inv-btn-create" id="btnInvOpenExt">${browserName}로 안전하게 열기</button>
          <button class="inv-gate-admin-btn" id="btnInvStayKakao" style="display:block;width:100%;">
            이동 없이 이 화면에서 바로 열기
          </button>
        </div>
      `;
      document.body.appendChild(div);

      document.getElementById("btnInvOpenExt").addEventListener("click", () => {
        window.location.href = externalUrl;
      });
      document.getElementById("btnInvStayKakao").addEventListener("click", () => {
        div.remove();
        onProceedHere();
      });
    }, 350);
  }

  async function claimAndEnter(code, savedCode, opts) {
    const options = opts || {};
    try {
      const res = await fetch(`${INVITE_WORKER_URL}/invite-claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, deviceId: getDeviceId() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        localStorage.setItem(LS_INVITE_CODE, code);
        localStorage.setItem(LS_INVITE_NAME, data.name || "초대 손님");
        showWelcomeBadge(data.name || "초대 손님");
        if (options.onSuccess) options.onSuccess(data);
        showOptionalInstallBanner(code);
        pullAndMergeSync(true);
      } else {
        if (res.status === 403 && savedCode && code === savedCode) {
          localStorage.removeItem(LS_INVITE_CODE);
        }
        const msg =
          data.error ||
          "본 초대는 허용된 기기 수 또는 등록 기간이 마감되었습니다. 개인 서버의 안정적인 운영을 위해 초대받은 분께만 열려 있는 점 양해 부탁드립니다.";
        if (options.onError) {
          options.onError(msg);
        } else {
          showGateScreen("개인 서버 이용 한도 안내", msg);
        }
      }
    } catch {
      const netMsg = "인터넷 연결 후 다시 시도해 주세요.";
      if (options.onError) {
        options.onError(netMsg);
      } else if (!savedCode) {
        showGateScreen("연결 확인 필요", netMsg);
      }
    }
  }

  async function checkInviteAccess() {
    const savedAdminPw = getSavedAdminPass();
    if (savedAdminPw) {
      const appAlreadyAdmin = typeof isAdmin !== "undefined" && isAdmin;
      saveAdminPass(savedAdminPw, true);
      revealGiftButton();
      pullAndMergeSync(true);
      if (!appAlreadyAdmin) checkAdminPassStatus(savedAdminPw).then((st) => {
        if (st === "invalid") {
          clearAdminPass(true);
          hideGiftButton();
          const savedCode = extractInviteCode(localStorage.getItem(LS_INVITE_CODE) || "");
          if (!savedCode) {
            showGateScreen(
              "관리자 재인증 필요",
              "관리자 비밀번호가 변경되었습니다. 다시 입력해 주세요."
            );
          }
        }
      });
      return;
    }

    const ua = navigator.userAgent || "";
    const isKakao = /KAKAOTALK/i.test(ua);

    const params = new URLSearchParams(location.search);
    const urlCode = extractInviteCode(params.get("gift") || "");
    const savedCode = extractInviteCode(localStorage.getItem(LS_INVITE_CODE) || "");
    const code = urlCode || savedCode;

    if (isKakao) {
      handleKakaoAutoEscape(() => {
        if (code) {
          claimAndEnter(code, savedCode);
        } else {
          showGateScreen(
            "다바르 · 로고스 입장",
            "초대받으신 분께만 열린 무료 원어·주해 성경 웹 앱입니다. 카카오톡으로 함께 받으신 입장 번호를 한 번만 입력해 주세요."
          );
        }
      });
      return;
    }

    if (!code) {
      showGateScreen(
        "다바르 · 로고스 입장",
        "초대받으신 분께만 열린 무료 원어·주해 성경 웹 앱입니다. 카카오톡으로 함께 받으신 입장 번호를 한 번만 입력해 주세요."
      );
      return;
    }

    if (savedCode && !urlCode) {
      const savedName = localStorage.getItem(LS_INVITE_NAME);
      if (savedName) showWelcomeBadge(savedName);
    }

    claimAndEnter(code, savedCode);
  }

  // ===========================================================================
  // 2. 관리자용 선물 링크 발급 · 차단 · 삭제 모달
  // ===========================================================================
  function mountAdminInviteManager() {
    const actions = document.querySelector(".top-actions");
    const adminBadge = document.getElementById("btnAdminBadge");
    if (!actions || !adminBadge) return;

    const btn = document.createElement("button");
    btn.className = "btn-admin-badge admin-only";
    btn.id = "btnOpenInviteMgr";
    btn.textContent = "선물";
    btn.title = "초대 링크 발급 및 관리";
    btn.style.background = "rgba(45, 212, 191, 0.2)";
    btn.style.color = "#2dd4bf";
    btn.style.borderColor = "rgba(45, 212, 191, 0.45)";
    adminBadge.insertAdjacentElement("afterend", btn);

    const syncGiftBtn = () => {
      const st = window.getComputedStyle(adminBadge);
      const appAdminOn = st.display !== "none" && st.visibility !== "hidden";
      const invAdminOn = Boolean(getSavedAdminPass());
      btn.classList.toggle("inv-force-show", appAdminOn || invAdminOn);
    };

    syncGiftBtn();
    const obs = new MutationObserver(syncGiftBtn);
    obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    obs.observe(adminBadge, { attributes: true, attributeFilter: ["class", "style"] });
    setTimeout(syncGiftBtn, 400);

    const modal = document.createElement("div");
    modal.className = "inv-modal-backdrop";
    modal.id = "invMgrModal";
    modal.innerHTML = `
      <div class="inv-modal">
        <div class="inv-m-head">
          <h3 class="inv-m-title">선물 · 초대 링크 관리</h3>
          <button class="inv-m-close" id="btnCloseInvMgr">×</button>
        </div>

        <div class="inv-presets">
          <button class="inv-preset-btn" id="btnPreset1to1">1:1 개인 (2대·무제한)</button>
          <button class="inv-preset-btn" id="btnPresetGroup">단톡방 (15대·24시간)</button>
        </div>

        <div class="inv-row">
          <div class="inv-field">
            <label class="inv-label" for="invName">받는 분 / 모임 이름</label>
            <input id="invName" class="inv-input" placeholder="예: 9교구 부부다락방" />
          </div>
          <div class="inv-field" style="max-width:140px;">
            <label class="inv-label" for="invCustomCode">입장 번호 (선택)</label>
            <input id="invCustomCode" class="inv-input" placeholder="예: 0909" />
          </div>
        </div>
        <div class="inv-row">
          <div class="inv-field">
            <label class="inv-label" for="invMaxDev">허용 기기 수</label>
            <input id="invMaxDev" class="inv-input" type="number" min="1" max="200" value="2" />
          </div>
          <div class="inv-field">
            <label class="inv-label" for="invHours">유효시간 (0=무제한)</label>
            <input id="invHours" class="inv-input" type="number" min="0" max="720" value="0" />
          </div>
        </div>
        <button class="inv-btn-create" id="btnInvCreate">링크 생성 & 카톡 안내문 복사</button>

        <div class="inv-result-box" id="invResultBox"></div>
        <div class="inv-list" id="invList"></div>

        <div class="inv-m-foot">
          <button class="inv-btn-logout" id="btnInvAdminLogout">이 기기 관리자 해제</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const getAdminPw = async () => {
      let pw = getSavedAdminPass();
      if (!pw) {
        pw = prompt("관리자 비밀번호를 한 번만 입력해 주세요:");
        if (pw && (await verifyAdminPass(pw))) {
          saveAdminPass(pw, true);
          syncGiftBtn();
        } else {
          alert("관리자 인증에 실패했습니다.");
          return null;
        }
      }
      return pw;
    };

    const buildShareText = (inv) => {
      const url = `${location.origin}${location.pathname}?gift=${encodeURIComponent(inv.code)}`;
      const rawName = String(inv.name || "초대 손님").trim() || "초대 손님";
      const addressee = /님$/.test(rawName) ? rawName : `${rawName}님`;
      const body = [
        "📖 성경 본문은 저작권 규정에 따라 저작권이 만료된 개역한글(KRV)을 사용하며, 구약 히브리어(WLC)·신약 헬라어(TR) 원문과 정통 개혁주의 관점의 AI 학습 풀이를 함께 제공합니다.",
        "",
        "✍️ 함께 만들어 가는 성경 앱",
        "• 아직 부족한 점이 있어 오타나 어색한 부분이 보일 수 있습니다.",
        "• 함께 만들어 간다는 마음으로 앱 상단 [제보] 버튼을 눌러 알려주시면 검토 후 반영해 드리겠습니다.",
        "",
        "🔒 안심 안내",
        "• 설치(.apk)·결제·가입 없는 무료 웹(깃허브 공식 호스팅)입니다.",
        "• 음성 끊김 방지로 Safari/Chrome이 열리며, 백업 창은 건너뛰셔도 됩니다."
      ].join("\n");

      if (inv.expiresAt) {
        return `${rawName} 분들을 위해 직접 만든 「다바르 · 로고스」 원어·주해 오디오 성경 웹 앱을 나눕니다.\n\n${body}\n\n※ 모임 인원 기준 최대 ${inv.maxDevices}대·기간 내 1회 등록 (외부 방 전달 사양 🙏)\n\n▶ 바로 열기: ${url}\n▶ 입장 번호: ${inv.code}`;
      }
      return `${addressee}의 묵상과 통독에 도움이 되길 바라며, 직접 만든 「다바르 · 로고스」 원어·주해 오디오 성경 웹 앱을 선물합니다.\n\n${body}\n\n※ 개인 서버 한도: 최대 ${inv.maxDevices}대 (외부 공유 삼가 🙏)\n\n▶ 바로 열기: ${url}\n▶ 입장 번호: ${inv.code}`;
    };

    const loadList = async (pw) => {
      const listEl = document.getElementById("invList");
      listEl.innerHTML = `<div style="font-size:0.8rem;color:#94a3b8;">목록을 불러오는 중...</div>`;
      const res = await fetch(`${INVITE_WORKER_URL}/invite-list`, {
        headers: { "X-Admin-Key": pw },
      });
      if (res.status === 401 || res.status === 403) {
        clearAdminPass(true);
        syncGiftBtn();
        listEl.innerHTML = `<div style="font-size:0.8rem;color:#fca5a5;">관리자 인증이 만료되었습니다. 창을 닫고 다시 눌러 주세요.</div>`;
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!data.ok) {
        listEl.innerHTML = `<div style="font-size:0.8rem;color:#fca5a5;">목록 조회 실패: ${escapeHtml(data.error || "권한 오류")}</div>`;
        return;
      }
      listEl.innerHTML =
        (data.items || [])
          .map((it) => {
            const cnt = (it.devices || []).length;
            const st = it.revoked ? "차단됨" : `${cnt}/${it.maxDevices}대`;
            const safeCode = escapeHtml(it.code);
            return `
            <div class="inv-item ${it.revoked ? "revoked" : ""}">
              <div>
                <strong>${escapeHtml(it.name)}</strong> <span style="color:#94a3b8;">(${st})</span><br/>
                <span style="font-size:0.74rem;color:#2dd4bf;">입장 번호: ${safeCode}</span>
              </div>
              <div style="display:flex;gap:5px;">
                <button class="inv-btn-mini inv-btn-copy" data-copy="${safeCode}">복사</button>
                ${it.revoked ? "" : `<button class="inv-btn-mini inv-btn-revoke" data-revoke="${safeCode}">차단</button>`}
                <button class="inv-btn-mini inv-btn-del" data-delete="${safeCode}">삭제</button>
              </div>
            </div>
          `;
          })
          .join("") || `<div style="font-size:0.8rem;color:#64748b;">아직 발급한 초대 링크가 없습니다.</div>`;

      listEl.querySelectorAll("[data-copy]").forEach((b) => {
        b.addEventListener("click", () => {
          const item = data.items.find((x) => x.code === b.dataset.copy);
          if (!item) return;
          copyTextFallback(buildShareText(item)).then(() =>
            alert("카톡 안내문과 링크가 복사되었습니다!")
          );
        });
      });

      listEl.querySelectorAll("[data-revoke]").forEach((b) => {
        b.addEventListener("click", async () => {
          if (!confirm("이 초대 링크를 즉시 차단할까요? (목록에는 남아 있습니다)")) return;
          await fetch(`${INVITE_WORKER_URL}/invite-revoke`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Admin-Key": pw },
            body: JSON.stringify({ code: b.dataset.revoke }),
          });
          loadList(pw);
        });
      });

      listEl.querySelectorAll("[data-delete]").forEach((b) => {
        b.addEventListener("click", async () => {
          if (
            !confirm(
              "이 초대 내역을 목록에서 완전히 삭제할까요?\n(삭제하면 해당 번호로 등록된 기기도 접속할 수 없습니다.)"
            )
          ) {
            return;
          }
          const delRes = await fetch(`${INVITE_WORKER_URL}/invite-delete`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Admin-Key": pw },
            body: JSON.stringify({ code: b.dataset.delete }),
          });
          const delData = await delRes.json().catch(() => ({}));
          if (!delRes.ok || !delData.ok) {
            alert("삭제 실패: " + (delData.error || "오류"));
            return;
          }
          loadList(pw);
        });
      });
    };

    btn.addEventListener("click", async () => {
      const pw = await getAdminPw();
      if (!pw) return;
      modal.classList.add("open");
      loadList(pw);
    });
    document.getElementById("btnCloseInvMgr").addEventListener("click", () => modal.classList.remove("open"));
    document.getElementById("btnInvAdminLogout").addEventListener("click", () => {
      if (!confirm("이 기기에서 저장된 관리자 인증을 해제할까요?")) return;
      clearAdminPass(true);
      modal.classList.remove("open");
      syncGiftBtn();
      renderSyncStatusBar();
      alert("관리자 인증이 해제되었습니다.");
    });
    document.getElementById("btnPreset1to1").addEventListener("click", () => {
      document.getElementById("invMaxDev").value = 2;
      document.getElementById("invHours").value = 0;
    });
    document.getElementById("btnPresetGroup").addEventListener("click", () => {
      document.getElementById("invMaxDev").value = 15;
      document.getElementById("invHours").value = 24;
    });

    document.getElementById("btnInvCreate").addEventListener("click", async () => {
      const pw = await getAdminPw();
      if (!pw) return;
      const name = document.getElementById("invName").value.trim() || "초대 손님";
      const code = document.getElementById("invCustomCode").value.trim();
      const maxDevices = Number(document.getElementById("invMaxDev").value) || 2;
      const hours = Number(document.getElementById("invHours").value) || 0;

      const res = await fetch(`${INVITE_WORKER_URL}/invite-create`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Key": pw },
        body: JSON.stringify({ name, code, maxDevices, hours }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.ok && data.invite) {
        const text = buildShareText(data.invite);
        copyTextFallback(text);
        const box = document.getElementById("invResultBox");
        box.style.display = "block";
        box.innerHTML = `<strong>생성 및 복사 완료!</strong><br/>입장 번호: <strong>${escapeHtml(data.invite.code)}</strong><br/>카카오톡에 바로 붙여넣기 하세요.`;
        document.getElementById("invName").value = "";
        document.getElementById("invCustomCode").value = "";
        loadList(pw);
      } else {
        alert("링크 생성 실패: " + (data.error || "오류"));
      }
    });
  }

  // ===========================================================================
  // 3. 앱 화면 핀치 줌 · 더블탭 확대 방지 (성경 지도 #bibleMapCanvas는 허용)
  // ===========================================================================
  (function lockAppZoomExceptMap() {
    const zoomStyle = document.createElement("style");
    zoomStyle.textContent = `
      html, body {
        touch-action: pan-x pan-y;
        -webkit-text-size-adjust: 100%;
      }
      #bibleMapCanvas.leaflet-container {
        touch-action: none;
      }
    `;
    document.head.appendChild(zoomStyle);

    const isInsideMap = (target) => {
      const el = target && target.nodeType === 1 ? target : target && target.parentElement;
      return Boolean(el && typeof el.closest === "function" && el.closest("#bibleMapCanvas"));
    };

    ["gesturestart", "gesturechange", "gestureend"].forEach((evt) => {
      document.addEventListener(
        evt,
        (e) => {
          if (!isInsideMap(e.target)) e.preventDefault();
        },
        { passive: false }
      );
    });

    document.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches && e.touches.length > 1 && !isInsideMap(e.target)) {
          e.preventDefault();
        }
      },
      { passive: false }
    );
  })();
// 모니터 집계용 사용자 이름(관리자 / 초청장 이름) 자동 전달
  function getDavarUserName() {
    if (getSavedAdminPass() || (typeof isAdmin !== "undefined" && isAdmin)) return "관리자";
    return String(localStorage.getItem(LS_INVITE_NAME) || "").trim();
  }
  window.getDavarUserName = getDavarUserName;

  if (window.fetch) {
    const _origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      try {
        const urlStr = typeof input === "string" ? input : (input && input.url) || "";
        if (urlStr.startsWith(INVITE_WORKER_URL) && !urlStr.includes("un=")) {
          const uname = getDavarUserName();
          if (uname) {
            const sep = urlStr.includes("?") ? "&" : "?";
            const nextUrl = `${urlStr}${sep}un=${encodeURIComponent(uname)}`;
            input = typeof input === "string" ? nextUrl : new Request(nextUrl, input);
          }
        }
      } catch {}
      return _origFetch(input, init);
    };
  }
  // 앱 저장 함수 후킹은 즉시 실행
  installAppHooks();

  function init() {
    mountAdminInviteManager();
    bindSyncTriggers();
    renderSyncStatusBar();
    checkInviteAccess();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();