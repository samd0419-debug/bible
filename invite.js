// =============================================================================
// invite.js — 다바르 · 로고스 초간단 초대 (카톡 자동 탈출 · 쉬운 입장 번호 · 목록 삭제)
// =============================================================================
(function () {
  const INVITE_WORKER_URL = "https://davar-bible-proxy.samd0419.workers.dev";

  const LS_DEVICE_ID = "davar_device_id_v1";
  const LS_INVITE_CODE = "davar_invite_code_v1";
  const LS_INVITE_NAME = "davar_invite_name_v1";
  const LS_BANNER_DISMISSED = "davar_install_banner_hide_v1";
  const SS_ADMIN_PASS = "davar_invite_admin_pass";

  let deferredInstallPrompt = null;

  // 안드로이드 원클릭 설치 이벤트 선점
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const btn = document.getElementById("btnInvBannerAct");
    if (btn) btn.textContent = "앱 바로 설치";
  });

  function escapeHtml(str) {
    return String(str || "").replace(/[&<>"']/g, (ch) => {
      const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
      return map[ch];
    });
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
      display: inline-block; font-size: 11px; font-weight: 700; letter-spacing: 1px;
      color: #e2b07a; background: rgba(226, 176, 122, 0.12);
      padding: 4px 10px; border-radius: 999px; margin-bottom: 12px;
    }
    .inv-gate-title { font-size: 1.2rem; font-weight: 700; margin: 0 0 10px; color: #fff; }
    .inv-gate-desc { font-size: 0.88rem; line-height: 1.65; color: #9fb0c3; margin: 0 0 18px; }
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
      background: rgba(5, 8, 14, 0.8); backdrop-filter: blur(6px);
      display: none; align-items: center; justify-content: center; padding: 16px;
    }
    .inv-modal-backdrop.open { display: flex; }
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
    .inv-guide-box {
      text-align: left; background: #0b1018; border-radius: 12px;
      padding: 14px; margin: 12px 0; font-size: 0.85rem; line-height: 1.7; color: #cbd5e1;
    }
    .inv-guide-box strong { color: #f3cfa2; }
    #btnOpenInviteMgr.inv-force-show { display: inline-flex !important; }
  `;
  document.head.appendChild(style);

  async function verifyAdminPass(pw) {
    try {
      const res = await fetch(`${INVITE_WORKER_URL}/admin-verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Key": pw },
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  function revealGiftButton() {
    const b = document.getElementById("btnOpenInviteMgr");
    if (b) b.classList.add("inv-force-show");
  }

  // 1) 입장 번호 입력 화면 (차단/미등록 시)
  function showGateScreen(title, desc) {
    const old = document.getElementById("invGateBackdrop");
    if (old) old.remove();

    const div = document.createElement("div");
    div.id = "invGateBackdrop";
    div.className = "inv-gate-backdrop";
    div.innerHTML = `
      <div class="inv-gate-card">
        <span class="inv-gate-badge">개인 서버 이용 안내</span>
        <h2 class="inv-gate-title">${escapeHtml(title)}</h2>
        <p class="inv-gate-desc">${escapeHtml(desc)}</p>

        <input
          id="invGateCodeInput"
          class="inv-gate-input"
          type="text"
          placeholder="입장 번호 입력 (예: 0909)"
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
      const pw = prompt("관리자 비밀번호를 입력하세요:");
      if (!pw) return;
      const ok = await verifyAdminPass(pw);
      if (ok) {
        sessionStorage.setItem(SS_ADMIN_PASS, pw);
        revealGiftButton();
        div.remove();
      } else {
        alert("비밀번호가 일치하지 않습니다.");
      }
    });
  }

  function showWelcomeBadge(name) {
    const coverBadge = document.querySelector(".cover-badge");
    if (!coverBadge || document.getElementById("invWelcomePill")) return;
    const pill = document.createElement("div");
    pill.id = "invWelcomePill";
    pill.className = "inv-welcome-pill";
    pill.textContent = `${name}님을 위해 준비한 말씀 선물`;
    coverBadge.parentNode.insertBefore(pill, coverBadge);
  }

  // 2) 비강제 상단 미니 설치 배너 (안드로이드 원클릭 / 아이폰 선택 안내)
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
        <strong>홈 화면에 앱으로 추가</strong>하면<br/>다음부터 바로 실행할 수 있어요
      </div>
      <div class="inv-ib-actions">
        <button class="inv-ib-btn" id="btnInvBannerAct">${deferredInstallPrompt ? "앱 바로 설치" : "추가 방법"}</button>
        <button class="inv-ib-close" id="btnInvBannerClose" aria-label="닫기">×</button>
      </div>
    `;
    document.body.appendChild(banner);

    document.getElementById("btnInvBannerClose").addEventListener("click", () => {
      localStorage.setItem(LS_BANNER_DISMISSED, "1");
      banner.remove();
    });

    document.getElementById("btnInvBannerAct").addEventListener("click", async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice.catch(() => null);
        deferredInstallPrompt = null;
        if (choice && choice.outcome === "accepted") {
          localStorage.setItem(LS_BANNER_DISMISSED, "1");
          banner.remove();
        }
        return;
      }

      const modal = document.createElement("div");
      modal.className = "inv-modal-backdrop open";
      const guideHtml = isIOS
        ? `
          <strong>[아이폰 홈 화면 추가]</strong><br/>
          1. Safari 하단 <strong>공유 버튼(□↑)</strong>을 누릅니다.<br/>
          2. 공유 창이 뜨면 <strong>화면을 위로 올려</strong> <strong>「홈 화면에 추가」 → 「추가」</strong>를 누르세요.<br/>
          3. 추가된 아이콘을 처음 열 때 입장 번호 <strong>${escapeHtml(code)}</strong>만 입력하면 끝!
        `
        : `
          <strong>[안드로이드 홈 화면 추가]</strong><br/>
          1. Chrome 우측 상단 <strong>점 3개(⋮)</strong>를 누릅니다.<br/>
          2. <strong>「홈 화면에 추가」</strong> 또는 <strong>「앱 설치」</strong>를 누르면 끝!
        `;
      modal.innerHTML = `
        <div class="inv-modal" style="text-align:center;">
          <h3 class="inv-m-title" style="margin-bottom:8px;">홈 화면에 앱처럼 꺼내 두기</h3>
          <div class="inv-guide-box">${guideHtml}</div>
          <button class="inv-btn-create" id="btnCloseOptGuide">확인</button>
        </div>
      `;
      document.body.appendChild(modal);
      document.getElementById("btnCloseOptGuide").addEventListener("click", () => modal.remove());
    });
  }

  // 3) 카카오톡 자동 탈출 (Safari / Chrome으로 즉시 넘김)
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
          <span class="inv-gate-badge">브라우저 자동 연결</span>
          <h2 class="inv-gate-title">${browserName}로 열어 주세요</h2>
          <p class="inv-gate-desc">
            아래 버튼을 누르면 ${browserName}로 바로 열리며,<br/>다음부터 편하게 묵상하실 수 있습니다.
          </p>
          <button class="inv-btn-create" id="btnInvOpenExt">${browserName}로 바로 열기</button>
          <button class="inv-gate-admin-btn" id="btnInvStayKakao" style="display:block;width:100%;">
            이동이 안 되면 여기서 바로 열기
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
      } else {
        const msg =
          data.error ||
          "본 초대는 허용된 기기 수 또는 등록 기간이 마감되었습니다. 개인 서버의 안정적인 운영을 위해 초대받은 분께만 열려 있는 점 양해 부탁드립니다.";
        if (options.onError) {
          options.onError(msg);
        } else {
          showGateScreen("개인 서버 이용 한도 초과", msg);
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
    if (sessionStorage.getItem(SS_ADMIN_PASS)) {
      revealGiftButton();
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
            "입장 번호를 입력해 주세요",
            "다바르·로고스는 개인 서버 한도로 운영되어 초대받은 분께만 열려 있습니다. 안내받으신 입장 번호를 입력해 주세요."
          );
        }
      });
      return;
    }

    if (!code) {
      showGateScreen(
        "입장 번호를 입력해 주세요",
        "다바르·로고스는 개인 서버 한도로 운영되어 초대받은 분께만 열려 있습니다. 안내받으신 입장 번호를 입력해 주세요."
      );
      return;
    }

    claimAndEnter(code, savedCode);
  }

  // 4) 관리자용 선물 링크 발급 · 차단 · 삭제 모달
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

    if (sessionStorage.getItem(SS_ADMIN_PASS)) {
      btn.classList.add("inv-force-show");
    }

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
      </div>
    `;
    document.body.appendChild(modal);

    const getAdminPw = async () => {
      let pw = sessionStorage.getItem(SS_ADMIN_PASS);
      if (!pw) {
        pw = prompt("관리자 비밀번호를 한 번만 입력해 주세요:");
        if (pw && (await verifyAdminPass(pw))) {
          sessionStorage.setItem(SS_ADMIN_PASS, pw);
        } else {
          alert("관리자 인증에 실패했습니다.");
          return null;
        }
      }
      return pw;
    };

    const buildShareText = (inv) => {
      const url = `${location.origin}${location.pathname}?gift=${encodeURIComponent(inv.code)}`;
      if (inv.expiresAt) {
        return `${inv.name} 분들을 위해 직접 만든 「다바르 · 로고스」 원어·주해 오디오 성경 앱을 공유합니다.\n\n※ 개인 서버 트래픽 한도로 인해 우리 모임 인원 기준(최대 ${inv.maxDevices}대), 등록 기간 내 최초 1회 등록할 수 있게 열어두었습니다. 링크를 누르면 자동으로 브라우저가 열리며 바로 이용하실 수 있습니다. (서버 과부하 방지를 위해 외부 방 전달은 정중히 사양합니다 🙏)\n\n▶ 바로 열기: ${url}\n▶ 입장 번호: ${inv.code}`;
      }
      return `${inv.name}님을 위해 직접 만든 「다바르 · 로고스」 원어·주해 오디오 성경 앱을 선물합니다.\n\n※ 개인 서버와 AI 음성 한도로 운영되어 본인 기기(최대 ${inv.maxDevices}대)만 등록되도록 설정되어 있습니다. 링크를 누르면 바로 이용하실 수 있습니다. (외부 공유는 삼가 주세요 🙏)\n\n▶ 바로 열기: ${url}\n▶ 입장 번호: ${inv.code}`;
    };

    const loadList = async (pw) => {
      const listEl = document.getElementById("invList");
      listEl.innerHTML = `<div style="font-size:0.8rem;color:#94a3b8;">목록을 불러오는 중...</div>`;
      const res = await fetch(`${INVITE_WORKER_URL}/invite-list`, {
        headers: { "X-Admin-Key": pw },
      });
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
// 5) 앱 화면 핀치 줌 · 더블탭 확대 방지 (성경 지도 #bibleMapCanvas는 확대 허용)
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

    // iOS Safari 두 손가락 핀치 제스처 차단
    ["gesturestart", "gesturechange", "gestureend"].forEach((evt) => {
      document.addEventListener(
        evt,
        (e) => {
          if (!isInsideMap(e.target)) {
            e.preventDefault();
          }
        },
        { passive: false }
      );
    });

    // 멀티터치(두 손가락 이상) 확대 차단 — 한 손가락 스크롤 · 형광펜 스와이프는 유지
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

  function init() {
    mountAdminInviteManager();
    checkInviteAccess();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();