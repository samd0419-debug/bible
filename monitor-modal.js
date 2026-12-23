// =============================================================================
// monitor-modal.js — 앱 내 관리자 전용 실시간 TTS 캐싱 모니터 모달
//
// [사용 방법]
// 1. index.html의 </body> 직전에 추가:
//    <script src="./monitor-modal.js"></script>
// 2. 관리자 전용 메뉴 안에 버튼 추가:
//    <button type="button" onclick="openMonitorModal()">📊 실시간 TTS 캐싱 모니터</button>
//    (관리자 비밀번호 변수가 있다면 openMonitorModal(adminKey) 형태로 넘기면 자동 로그인됩니다.)
// =============================================================================

(function () {
  const MODAL_ID = "monitorModal";
  const FRAME_ID = "monitorFrame";
  const MONITOR_URL = "./monitor.html";
  const SESSION_KEY = "davar_monitor_key";

  let prevBodyOverflow = "";

  function ensureModal() {
    let modal = document.getElementById(MODAL_ID);
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = MODAL_ID;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "실시간 TTS 캐싱 모니터");
    modal.style.cssText = [
      "display:none",
      "position:fixed",
      "inset:0",
      "z-index:99999",
      "background:rgba(15,23,42,0.94)",
      "flex-direction:column",
      "padding-bottom:env(safe-area-inset-bottom)"
    ].join(";");

    modal.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:max(10px, env(safe-area-inset-top)) 14px 10px; background:#0f172a; border-bottom:1px solid #334155; color:#e2e8f0; flex-shrink:0;">
        <span style="font-weight:700; font-size:15px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">실시간 TTS 캐싱 모니터</span>
        <div style="display:flex; gap:8px; align-items:center; flex-shrink:0;">
          <button type="button" id="btnMonitorReload" style="background:#1e293b; color:#38bdf8; border:1px solid #334155; border-radius:6px; padding:6px 10px; font-size:13px; font-weight:600; cursor:pointer;">새로고침</button>
          <a href="${MONITOR_URL}" target="_blank" rel="noopener" style="color:#94a3b8; font-size:13px; text-decoration:none; padding:6px 6px;">새 창</a>
          <button type="button" id="btnMonitorClose" style="background:#334155; color:#fff; border:none; border-radius:6px; padding:6px 12px; font-size:13px; font-weight:700; cursor:pointer;">닫기</button>
        </div>
      </div>
      <iframe id="${FRAME_ID}" title="실시간 TTS 캐싱 모니터" style="flex:1; width:100%; border:none; background:#0f172a;"></iframe>
    `;

    document.body.appendChild(modal);

    modal.querySelector("#btnMonitorClose").addEventListener("click", closeMonitorModal);
    modal.querySelector("#btnMonitorReload").addEventListener("click", () => {
      const frame = document.getElementById(FRAME_ID);
      if (frame) frame.src = `${MONITOR_URL}?t=${Date.now()}`;
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.style.display === "flex") {
        closeMonitorModal();
      }
    });

    return modal;
  }

  function openMonitorModal(adminKey) {
    if (typeof adminKey === "string" && adminKey.trim()) {
      try {
        sessionStorage.setItem(SESSION_KEY, adminKey.trim());
      } catch {}
    }

    const modal = ensureModal();
    const frame = document.getElementById(FRAME_ID);
    prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    if (frame) frame.src = MONITOR_URL;
    modal.style.display = "flex";
  }

  function closeMonitorModal() {
    const modal = document.getElementById(MODAL_ID);
    const frame = document.getElementById(FRAME_ID);
    if (frame) frame.src = "about:blank";
    if (modal) modal.style.display = "none";
    document.body.style.overflow = prevBodyOverflow || "";
  }

  function clearMonitorSession() {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {}
  }

  window.openMonitorModal = openMonitorModal;
  window.closeMonitorModal = closeMonitorModal;
  window.clearMonitorSession = clearMonitorSession;
})();
