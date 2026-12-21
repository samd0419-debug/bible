// =============================================================================
// map.js — Leaflet 성경 역사 아틀라스 (4대 테마 자동 연동 + 영토/경로 + 본문 지명)
// =============================================================================

let bibleMap = null;
let mapMarkersLayer = null;
let mapOverlayLayer = null;
let mapViewMode = "passage"; // "passage" | "theme:<id>" | "atlas" | "nt_atlas"
let currentMapPlaces = [];

let atlasData = null;
let atlasLoadPromise = null;

async function loadHistoricalAtlas() {
  if (atlasData) return atlasData;
  if (atlasLoadPromise) return atlasLoadPromise;
  atlasLoadPromise = (async () => {
    try {
      const [periodsRes, placesRes, routesRes, terrRes] = await Promise.all([
        fetch("./data/maps/periods.json"),
        fetch("./data/maps/places.json"),
        fetch("./data/maps/routes.geojson"),
        fetch("./data/maps/territories.geojson")
      ]);
      if (!periodsRes.ok || !placesRes.ok) return null;
      const periods = await periodsRes.json();
      const places = await placesRes.json();
      const routes = routesRes.ok ? await routesRes.json() : { type: "FeatureCollection", features: [] };
      const territories = terrRes.ok ? await terrRes.json() : { type: "FeatureCollection", features: [] };
      atlasData = { periods, places, routes, territories };
      return atlasData;
    } catch (err) {
      console.warn("Historical atlas load skipped:", err?.message || err);
      return null;
    }
  })();
  return atlasLoadPromise;
}

function resolvePeriodByChapter(bookId, chapter) {
  if (!atlasData || !Array.isArray(atlasData.periods)) return null;
  const b = Number(bookId), c = Number(chapter);
  return atlasData.periods.find((p) => {
    const inBook = Array.isArray(p.bookIds) && p.bookIds.includes(b);
    if (!inBook) return false;
    if (Array.isArray(p.chapterRange) && p.chapterRange.length === 2) {
      return c >= p.chapterRange[0] && c <= p.chapterRange[1];
    }
    return true;
  }) || null;
}

function ensureLeafletMap() {
  if (typeof L === "undefined") {
    $("bibleMapCanvas").innerHTML = `<div class="empty-box" style="height:100%;display:flex;align-items:center;justify-content:center;">지도를 불러오려면 인터넷 연결이 필요합니다.</div>`;
    return null;
  }
  if (!bibleMap) {
    bibleMap = L.map("bibleMapCanvas", { zoomControl: true, attributionControl: false }).setView([31.95, 35.35], 7);

    // 산맥·계곡·바다가 입체적으로 드러나는 무라벨 지형 지도 (Esri World Shaded Relief + 고지도 톤)
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}", {
      maxNativeZoom: 13,
      maxZoom: 15,
      minZoom: 3
    }).addTo(bibleMap);

    // 1) 성경 주요 강줄기 (요단강 · 야복강 · 아르논강 · 야르묵강 · 기손강)
    const rivers = [
      { name: "요단강", weight: 3.2, coords: [
        [33.24, 35.62], [33.05, 35.62], [32.89, 35.61],
        [32.71, 35.57], [32.62, 35.56], [32.49, 35.56],
        [32.35, 35.56], [32.22, 35.55], [32.10, 35.53],
        [31.98, 35.54], [31.86, 35.55], [31.76, 35.55]
      ]},
      { name: "야복강", weight: 2, coords: [[32.11, 35.55], [32.19, 35.68], [32.20, 35.85], [32.15, 36.02]] },
      { name: "아르논강", weight: 2, coords: [[31.46, 35.56], [31.46, 35.72], [31.44, 35.90]] },
      { name: "야르묵강", weight: 1.8, coords: [[32.64, 35.57], [32.70, 35.72], [32.74, 35.88]] },
      { name: "기손강", weight: 1.8, coords: [[32.81, 35.03], [32.73, 35.12], [32.63, 35.22]] }
    ];
    rivers.forEach(r => {
      L.polyline(r.coords, { color: "#2563eb", weight: r.weight, opacity: 0.85, smoothFactor: 1.2 }).addTo(bibleMap);
    });

    // 2) 주요 수역 라벨
    const waterRefs = [
      ["지중해", 32.15, 34.25],
      ["갈릴리 호수", 32.82, 35.59],
      ["요단강", 32.33, 35.55],
      ["사해", 31.52, 35.48]
    ];
    waterRefs.forEach(([label, lat, lng]) => {
      L.marker([lat, lng], { interactive: false, opacity: 0 })
        .bindTooltip(label, { permanent: true, direction: "center", className: "bible-water-label" })
        .addTo(bibleMap);
    });

    // 3) 구약 권역·지파 레이어 (가나안 확대 시 표시)
    const localAtlasLayer = L.layerGroup();
    const canaanRegions = [
      ["갈릴리", 32.92, 35.34],
      ["바 산", 32.92, 36.05],
      ["므낫세", 32.42, 35.22],
      ["길르앗", 32.34, 35.82],
      ["에브라임", 32.04, 35.16],
      ["암 몬", 31.96, 36.04],
      ["유 다", 31.56, 35.08],
      ["블레셋", 31.66, 34.62],
      ["모 압", 31.26, 35.76],
      ["네게브", 31.02, 34.88],
      ["에 돔", 30.52, 35.58]
    ];
    canaanRegions.forEach(([label, lat, lng]) => {
      L.marker([lat, lng], { interactive: false, opacity: 0 })
        .bindTooltip(label, { permanent: true, direction: "center", className: "bible-region-label" })
        .addTo(localAtlasLayer);
    });

    const refCities = [
      ["예루살렘", 31.7781, 35.2354],
      ["여리고", 31.8711, 35.4444],
      ["세겜", 32.2136, 35.2817],
      ["헤브론", 31.5247, 35.1107],
      ["브엘세바", 31.2448, 34.8407],
      ["다메섹", 33.5138, 36.2765]
    ];
    refCities.forEach(([label, lat, lng]) => {
      L.circleMarker([lat, lng], {
        radius: 3.5,
        color: "#ffffff",
        weight: 1.2,
        fillColor: "#475569",
        fillOpacity: 0.9,
        interactive: false
      }).bindTooltip(label, {
        permanent: true,
        direction: "right",
        offset: [5, 0],
        className: "bible-ref-city"
      }).addTo(localAtlasLayer);
    });

    // 4) 고대 근동 대권역 레이어 (축소 시 표시)
    const wideAtlasLayer = L.layerGroup();
    const wideRegions = [
      ["애 굽", 29.8, 31.2],
      ["가나안 · 유대", 31.9, 35.2],
      ["수리아", 35.2, 37.2],
      ["소아시아", 38.8, 30.8],
      ["마게도냐", 41.0, 22.8],
      ["아가야", 37.7, 22.4],
      ["이탈리아", 42.3, 13.5],
      ["앗수르", 36.2, 43.2],
      ["바벨론", 32.4, 44.5],
      ["페르시아", 32.2, 49.0]
    ];
    wideRegions.forEach(([label, lat, lng]) => {
      L.marker([lat, lng], { interactive: false, opacity: 0 })
        .bindTooltip(label, { permanent: true, direction: "center", className: "bible-region-label" })
        .addTo(wideAtlasLayer);
    });

    const syncAtlasLabels = () => {
      if (!bibleMap) return;
      const z = bibleMap.getZoom();
      if (z >= 7) {
        if (!bibleMap.hasLayer(localAtlasLayer)) bibleMap.addLayer(localAtlasLayer);
        if (bibleMap.hasLayer(wideAtlasLayer)) bibleMap.removeLayer(wideAtlasLayer);
      } else {
        if (bibleMap.hasLayer(localAtlasLayer)) bibleMap.removeLayer(localAtlasLayer);
        if (!bibleMap.hasLayer(wideAtlasLayer)) bibleMap.addLayer(wideAtlasLayer);
      }
    };
    bibleMap.on("zoomend", syncAtlasLabels);
    syncAtlasLabels();

    // 5) 우측 하단 성경 지도 범례
    const legend = L.control({ position: "bottomright" });
    legend.onAdd = () => {
      const div = L.DomUtil.create("div", "bible-map-legend");
      div.innerHTML = `<span><i class="bml-dot"></i>주요 지명</span><span><i class="bml-line"></i>강·경로</span><span><i class="bml-ref"></i>기준 성읍</span>`;
      return div;
    };
    legend.addTo(bibleMap);

    mapOverlayLayer = L.layerGroup().addTo(bibleMap);
    mapMarkersLayer = L.layerGroup().addTo(bibleMap);
  }
  setTimeout(() => { bibleMap && bibleMap.invalidateSize(true); }, 60);
  setTimeout(() => { bibleMap && bibleMap.invalidateSize(true); }, 320);
  return bibleMap;
}

function resolvePlaceCoords(p) {
  // 검증된 정적 데이터(data/maps/places.json)는 자체 좌표를 최우선 사용
  if (p && p.id && typeof p.lat === "number" && typeof p.lng === "number") {
    return [p.lat, p.lng];
  }
  const name = String(p?.name || "").trim();
  if (name) {
    for (const entry of BIBLICAL_COORDS) {
      if (entry.exact) {
        if (entry.keys.some(k => name === k)) return [entry.lat, entry.lng];
      } else {
        if (entry.keys.some(k => name.includes(k))) return [entry.lat, entry.lng];
      }
    }
  }
  const lat = Number(p?.lat), lng = Number(p?.lng);
  if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) return [lat, lng];
  return null;
}

function renderThemeOverlays(periodId) {
  const map = ensureLeafletMap();
  if (!map || !mapOverlayLayer) return;
  mapOverlayLayer.clearLayers();
  if (!periodId || !atlasData) return;

  // 1) 영토 폴리곤 (territories.geojson)
  const terrFeatures = (atlasData.territories?.features || []).filter(
    f => f?.properties?.periodId === periodId
  );
  if (terrFeatures.length) {
    L.geoJSON({ type: "FeatureCollection", features: terrFeatures }, {
      style: (f) => ({
        color: f.properties?.strokeColor || "#c4b5fd",
        weight: 2,
        opacity: 0.85,
        fillColor: f.properties?.fillColor || "#8b5cf6",
        fillOpacity: 0.24
      }),
      onEachFeature: (f, layer) => {
        if (f.properties?.name) {
          layer.bindTooltip(escapeHtml(f.properties.name), { sticky: true });
        }
      }
    }).addTo(mapOverlayLayer);
  }

  // 2) 이동·선교 경로선 (routes.geojson)
  const routeFeatures = (atlasData.routes?.features || []).filter(
    f => f?.properties?.periodId === periodId
  );
  if (routeFeatures.length) {
    L.geoJSON({ type: "FeatureCollection", features: routeFeatures }, {
      style: (f) => ({
        color: f.properties?.color || "#f59e0b",
        weight: 3.2,
        opacity: 0.9,
        dashArray: f.properties?.dash || "6, 6"
      }),
      onEachFeature: (f, layer) => {
        if (f.properties?.name) {
          layer.bindTooltip(escapeHtml(f.properties.name), { sticky: true });
        }
      }
    }).addTo(mapOverlayLayer);
  }
}

function plotPlacesOnMap(places, markerColor = "#f59e0b") {
  const map = ensureLeafletMap();
  if (!map || !mapMarkersLayer) return;
  mapMarkersLayer.clearLayers();
  const valid = (places || []).map(p => {
    const coords = resolvePlaceCoords(p);
    if (coords) {
      p._lat = coords[0]; p._lng = coords[1];
      return p;
    }
    return null;
  }).filter(Boolean);

  if (valid.length === 0) {
    map.setView([31.95, 35.35], 7);
    return;
  }
  const bounds = [];
  valid.forEach((p, idx) => {
    const marker = L.circleMarker([p._lat, p._lng], {
      radius: 8,
      color: "#0f172a",
      weight: 2.5,
      fillColor: markerColor,
      fillOpacity: 1
    }).addTo(mapMarkersLayer);
    const accTag = p.accuracy
      ? `<div style="font-size:0.68rem;color:#94a3b8;margin-bottom:3px;">${escapeHtml(p.accuracy)}</div>`
      : "";
    marker.bindPopup(`
      <div style="font-family:'Noto Sans KR',sans-serif;min-width:170px;">
        <div style="font-weight:700;color:#e2b07a;font-size:0.9rem;margin-bottom:2px;">${escapeHtml(p.name)}</div>
        ${accTag}
        <div style="font-size:0.74rem;color:#2dd4bf;margin-bottom:4px;">${escapeHtml(p.modernLocation || "")}</div>
        <div style="font-size:0.78rem;line-height:1.45;">${escapeHtml(p.event || "")}</div>
      </div>
    `);
    marker.bindTooltip(escapeHtml(p.name), {
      permanent: true,
      direction: "top",
      offset: [0, -9],
      className: "bible-map-label"
    });
    marker.on("click", () => highlightPlaceCard(idx));
    p._marker = marker;
    bounds.push([p._lat, p._lng]);
  });

  const fit = () => {
    if (!bibleMap) return;
    bibleMap.invalidateSize(true);
    if (bounds.length === 1) {
      bibleMap.setView(bounds[0], 8);
      valid[0]._marker.openPopup();
    } else {
      bibleMap.fitBounds(bounds, { padding: [38, 38], maxZoom: 9 });
    }
  };
  fit();
  setTimeout(fit, 280);
}

function highlightPlaceCard(idx) {
  document.querySelectorAll("#mapPlaceList .place-card").forEach((el, i) => {
    el.classList.toggle("active", i === idx);
  });
}

function renderPlaceCards(places) {
  currentMapPlaces = places || [];
  if (!currentMapPlaces.length) {
    $("mapPlaceList").innerHTML = `<div class="empty-box">표시할 지명 정보가 없습니다. 상단의 역사 테마나 구약·신약 성지 탭을 선택해 살펴보실 수 있습니다.</div>`;
    return;
  }
  $("mapPlaceList").innerHTML = currentMapPlaces.map((p, i) => {
    const personsHtml = Array.isArray(p.persons) && p.persons.length
      ? `<div style="font-size:0.76rem;color:#cbd5e1;margin-top:4px;"><strong>관련 인물:</strong> ${escapeHtml(p.persons.join(", "))}</div>`
      : "";
    const accHtml = p.accuracy
      ? `<span style="font-size:0.68rem;color:#94a3b8;background:rgba(148,163,184,0.12);padding:2px 7px;border-radius:99px;">${escapeHtml(p.accuracy)}</span>`
      : "";
    const versesHtml = Array.isArray(p.verses) && p.verses.length
      ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:7px;">${p.verses.map(vs =>
          `<button type="button" class="badge map-jump-verse" data-jb="${vs.b}" data-jc="${vs.c}" data-jv="${vs.v || 1}" style="cursor:pointer;margin:0;">📖 ${escapeHtml(vs.label)} 바로가기</button>`
        ).join("")}</div>`
      : "";
    return `
      <div class="place-card" data-pidx="${i}">
        <div class="place-head">
          <span class="place-name">📍 ${escapeHtml(p.name)}</span>
          <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">
            ${accHtml}
            ${p.modernLocation ? `<span class="place-modern">${escapeHtml(p.modernLocation)}</span>` : ""}
          </div>
        </div>
        <div class="place-event">${escapeHtml(p.event || "")}</div>
        <div class="place-hist">${escapeHtml(p.historicalBackground || "")}</div>
        ${personsHtml}
        ${versesHtml}
      </div>
    `;
  }).join("");
}

function renderThemeBar() {
  const tabsContainer = document.querySelector("#mapModal .map-tabs");
  if (!tabsContainer || !atlasData || !Array.isArray(atlasData.periods)) return;
  let bar = $("mapThemeBar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "mapThemeBar";
    bar.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;width:100%;";
    tabsContainer.insertAdjacentElement("afterend", bar);
  }
  bar.innerHTML = atlasData.periods.map(p => {
    const active = mapViewMode === `theme:${p.id}`;
    return `<button type="button" class="map-tab-btn${active ? " active" : ""}" data-theme-id="${escapeHtml(p.id)}" style="font-size:0.74rem;padding:4px 9px;border:1px solid ${active ? p.color : "var(--border)"};">${escapeHtml(p.title)}</button>`;
  }).join("");
}

function renderMapModal() {
  const v = getVerse();
  const b = getBook();
  renderThemeBar();

  $("btnMapPassage").classList.toggle("active", mapViewMode === "passage");
  $("btnMapAtlas").classList.toggle("active", mapViewMode === "atlas");
  $("btnMapNtAtlas")?.classList.toggle("active", mapViewMode === "nt_atlas");
  $("btnReMap").style.visibility = mapViewMode === "passage" ? "visible" : "hidden";

  // 1) 역사 테마 모드 (아브라함 · 출애굽 · 다윗·솔로몬 · 바울 선교)
  if (mapViewMode.startsWith("theme:") && atlasData) {
    const pid = mapViewMode.slice(6);
    const period = atlasData.periods.find(p => p.id === pid);
    if (period) {
      $("mapModalTitle").textContent = `${period.title} · 역사 지도`;
      const places = (atlasData.places || []).filter(pl => Array.isArray(pl.periodIds) && pl.periodIds.includes(pid));
      $("mapOverviewBox").innerHTML = `
        <div class="map-overview">
          <h4>${escapeHtml(period.title)}</h4>
          ${escapeHtml(period.summary)}
        </div>`;
      renderThemeOverlays(pid);
      renderPlaceCards(places);
      plotPlacesOnMap(places, period.color || "#f59e0b");
      return;
    }
  }

  // 테마가 아닌 모드에서는 영토/경로 오버레이 초기화
  renderThemeOverlays(null);

  if (mapViewMode === "atlas") {
    $("mapModalTitle").textContent = "구약 주요 성지 지도 · 역사";
    $("mapOverviewBox").innerHTML = `
      <div class="map-overview">
        <h4>구약 성경 주요 성지 안내</h4>
        아래 지역 카드를 누르시면 지도가 해당 위치로 부드럽게 이동하며, 그곳에서 일어난 사건과 역사적 배경을 함께 공부하실 수 있습니다.
      </div>`;
    renderPlaceCards(OT_ATLAS);
    plotPlacesOnMap(OT_ATLAS);
    return;
  }

  if (mapViewMode === "nt_atlas") {
    $("mapModalTitle").textContent = "신약 · 바울 전도여행 지도 · 역사";
    $("mapOverviewBox").innerHTML = `
      <div class="map-overview">
        <h4>신약 성경 · 바울 전도여행 주요 성지</h4>
        예수님의 갈릴리·예루살렘 사역지와 사도 바울이 지중해 전역으로 복음을 전한 주요 선교 거점을 지도와 함께 살펴보실 수 있습니다.
      </div>`;
    renderPlaceCards(NT_ATLAS);
    plotPlacesOnMap(NT_ATLAS);
    return;
  }

  $("mapModalTitle").textContent = `${b.name} ${state.chapter}:${v ? v.verse : 1} 성경 지도 · 역사`;
  if (!v) return;
  const k = `${state.bookId}-${state.chapter}-${v.verse}`;
  const loading = inFlight.map.has(k);
  $("btnReMap").disabled = loading;
  $("btnReMap").textContent = loading ? "분석 중..." : "다시 분석";

  const data = getSaved("map", v);
  if (data) {
    $("mapOverviewBox").innerHTML = data.overview ? `
      <div class="map-overview">
        <h4>${b.name} ${state.chapter}장 ${v.verse}절 지리·역사 요약</h4>
        ${escapeHtml(fixVerseParticles(data.overview))}
      </div>` : "";
    const places = Array.isArray(data.places) ? data.places : [];
    renderPlaceCards(places);
    plotPlacesOnMap(places);
  } else if (loading) {
    $("mapOverviewBox").innerHTML = `<div class="empty-box"><span class="spin"></span>현재 본문에 등장하는 지역과 사건, 역사적 배경을 정리하고 있습니다...</div>`;
    $("mapPlaceList").innerHTML = "";
    ensureLeafletMap();
  } else {
    $("mapOverviewBox").innerHTML = isAdmin
      ? `<div class="empty-box">상단의 <strong>다시 분석</strong> 버튼을 눌러 현재 본문의 지리·역사 배경을 확인해 보세요.</div>`
      : `<div class="empty-box">현재 본문의 지리·역사 배경을 아직 불러오지 않았습니다.<br/><button class="btn-primary btn-blue" id="btnLoadMapOnce" style="margin-top:10px;">지리·역사 불러오기</button></div>`;
    $("mapPlaceList").innerHTML = "";
    $("btnLoadMapOnce")?.addEventListener("click", async () => {
      const curV = getVerse();
      if (!curV || getSaved("map", curV)) return;
      try {
        const p = requestAi("map", state.bookId, state.chapter, curV);
        renderMapModal();
        await p;
      } catch (err) { alert(err.message); }
    });
    ensureLeafletMap();
  }
}

async function openMapModal() {
  $("mapModal").classList.add("open");
  await loadHistoricalAtlas();
  const matchedPeriod = resolvePeriodByChapter(state.bookId, state.chapter);
  mapViewMode = matchedPeriod ? `theme:${matchedPeriod.id}` : "passage";
  renderMapModal();

  if (mapViewMode === "passage") {
    const v = getVerse();
    if (v && !getSaved("map", v) && navigator.onLine) {
      try {
        const p = requestAi("map", state.bookId, state.chapter, v);
        renderMapModal();
        await p;
      } catch {}
    }
  }
}
function closeMapModal() {
  $("mapModal").classList.remove("open");
}

function initMapEvents() {
  $("btnOpenMap").addEventListener("click", openMapModal);
  $("btnCloseMap").addEventListener("click", closeMapModal);
  $("mapModal").addEventListener("click", (e) => { if (e.target === $("mapModal")) closeMapModal(); });
  $("btnMapPassage").addEventListener("click", () => { mapViewMode = "passage"; renderMapModal(); });
  $("btnMapAtlas").addEventListener("click", () => { mapViewMode = "atlas"; renderMapModal(); });
  $("btnMapNtAtlas")?.addEventListener("click", () => { mapViewMode = "nt_atlas"; renderMapModal(); });

  $("mapModal").addEventListener("click", (e) => {
    const themeBtn = e.target.closest("[data-theme-id]");
    if (themeBtn) {
      mapViewMode = `theme:${themeBtn.dataset.themeId}`;
      renderMapModal();
      return;
    }
    const jumpBtn = e.target.closest(".map-jump-verse");
    if (jumpBtn) {
      e.stopPropagation();
      const jb = Number(jumpBtn.dataset.jb);
      const jc = Number(jumpBtn.dataset.jc);
      const jv = Number(jumpBtn.dataset.jv) || 1;
      closeMapModal();
      loadChapter(jb, jc, jv, true, false);
    }
  });

  $("btnReMap").addEventListener("click", async () => {
    const v = getVerse();
    if (!v) return;
    if (!isAdmin && getSaved("map", v)) {
      alert("다시 분석 기능은 관리자만 사용할 수 있습니다.");
      return;
    }
    try {
      const p = requestAi("map", state.bookId, state.chapter, v, { force: isAdmin });
      renderMapModal();
      await p;
    } catch (err) {
      alert(err.message);
    }
  });
  $("mapPlaceList").addEventListener("click", (e) => {
    if (e.target.closest(".map-jump-verse")) return;
    const card = e.target.closest(".place-card");
    if (!card) return;
    const idx = Number(card.dataset.pidx);
    const p = currentMapPlaces[idx];
    if (!p) return;
    highlightPlaceCard(idx);
    const lat = Number(p._lat ?? p.lat), lng = Number(p._lng ?? p.lng);
    const modalBody = document.querySelector("#mapModal .modal-body");
    if (modalBody) modalBody.scrollTo({ top: 0, behavior: "smooth" });
    if (bibleMap && !isNaN(lat) && !isNaN(lng)) {
      bibleMap.invalidateSize(true);
      bibleMap.flyTo([lat, lng], 8, { duration: 0.6 });
      if (p._marker) p._marker.openPopup();
    }
  });
}
