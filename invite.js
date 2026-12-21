// =============================================================================
// invite.js — 다바르 · 로고스 초대 링크 관리 · 기기 제한 · 홈 화면 설치 안내
// =============================================================================
(function () {
  // ★ 여기에 본인 Cloudflare Worker 주소를 입력하세요 (끝에 슬래시 제외)
  const INVITE_WORKER_URL = "https://davar-bible-proxy.samd0419.workers.dev";

  const LS_DEVICE_ID = "davar_device_id_v1";
  const LS_INVITE_CODE = "davar_invite_code_v1";
  const LS_INVITE_NAME = "davar_invite_name_v1";
  const LS_INSTALL_SHOWN = "davar_install_guide_shown_v1";
  const SS_ADMIN_PASS = "davar_invite_admin_pass";

  // 1) 기기 고유 ID 생성/유지
  function getDeviceId() {
    let id = localStorage.getItem(LS_DEVICE_ID);
    if (!id) {
      id = "dev_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(LS_DEVICE_ID, id);
    }
    return id;
  }

  // 2) 전용 스타일 주입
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
      width: 100%; max-width: 400px;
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
      background: none; border: none; color: #64748b; font-size: 0.78rem;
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
  `;
  document.head.appendChild(style);

  // 3) 차단 화면 표시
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
        div.remove();
      } else {
        alert("비밀번호가 일치하지 않습니다.");
      }
    });
  }

  async function verifyAdminPass(pw) {
    try {
      const res = await fetch(`${INVITE_WORKER_URL}/admin-verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Pass": pw },
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  // 4) 기기별 10초 홈 화면 설치 안내 팝업 (최초 등록 시 1회)
  function showInstallGuidePopup(name) {
    if (localStorage.getItem(LS_INSTALL_SHOWN)) return;
    const ua = navigator.userAgent || "";
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const isAndroid = /Android/i.test(ua);

    let guideHtml = "";
    if (isIOS) {
      guideHtml = `
        <strong>📱 아이폰 홈 화면에 앱처럼 추가하기</strong><br/>
        1. 카톡에서 열었다면 우측 하단 <strong>나침반(Safari)</strong>을 누르세요.<br/>
        2. 화면 하단 가운데 <strong>공유 버튼(□↑)</strong>을 누릅니다.<br/>
        3. 아래로 내려 <strong>「홈 화면에 추가」 → 「추가」</strong>를 누르면 끝!
      `;
    } else if (isAndroid) {
      guideHtml = `
        <strong>📱 안드로이드 홈 화면에 앱처럼 추가하기</strong><br/>
        1. 카톡에서 열었다면 우측 상단 <strong>점 3개(⋮) → 다른 브라우저(Chrome)</strong>로 여세요.<br/>
        2. 크롬 우측 상단 <strong>점 3개(⋮) → 「홈 화면에 추가」</strong>를 누르면 끝!
      `;
    } else {
      guideHtml = `
        <strong>💻 PC에서 편하게 사용하기</strong><br/>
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

  // 5) 커버 화면에 받는 사람 이름 각인
  function showWelcomeBadge(name) {
    const coverBadge = document.querySelector(".cover-badge");
    if (!coverBadge || document.getElementById("invWelcomePill")) return;
    const pill = document.createElement("div");
    pill.id = "invWelcomePill";
    pill.className = "inv-welcome-pill";
    pill.textContent = `${name}님을 위해 준비한 말씀 선물`; coverBadge.parentNode.insertBefore(pill, coverBadge); }  // 6) 앱 진입 시 초대 코드 검증 async function checkInviteAccess() { if (sessionStorage.getItem(SS_ADMIN_PASS)) return; // 관리자는 통과  const params = new URLSearchParams(location.search); const urlCode = (params.get("gift") \vert{}\vert{} "").trim(); const savedCode = (localStorage.getItem(LS_INVITE_CODE) \vert{}\vert{} "").trim(); const code = urlCode \vert{}\vert{} savedCode;  if (!code) { showGateScreen( "초대 링크로만 입장할 수 있습니다", "다바르·로고스는 개인 서버 트래픽 한도로 운영되어 초대받은 분께만 열려 있습니다. 선물받으신 전용 링크로 접속해 주세요." ); return; }  try { const res = await fetch(`${INVITE_WORKER_URL}/invite-claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, deviceId: getDeviceId() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        localStorage.setItem(LS_INVITE_CODE, code);
        localStorage.setItem(LS_INVITE_NAME, data.name || "초대 손님");
        if (urlCode) {
          history.replaceState({}, "", location.pathname);
        }
        showWelcomeBadge(data.name || "초대 손님");
        if (!data.alreadyRegistered) {
          showInstallGuidePopup(data.name || "초대 손님");
        }
      } else {
        showGateScreen(
          "개인 서버 이용 한도 초과",
          data.error || "본 초대 링크는 허용된 기기 등록 수 또는 등록 기간이 마감되었습니다. 개인 서버의 안정적인 운영을 위해 초대받은 분께만 제한적으로 열려 있는 점 양해 부탁드립니다."
        );
      }
    } catch {
      // 오프라인 등 네트워크 일시 오류 시 이미 등록된 기기는 통과
      if (!savedCode) {
        showGateScreen("연결 확인 필요", "인터넷 연결 후 초대 링크로 다시 접속해 주세요.");
      }
    }
  }

  // 7) 관리자용 선물 링크 발급 모달 UI 주입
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
        return `${inv.name} 분들을 위해 직접 만든 「다바르 · 로고스」 원어·주해 오디오 성경 앱을 공유합니다.\n\n※ 개인 서버 트래픽 한도로 인해 최대 ${inv.maxDevices}대, 등록 기간 내 최초 1회 등록할 수 있게 열어두었습니다. 한 번만 열어두시면 이후 계속 무료로 쓰실 수 있습니다. (서버 과부하 방지를 위해 외부 방 전달은 정중히 사양합니다 🙏)\n👉 ${url}`; } return `${inv.name}님을 위해 직접 만든 「다바르 · 로고스」 원어·주해 오디오 성경 앱을 선물합니다.\n\n※ 개인 서버와 AI 음성 한도로 운영되어 본인 기기(최대 ${inv.maxDevices}대)만 등록되도록 설정되어 있습니다. 서버 과부하 방지를 위해 외부 공유는 삼가 주시고, 편하게 매일 묵상에 활용해 주세요!\n👉 ${url}`;
    };

    const loadList = async (pw) => {
      const listEl = document.getElementById("invList");
      listEl.innerHTML = `<div style="font-size:0.8rem;color:#94a3b8;">목록을 불러오는 중...</div>`;
      const res = await fetch(`${INVITE