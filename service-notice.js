// =============================================================================
// service-notice.js (v1) — 다바르·로고스 서비스 일시 제한 자동 감지 및 안내 배너
//
// [특징]
// 1) 평상시 추가 서버 요청 0건 (Cloudflare Workers 무료 한도를 전혀 소진하지 않음)
// 2) 앱이 프록시(davar-bible-proxy)를 호출할 때 실패(Error 1027/429/CORS 차단) 또는
//    월간 무료 TTS 안전 차단(503 TTS_FREE_QUOTA_GUARD)을 자동 감지해 상단 배너 + 안내창 표시
// 3) 매일 오전 9시(KST, UTC 자정) 자동 복구 카운트다운 표시 + 복구 감지 시 배너 자동 해제
// 4) 수동 긴급 공지(MANUAL_NOTICE) 지원: 종료 시각(until)을 지정해 두면 자동 종료됨
// =============================================================================

(function () {
  const PROXY_HOST = "davar-bible-proxy.samd0419.workers.dev";
  const NOTICE_BAR_ID = "davarServiceNoticeBar";
  const NOTICE_MODAL_ID = "davarServiceNoticeModal";

  // ---------------------------------------------------------------------------
  // [선택] 수동 긴급 공지 설정
  // - 자동 감지만 써도 음성/해설 연결 실패 시 바로 안내가 뜹니다.
  // - 앱을 열자마자(재생 누르기 전에도) 공지를 띄우고 싶을 때만 active를 true로 바꾸세요.
  // - until 시각이 지나면 자동으로 숨겨지므로 깜빡하고 안 꺼도 안전합니다.
  // ---------------------------------------------------------------------------
  const MANUAL_NOTICE = {
    active: true,
    until: "2026-12-24T09:05:00+09:00",
    type: "daily_limit", // "daily_limit" | "monthly_tts" | "maintenance"
    title: "음성 · 해설 서버가 잠시 쉬어가고 있습니다",
    message:
      "오늘 하루 서버 이용량이 많아 음성·해설 연결이 잠시 제한되었습니다. " +
      "오전 9시(한국시간)에 자동으로 정상 복구되며, 성경 본문 읽기는 계속 이용하실 수 있습니다."
  };

  let consecutiveProxyFails = 0;
  let lastFailAt = 0;
  let activeType = null; // "daily_limit" | "monthly_tts" | "maintenance" | null
  let modalShownForType = {};
  let countdownTimer = null;

  function getNextKst9AmInfo() {
    const now = new Date();
    // UTC 00:00 === KST 09:00
    const nextUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0)
    );
    const diffMs = Math.max(0, nextUtc - now);
    const h = Math.floor(diffMs / 3600000);
    const m = Math.floor((diffMs % 3600000) / 60000);

    // KST 기준 오늘인지 내일인지 계산
    const kstNow = new Date(now.getTime() + 9 * 3600000);
    const kstHour = kstNow.getUTCHours();
    const dayLabel = kstHour < 9 ? "오늘 오전 9시" : "내일 오전 9시";
    const remainLabel = h > 0 ? `약 ${h}시간 ${m}분 후` : `약 ${Math.max(1, m)}분 후`;
    return { dayLabel, remainLabel };
  }

  function getNoticeCopy(type, custom) {
    if (type === "monthly_tts") {
      return {
        badge: "음성 안내",
        tone: "info",
        barText:
          "일부 미준비 구절의 새 음성 생성만 잠시 쉬어가고 있습니다. 이미 준비된 음성과 본문·원어·주해 읽기는 정상 이용 가능합니다.",
        title: "일부 새 구절 음성이 잠시 쉬어가고 있습니다",
        body:
          "이번 달 무료 음성 생성 한도를 보호하기 위해 아직 음성이 만들어지지 않은 일부 구절만 잠시 쉬어가고 있습니다.\n\n" +
          "• 이미 준비된 성경 통독·원어 음성은 정상 재생됩니다.\n" +
          "• 성경 본문, 핵심 원어, 정통 주해 읽기는 모두 정상 이용하실 수 있습니다.",
        recoverText: "매월 1일 오후 5시(한국시간) 이후 새 음성 생성이 자동으로 재개됩니다."
      };
    }

    if (type === "maintenance" && custom) {
      return {
        badge: "공지",
        tone: "warn",
        barText: custom.message || "현재 서비스 점검 중입니다. 잠시 후 다시 이용해 주세요.",
        title: custom.title || "서비스 점검 안내",
        body: custom.message || "더 안정적인 말씀 묵상을 위해 잠시 점검 중입니다.",
        recoverText: custom.until
          ? `예정 복구 시각: ${new Date(custom.until).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}`
          : "점검이 끝나는 대로 자동으로 정상 복구됩니다."
      };
    }

    // 기본: daily_limit (Cloudflare Workers 일일 한도 초과 / Error 1027)
    const { dayLabel, remainLabel } = getNextKst9AmInfo();
    return {
      badge: "일시 제한",
      tone: "warn",
      barText: `오늘 하루 이용량이 많아 음성·해설 연결이 잠시 제한되었습니다. ${dayLabel}(${remainLabel}) 자동 복구됩니다.`,
      title: (custom && custom.title) || "음성 · 해설 서버가 잠시 쉬어가고 있습니다",
      body:
        ((custom && custom.message) ||
          "오늘 하루 많은 분들이 이용해 주셔서 일일 음성·해설 연결 한도에 도달했습니다.\n\n" +
          "• 매일 오전 9시(한국시간)에 자동으로 정상 복구됩니다.\n" +
          "• 복구 전까지도 성경 본문 읽기, 형광펜, 통독 기록은 정상 이용하실 수 있습니다."),
      recoverText: `자동 복구 예정: ${dayLabel} (${remainLabel})`
    };
  }

  function injectStyles() {
    if (document.getElementById("davarServiceNoticeStyle")) return;
    const st = document.createElement("style");
    st.id = "davarServiceNoticeStyle";
    st.textContent = `
      #${NOTICE_BAR_ID} {
        display: none;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 12px;
        background: linear-gradient(90deg, rgba(180, 83, 9, 0.94), rgba(146, 64, 14, 0.94));
        border-bottom: 1px solid rgba(251, 191, 36, 0.45);
        color: #fef3c7;
        font-size: 12.5px;
        line-height: 1.4;
        z-index: 60;
      }
      #${NOTICE_BAR_ID}.tone-info {
        background: linear-gradient(90deg, rgba(12, 74, 110, 0.95), rgba(15, 23, 42, 0.95));
        border-bottom-color: rgba(56, 189, 248, 0.45);
        color: #e0f2fe;
      }
      #${NOTICE_BAR_ID} .sn-left {
        display: flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
        flex: 1;
      }
      #${NOTICE_BAR_ID} .sn-badge {
        background: rgba(0, 0, 0, 0.28);
        border: 1px solid rgba(255, 255, 255, 0.28);
        border-radius: 999px;
        padding: 2px 7px;
        font-size: 11px;
        font-weight: 800;
        white-space: nowrap;
        flex-shrink: 0;
      }
      #${NOTICE_BAR_ID} .sn-msg {
        word-break: keep-all;
      }
      #${NOTICE_BAR_ID} .sn-btns {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-shrink: 0;
      }
      #${NOTICE_BAR_ID} .sn-btn {
        background: rgba(255, 255, 255, 0.16);
        color: #fff;
        border: 1px solid rgba(255, 255, 255, 0.28);
        border-radius: 6px;
        padding: 4px 8px;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
      }
      #${NOTICE_MODAL_ID} {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 100000;
        background: rgba(5, 10, 18, 0.78);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
        align-items: center;
        justify-content: center;
        padding: 18px;
        box-sizing: border-box;
      }
      #${NOTICE_MODAL_ID} .snm-card {
        width: 100%;
        max-width: 390px;
        background: #111b2e;
        border: 1px solid #2c3f61;
        border-radius: 16px;
        padding: 20px 18px 16px;
        color: #e2e8f0;
        box-shadow: 0 20px 44px rgba(0, 0, 0, 0.55);
      }
      #${NOTICE_MODAL_ID} .snm-tag {
        display: inline-block;
        padding: 3px 9px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 800;
        background: rgba(251, 191, 36, 0.18);
        color: #fbbf24;
        margin-bottom: 10px;
      }
      #${NOTICE_MODAL_ID}.tone-info .snm-tag {
        background: rgba(56, 189, 248, 0.18);
        color: #38bdf8;
      }
      #${NOTICE_MODAL_ID} .snm-title {
        margin: 0 0 10px;
        font-size: 17px;
        font-weight: 800;
        line-height: 1.35;
        color: #f8fafc;
      }
      #${NOTICE_MODAL_ID} .snm-body {
        margin: 0 0 12px;
        font-size: 13.5px;
        line-height: 1.6;
        color: #cbd5e1;
        white-space: pre-line;
        word-break: keep-all;
      }
      #${NOTICE_MODAL_ID} .snm-time {
        background: #0b1220;
        border: 1px solid #24334d;
        border-radius: 10px;
        padding: 10px 12px;
        font-size: 13px;
        font-weight: 700;
        color: #fde68a;
        margin-bottom: 14px;
      }
      #${NOTICE_MODAL_ID}.tone-info .snm-time {
        color: #7dd3fc;
      }
      #${NOTICE_MODAL_ID} .snm-actions {
        display: flex;
        gap: 8px;
      }
      #${NOTICE_MODAL_ID} .snm-btn {
        flex: 1;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid #334155;
        background: #1e293b;
        color: #e2e8f0;
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
      }
      #${NOTICE_MODAL_ID} .snm-btn-primary {
        background: #0d9488;
        border-color: #0d9488;
        color: #fff;
      }
    `;
    document.head.appendChild(st);
  }

  function ensureBar() {
    injectStyles();
    let bar = document.getElementById(NOTICE_BAR_ID);
    if (bar) return bar;
    bar = document.createElement("div");
    bar.id = NOTICE_BAR_ID;
    bar.setAttribute("role", "status");
    bar.innerHTML = `
      <div class="sn-left">
        <span class="sn-badge" id="snBarBadge">일시 제한</span>
        <span class="sn-msg" id="snBarMsg"></span>
      </div>
      <div class="sn-btns">
        <button type="button" class="sn-btn" id="snBarDetail">자세히</button>
        <button type="button" class="sn-btn" id="snBarHide" aria-label="배너 닫기">×</button>
      </div>
    `;
    const sticky = document.querySelector("header.sticky-top");
    if (sticky) {
      sticky.insertBefore(bar, sticky.firstChild);
    } else {
      document.body.insertBefore(bar, document.body.firstChild);
    }
    bar.querySelector("#snBarDetail").addEventListener("click", () => openModal(activeType || "daily_limit"));
    bar.querySelector("#snBarHide").addEventListener("click", () => {
      bar.style.display = "none";
    });
    return bar;
  }

  function ensureModal() {
    injectStyles();
    let modal = document.getElementById(NOTICE_MODAL_ID);
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = NOTICE_MODAL_ID;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = `
      <div class="snm-card">
        <span class="snm-tag" id="snmTag">서비스 안내</span>
        <h2 class="snm-title" id="snmTitle"></h2>
        <p class="snm-body" id="snmBody"></p>
        <div class="snm-time" id="snmTime"></div>
        <div class="snm-actions">
          <button type="button" class="snm-btn" id="snmRetry">다시 확인</button>
          <button type="button" class="snm-btn snm-btn-primary" id="snmClose">본문 계속 읽기</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector("#snmClose").addEventListener("click", () => {
      modal.style.display = "none";
    });
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.style.display = "none";
    });
    modal.querySelector("#snmRetry").addEventListener("click", () => {
      location.reload();
    });
    return modal;
  }

  function renderNotice(type, custom, showPopup) {
    activeType = type;
    const copy = getNoticeCopy(type, custom);

    const bar = ensureBar();
    bar.className = copy.tone === "info" ? "tone-info" : "";
    bar.querySelector("#snBarBadge").textContent = copy.badge;
    bar.querySelector("#snBarMsg").textContent = copy.barText;
    bar.style.display = "flex";

    // 하단 플레이어 문구도 상황에 맞게 부드럽게 동기화
    const pSub = document.getElementById("pSub");
    if (pSub && type === "daily_limit") {
      const { dayLabel } = getNextKst9AmInfo();
      if (pSub.textContent.includes("불안정") || pSub.textContent.includes("준비")) {
        pSub.textContent = `일일 한도 도달 · ${dayLabel} 자동 복구 예정`;
      }
    }

    if (showPopup && !modalShownForType[type]) {
      modalShownForType[type] = true;
      openModal(type, custom);
    }

    if (!countdownTimer) {
      countdownTimer = setInterval(() => {
        if (!activeType) return;
        const c = getNoticeCopy(activeType, activeType === MANUAL_NOTICE.type && MANUAL_NOTICE.active ? MANUAL_NOTICE : null);
        const barMsg = document.getElementById("snBarMsg");
        if (barMsg) barMsg.textContent = c.barText;
        const mTime = document.getElementById("snmTime");
        if (mTime) mTime.textContent = c.recoverText;
      }, 60000);
    }
  }

  function openModal(type, custom) {
    const copy = getNoticeCopy(type, custom);
    const modal = ensureModal();
    modal.className = copy.tone === "info" ? "tone-info" : "";
    modal.querySelector("#snmTag").textContent = copy.badge;
    modal.querySelector("#snmTitle").textContent = copy.title;
    modal.querySelector("#snmBody").textContent = copy.body;
    modal.querySelector("#snmTime").textContent = copy.recoverText;
    modal.style.display = "flex";
  }

  function clearNotice() {
    consecutiveProxyFails = 0;
    if (!activeType) return;
    // 수동 공지가 아직 유효한 동안은 자동 해제하지 않음
    if (isManualNoticeActive()) return;
    activeType = null;
    const bar = document.getElementById(NOTICE_BAR_ID);
    if (bar) bar.style.display = "none";
    const modal = document.getElementById(NOTICE_MODAL_ID);
    if (modal) modal.style.display = "none";
  }

  function isManualNoticeActive() {
    if (!MANUAL_NOTICE.active) return false;
    if (!MANUAL_NOTICE.until) return true;
    const endTs = Date.parse(MANUAL_NOTICE.until);
    return !Number.isNaN(endTs) && Date.now() < endTs;
  }

  function registerProxyFailure(reasonType) {
    if (navigator.onLine === false) return; // 기기 오프라인은 기존 #offlineBar가 담당
    const now = Date.now();
    if (reasonType === "monthly_tts") {
      renderNotice("monthly_tts", null, true);
      return;
    }
    if (reasonType === "daily_limit_confirmed") {
      consecutiveProxyFails = 2;
      renderNotice("daily_limit", null, true);
      return;
    }
    // 25초 내 프록시 연속 2회 실패 시 일일 한도/서버 제한으로 판단
    if (now - lastFailAt > 25000) consecutiveProxyFails = 0;
    lastFailAt = now;
    consecutiveProxyFails++;
    if (consecutiveProxyFails >= 2) {
      renderNotice("daily_limit", null, true);
    }
  }

  // 1) window.fetch 수동 감시 (추가 요청 0건)
  const origFetch = window.fetch ? window.fetch.bind(window) : null;
  if (origFetch) {
    window.fetch = async function (input, init) {
      const urlStr = typeof input === "string" ? input : (input && input.url) || "";
      const isProxy = urlStr.includes(PROXY_HOST);
      if (!isProxy) return origFetch(input, init);

      try {
        const resp = await origFetch(input, init);
        if (resp.ok) {
          clearNotice();
          return resp;
        }
        if (resp.status === 429 || resp.status === 1027) {
          registerProxyFailure("daily_limit_confirmed");
        } else if (resp.status === 503) {
          try {
            const clone = resp.clone();
            const txt = await clone.text();
            if (txt.includes("TTS_FREE_QUOTA_GUARD")) {
              registerProxyFailure("monthly_tts");
            } else {
              registerProxyFailure("proxy_fail");
            }
          } catch {
            registerProxyFailure("proxy_fail");
          }
        }
        return resp;
      } catch (err) {
        // Cloudflare Error 1027 HTML 응답은 CORS 헤더가 없어 브라우저에서 TypeError로 잡힘
        if (!err || err.name !== "AbortError") {
          registerProxyFailure("proxy_fail");
        }
        throw err;
      }
    };
  }

  // 2) HTMLAudioElement 재생 오류 수동 감시 (<audio src="https://davar-bible-proxy...">)
  document.addEventListener(
    "error",
    (ev) => {
      const el = ev && ev.target;
      if (!el || el.tagName !== "AUDIO") return;
      const src = el.currentSrc || el.src || "";
      if (src.includes(PROXY_HOST)) {
        registerProxyFailure("proxy_fail");
      }
    },
    true
  );

  // 3) Audio 재생 성공 시 자동 해제
  document.addEventListener(
    "playing",
    (ev) => {
      const el = ev && ev.target;
      if (!el || el.tagName !== "AUDIO") return;
      const src = el.currentSrc || el.src || "";
      if (src.includes(PROXY_HOST)) {
        clearNotice();
      }
    },
    true
  );

  function init() {
    if (isManualNoticeActive()) {
      renderNotice(MANUAL_NOTICE.type || "daily_limit", MANUAL_NOTICE, false);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // 콘솔 테스트 및 외부 호출용
  window.showDavarServiceNotice = (type = "daily_limit") => renderNotice(type, null, true);
  window.clearDavarServiceNotice = clearNotice;
})();
