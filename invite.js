// =============================================================================
// invite.js — 다바르 · 로고스 초대 링크 관리 · 기기 제한 · 홈 화면 설치 안내
// =============================================================================
(function () {
  const INVITE_WORKER_URL = "https://davar-bible-proxy.samd0419.workers.dev";

  const LS_DEVICE_ID = "davar_device_id_v1";
  const LS_INVITE_CODE = "davar_invite_code_v1";
  const LS_INVITE_NAME = "davar_invite_name_v1";
  const LS_INSTALL_SHOWN = "davar_install_guide_shown_v1";
  const SS_ADMIN_PASS = "davar_invite_admin_pass";

  function getDeviceId() {
    let id = localStorage.getItem(LS_DEVICE_ID);
    if (!id) {
      id = "dev_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(LS_DEVICE_ID, id);
    }
    return id;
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
      width: 100%; max-width: 400px; max-height: 90vh; overflow-y: auto;
      background: #121923; border: 1px solid rgba(226, 176, 122, 0.28);
      border-radius: 18px; padding: 26px 22px; text-align: center;
      box-shadow: 0 20px 50px rgba(0,0,0,0.6);
    }
    .inv-gate-badge {
      display: inline-block; font-size: 11px; font-weight: 700; letter-spacing: 1px;
      color: #e2b07a; background: rgba(226, 176, 122, 0.12);
      padding: 4px 10px; border-radius: 999px; margin-bottom: 12px;
    }
    .inv-gate-title { font-size: 1.18rem; font-weight: 700; margin: 0 0 10px; color: #fff; }
    .inv-gate-desc { font-size: 0.88rem; line-height: 1.65; color: #9fb0c3; margin: 0 0 18px; }
    .inv-gate-admin-btn {
      background: none; border: none; color: #94a3b8; font-size: 0.82rem;
      cursor: pointer; text-decoration: underline; margin-top: 8px;
    }
    .inv-welcome-pill {
      display: inline-block; margin-bottom: 10px; padding: 5px 12px;
      border-radius: 999px; font-size: 0.78rem; font-weight: 600;
      color: #2dd4bf; background: rgba(45, 212, 191, 0.12);
      border: 1px solid rgba(45, 212, 191, 0.3);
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
    .inv-input {
      width: 100%; padding: 9px 11px; border-radius: 9px;
      background: #0a0e14; border: 1px solid rgba(255,255,255,0.14);
      color: #fff; font-size: 0.86rem; box-sizing: border-box;
    }
    .inv-btn-create {
      width: 100%; padding: 11px; border-radius: 10px; border: none;
      background: linear-gradient(135deg, #2dd4bf, #0d9488);
      color: #06201d; font-weight: 700; font-size: 0.9rem; cursor: pointer;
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
    .inv-item.revoked { opacity: 0.5; }
    .inv-btn-mini {
      padding: 5px 9px; border-radius: 7px; border: none; font-size: 0.74rem;
      font-weight: 600; cursor: pointer;
    }
    .inv-btn-copy { background: rgba(96,165,250,0.18); color: #93c5fd; }
    .inv-btn-revoke { background: rgba(248,113,113,0.18); color: #fca5a5; }
    .inv-guide-box {
      text-align: left; background: #0b1018; border-radius: 12px;
      padding: 14px; margin: 12px 0; font-size: 0.84rem; line-height: 1.65; color: #cbd5e1;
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

  function showGateScreen(title, desc) {
    if (document.getElementById("invGateBackdrop")) return;
    const div = document.createElement("div");
    div.id = "invGateBackdrop";
    div.className = "inv-gate-backdrop";
    div.innerHTML = `
      <div class="inv-gate-card">
        <span class="inv-gate-badge">개인 서버 이용 안내</span>
        <h2 class="inv-gate-title">${title}</h2>
        <p class="inv-gate-desc">${desc}</p>
        <button class="inv-gate-admin-btn" id="btnInvGateAdmin">관리자 입장</button>
      </div>
    `;
    document.body.appendChild(div);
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

  function showInstallGuidePopup(name) {
    if (localStorage.getItem(LS_INSTALL_SHOWN)) return;
    const ua = navigator.userAgent || "";
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const isAndroid = /Android/i.test(ua);

    let guideHtml = "";
    if (isIOS) {
      guideHtml = `
        <strong>[아이폰] 홈 화면에 앱처럼 추가하기</strong><br/>
        1. Safari 화면 하단(또는 메뉴)의 <strong>공유 버튼(□↑)</strong>을 누릅니다.<br/>
        2. 아래로 내려 <strong>「홈 화면에 추가」 → 「추가」</strong>를 누르면 끝!
      `;
    } else if (isAndroid) {
      guideHtml = `
        <strong>[안드로이드] 홈 화면에 앱처럼 추가하기</strong><br/>
        1. Chrome 우측 상단 <strong>점 3개(⋮)</strong>를 누릅니다.<br/>
        2. <strong>「홈 화면에 추가」</strong> 또는 <strong>「앱 설치」</strong>를 누르면 끝!
      `;
    } else {
      guideHtml = `
        <strong>[PC] 편하게 사용하기</strong><br/>
        주소창 오른쪽 끝 <strong>별표(☆)</strong>를 눌러 즐겨찾기하거나,<br/>
        브라우저 설치 아이콘을 눌러 바탕화면에 추가해 두세요.
      `;
    }

    const wrap = document.createElement("div");
    wrap.className = "inv-modal-backdrop open";
    wrap.innerHTML = `
      <div class="inv-modal" style="text-align:center;">
        <span class="inv-gate-badge">기기 등록 완료</span>
        <h2 class="inv-gate-title" style="margin-bottom:6px;">${name}님, 환영합니다!</h2>
        <p style="font-size:0.83rem;color:#94a3b8;margin:0 0 10px;">
          이 기기가 안전하게 등록되었습니다. 앞으로 편하게 묵상하실 수 있도록 홈 화면에 꺼내 두세요.
        </p>
        <div class="inv-guide-box">${guideHtml}</div>
        <button class="inv-btn-create" id="btnCloseInstallGuide">확인하고 말씀 시작하기</button>
      </div>
    `;
    document.body.appendChild(wrap);
    document.getElementById("btnCloseInstallGuide").addEventListener("click", () => {
      localStorage.setItem(LS_INSTALL_SHOWN, "1");
      wrap.remove();
    });
  }

  function showInAppBrowserGuide(onProceedHere) {
    if (document.getElementById("invGateBackdrop")) return;
    const ua = navigator.userAgent || "";
    const isIOS = /iPhone|iPad|iPod/i.test(ua);

    const stepHtml = isIOS
      ? `
        <strong>[아이폰 카카오톡에서 여는 방법]</strong><br/>
        1. 화면 <strong>우측 하단 공유 버튼(□↑)</strong>을 누르세요.<br/>
        2. 메뉴에서 <strong>「Safari로 열기」</strong>를 누르면 자동 등록됩니다.<br/>
        <span style="font-size:0.78rem;color:#94a3b8;">(메뉴가 안 보이면 아래 링크 복사 버튼으로 Safari에 붙여넣어 주세요.)</span>
      `
      : `
        <strong>[안드로이드 카카오톡에서 여는 방법]</strong><br/>
        1. 화면 <strong>우측 상단 점 3개(⋮)</strong>를 누르세요.<br/>
        2. <strong>「다른 브라우저로 열기」</strong>를 누르면 자동 등록됩니다.<br/>
        <span style="font-size:0.78rem;color:#94a3b8;">(메뉴가 안 보이면 아래 링크 복사 버튼으로 Chrome에 붙여넣어 주세요.)</span>
      `;

    const div = document.createElement("div");
    div.id = "invGateBackdrop";
    div.className = "inv-gate-backdrop";
    div.innerHTML = `
      <div class="inv-gate-card">
        <span class="inv-gate-badge">브라우저 이동 안내</span>
        <h2 class="inv-gate-title">${isIOS ? "Safari로 열어 주세요" : "Chrome으로 열어 주세요"}</h2>
        <p class="inv-gate-desc" style="margin-bottom:10px;">
          카톡 안에서 바로 열면 홈 화면 설치가 안 되고 기기 등록 수가 따로 차감됩니다.
        </p>
        <div class="inv-guide-box">${stepHtml}</div>
        <button class="inv-btn-create" id="btnInvCopyUrl">초대 링크 복사하기</button>
        <button class="inv-gate-admin-btn" id="btnInvProceedHere" style="display:block;width:100%;margin-top:12px;">
          그냥 카톡 안에서 바로 열기 (기기 1대 추가 차감)
        </button>
      </div>
    `;
    document.body.appendChild(div);

    document.getElementById("btnInvCopyUrl").addEventListener("click", () => {
      copyTextFallback(location.href).then(() => {
        alert(
          isIOS
            ? "링크가 복사되었습니다. Safari 주소창에 붙여넣어 주세요!"
            : "링크가 복사되었습니다. Chrome 주소창에 붙여넣어 주세요!"
        );
      });
    });
    document.getElementById("btnInvProceedHere").addEventListener("click", () => {
      div.remove();
      onProceedHere();
    });
  }

  async function claimAndEnter(code, savedCode) {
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
        if (!data.alreadyRegistered) {
          showInstallGuidePopup(data.name || "초대 손님");
        }
      } else {
        showGateScreen(
          "개인 서버 이용 한도 초과",
          data.error ||
            "본 초대 링크는 허용된 기기 등록 수 또는 등록 기간이 마감되었습니다. 개인 서버의 안정적인 운영을 위해 초대받은 분께만 제한적으로 열려 있는 점 양해 부탁드립니다."
        );
      }
    } catch {
      if (!savedCode) {
        showGateScreen("연결 확인 필요", "인터넷 연결 후 초대 링크로 다시 접속해 주세요.");
      }
    }
  }

  async function checkInviteAccess() {
    if (sessionStorage.getItem(SS_ADMIN_PASS)) {
      revealGiftButton();
      return;
    }

    const params = new URLSearchParams(location.search);
    const urlCode = (params.get("gift") || "").trim();
    const savedCode = (localStorage.getItem(LS_INVITE_CODE) || "").trim();
    const code = urlCode || savedCode;

    if (!code) {
      showGateScreen(
        "초대 링크로만 입장할 수 있습니다",
        "다바르·로고스는 개인 서버 트래픽 한도로 운영되어 초대받은 분께만 열려 있습니다. 선물받으신 전용 링크로 접속해 주세요."
      );
      return;
    }

    const ua = navigator.userAgent || "";
    const isInApp = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(ua);

    if (isInApp && urlCode) {
      showInAppBrowserGuide(() => claimAndEnter(code, savedCode));
      return;
    }

    claimAndEnter(code, savedCode);
  }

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
          <button class="inv-preset-btn" id="btnPreset1to1">1:1 개인 선물 (2대·무제한)</button>
          <button class="inv-preset-btn" id="btnPresetGroup">단톡방 공유 (10대·24시간)</button>
        </div>

        <div class="inv-row">
          <input id="invName" class="inv-input" placeholder="받는 분 이름 또는 모임명 (예: 김철수 집사님)" />
        </div>
        <div class="inv-row">
          <input id="invMaxDev" class="inv-input" type="number" min="1" max="200" value="2" placeholder="허용 기기 수" />
          <input id="invHours" class="inv-input" type="number" min="0" max="720" value="0" placeholder="유효시간 (0=무제한)" />
        </div>
        <button class="inv-btn-create" id="btnInvCreate">전용 링크 생성 & 카톡 안내문 복사</button>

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
      const url = `${location.origin}${location.pathname}?gift=${inv.code}`;
      if (inv.expiresAt) {
        return `${inv.name} 분들을 위해 직접 만든 「다바르 · 로고스」 원어·주해 오디오 성경 앱을 공유합니다.\n\n※ 개인 서버 트래픽 한도로 인해 최대 ${inv.maxDevices}대, 등록 기간 내 최초 1회 등록할 수 있게 열어두었습니다. 한 번만 열어두시면 이후 계속 무료로 쓰실 수 있습니다. (서버 과부하 방지를 위해 외부 방 전달은 정중히 사양합니다 🙏)\n👉 ${url}`;
      }
      return `${inv.name}님을 위해 직접 만든 「다바르 · 로고스」 원어·주해 오디오 성경 앱을 선물합니다.\n\n※ 개인 서버와 AI 음성 한도로 운영되어 본인 기기(최대 ${inv.maxDevices}대)만 등록되도록 설정되어 있습니다. 서버 과부하 방지를 위해 외부 공유는 삼가 주시고, 편하게 매일 묵상에 활용해 주세요!\n👉 ${url}`;
    };

    const loadList = async (pw) => {
      const listEl = document.getElementById("invList");
      listEl.innerHTML = `<div style="font-size:0.8rem;color:#94a3b8;">목록을 불러오는 중...</div>`;
      const res = await fetch(`${INVITE_WORKER_URL}/invite-list`, {
        headers: { "X-Admin-Key": pw },
      });
      const data = await res.json().catch(() => ({}));
      if (!data.ok) {
        listEl.innerHTML = `<div style="font-size:0.8rem;color:#fca5a5;">목록 조회 실패: ${data.error || "권한 오류"}</div>`;
        return;
      }
      listEl.innerHTML =
        (data.items || [])
          .map((it) => {
            const cnt = (it.devices || []).length;
            const st = it.revoked ? "차단됨" : `${cnt}/${it.maxDevices}대`;
            return `
            <div class="inv-item ${it.revoked ? "revoked" : ""}">
              <div>
                <strong>${it.name}</strong> <span style="color:#94a3b8;">(${st})</span><br/>
                <span style="font-size:0.72rem;color:#64748b;">코드: ${it.code}</span>
              </div>
              <div style="display:flex;gap:5px;">
                <button class="inv-btn-mini inv-btn-copy" data-copy="${it.code}">복사</button>
                ${it.revoked ? "" : `<button class="inv-btn-mini inv-btn-revoke" data-revoke="${it.code}">차단</button>`}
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
          if (!confirm("이 초대 링크를 즉시 차단할까요?")) return;
          await fetch(`${INVITE_WORKER_URL}/invite-revoke`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Admin-Key": pw },
            body: JSON.stringify({ code: b.dataset.revoke }),
          });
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
      document.getElementById("invMaxDev").value = 10;
      document.getElementById("invHours").value = 24;
    });

    document.getElementById("btnInvCreate").addEventListener("click", async () => {
      const pw = await getAdminPw();
      if (!pw) return;
      const name = document.getElementById("invName").value.trim() || "초대 손님";
      const maxDevices = Number(document.getElementById("invMaxDev").value) || 2;
      const hours = Number(document.getElementById("invHours").value) || 0;

      const res = await fetch(`${INVITE_WORKER_URL}/invite-create`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Key": pw },
        body: JSON.stringify({ name, maxDevices, hours }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.ok && data.invite) {
        const text = buildShareText(data.invite);
        copyTextFallback(text);
        const box = document.getElementById("invResultBox");
        box.style.display = "block";
        box.innerHTML = `<strong>생성 및 복사 완료!</strong><br/>카카오톡에 바로 붙여넣기 하세요.`;
        document.getElementById("invName").value = "";
        loadList(pw);
      } else {
        alert("링크 생성 실패: " + (data.error || "오류"));
      }
    });
  }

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