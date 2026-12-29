// =============================================================================
// feedback.js — 사용자 오류 제보(항목별 원문 미리보기·수정 제안) · 관리자 제보함 · 수정 완료 알림
// =============================================================================

(function () {
  const MY_FB_IDS_KEY = "davar_my_fb_ids_v1";
  const SEEN_FB_IDS_KEY = "davar_seen_fb_ids_v1";
  const CATEGORIES = ["오타·표기", "발음·낭독", "해석·원어", "성경 지도", "기타"];
  const QUICK_HINTS = ["오타가 있어요", "발음이 어색해요", "원어 표기가 빠졌어요", "해석이 어색해요"];
  const TAB_LABELS = { read: "성경 통독", paja: "핵심 원어", theology: "정통 주해", map: "성경 지도" };

  let fbCtx = null;
  let fbCategory = CATEGORIES[0];
  let fbFields = [];
  let selectedFieldIdx = 0;
  let adminFilter = "open"; // "open" | "resolved" | "all"
  let cachedAdminItems = [];
  let cachedMyItems = [];

  function loadJsonArr(key) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(v) ? v : [];
    } catch { return []; }
  }
  function saveJsonArr(key, arr) {
    try { localStorage.setItem(key, JSON.stringify(arr.slice(0, 30))); } catch {}
  }

  function formatKstDate(iso) {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    } catch { return ""; }
  }

  function injectStyles() {
    if (document.getElementById("davarFbStyles")) return;
    const st = document.createElement("style");
    st.id = "davarFbStyles";
    st.textContent = `
      .btn-fb-top {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid var(--border-hi);
        color: var(--ink);
        font-size: 0.74rem;
        font-weight: 600;
        padding: 5px 8px;
        border-radius: 8px;
        cursor: pointer;
        white-space: nowrap;
      }
      .btn-fb-top:hover { border-color: var(--gold); }
      .fb-dot-badge {
        display: none;
        align-items: center;
        justify-content: center;
        min-width: 16px;
        height: 16px;
        padding: 0 4px;
        border-radius: 99px;
        background: #ef4444;
        color: #fff;
        font-size: 0.66rem;
        font-weight: 800;
        line-height: 1;
      }
      .fb-dot-badge.user-noti { background: var(--teal); color: #0a0e14; }
      .fb-dot-badge.show { display: inline-flex; }

      .btn-fb-inline {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid var(--border);
        color: var(--sub);
        font-size: 0.75rem;
        font-weight: 600;
        padding: 6px 10px;
        border-radius: 9px;
        cursor: pointer;
        white-space: nowrap;
      }
      .btn-fb-inline:hover { color: var(--ink); border-color: var(--gold); }

      .fb-modal-card { max-width: 540px; width: 94vw; max-height: 88vh; display: flex; flex-direction: column; }
      .fb-modal-body { overflow-y: auto; display: flex; flex-direction: column; gap: 11px; }
      .fb-ctx-box {
        background: rgba(45, 212, 191, 0.09);
        border: 1px solid rgba(45, 212, 191, 0.3);
        border-radius: 10px;
        padding: 9px 12px;
        font-size: 0.82rem;
        color: var(--teal);
        font-weight: 600;
      }
      .fb-step-label {
        font-size: 0.76rem;
        font-weight: 700;
        color: var(--gold);
        margin-bottom: 5px;
      }
      .fb-cats, .fb-fields-row, .fb-quick-row {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .fb-cat-btn, .fb-field-btn {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid var(--border);
        color: var(--sub);
        font-size: 0.75rem;
        font-weight: 600;
        padding: 5px 10px;
        border-radius: 99px;
        cursor: pointer;
        white-space: nowrap;
      }
      .fb-cat-btn.active {
        background: rgba(226, 176, 122, 0.22);
        border-color: var(--gold);
        color: #fff;
      }
      .fb-field-btn.active {
        background: rgba(45, 212, 191, 0.2);
        border-color: rgba(45, 212, 191, 0.6);
        color: #fff;
      }
      .fb-preview-box {
        background: rgba(15, 23, 42, 0.72);
        border: 1px solid var(--border-hi);
        border-radius: 10px;
        padding: 10px 12px;
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .fb-preview-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .fb-preview-title {
        font-size: 0.74rem;
        font-weight: 700;
        color: #93c5fd;
      }
      .fb-copy-btn {
        background: rgba(96, 165, 250, 0.16);
        border: 1px solid rgba(96, 165, 250, 0.45);
        color: #93c5fd;
        font-size: 0.72rem;
        font-weight: 700;
        padding: 4px 9px;
        border-radius: 7px;
        cursor: pointer;
      }
      .fb-copy-btn:hover { background: rgba(96, 165, 250, 0.28); color: #fff; }
      .fb-preview-text {
        font-size: 0.81rem;
        color: var(--ink);
        line-height: 1.52;
        max-height: 96px;
        overflow-y: auto;
        white-space: pre-wrap;
        word-break: break-word;
      }
      .fb-quick-btn {
        background: rgba(255, 255, 255, 0.04);
        border: 1px dashed var(--border-hi);
        color: var(--sub);
        font-size: 0.72rem;
        padding: 4px 8px;
        border-radius: 7px;
        cursor: pointer;
      }
      .fb-quick-btn:hover { color: var(--ink); border-color: var(--teal); }
      .fb-textarea, .fb-input {
        width: 100%;
        box-sizing: border-box;
        background: rgba(10, 14, 20, 0.7);
        border: 1px solid var(--border-hi);
        border-radius: 10px;
        color: var(--ink);
        padding: 10px 12px;
        font-size: 0.84rem;
        line-height: 1.5;
        font-family: inherit;
        resize: vertical;
      }
      .fb-foot-actions {
        display: flex;
        justify-content: flex-end;
        align-items: center;
        gap: 8px;
      }
      .fb-foot-actions .btn-modal-secondary {
        padding: 8px 16px;
        min-width: 68px;
        white-space: nowrap;
      }
      .fb-status { font-size: 0.78rem; color: var(--teal); min-height: 18px; }
      .fb-status.err { color: #fca5a5; }
      .fb-section-title {
        font-size: 0.82rem;
        font-weight: 700;
        color: var(--gold);
        margin-top: 4px;
        padding-top: 10px;
        border-top: 1px solid var(--border);
      }
      .fb-list { display: flex; flex-direction: column; gap: 9px; }
      .fb-card {
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid var(--border);
        border-radius: 11px;
        padding: 11px 12px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .fb-card.resolved { border-color: rgba(45, 212, 191, 0.38); background: rgba(45, 212, 191, 0.06); }
      .fb-card-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap; }
      .fb-ref { font-size: 0.82rem; font-weight: 700; color: var(--gold); }
      .fb-meta { font-size: 0.71rem; color: var(--sub); display: flex; gap: 6px; align-items: center; }
      .fb-pill {
        font-size: 0.68rem;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 99px;
        background: rgba(251, 191, 36, 0.16);
        color: #fbbf24;
      }
      .fb-pill.done { background: rgba(45, 212, 191, 0.2); color: var(--teal); }
      .fb-msg { font-size: 0.82rem; color: var(--ink); line-height: 1.5; white-space: pre-wrap; word-break: break-word; }
      .fb-reply-box {
        background: rgba(15, 23, 42, 0.65);
        border-left: 3px solid var(--teal);
        border-radius: 6px;
        padding: 7px 10px;
        font-size: 0.8rem;
        color: #cbd5e1;
        line-height: 1.48;
      }
      .fb-card-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
      .fb-mini-btn {
        background: rgba(255, 255, 255, 0.07);
        border: 1px solid var(--border-hi);
        color: var(--ink);
        font-size: 0.73rem;
        font-weight: 600;
        padding: 5px 9px;
        border-radius: 7px;
        cursor: pointer;
      }
      .fb-mini-btn.primary { background: rgba(45, 212, 191, 0.2); border-color: rgba(45, 212, 191, 0.5); color: var(--teal); }
      .fb-mini-btn.danger { color: #fca5a5; border-color: rgba(248, 113, 113, 0.35); }
      .fb-filter-row { display: flex; gap: 6px; }
    `;
    document.head.appendChild(st);
  }

  function injectDom() {
    // 1) 상단 툴바에 제보/제보함 버튼 추가
    const topActions = document.querySelector(".top-actions");
    if (topActions && !document.getElementById("btnOpenFeedback")) {
      const btn = document.createElement("button");
      btn.id = "btnOpenFeedback";
      btn.className = "btn-fb-top";
      btn.title = "오류 제보 및 수정 알림";
      btn.innerHTML = `<span id="fbTopLabel">제보</span><span id="fbTopBadge" class="fb-dot-badge">0</span>`;
      const guideBtn = document.getElementById("btnOpenGuide");
      if (guideBtn) topActions.insertBefore(btn, guideBtn);
      else topActions.appendChild(btn);
      btn.addEventListener("click", () => {
        if (typeof isAdmin !== "undefined" && isAdmin) openAdminFeedbackModal();
        else openUserFeedbackModal();
      });
    }

    // 2) 원어·주해 탭 액션 바에 '오류 제보' 버튼 추가
    const addInlineBtn = (selector, tabKey) => {
      const wrap = document.querySelector(selector);
      if (!wrap || wrap.querySelector(".btn-fb-inline")) return;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn-fb-inline";
      b.textContent = "오류 제보";
      b.addEventListener("click", () => openUserFeedbackModal(tabKey));
      wrap.appendChild(b);
    };
    addInlineBtn("#panel-paja .actions", "paja");
    addInlineBtn("#panel-theology .actions", "theology");

    // 3) 모달 3종
    if (!document.getElementById("fbUserModal")) {
      const div = document.createElement("div");
      div.innerHTML = `
        <div class="modal-backdrop" id="fbUserModal" role="dialog" aria-modal="true">
          <div class="modal-card fb-modal-card">
            <div class="modal-head">
              <h2 class="modal-title">오류 제보 · 수정 제안</h2>
              <button class="modal-close" id="btnCloseFbUser" aria-label="닫기">×</button>
            </div>
            <div class="modal-body fb-modal-body">
              <div class="fb-ctx-box" id="fbCtxBox">현재 위치</div>

              <div>
                <div class="fb-step-label">1. 어느 부분을 수정할까요?</div>
                <div class="fb-fields-row" id="fbFieldRow"></div>
              </div>

              <div class="fb-preview-box" id="fbPreviewBox" style="display:none;">
                <div class="fb-preview-head">
                  <span class="fb-preview-title" id="fbPreviewTitle">현재 내용</span>
                  <button type="button" class="fb-copy-btn" id="btnFbCopyToInput">현재 문장 불러와 고치기 ↓</button>
                </div>
                <div class="fb-preview-text" id="fbPreviewText"></div>
              </div>

              <div>
                <div class="fb-step-label">2. 오류 유형</div>
                <div class="fb-cats" id="fbCatRow"></div>
              </div>

              <div>
                <div class="fb-step-label">3. 수정 제안 또는 메모</div>
                <div class="fb-quick-row" id="fbQuickRow" style="margin-bottom:7px;"></div>
                <textarea id="fbMsgInput" class="fb-textarea" rows="3" placeholder="틀린 부분이나 고칠 문장을 적어 주세요. 위의 '현재 문장 불러와 고치기'를 누르면 바로 수정할 수 있습니다."></textarea>
              </div>

              <div class="fb-status" id="fbUserStatus"></div>
              <div class="fb-foot-actions">
                <button class="btn-modal-secondary" id="btnFbCancel">닫기</button>
                <button class="btn-primary btn-teal" id="btnFbSubmit">제보 보내기</button>
              </div>
              <div class="fb-section-title">내가 보낸 제보 및 수정 결과</div>
              <div class="fb-list" id="fbMyList"><div style="font-size:.78rem;color:var(--sub);">아직 보낸 제보가 없습니다.</div></div>
            </div>
          </div>
        </div>

        <div class="modal-backdrop" id="fbAdminModal" role="dialog" aria-modal="true">
          <div class="modal-card fb-modal-card">
            <div class="modal-head">
              <h2 class="modal-title">관리자 오류 제보함</h2>
              <button class="modal-close" id="btnCloseFbAdmin" aria-label="닫기">×</button>
            </div>
            <div class="modal-body fb-modal-body">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div class="fb-filter-row" id="fbAdminFilters">
                  <button class="fb-cat-btn active" data-af="open">미처리</button>
                  <button class="fb-cat-btn" data-af="resolved">수정 완료</button>
                  <button class="fb-cat-btn" data-af="all">전체</button>
                </div>
                <button class="fb-mini-btn" id="btnFbAdminRefresh">새로고침</button>
              </div>
              <div class="fb-status" id="fbAdminStatus"></div>
              <div class="fb-list" id="fbAdminList"></div>
            </div>
          </div>
        </div>

        <div class="modal-backdrop" id="fbNotiModal" role="dialog" aria-modal="true">
          <div class="modal-card small-modal-card">
            <div class="modal-head">
              <h2 class="modal-title">제보하신 말씀이 수정되었습니다</h2>
              <button class="modal-close" id="btnCloseFbNoti" aria-label="닫기">×</button>
            </div>
            <div class="modal-body fb-modal-body">
              <div class="fb-list" id="fbNotiList"></div>
              <div style="display:flex;justify-content:flex-end;">
                <button class="btn-primary btn-teal" id="btnFbNotiOk">확인</button>
              </div>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(div);
    }
  }

  function getCurrentContext(forceTab = null) {
    const bObj = typeof getBook === "function" ? getBook() : { id: 1, name: "창세기" };
    const mapOpen = document.getElementById("mapModal")?.classList.contains("open");
    const tab = forceTab || (mapOpen ? "map" : (state?.tab || "read"));
    const c = Number(state?.chapter || 1);
    const v = tab === "map" ? 0 : Number(state?.verse || 1);
    const refLabel = tab === "map"
      ? `${bObj.name} ${c}장 · 성경 지도`
      : `${bObj.name} ${c}:${v} · ${TAB_LABELS[tab] || tab}`;
    return { bookId: bObj.id, chapter: c, verse: v, tab, refLabel };
  }

  // 현재 탭의 실제 항목(본문/원어/주해/지도)을 추출해 선택 버튼과 미리보기로 제공
  function buildFieldsForContext(ctx) {
    const fields = [];
    const vObj = typeof getVerse === "function" ? getVerse() : null;

    if (ctx.tab === "paja" && vObj) {
      const data = typeof getSaved === "function" ? getSaved("paja", vObj) : null;
      if (data) {
        if (data.fullPronunciation) {
          fields.push({ label: "구절 전체 발음", text: data.fullPronunciation });
        }
        if (data.coreMessage) {
          const txt = typeof formatInlineOrigWords === "function"
            ? formatInlineOrigWords(data.coreMessage, data, vObj.hebrew)
            : data.coreMessage;
          fields.push({ label: "핵심 메시지", text: txt });
        }
        if (Array.isArray(data.keyWords)) {
          data.keyWords.forEach((w, i) => {
            const pron = typeof ensureKoreanPron === "function" ? ensureKoreanPron(w) : (w.pron || "");
            const desc = typeof formatInlineOrigWords === "function"
              ? formatInlineOrigWords(w.desc || "", data, vObj.hebrew)
              : (w.desc || "");
            fields.push({
              label: `단어 ${i + 1}: ${pron || w.hebrew || ""}`,
              text: `${w.hebrew || ""} [${pron}] (${w.meaning || ""})\n${desc}`.trim()
            });
          });
        }
      }
    } else if (ctx.tab === "theology" && vObj) {
      const data = typeof getSaved === "function" ? getSaved("theology", vObj) : null;
      if (data) {
        if (data.intent) {
          fields.push({ label: "1. 쉬운 말로 풀어 보기", text: data.intent });
        }
        const ctxTxt = data.context || data.historicalContext || "";
        if (ctxTxt) {
          fields.push({ label: "2. 문맥에 따른 해석", text: ctxTxt });
        }
        if (data.application) {
          fields.push({ label: "3. 개혁주의 신학적 관점", text: data.application });
        }
      }
    } else if (ctx.tab === "map") {
      const data = typeof getSavedChapterMap === "function" ? getSavedChapterMap(ctx.bookId, ctx.chapter) : null;
      if (data) {
        if (data.overview) fields.push({ label: "지리·역사 요약", text: data.overview });
        if (Array.isArray(data.places)) {
          data.places.forEach((p, i) => {
            fields.push({
              label: `지명 ${i + 1}: ${p.name || ""}`,
              text: `${p.name || ""} (${p.modernLocation || ""})\n${p.event || ""}\n${p.historicalBackground || ""}`.trim()
            });
          });
        }
      }
    } else if (vObj) {
      if (vObj.korean) fields.push({ label: "성경 본문 (개역한글)", text: vObj.korean });
      if (vObj.hebrew) fields.push({ label: "원문 (히브리어/헬라어)", text: vObj.hebrew });
    }

    fields.push({ label: "전체 / 기타", text: "" });
    return fields;
  }

  function renderFieldSelector() {
    const row = document.getElementById("fbFieldRow");
    const box = document.getElementById("fbPreviewBox");
    const titleEl = document.getElementById("fbPreviewTitle");
    const textEl = document.getElementById("fbPreviewText");
    if (!row) return;

    row.innerHTML = fbFields.map((f, idx) =>
      `<button type="button" class="fb-field-btn${idx === selectedFieldIdx ? " active" : ""}" data-fb-fidx="${idx}">${escapeHtml(f.label)}</button>`
    ).join("");

    const cur = fbFields[selectedFieldIdx];
    if (box && titleEl && textEl) {
      if (cur && cur.text) {
        box.style.display = "flex";
        titleEl.textContent = `현재 내용 · ${cur.label}`;
        textEl.textContent = cur.text;
      } else {
        box.style.display = "none";
      }
    }
  }

  function renderQuickButtons() {
    const row = document.getElementById("fbQuickRow");
    if (!row) return;
    row.innerHTML = QUICK_HINTS.map((h) =>
      `<button type="button" class="fb-quick-btn" data-fb-quick="${escapeHtml(h)}">+ ${escapeHtml(h)}</button>`
    ).join("");
  }

  // 수정된 구절로 이동하면서 기기 로컬 캐시를 비우고 R2 최신본 즉시 반영
  function jumpToItemAndRefresh(item) {
    const b = Number(item.bookId) || 1;
    const c = Number(item.chapter) || 1;
    const v = Number(item.verse) || 1;
    const tab = item.tab || "read";

    try {
      if (typeof cacheKey === "function") {
        if (tab === "paja" || tab === "theology") {
          localStorage.removeItem(cacheKey(tab, b, c, v));
        } else if (tab === "map") {
          localStorage.removeItem(cacheKey("map", b, c, 0));
        }
      }
      if (typeof syncedSharedKeys !== "undefined") {
        syncedSharedKeys.delete(`${tab}:${b}-${c}-${tab === "map" ? 0 : v}`);
      }
    } catch {}

    document.getElementById("fbUserModal")?.classList.remove("open");
    document.getElementById("fbAdminModal")?.classList.remove("open");
    document.getElementById("fbNotiModal")?.classList.remove("open");
    if (typeof closeCover === "function") closeCover();
    if (typeof loadChapter === "function") {
      loadChapter(b, c, tab === "map" ? 1 : v, true, false).then(() => {
        if (tab === "map" && typeof openMapModal === "function") {
          openMapModal();
        } else if (typeof switchTab === "function") {
          switchTab(tab);
        }
      });
    }
  }

  function renderCatButtons() {
    const row = document.getElementById("fbCatRow");
    if (!row) return;
    row.innerHTML = CATEGORIES.map((cat) =>
      `<button type="button" class="fb-cat-btn${fbCategory === cat ? " active" : ""}" data-fb-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
    ).join("");
  }

  function renderMyList(items) {
    const box = document.getElementById("fbMyList");
    if (!box) return;
    if (!items || !items.length) {
      box.innerHTML = `<div style="font-size:.78rem;color:var(--sub);">아직 보낸 제보가 없습니다.</div>`;
      return;
    }
    box.innerHTML = items.map((it) => {
      const done = it.status === "resolved";
      return `
        <div class="fb-card${done ? " resolved" : ""}">
          <div class="fb-card-head">
            <span class="fb-ref">${escapeHtml(it.refLabel)}</span>
            <span class="fb-meta">
              <span class="fb-pill${done ? " done" : ""}">${done ? "✓ 수정 완료" : "검토 중"}</span>
              <span>${formatKstDate(it.createdAt)}</span>
            </span>
          </div>
          <div class="fb-msg">[${escapeHtml(it.category)}] ${escapeHtml(it.message)}</div>
          ${done && it.adminReply ? `<div class="fb-reply-box"><strong>관리자 답변:</strong> ${escapeHtml(it.adminReply)}</div>` : ""}
          ${done ? `<div class="fb-card-actions"><button type="button" class="fb-mini-btn primary" data-fb-jump="${escapeHtml(it.id)}">수정된 말씀 바로 보기 ▶</button></div>` : ""}
        </div>`;
    }).join("");
  }

  async function refreshMyFeedback(showPopupIfNew = false) {
    const ids = loadJsonArr(MY_FB_IDS_KEY);
    if (!ids.length || !navigator.onLine) {
      renderMyList([]);
      return;
    }
    try {
      const r = await fetch(`${PROXY_URL}/feedback-my`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) return;
      cachedMyItems = Array.isArray(j.items) ? j.items : [];
      renderMyList(cachedMyItems);

      const seen = new Set(loadJsonArr(SEEN_FB_IDS_KEY));
      const newlyResolved = cachedMyItems.filter((x) => x.status === "resolved" && !seen.has(x.id));

      const badge = document.getElementById("fbTopBadge");
      if (badge && !(typeof isAdmin !== "undefined" && isAdmin)) {
        badge.classList.add("user-noti");
        badge.textContent = String(newlyResolved.length);
        badge.classList.toggle("show", newlyResolved.length > 0);
      }

      if (showPopupIfNew && newlyResolved.length > 0) {
        const notiList = document.getElementById("fbNotiList");
        if (notiList) {
          notiList.innerHTML = newlyResolved.map((it) => `
            <div class="fb-card resolved">
              <div class="fb-card-head">
                <span class="fb-ref">${escapeHtml(it.refLabel)}</span>
                <span class="fb-pill done">✓ 수정 완료</span>
              </div>
              <div class="fb-msg">${escapeHtml(it.message)}</div>
              ${it.adminReply ? `<div class="fb-reply-box"><strong>수정 내용:</strong> ${escapeHtml(it.adminReply)}</div>` : ""}
              <div class="fb-card-actions">
                <button type="button" class="fb-mini-btn primary" data-fb-jump="${escapeHtml(it.id)}">수정된 말씀 바로 보기 ▶</button>
              </div>
            </div>`).join("");
          document.getElementById("fbNotiModal")?.classList.add("open");
        }
        newlyResolved.forEach((x) => seen.add(x.id));
        saveJsonArr(SEEN_FB_IDS_KEY, Array.from(seen));
        if (badge) badge.classList.remove("show");
      }
    } catch {}
  }

  function openUserFeedbackModal(forceTab = null) {
    fbCtx = getCurrentContext(forceTab);
    fbCategory = fbCtx.tab === "map" ? "성경 지도" : (fbCtx.tab === "paja" ? "해석·원어" : CATEGORIES[0]);
    fbFields = buildFieldsForContext(fbCtx);
    selectedFieldIdx = 0;

    const ctxBox = document.getElementById("fbCtxBox");
    if (ctxBox) ctxBox.textContent = `제보 대상: ${fbCtx.refLabel}`;
    const input = document.getElementById("fbMsgInput");
    if (input) input.value = "";
    const st = document.getElementById("fbUserStatus");
    if (st) { st.textContent = ""; st.classList.remove("err"); }

    renderFieldSelector();
    renderCatButtons();
    renderQuickButtons();
    document.getElementById("fbUserModal")?.classList.add("open");
    const fbBody = document.querySelector("#fbUserModal .fb-modal-body");
    if (fbBody) fbBody.scrollTop = 0;
    refreshMyFeedback(false);
  }

  async function submitUserFeedback() {
    if (!fbCtx) return;
    const input = document.getElementById("fbMsgInput");
    const st = document.getElementById("fbUserStatus");
    const btn = document.getElementById("btnFbSubmit");
    const rawMsg = (input?.value || "").trim();
    if (rawMsg.length < 2) {
      if (st) { st.textContent = "수정할 내용을 2자 이상 입력해 주세요."; st.classList.add("err"); }
      input?.focus();
      return;
    }
    if (!navigator.onLine) {
      if (st) { st.textContent = "오프라인 상태에서는 제보를 보낼 수 없습니다."; st.classList.add("err"); }
      return;
    }

    const chosenField = fbFields[selectedFieldIdx];
    const finalMsg = (chosenField && chosenField.label !== "전체 / 기타")
      ? `[항목: ${chosenField.label}]\n${rawMsg}`
      : rawMsg;

    btn.disabled = true;
    btn.textContent = "전송 중...";
    if (st) { st.textContent = ""; st.classList.remove("err"); }
    try {
      const r = await fetch(`${PROXY_URL}/feedback-submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fbCtx, category: fbCategory, message: finalMsg }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || "전송에 실패했습니다.");

      const ids = loadJsonArr(MY_FB_IDS_KEY);
      ids.unshift(j.id);
      saveJsonArr(MY_FB_IDS_KEY, Array.from(new Set(ids)));

      if (input) input.value = "";
      if (st) st.textContent = "제보가 접수되었습니다. 관리자가 수정하면 앱에서 알려드립니다.";
      await refreshMyFeedback(false);
    } catch (err) {
      if (st) { st.textContent = err.message || "오류가 발생했습니다."; st.classList.add("err"); }
    } finally {
      btn.disabled = false;
      btn.textContent = "제보 보내기";
    }
  }

  // --- 관리자 제보함 ---
  function renderAdminList() {
    const box = document.getElementById("fbAdminList");
    if (!box) return;
    const list = cachedAdminItems.filter((it) => {
      if (adminFilter === "open") return it.status !== "resolved";
      if (adminFilter === "resolved") return it.status === "resolved";
      return true;
    });
    if (!list.length) {
      box.innerHTML = `<div class="empty-box" style="padding:18px;">표시할 제보가 없습니다.</div>`;
      return;
    }
    box.innerHTML = list.map((it) => {
      const done = it.status === "resolved";
      return `
        <div class="fb-card${done ? " resolved" : ""}" data-afb-id="${escapeHtml(it.id)}">
          <div class="fb-card-head">
            <span class="fb-ref">${escapeHtml(it.refLabel)}</span>
            <span class="fb-meta">
              <span class="fb-pill${done ? " done" : ""}">${done ? "완료" : "미처리"}</span>
              <span>${formatKstDate(it.createdAt)}</span>
            </span>
          </div>
          <div class="fb-msg">[${escapeHtml(it.category)}] ${escapeHtml(it.message)}</div>
          <input class="fb-input" data-afb-reply value="${escapeHtml(it.adminReply || "")}" placeholder="사용자에게 알려줄 수정 내용 한 줄 입력" />
          <div class="fb-card-actions">
            <button type="button" class="fb-mini-btn" data-afb-act="go">구절 이동</button>
            <button type="button" class="fb-mini-btn primary" data-afb-act="resolve">${done ? "답변 수정" : "✓ 수정 완료"}</button>
            <button type="button" class="fb-mini-btn danger" data-afb-act="delete">삭제</button>
          </div>
        </div>`;
    }).join("");
  }

  async function fetchAdminFeedbackList(showStatus = false) {
    if (typeof isAdmin === "undefined" || !isAdmin || !adminToken || !navigator.onLine) return;
    const st = document.getElementById("fbAdminStatus");
    if (showStatus && st) { st.textContent = "불러오는 중..."; st.classList.remove("err"); }
    try {
      const r = await fetch(`${PROXY_URL}/feedback-list`, {
        method: "GET",
        headers: { "X-Admin-Key": adminToken },
        cache: "no-store",
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || "조회 실패");
      cachedAdminItems = Array.isArray(j.items) ? j.items : [];
      const openCnt = Number(j.openCount || 0);

      const badge = document.getElementById("fbTopBadge");
      if (badge) {
        badge.classList.remove("user-noti");
        badge.textContent = String(openCnt);
        badge.classList.toggle("show", openCnt > 0);
      }
      if (st && showStatus) st.textContent = `미처리 ${openCnt}건 / 전체 ${cachedAdminItems.length}건`;
      renderAdminList();
    } catch (err) {
      if (st && showStatus) { st.textContent = err.message || "조회 오류"; st.classList.add("err"); }
    }
  }

  function openAdminFeedbackModal() {
    document.getElementById("fbAdminModal")?.classList.add("open");
    fetchAdminFeedbackList(true);
  }

  function syncTopButtonMode() {
    const lbl = document.getElementById("fbTopLabel");
    if (!lbl) return;
    const adminOn = typeof isAdmin !== "undefined" && isAdmin;
    lbl.textContent = adminOn ? "제보함" : "제보";
    if (adminOn) fetchAdminFeedbackList(false);
    else refreshMyFeedback(false);
  }

  function bindEvents() {
    document.getElementById("btnCloseFbUser")?.addEventListener("click", () => document.getElementById("fbUserModal").classList.remove("open"));
    document.getElementById("btnFbCancel")?.addEventListener("click", () => document.getElementById("fbUserModal").classList.remove("open"));
    document.getElementById("fbUserModal")?.addEventListener("click", (e) => { if (e.target.id === "fbUserModal") e.target.classList.remove("open"); });
    document.getElementById("btnFbSubmit")?.addEventListener("click", submitUserFeedback);

    document.getElementById("fbFieldRow")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-fb-fidx]");
      if (!btn) return;
      selectedFieldIdx = Number(btn.dataset.fbFidx) || 0;
      renderFieldSelector();
    });

    document.getElementById("btnFbCopyToInput")?.addEventListener("click", () => {
      const cur = fbFields[selectedFieldIdx];
      const input = document.getElementById("fbMsgInput");
      if (!cur || !cur.text || !input) return;
      input.value = cur.text;
      input.focus();
    });

    document.getElementById("fbQuickRow")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-fb-quick]");
      const input = document.getElementById("fbMsgInput");
      if (!btn || !input) return;
      const hint = btn.dataset.fbQuick;
      input.value = input.value.trim() ? `${input.value.trim()} ${hint}` : `${hint}: `;
      input.focus();
    });

    document.getElementById("fbCatRow")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-fb-cat]");
      if (!btn) return;
      fbCategory = btn.dataset.fbCat;
      renderCatButtons();
    });

    const handleUserJump = (e) => {
      const btn = e.target.closest("[data-fb-jump]");
      if (!btn) return;
      const item = cachedMyItems.find((x) => x.id === btn.dataset.fbJump);
      if (item) jumpToItemAndRefresh(item);
    };
    document.getElementById("fbMyList")?.addEventListener("click", handleUserJump);
    document.getElementById("fbNotiList")?.addEventListener("click", handleUserJump);

    document.getElementById("btnCloseFbNoti")?.addEventListener("click", () => document.getElementById("fbNotiModal").classList.remove("open"));
    document.getElementById("btnFbNotiOk")?.addEventListener("click", () => document.getElementById("fbNotiModal").classList.remove("open"));
    document.getElementById("fbNotiModal")?.addEventListener("click", (e) => { if (e.target.id === "fbNotiModal") e.target.classList.remove("open"); });

    // 관리자 모달 이벤트
    document.getElementById("btnCloseFbAdmin")?.addEventListener("click", () => document.getElementById("fbAdminModal").classList.remove("open"));
    document.getElementById("fbAdminModal")?.addEventListener("click", (e) => { if (e.target.id === "fbAdminModal") e.target.classList.remove("open"); });
    document.getElementById("btnFbAdminRefresh")?.addEventListener("click", () => fetchAdminFeedbackList(true));
    document.getElementById("fbAdminFilters")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-af]");
      if (!btn) return;
      adminFilter = btn.dataset.af;
      document.querySelectorAll("#fbAdminFilters .fb-cat-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderAdminList();
    });

    document.getElementById("fbAdminList")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-afb-act]");
      if (!btn) return;
      const card = btn.closest("[data-afb-id]");
      const id = card?.dataset.afbId;
      const item = cachedAdminItems.find((x) => x.id === id);
      if (!item) return;
      const act = btn.dataset.afbAct;

      if (act === "go") {
        jumpToItemAndRefresh(item);
        return;
      }

      if (act === "resolve") {
        const reply = (card.querySelector("[data-afb-reply]")?.value || "").trim();
        btn.disabled = true;
        try {
          const r = await fetch(`${PROXY_URL}/feedback-resolve`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Admin-Key": adminToken },
            body: JSON.stringify({ id, status: "resolved", adminReply: reply }),
          });
          const j = await r.json().catch(() => ({}));
          if (!r.ok || !j.ok) throw new Error(j.error || "처리 실패");
          await fetchAdminFeedbackList(true);
        } catch (err) {
          alert(err.message || "오류가 발생했습니다.");
          btn.disabled = false;
        }
        return;
      }

      if (act === "delete") {
        if (!confirm("이 제보를 삭제할까요?")) return;
        btn.disabled = true;
        try {
          const r = await fetch(`${PROXY_URL}/feedback-delete`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Admin-Key": adminToken },
            body: JSON.stringify({ id }),
          });
          if (r.ok) await fetchAdminFeedbackList(true);
        } catch { btn.disabled = false; }
      }
    });

    // 관리자 모드 전환(body.is-admin 클래스 변경) 자동 감지
    const obs = new MutationObserver(() => syncTopButtonMode());
    obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  function init() {
    injectStyles();
    injectDom();
    bindEvents();
    syncTopButtonMode();
    // 일반 사용자: 앱 실행 1.5초 뒤 수정 완료된 제보가 있는지 자동 확인
    setTimeout(() => {
      if (!(typeof isAdmin !== "undefined" && isAdmin)) {
        refreshMyFeedback(true);
      }
    }, 1500);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();