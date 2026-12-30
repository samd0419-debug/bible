// =============================================================================
// monitor-modal.js (v4) — 앱 내 관리자 전용 실시간 TTS 캐싱 모니터 모달
//
// [주요 기능]
// 1) localStorage 영구 저장: 한 번 비밀번호 인증 시 앱 종료·재접속 후에도 자동 로그인 유지
// 2) 메인 앱 관리자 인증(#adminModal) 성공 시 비밀번호 자동 연동 (두 번 입력 불필요)
// 3) iOS Safari/PWA 뒷배경 스크롤 잠금 + 100dvh 고정 + 더블탭 줌인 방지
// 4) ?embed=1 전달로 모달 내부 중복 헤더/새로고침 버튼 자동 정리
// 5) 관리자 모드일 때 첫 메인 화면 로고(.cover-art) 탭으로 모니터 창 바로 열기
// =============================================================================

(function () {
  const MODAL_ID = "monitorModal";
  const FRAME_ID = "monitorFrame";
  const MONITOR_URL = "./monitor.html";
  const STORAGE_KEY = "davar_monitor_key";

  let savedScrollY = 0;
  let bodyLocked = false;
  let prevBodyCss = {};
  let pendingAdminPass = "";

  function saveStoredKey(key) {
    const val = typeof key === "string" ? key.trim() : "";
    if (!val) return;
    try { localStorage.setItem(STORAGE_KEY, val); } catch {}
    try { sessionStorage.setItem(STORAGE_KEY, val); } catch {}
  }

  function clearMonitorSession() {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    try { sessionStorage.removeItem(STORAGE_KEY); } catch {}
  }

  // 메인 앱의 관리자 인증(#adminModal)이 성공하면 모니터 비밀번호도 자동 저장
  function bindMainAdminSync() {
    const passInput = document.getElementById("adminPassInput");
    const confirmBtn = document.getElementById("btnAdminConfirm");
    const adminModal = document.getElementById("adminModal");
    if (!passInput || !confirmBtn || !adminModal) return;

    const captureAndWatch = () => {
      const candidate = (passInput.value || "").trim();
      if (!candidate) return;
      pendingAdminPass = candidate;

      // 최대 3.5초 동안 모달이 오류 없이 닫히는지 확인 후 저장
      let checks = 0;
      const timer = setInterval(() => {
        checks++;
        const errText = (document.getElementById("adminErrMsg")?.textContent || "").trim();
        const isOpen = adminModal.classList.contains("open");
        if (!isOpen && !errText && pendingAdminPass) {
          saveStoredKey(pendingAdminPass);
          pendingAdminPass = "";
          clearInterval(timer);
        } else if (errText || checks >= 20) {
          pendingAdminPass = "";
          clearInterval(timer);
        }
      }, 180);
    };

    confirmBtn.addEventListener("click", captureAndWatch);
    passInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") captureAndWatch();
    });
  }

  function lockBodyScroll() {
    if (bodyLocked) return;
    bodyLocked = true;
    savedScrollY = window.scrollY || window.pageYOffset || 0;
    const s = document.body.style;
    prevBodyCss = {
      position: s.position,
      top: s.top,
      left: s.left,
      right: s.right,
      width: s.width,
      overflow: s.overflow
    };
    s.position = "fixed";
    s.top = `-${savedScrollY}px`;
    s.left = "0";
    s.right = "0";
    s.width = "100%";
    s.overflow = "hidden";
  }

  function unlockBodyScroll() {
    if (!bodyLocked) return;
    bodyLocked = false;
    const s = document.body.style;
    s.position = prevBodyCss.position || "";
    s.top = prevBodyCss.top || "";
    s.left = prevBodyCss.left || "";
    s.right = prevBodyCss.right || "";
    s.width = prevBodyCss.width || "";
    s.overflow = prevBodyCss.overflow || "";
    window.scrollTo(0, savedScrollY);
  }

  function ensureModalStyle() {
    if (document.getElementById("monitorModalStyle")) return;
    const st = document.createElement("style");
    st.id = "monitorModalStyle";
    st.textContent = `
      #${MODAL_ID} {
        display: none;
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100vh;
        height: 100dvh;
        z-index: 99999;
        background: #0b1120;
        flex-direction: column;
        overflow: hidden;
        overscroll-behavior: contain;
        touch-action: manipulation;
        padding-bottom: env(safe-area-inset-bottom);
        box-sizing: border-box;
      }
      #${MODAL_ID} .mm-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: max(10px, env(safe-area-inset-top)) 12px 10px;
        background: #0f172a;
        border-bottom: 1px solid #24334d;
        color: #e2e8f0;
        flex-shrink: 0;
        touch-action: manipulation;
      }
      #${MODAL_ID} .mm-title {
        font-weight: 800;
        font-size: 14.5px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      #${MODAL_ID} .mm-actions {
        display: flex;
        gap: 6px;
        align-items: center;
        flex-shrink: 0;
      }
      #${MODAL_ID} .mm-btn {
        background: #1e293b;
        color: #38bdf8;
        border: 1px solid #334155;
        border-radius: 7px;
        padding: 6px 10px;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        text-decoration: none;
        white-space: nowrap;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }
      #${MODAL_ID} .mm-btn-sub {
        color: #94a3b8;
        background: transparent;
        border-color: transparent;
        padding: 6px 6px;
      }
      #${MODAL_ID} .mm-btn-close {
        background: #334155;
        color: #fff;
        border-color: #334155;
        padding: 6px 12px;
      }
      #${MODAL_ID} .mm-frame-wrap {
        flex: 1 1 auto;
        min-height: 0;
        width: 100%;
        position: relative;
        overflow: hidden;
        background: #0b1120;
        -webkit-overflow-scrolling: touch;
      }
      #${FRAME_ID} {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border: 0;
        display: block;
        background: #0b1120;
      }
    `;
    document.head.appendChild(st);
  }

  function ensureModal() {
    ensureModalStyle();
    let modal = document.getElementById(MODAL_ID);
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = MODAL_ID;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "실시간 TTS 캐싱 모니터");

    modal.innerHTML = `
      <div class="mm-head">
        <span class="mm-title">다바르·로고스 통합 모니터</span>
        <div class="mm-actions">
          <button type="button" id="btnMonitorReload" class="mm-btn">새로고침</button>
          <a href="${MONITOR_URL}" target="_blank" rel="noopener" class="mm-btn mm-btn-sub">새 창</a>
          <button type="button" id="btnMonitorClose" class="mm-btn mm-btn-close">닫기</button>
        </div>
      </div>
      <div class="mm-frame-wrap">
        <iframe id="${FRAME_ID}" title="실시간 TTS 캐싱 모니터" scrolling="yes"></iframe>
      </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector("#btnMonitorClose").addEventListener("click", closeMonitorModal);
    modal.querySelector("#btnMonitorReload").addEventListener("click", () => {
      const frame = document.getElementById(FRAME_ID);
      if (frame) frame.src = `${MONITOR_URL}?embed=1&t=${Date.now()}`;
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.style.display === "flex") {
        closeMonitorModal();
      }
    });

    return modal;
  }

  const REOPEN_KEY = "davar_monitor_reopen_ts";
  const REOPEN_TTL_MS = 15 * 60 * 1000; // 15분 이내 복귀 시 모니터 자동 복원

  function markMonitorOpen(on) {
    try {
      if (on) localStorage.setItem(REOPEN_KEY, String(Date.now()));
      else localStorage.removeItem(REOPEN_KEY);
    } catch {}
  }

  function openMonitorModal(adminKey) {
    if (typeof adminKey === "string" && adminKey.trim()) {
      saveStoredKey(adminKey);
    }

    const modal = ensureModal();
    const frame = document.getElementById(FRAME_ID);
    lockBodyScroll();

    if (frame) frame.src = `${MONITOR_URL}?embed=1`;
    modal.style.display = "flex";
    markMonitorOpen(true);
  }

  function closeMonitorModal() {
    const modal = document.getElementById(MODAL_ID);
    const frame = document.getElementById(FRAME_ID);
    if (frame) frame.src = "about:blank";
    if (modal) modal.style.display = "none";
    unlockBodyScroll();
    markMonitorOpen(false);
  }

  // 외부 링크(R2·크레딧 등)로 나갈 때 시간 갱신
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      const modal = document.getElementById(MODAL_ID);
      if (modal && modal.style.display === "flex") {
        markMonitorOpen(true);
      }
    }
  });

  // 관리자일 때만 첫 메인 화면 로고(.cover-art) 탭 → 모니터 창 열기
  function bindCoverLogoMonitor() {
    const logo = document.querySelector("#coverScreen .cover-art");
    if (!logo) return;

    if (!document.getElementById("coverLogoAdminStyle")) {
      const st = document.createElement("style");
      st.id = "coverLogoAdminStyle";
      st.textContent = `
        body.is-admin #coverScreen .cover-art { cursor: pointer; }
        body.is-admin #coverScreen .cover-art:active { transform: scale(0.96); transition: transform 0.12s ease; }
      `;
      document.head.appendChild(st);
    }

    logo.addEventListener("click", () => {
      if (!document.body.classList.contains("is-admin")) return;
      openMonitorModal();
    });
  }

  function initMonitorModal() {
    bindMainAdminSync();
    bindCoverLogoMonitor();
    try {
      const ts = Number(localStorage.getItem(REOPEN_KEY) || 0);
      const hasKey = Boolean(localStorage.getItem(STORAGE_KEY));
      if (ts && hasKey && Date.now() - ts < REOPEN_TTL_MS) {
        if (typeof closeCover === "function") closeCover();
        openMonitorModal();
      } else if (ts) {
        markMonitorOpen(false);
      }
    } catch {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMonitorModal);
  } else {
    initMonitorModal();
  }

  window.openMonitorModal = openMonitorModal;
  window.closeMonitorModal = closeMonitorModal;
  window.clearMonitorSession = clearMonitorSession;
})();