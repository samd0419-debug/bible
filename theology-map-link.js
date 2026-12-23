// =============================================================================
// theology-map-link.js — 정통 주해 본문 지명 자동 링크 & 지도 모달 매칭 플러그인
//
// [동작 방식 — AI 추가 호출/비용 0원]
// 1) 정통 주해 본문(#theoBody)에 성경 주요 지명 또는 현재 장 지도에 등록된 지명이 나오면
//    자동으로 클릭 가능한 '📍지명' 버튼 링크를 표시합니다.
// 2) 링크 클릭 시 기존 #btnOpenMap을 눌러 #mapModal을 열고 '현재 장 지역·사건'을 표시한 뒤,
//    #mapPlaceList 안의 일치하는 장소 항목을 강조/스크롤/클릭합니다.
//    (추후 map.js에서 window.focusBibleMapPlace = (placeName) => { ... }를 연결하면
//     Leaflet 지도 마커 줌인 + 팝업 오픈까지 즉시 연동됩니다.)
// 3) '정통 주해' 탭(#panel-theology.active)에서 상단 '지도' 버튼 클릭 시에도
//    현재 절 주해에 언급된 지명을 우선 찾아 강조 표시합니다.
//
// [사용 방법]
//   index.html 하단 <script src="./map.js?v=8"></script> 아래에 한 줄 추가:
//   <script src="./theology-map-link.js?v=1"></script>
// =============================================================================

(function () {
  const CORE_PLACES = [
    // 구약 주요 지명
    "예루살렘","베들레헴","헤브론","브엘세바","벧엘","세겜","실로","여리고","길갈","아이성","미스바",
    "라마","기브아","기브온","가나안","시날","바벨론","바벨탑","우르","하란","아람","다메섹","애굽",
    "고센","시내산","호렙산","홍해","가데스 바네아","가데스","모압","암몬","에돔","길르앗","바산",
    "블레셋","가사","아스글론","아스돗","에그론","가드","두로","시돈","사마리아","갈멜산","이즈르엘",
    "므깃도","단","앗수르","니느웨","수산","페르시아","바사","메대","요단강","요단","사해","염해",
    "갈릴리","디베랴","헐몬산","다볼산","올리브산","감람산","시온산","모리아산","아라랏","유브라데",
    "티그리스","나일강","가이사랴","욥바","엔게디","엘랏","라기스","아둘람","마므레","브니엘","마하나임",
    // 신약 주요 지명
    "나사렛","가버나움","벳새다","고라신","가나","나인","수가","베다니","벳바게","겟세마네","골고다",
    "엠마오","아리마대","유대","이두매","베뢰아","데가볼리","빌립보 가이사랴","가이사랴 빌립보",
    "안디옥","수리아","다소","구브로","살라미","바보","버가","밤빌리아","비시디아 안디옥","이고니온",
    "루스드라","더베","에베소","서머나","버가모","두아디라","사데","빌라델비아","라오디게아","드로아",
    "빌립보","데살로니가","아덴","아테네","고린도","겐그레아","그레데","멜리데","로마","밧모섬","시라구사",
    "부디올","밀레도","고스","로도","골로새","히에라볼리","미항","가우다","압비오 저자"
  ];

  const learnedPlaces = new Set(CORE_PLACES);
  let lastTheoElHtml = "";
  let pendingFocusPlace = "";

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function injectStyles() {
    if (document.getElementById("theoMapLinkStyle")) return;
    const style = document.createElement("style");
    style.id = "theoMapLinkStyle";
    style.textContent = `
      .theo-place-link {
        display: inline;
        background: rgba(45, 212, 191, 0.14);
        color: #5eead4;
        border: 0;
        border-bottom: 1px dashed rgba(45, 212, 191, 0.65);
        border-radius: 4px;
        padding: 0 3px;
        margin: 0;
        font: inherit;
        font-weight: 600;
        cursor: pointer;
        vertical-align: baseline;
      }
      .theo-place-link::before {
        content: "📍";
        font-size: 0.85em;
        margin-right: 1px;
      }
      .theo-place-link:active {
        opacity: 0.7;
      }
      .theo-map-place-hit {
        outline: 2px solid #2dd4bf !important;
        box-shadow: 0 0 0 4px rgba(45, 212, 191, 0.22) !important;
        transition: box-shadow 0.25s ease;
      }
    `;
    document.head.appendChild(style);
  }

  function learnFromMapPlaceList() {
    const list = document.getElementById("mapPlaceList");
    if (!list) return;
    list.querySelectorAll("h3, h4, strong, b, .place-name, .p-name").forEach((el) => {
      const t = (el.textContent || "").trim().replace(/^[\d.\s·📍]+/, "");
      if (t.length >= 2 && t.length <= 12 && /^[가-힣\s]+$/.test(t)) {
        learnedPlaces.add(t);
      }
    });
  }

  function buildRegex() {
    const sorted = Array.from(learnedPlaces)
      .filter((p) => p.length >= 2)
      .sort((a, b) => b.length - a.length);
    if (!sorted.length) return null;
    // '단'처럼 한 글자이거나 한국어 조사/어미와 충돌하는 짧은 단어는 이미 제외됨(>=2)
    return new RegExp(`(${sorted.map(escapeRegExp).join("|")})`, "g");
  }

  function shouldSkipNode(node) {
    let p = node.parentElement;
    while (p && p.id !== "theoBody") {
      const tag = p.tagName;
      if (["BUTTON", "A", "SCRIPT", "STYLE", "INPUT", "TEXTAREA"].includes(tag)) return true;
      if (p.classList && (p.classList.contains("theo-place-link") || p.classList.contains("hl-mark"))) return true;
      p = p.parentElement;
    }
    return false;
  }

  function linkifyTheologyBody() {
    const body = document.getElementById("theoBody");
    if (!body) return;
    const htmlNow = body.innerHTML;
    if (htmlNow === lastTheoElHtml) return;

    const re = buildRegex();
    if (!re) return;

    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    const targets = [];
    let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || n.nodeValue.trim().length < 2) continue;
      if (shouldSkipNode(n)) continue;
      re.lastIndex = 0;
      if (re.test(n.nodeValue)) targets.push(n);
    }

    for (const textNode of targets) {
      const text = textNode.nodeValue;
      re.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let lastIdx = 0;
      let match;
      while ((match = re.exec(text)) !== null) {
        const place = match[0];
        if (match.index > lastIdx) {
          frag.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
        }
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "theo-place-link";
        btn.dataset.place = place;
        btn.textContent = place;
        btn.title = `${place} 위치 지도로 보기`;
        btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          openMapAndFocus(place);
        });
        frag.appendChild(btn);
        lastIdx = match.index + place.length;
      }
      if (lastIdx < text.length) {
        frag.appendChild(document.createTextNode(text.slice(lastIdx)));
      }
      textNode.parentNode.replaceChild(frag, textNode);
    }

    lastTheoElHtml = body.innerHTML;
  }

  function focusPlaceInModal(placeName, retries = 14) {
    if (!placeName) return;

    // 1) map.js에 전용 훅이 연결되어 있다면 우선 호출
    if (typeof window.focusBibleMapPlace === "function") {
      try {
        if (window.focusBibleMapPlace(placeName)) return;
      } catch {}
    }

    // 2) #mapPlaceList에서 일치하는 장소 카드를 찾아 강조 + 스크롤 + 클릭 유도
    const list = document.getElementById("mapPlaceList");
    if (!list || !list.children.length) {
      if (retries > 0) setTimeout(() => focusPlaceInModal(placeName, retries - 1), 220);
      return;
    }

    list.querySelectorAll(".theo-map-place-hit").forEach((el) => el.classList.remove("theo-map-place-hit"));
    const cards = Array.from(list.children);
    const hit = cards.find((el) => (el.textContent || "").includes(placeName));
    if (hit) {
      hit.classList.add("theo-map-place-hit");
      hit.scrollIntoView({ behavior: "smooth", block: "center" });
      hit.click();
      setTimeout(() => hit.classList.remove("theo-map-place-hit"), 4500);
      pendingFocusPlace = "";
    } else if (retries > 0) {
      setTimeout(() => focusPlaceInModal(placeName, retries - 1), 220);
    } else {
      pendingFocusPlace = "";
    }
  }

  function openMapAndFocus(placeName) {
    pendingFocusPlace = placeName;
    const btnOpenMap = document.getElementById("btnOpenMap");
    if (btnOpenMap) btnOpenMap.click();
    const btnPassage = document.getElementById("btnMapPassage");
    if (btnPassage && !btnPassage.classList.contains("active")) {
      setTimeout(() => btnPassage.click(), 60);
    }
    setTimeout(() => focusPlaceInModal(placeName), 260);
  }

  function findFirstPlaceInActiveTheology() {
    const panel = document.getElementById("panel-theology");
    if (!panel || !panel.classList.contains("active")) return "";
    const text = (document.getElementById("theoKor")?.textContent || "") + " " + (document.getElementById("theoBody")?.textContent || "");
    const re = buildRegex();
    if (!re) return "";
    re.lastIndex = 0;
    const m = re.exec(text);
    return m ? m[0] : "";
  }

  function init() {
    injectStyles();
    linkifyTheologyBody();

    // 주해 본문 변경 감시 (절 이동 / AI 생성 완료 즉시 지명 링크 반영)
    const theoBody = document.getElementById("theoBody");
    if (theoBody) {
      const obs = new MutationObserver(() => {
        clearTimeout(obs._t);
        obs._t = setTimeout(linkifyTheologyBody, 120);
      });
      obs.observe(theoBody, { childList: true, subtree: true });
    }

    // 지도 장소 목록이 채워질 때마다 새 지명 자동 학습 + 대기 중인 포커스 수행
    const placeList = document.getElementById("mapPlaceList");
    if (placeList) {
      const pObs = new MutationObserver(() => {
        learnFromMapPlaceList();
        if (pendingFocusPlace) focusPlaceInModal(pendingFocusPlace, 2);
      });
      pObs.observe(placeList, { childList: true, subtree: true });
    }

    // 정통 주해 탭에서 상단 '지도' 버튼 누를 때 현재 절 주해 지명 자동 포커스
    const btnOpenMap = document.getElementById("btnOpenMap");
    if (btnOpenMap) {
      btnOpenMap.addEventListener("click", () => {
        if (pendingFocusPlace) return;
        const first = findFirstPlaceInActiveTheology();
        if (first) {
          pendingFocusPlace = first;
          setTimeout(() => focusPlaceInModal(first), 320);
        }
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
