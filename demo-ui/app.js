(function () {
  "use strict";

  const INF = 1000000000;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const NODE_RADIUS = 24;

  // Exact presets matching ../tests/*.txt
  // Both geographic Map View and abstract Classic Graph layouts are stored per preset.
  const PRESETS = {
    normal: {
      key: "normal",
      names: ["Jayanagar", "Lalbagh", "Koramangala", "BTM_Layout", "SilkBoard"],
      edges: [
        { u: 0, v: 1, w: 12 },
        { u: 1, v: 0, w: 14 },
        { u: 0, v: 3, w: 10 },
        { u: 3, v: 0, w: 11 },
        { u: 3, v: 4, w: 8 },
        { u: 4, v: 3, w: 10 },
        { u: 0, v: 4, w: 30 },
        { u: 1, v: 2, w: 15 },
        { u: 2, v: 4, w: 12 },
        { u: 4, v: 2, w: 14 }
      ],
      // Relative South/Central Bengaluru coordinates:
      // Lalbagh NW, Jayanagar SW, BTM_Layout S, Koramangala E, SilkBoard SE
      mapPositions: [
        { x: 160, y: 268 }, // 0 Jayanagar (SW)
        { x: 255, y: 92 },  // 1 Lalbagh (NW)
        { x: 648, y: 155 }, // 2 Koramangala (E)
        { x: 405, y: 374 }, // 3 BTM_Layout (S)
        { x: 668, y: 334 }  // 4 SilkBoard (SE)
      ],
      classicPositions: [
        { x: 115, y: 220 }, // 0 Jayanagar
        { x: 325, y: 76 },  // 1 Lalbagh
        { x: 675, y: 108 }, // 2 Koramangala
        { x: 345, y: 365 }, // 3 BTM_Layout
        { x: 685, y: 332 }  // 4 SilkBoard
      ],
      defaultFrom: 0,
      defaultTo: 4
    },
    dead_end: {
      key: "dead_end",
      names: ["Majestic", "Indiranagar", "Whitefield", "DeadEnd_CulDeSac", "Isolated_Depot"],
      edges: [
        { u: 0, v: 1, w: 15 },
        { u: 1, v: 0, w: 18 },
        { u: 1, v: 2, w: 25 },
        { u: 2, v: 3, w: 7 }
      ],
      mapPositions: [
        { x: 118, y: 205 }, // 0 Majestic
        { x: 305, y: 168 }, // 1 Indiranagar
        { x: 515, y: 188 }, // 2 Whitefield
        { x: 695, y: 188 }, // 3 DeadEnd_CulDeSac
        { x: 410, y: 356 }  // 4 Isolated_Depot
      ],
      classicPositions: [
        { x: 115, y: 185 },
        { x: 305, y: 185 },
        { x: 505, y: 185 },
        { x: 700, y: 185 },
        { x: 410, y: 358 }
      ],
      defaultFrom: 3,
      defaultTo: 0
    },
    negative_cycle: {
      key: "negative_cycle",
      names: ["Hub_A", "Hub_B", "Hub_C", "Hub_D"],
      edges: [
        { u: 0, v: 1, w: 4 },
        { u: 1, v: 2, w: -6 },
        { u: 2, v: 0, w: 1 },
        { u: 2, v: 3, w: 5 },
        { u: 0, v: 3, w: 10 }
      ],
      mapPositions: [
        { x: 160, y: 192 }, // 0 Hub_A
        { x: 382, y: 84 },  // 1 Hub_B
        { x: 382, y: 336 }, // 2 Hub_C
        { x: 692, y: 204 }  // 3 Hub_D
      ],
      classicPositions: [
        { x: 155, y: 175 },
        { x: 390, y: 76 },
        { x: 390, y: 342 },
        { x: 695, y: 195 }
      ],
      defaultFrom: 0,
      defaultTo: 3
    }
  };

  const state = {
    presetKey: "normal",
    viewMode: "map", // Default to realistic Map View
    names: [],
    positions: [],
    rawEdgeEvents: [],
    duplicatesReplaced: 0,
    duplicatesIgnored: 0,
    adj: [],
    hasEdge: [],
    snapshots: [],
    stepIndex: 0,
    selectedUpdateIdx: null,
    queryFrom: 0,
    queryTo: 4,
    highlightQuery: true,
    activeTab: "all",
    vivaMode: false,
    playing: false,
    playTimer: null,
    dragIdx: null
  };

  const els = {
    canvasWrap: document.getElementById("canvas-wrap"),
    svg: document.getElementById("graph-svg"),
    svgMapBg: document.getElementById("svg-map-bg"),
    svgEdgeCasings: document.getElementById("svg-edge-casings"),
    svgEdges: document.getElementById("svg-edges"),
    svgFlowDots: document.getElementById("svg-flow-dots"),
    svgEdgeLabels: document.getElementById("svg-edge-labels"),
    svgNodes: document.getElementById("svg-nodes"),
    graphStatsPill: document.getElementById("graph-stats-pill"),
    toast: document.getElementById("toast"),
    banner: document.getElementById("highlight-banner"),
    stepPill: document.getElementById("step-indicator"),
    narration: document.getElementById("narration-strip"),
    btnReset: document.getElementById("btn-reset"),
    btnPrev: document.getElementById("btn-prev"),
    btnPlay: document.getElementById("btn-play"),
    btnNext: document.getElementById("btn-next"),
    btnFinal: document.getElementById("btn-final"),
    speedSelect: document.getElementById("speed-select"),
    queryFrom: document.getElementById("query-from"),
    queryTo: document.getElementById("query-to"),
    btnSwap: document.getElementById("btn-swap-query"),
    chkHighlightQuery: document.getElementById("chk-highlight-query"),
    queryResult: document.getElementById("query-result"),
    btnViva: document.getElementById("btn-viva-mode"),
    btnEdit: document.getElementById("btn-edit-graph"),
    q1Meta: document.getElementById("q1-meta"),
    q1Matrix: document.getElementById("q1-matrix"),
    q2KBadge: document.getElementById("q2-k-badge"),
    q2Updates: document.getElementById("q2-updates"),
    q3Title: document.getElementById("q3-title"),
    q3StageBadge: document.getElementById("q3-stage-badge"),
    q3NegAlert: document.getElementById("q3-neg-alert"),
    q3Matrix: document.getElementById("q3-matrix"),
    q4CountBadge: document.getElementById("q4-count-badge"),
    q4List: document.getElementById("q4-list"),
    modal: document.getElementById("edit-modal"),
    btnCloseModal: document.getElementById("btn-close-modal"),
    formAddRoad: document.getElementById("form-add-road"),
    roadFrom: document.getElementById("road-from"),
    roadTo: document.getElementById("road-to"),
    roadWeight: document.getElementById("road-weight"),
    roadsList: document.getElementById("roads-list"),
    formAddJunction: document.getElementById("form-add-junction"),
    junctionName: document.getElementById("junction-name"),
    junctionsList: document.getElementById("junctions-list")
  };

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add("hidden");
    }, 3200);
  }

  function cloneMatrix(m) {
    return m.map((row) => row.slice());
  }

  function canAddSafely(a, b) {
    if (b > 0 && a > Number.MAX_SAFE_INTEGER - b) return false;
    if (b < 0 && a < Number.MIN_SAFE_INTEGER - b) return false;
    return true;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getPresetPositions(presetKey) {
    const p = PRESETS[presetKey];
    if (!p) return null;
    const src = state.viewMode === "map" ? p.mapPositions : p.classicPositions;
    return src.map((pt) => ({ x: pt.x, y: pt.y }));
  }

  function loadPreset(key) {
    stopPlayback();
    const p = PRESETS[key];
    if (!p) return;
    state.presetKey = key;
    state.names = p.names.slice();
    state.positions = getPresetPositions(key);
    state.rawEdgeEvents = p.edges.map((e) => ({ u: e.u, v: e.v, w: e.w }));
    state.queryFrom = p.defaultFrom;
    state.queryTo = p.defaultTo;
    state.selectedUpdateIdx = null;

    document.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.preset === key);
    });

    recomputeGraph();
    state.stepIndex = state.snapshots.length - 1;
    syncSelectOptions();
    renderAll();
  }

  function recomputeGraph() {
    const V = state.names.length;
    const adj = Array.from({ length: V }, (_, i) =>
      Array.from({ length: V }, (_, j) => (i === j ? 0 : INF))
    );
    const next0 = Array.from({ length: V }, (_, i) =>
      Array.from({ length: V }, (_, j) => (i === j ? i : -1))
    );
    const hasEdge = Array.from({ length: V }, () => Array(V).fill(false));

    let dupReplaced = 0;
    let dupIgnored = 0;

    for (const e of state.rawEdgeEvents) {
      if (e.u < 0 || e.u >= V || e.v < 0 || e.v >= V) continue;
      if (hasEdge[e.u][e.v]) {
        if (e.w < adj[e.u][e.v]) {
          adj[e.u][e.v] = e.w;
          next0[e.u][e.v] = e.v;
          dupReplaced++;
        } else {
          dupIgnored++;
        }
      } else {
        hasEdge[e.u][e.v] = true;
        if (e.w < adj[e.u][e.v]) {
          adj[e.u][e.v] = e.w;
          next0[e.u][e.v] = e.v;
        }
      }
    }

    state.adj = adj;
    state.hasEdge = hasEdge;
    state.duplicatesReplaced = dupReplaced;
    state.duplicatesIgnored = dupIgnored;

    const dist = cloneMatrix(adj);
    const next = cloneMatrix(next0);
    const snapshots = [
      {
        k: -1,
        dist: cloneMatrix(dist),
        next: cloneMatrix(next),
        updates: [],
        updatedKeys: new Set()
      }
    ];

    for (let k = 0; k < V; k++) {
      const updates = [];
      const updatedKeys = new Set();
      const prevDist = cloneMatrix(dist);
      const prevNext = cloneMatrix(next);

      for (let i = 0; i < V; i++) {
        const dik = dist[i][k];
        if (dik === INF) continue;
        for (let j = 0; j < V; j++) {
          const dkj = dist[k][j];
          if (dkj === INF) continue;
          if (!canAddSafely(dik, dkj)) continue;
          const candidate = dik + dkj;
          if (candidate < dist[i][j]) {
            updates.push({
              i,
              j,
              k,
              oldDist: dist[i][j],
              dik,
              dkj,
              newDist: candidate,
              oldNext: next[i][j],
              newNext: next[i][k],
              ikPath: extractPath(prevNext, prevDist, i, k, V),
              kjPath: extractPath(prevNext, prevDist, k, j, V)
            });
            dist[i][j] = candidate;
            next[i][j] = next[i][k];
            updatedKeys.add(`${i},${j}`);
          }
        }
      }

      snapshots.push({
        k,
        dist: cloneMatrix(dist),
        next: cloneMatrix(next),
        updates,
        updatedKeys
      });
    }

    state.snapshots = snapshots;
    if (state.stepIndex >= snapshots.length) {
      state.stepIndex = snapshots.length - 1;
    }
    if (state.queryFrom >= V) state.queryFrom = 0;
    if (state.queryTo >= V) state.queryTo = Math.max(0, V - 1);
  }

  function extractPath(nextMat, distMat, u, v, V) {
    if (u < 0 || u >= V || v < 0 || v >= V) return [];
    if (distMat[u][v] === INF || nextMat[u][v] === -1) return [];
    const path = [u];
    let cur = u;
    let steps = 0;
    while (cur !== v && steps < V) {
      cur = nextMat[cur][v];
      if (cur < 0 || cur >= V) break;
      path.push(cur);
      steps++;
    }
    if (cur !== v) return [];
    return path;
  }

  function pathToEdgeSet(path) {
    const set = new Set();
    for (let idx = 0; idx < path.length - 1; idx++) {
      set.add(`${path[idx]},${path[idx + 1]}`);
    }
    return set;
  }

  function getDegrees() {
    const V = state.names.length;
    const inDeg = Array(V).fill(0);
    const outDeg = Array(V).fill(0);
    for (let u = 0; u < V; u++) {
      for (let v = 0; v < V; v++) {
        if (u === v && !state.hasEdge[u][v]) continue;
        if (state.hasEdge[u][v]) {
          outDeg[u]++;
          inDeg[v]++;
        }
      }
    }
    return { inDeg, outDeg };
  }

  function getNegCycleNodes(dist) {
    const nodes = [];
    for (let i = 0; i < dist.length; i++) {
      if (dist[i][i] < 0) nodes.push(i);
    }
    return nodes;
  }

  function pathAffectedByNegCycle(dist, u, v) {
    for (let k = 0; k < dist.length; k++) {
      if (dist[k][k] < 0 && dist[u][k] !== INF && dist[k][v] !== INF) {
        return true;
      }
    }
    return false;
  }

  function syncSelectOptions() {
    const opts = state.names
      .map((name, idx) => `<option value="${idx}">[${idx}] ${escapeHtml(name)}</option>`)
      .join("");
    els.queryFrom.innerHTML = opts;
    els.queryTo.innerHTML = opts;
    els.roadFrom.innerHTML = opts;
    els.roadTo.innerHTML = opts;
    els.queryFrom.value = String(state.queryFrom);
    els.queryTo.value = String(state.queryTo);
  }

  function renderAll() {
    const snap = state.snapshots[state.stepIndex];
    const finalSnap = state.snapshots[state.snapshots.length - 1];
    const negNodes = getNegCycleNodes(snap.dist);

    els.graphStatsPill.textContent = `${state.names.length} junctions \u2022 ${state.rawEdgeEvents.length} roads`;

    renderBanner(finalSnap);
    renderPlaybackBar(snap);
    renderNarration(snap, finalSnap, negNodes);
    renderGraph(snap, negNodes);
    renderQueryResult(snap, negNodes);
    renderQ1();
    renderQ2(snap);
    renderQ3(snap, negNodes);
    renderQ4(finalSnap);
  }

  function renderBanner(finalSnap) {
    const finalNeg = getNegCycleNodes(finalSnap.dist);
    if (finalNeg.length > 0) {
      const names = finalNeg.map((i) => `[${i}] ${state.names[i]}`).join(", ");
      els.banner.className = "highlight-banner warn";
      els.banner.innerHTML = `<span class="banner-pill">Negative Cycle</span><span>Cycle detected through ${escapeHtml(names)} (<code>dist[i][i] &lt; 0</code>) &mdash; shortest distances involving these hubs are not well-defined.</span>`;
      return;
    }

    if (
      state.presetKey === "normal" &&
      state.names.length >= 5 &&
      state.adj[0][4] === 30 &&
      finalSnap.dist[0][4] === 18
    ) {
      els.banner.className = "highlight-banner";
      els.banner.innerHTML = `<span class="banner-pill">Key Demo Insight</span><span>Direct road <strong>Jayanagar &rarr; SilkBoard</strong> is <strong>30 min</strong>, but detour <strong>Jayanagar &rarr; BTM_Layout &rarr; SilkBoard</strong> takes only <strong>18 min</strong> (10 + 8 &mdash; saves 12 min).</span>`;
      return;
    }

    if (state.presetKey === "dead_end") {
      els.banner.className = "highlight-banner info";
      els.banner.innerHTML = `<span class="banner-pill">Reachability Demo</span><span><code>DeadEnd_CulDeSac</code> is a one-way dead end (no outgoing road) and <code>Isolated_Depot</code> has zero connections. Check Q4 for all 13 unreachable pairs.</span>`;
      return;
    }

    els.banner.className = "highlight-banner hidden";
  }

  function renderPlaybackBar(snap) {
    const V = state.names.length;
    const isStart = state.stepIndex === 0;
    const isEnd = state.stepIndex === V;

    els.btnReset.disabled = isStart;
    els.btnPrev.disabled = isStart;
    els.btnNext.disabled = isEnd;
    els.btnFinal.disabled = isEnd;
    els.btnPlay.innerHTML = state.playing ? "&#9208; Pause" : "&#9654; Play";

    if (isStart) {
      els.stepPill.textContent = "Initial State (k = \u2013)";
      els.stepPill.className = "step-pill";
    } else if (isEnd) {
      els.stepPill.textContent = `Final Matrix (k = 0..${V - 1})`;
      els.stepPill.className = "step-pill done";
    } else {
      els.stepPill.textContent = `k = ${snap.k}: ${state.names[snap.k]} (${state.stepIndex}/${V})`;
      els.stepPill.className = "step-pill active-k";
    }
  }

  function getActiveUpdate(snap) {
    if (!snap || snap.updates.length === 0) return null;
    if (state.selectedUpdateIdx !== null && state.selectedUpdateIdx < snap.updates.length) {
      return snap.updates[state.selectedUpdateIdx];
    }
    return null;
  }

  // Concise 1-line narration strip
  function renderNarration(snap, finalSnap, negNodes) {
    const activeUpd = getActiveUpdate(snap);
    const isFinal = state.stepIndex === state.snapshots.length - 1;

    if (activeUpd) {
      const oldTxt = activeUpd.oldDist === INF ? "INF" : `${activeUpd.oldDist}`;
      els.narration.className = "narration-strip is-k";
      els.narration.innerHTML = `
        <span><span class="narration-label">Now:</span>${escapeHtml(state.names[activeUpd.i])} &rarr; ${escapeHtml(state.names[activeUpd.k])} &rarr; ${escapeHtml(state.names[activeUpd.j])}: <strong>${activeUpd.newDist} min</strong> (${activeUpd.dik}+${activeUpd.dkj}), beats ${oldTxt}.</span>
        <button type="button" class="btn btn-icon" id="btn-clear-upd">Clear</button>
      `;
      const clearBtn = document.getElementById("btn-clear-upd");
      if (clearBtn) {
        clearBtn.addEventListener("click", () => {
          state.selectedUpdateIdx = null;
          renderAll();
        });
      }
      return;
    }

    if (negNodes.length > 0 && isFinal) {
      els.narration.className = "narration-strip is-neg";
      els.narration.innerHTML = `<span><span class="narration-label">Alert:</span>Negative cycle at ${negNodes.map((i) => escapeHtml(state.names[i])).join(", ")} &mdash; no finite shortest path.</span>`;
      return;
    }

    if (snap.k === -1) {
      els.narration.className = "narration-strip";
      els.narration.innerHTML = `<span><span class="narration-label">Now:</span>Direct roads only. Click <strong>Next (k)</strong> or <strong>Play</strong> to test detours.</span>`;
      return;
    }

    if (isFinal) {
      els.narration.className = "narration-strip";
      if (
        state.presetKey === "normal" &&
        state.adj[0][4] === 30 &&
        finalSnap.dist[0][4] === 18
      ) {
        els.narration.innerHTML = `<span><span class="narration-label">Done:</span>Jayanagar &rarr; BTM_Layout &rarr; SilkBoard = <strong>18 min</strong> (beats 30 min direct).</span>`;
      } else if (state.presetKey === "dead_end") {
        els.narration.innerHTML = `<span><span class="narration-label">Done:</span><strong>13 pairs</strong> unreachable (<code>INF</code>) &mdash; dead end &amp; isolated depot.</span>`;
      } else {
        els.narration.innerHTML = `<span><span class="narration-label">Done:</span>All ${state.names.length} steps complete. Click any Q3 cell to trace its route.</span>`;
      }
      return;
    }

    els.narration.className = "narration-strip is-k";
    if (snap.updates.length === 0) {
      els.narration.innerHTML = `<span><span class="narration-label">k = ${snap.k}:</span>Via <strong>${escapeHtml(state.names[snap.k])}</strong> &mdash; no shorter path found.</span>`;
    } else {
      const spotlight =
        snap.updates.find((u) => u.i === 0 && u.j === 4) || snap.updates[0];
      const oldTxt = spotlight.oldDist === INF ? "INF" : `${spotlight.oldDist}`;
      els.narration.innerHTML = `<span><span class="narration-label">k = ${snap.k}:</span>Via <strong>${escapeHtml(state.names[snap.k])}</strong>: ${escapeHtml(state.names[spotlight.i])} &rarr; ${escapeHtml(state.names[spotlight.j])} = <strong>${spotlight.newDist} min</strong> (was ${oldTxt}, ${snap.updates.length} updated).</span>`;
    }
  }

  // Faint street-grid backdrop and sector labels for realistic City Map View
  function renderMapBackdrop() {
    els.canvasWrap.classList.toggle("map-mode", state.viewMode === "map");
    els.svgMapBg.innerHTML = "";
    if (state.viewMode !== "map") return;

    const parts = [];
    // Subtle city street grid
    for (let x = 60; x < 820; x += 65) {
      parts.push(`<line class="map-street-minor" x1="${x}" y1="0" x2="${x}" y2="450" />`);
    }
    for (let y = 55; y < 450; y += 60) {
      parts.push(`<line class="map-street-minor" x1="0" y1="${y}" x2="820" y2="${y}" />`);
    }
    // Faint white arterial bands
    parts.push(`<path class="map-street" d="M0,165 Q260,120 510,160 T820,175" />`);
    parts.push(`<path class="map-street" d="M0,330 Q260,360 520,340 T820,310" />`);
    parts.push(`<path class="map-street" d="M210,0 Q180,220 205,450" />`);
    parts.push(`<path class="map-street" d="M635,0 Q665,220 650,450" />`);

    if (state.presetKey === "normal") {
      // Lalbagh Botanical Garden patch (NW)
      parts.push(`<polygon class="map-park" points="180,35 335,28 360,118 280,145 195,120" />`);
      parts.push(`<text class="map-feature-label" x="275" y="54">Lalbagh Park</text>`);
      // Madiwala Lake accent (South-East near BTM / SilkBoard)
      parts.push(`<ellipse class="map-water" cx="535" cy="396" rx="52" ry="20" />`);
      parts.push(`<text class="map-feature-label map-water-label" x="535" y="400">Madiwala Lake</text>`);
      // Subtle neighborhood blocks
      parts.push(`<rect class="map-block" x="78" y="210" width="60" height="44" rx="5" />`);
      parts.push(`<rect class="map-block" x="560" y="75" width="76" height="44" rx="5" />`);
      parts.push(`<rect class="map-block" x="458" y="232" width="72" height="48" rx="5" />`);
      // Outer Ring Road dashed arc
      parts.push(`<path class="map-ring" d="M80,398 Q430,432 765,365" />`);
      // Faint sector labels
      parts.push(`<text class="map-sector-label" x="450" y="42">Central Bengaluru</text>`);
      parts.push(`<text class="map-sector-label" x="108" y="388">South-West</text>`);
      parts.push(`<text class="map-sector-label" x="724" y="68">East Corridor</text>`);
      parts.push(`<text class="map-sector-label" x="722" y="420">Outer Ring Rd</text>`);
    } else if (state.presetKey === "dead_end") {
      parts.push(`<rect class="map-zone-isolated" x="315" y="294" width="190" height="132" rx="14" />`);
      parts.push(`<text class="map-sector-label" x="410" y="314">No Connected Roads</text>`);
      parts.push(`<text class="map-sector-label" x="122" y="48">West Terminal</text>`);
      parts.push(`<text class="map-sector-label" x="410" y="48">Transit Corridor</text>`);
      parts.push(`<text class="map-sector-label" x="692" y="48">No-Through Zone</text>`);
    } else if (state.presetKey === "negative_cycle") {
      parts.push(`<polygon class="map-zone-danger" points="105,192 405,36 405,382" />`);
      parts.push(`<text class="map-sector-label" x="280" y="246">Negative Loop Zone</text>`);
      parts.push(`<text class="map-sector-label" x="688" y="48">Expressway Exit</text>`);
    } else {
      parts.push(`<text class="map-sector-label" x="410" y="38">Custom City Corridor</text>`);
    }

    els.svgMapBg.innerHTML = parts.join("");
  }

  // High-contrast layered SVG renderer:
  // map backdrop -> road casings -> congestion/active edges -> animated flow dots -> white weight pills -> nodes
  function renderGraph(snap, negNodes) {
    renderMapBackdrop();

    const V = state.names.length;
    const { inDeg, outDeg } = getDegrees();
    const negSet = new Set(negNodes);
    const activeUpd = getActiveUpdate(snap);

    const ikEdges = new Set();
    const kjEdges = new Set();
    const queryEdges = new Set();
    const queryNodeSet = new Set();

    if (activeUpd) {
      pathToEdgeSet(activeUpd.ikPath).forEach((e) => ikEdges.add(e));
      pathToEdgeSet(activeUpd.kjPath).forEach((e) => kjEdges.add(e));
    } else if (snap.k >= 0 && snap.updates.length > 0 && !state.highlightQuery) {
      for (const u of snap.updates) {
        pathToEdgeSet(u.ikPath).forEach((e) => ikEdges.add(e));
        pathToEdgeSet(u.kjPath).forEach((e) => kjEdges.add(e));
      }
    }

    const qAffected =
      negNodes.length > 0 && pathAffectedByNegCycle(snap.dist, state.queryFrom, state.queryTo);
    if (state.highlightQuery && !activeUpd && !qAffected) {
      const qPath = extractPath(snap.next, snap.dist, state.queryFrom, state.queryTo, V);
      if (qPath.length > 0) {
        qPath.forEach((n) => queryNodeSet.add(n));
        pathToEdgeSet(qPath).forEach((e) => queryEdges.add(e));
      }
    }

    const hasEdgeFocus = ikEdges.size > 0 || kjEdges.size > 0 || queryEdges.size > 0;

    els.svgEdgeCasings.innerHTML = "";
    els.svgEdges.innerHTML = "";
    els.svgFlowDots.innerHTML = "";
    els.svgEdgeLabels.innerHTML = "";

    for (let u = 0; u < V; u++) {
      for (let v = 0; v < V; v++) {
        if (!state.hasEdge[u][v]) continue;
        const w = state.adj[u][v];
        const key = `${u},${v}`;
        const isReverse = u !== v && state.hasEdge[v][u];

        const g = document.createElementNS(SVG_NS, "g");
        let cls = "edge-group";
        let casingCls = "edge-casing";
        let pillCls = "weight-pill";
        let marker = "url(#arrow-default)";
        let flowCls = "";

        if (negSet.has(u) && negSet.has(v) && w < 0) {
          cls += " edge-neg";
          pillCls += " pill-neg";
          marker = "url(#arrow-neg)";
          casingCls += " casing-active";
          flowCls = "flow-dot flow-dot-neg";
        } else if (ikEdges.has(key)) {
          cls += " edge-ik";
          pillCls += " pill-ik";
          marker = "url(#arrow-ik)";
          casingCls += " casing-active";
          flowCls = "flow-dot flow-dot-ik";
        } else if (kjEdges.has(key)) {
          cls += " edge-kj";
          pillCls += " pill-kj";
          marker = "url(#arrow-kj)";
          casingCls += " casing-active";
          flowCls = "flow-dot flow-dot-kj";
        } else if (queryEdges.has(key)) {
          cls += " edge-path";
          pillCls += " pill-path";
          marker = "url(#arrow-path)";
          casingCls += " casing-active";
          flowCls = "flow-dot flow-dot-path";
        } else if (negSet.has(u) && negSet.has(v) && snap.k === V - 1 && !hasEdgeFocus) {
          cls += " edge-neg";
          pillCls += " pill-neg";
          marker = "url(#arrow-neg)";
          casingCls += " casing-active";
          flowCls = "flow-dot flow-dot-neg";
        } else {
          // Subtle congestion tint based on travel time
          if (w >= 25) {
            cls += " cong-slow";
            marker = "url(#arrow-slow)";
          } else if (w >= 14) {
            cls += " cong-mod";
            marker = "url(#arrow-mod)";
          } else if (w >= 0) {
            cls += " cong-fast";
            marker = "url(#arrow-fast)";
          }
          if (hasEdgeFocus) {
            cls += " dimmed";
            casingCls += " dimmed";
            pillCls += " dimmed";
          }
        }
        g.setAttribute("class", cls);

        const p1 = state.positions[u];
        const p2 = state.positions[v];
        let dAttr = "";
        let lx = 0;
        let ly = 0;

        if (u === v) {
          const cx = p1.x;
          const cy = p1.y - NODE_RADIUS;
          dAttr = `M ${cx - 12} ${cy + 2} C ${cx - 34} ${cy - 52}, ${cx + 34} ${cy - 52}, ${cx + 12} ${cy + 2}`;
          lx = cx;
          ly = cy - 44;
        } else {
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const dist = Math.hypot(dx, dy) || 1;
          const ux = dx / dist;
          const uy = dy / dist;
          const nx = -uy;
          const ny = ux;

          const curve = isReverse ? (state.presetKey === "normal" && ((u === 0 && v === 3) || (u === 3 && v === 0)) ? 28 : 38) : 0;
          const mx = (p1.x + p2.x) / 2 + nx * curve;
          const my = (p1.y + p2.y) / 2 + ny * curve;

          const startDirX = mx - p1.x;
          const startDirY = my - p1.y;
          const startLen = Math.hypot(startDirX, startDirY) || 1;
          const sx = p1.x + (startDirX / startLen) * (NODE_RADIUS + 2);
          const sy = p1.y + (startDirY / startLen) * (NODE_RADIUS + 2);

          const endDirX = p2.x - mx;
          const endDirY = p2.y - my;
          const endLen = Math.hypot(endDirX, endDirY) || 1;
          const ex = p2.x - (endDirX / endLen) * (NODE_RADIUS + 6);
          const ey = p2.y - (endDirY / endLen) * (NODE_RADIUS + 6);

          if (isReverse) {
            dAttr = `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
            lx = 0.25 * sx + 0.5 * mx + 0.25 * ex;
            ly = 0.25 * sy + 0.5 * my + 0.25 * ey;
          } else {
            dAttr = `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)}`;
            let t = 0.5;
            if (state.presetKey === "negative_cycle" && u === 0 && v === 3) t = 0.72;
            if (state.presetKey === "normal" && u === 0 && v === 4) t = 0.56;
            lx = sx + (ex - sx) * t;
            ly = sy + (ey - sy) * t;
          }
        }

        // Road outer casing underneath edge
        if (state.viewMode === "map") {
          const casing = document.createElementNS(SVG_NS, "path");
          casing.setAttribute("class", casingCls);
          casing.setAttribute("d", dAttr);
          els.svgEdgeCasings.appendChild(casing);
        }

        const pathEl = document.createElementNS(SVG_NS, "path");
        pathEl.setAttribute("class", "edge-line");
        pathEl.setAttribute("d", dAttr);
        pathEl.setAttribute("marker-end", marker);
        g.appendChild(pathEl);
        els.svgEdges.appendChild(g);

        // Animated moving flow dots along active / winning / negative-cycle edges
        if (flowCls) {
          for (const begin of ["0s", "0.95s"]) {
            const dot = document.createElementNS(SVG_NS, "circle");
            dot.setAttribute("class", flowCls);
            dot.setAttribute("r", flowCls.includes("path") ? "5" : "4.2");
            const anim = document.createElementNS(SVG_NS, "animateMotion");
            anim.setAttribute("dur", flowCls.includes("neg") ? "1.6s" : "1.9s");
            anim.setAttribute("repeatCount", "indefinite");
            anim.setAttribute("begin", begin);
            anim.setAttribute("path", dAttr);
            dot.appendChild(anim);
            els.svgFlowDots.appendChild(dot);
          }
        }

        // Crisp white weight pill on top layer
        const pill = document.createElementNS(SVG_NS, "g");
        pill.setAttribute("class", pillCls);
        const wStr = String(w);
        const pw = Math.max(30, wStr.length * 8.5 + 14);
        const rect = document.createElementNS(SVG_NS, "rect");
        rect.setAttribute("x", (lx - pw / 2).toFixed(1));
        rect.setAttribute("y", (ly - 11.5).toFixed(1));
        rect.setAttribute("width", pw);
        rect.setAttribute("height", 23);
        pill.appendChild(rect);

        const text = document.createElementNS(SVG_NS, "text");
        text.setAttribute("x", lx.toFixed(1));
        text.setAttribute("y", ly.toFixed(1));
        text.textContent = wStr;
        pill.appendChild(text);
        els.svgEdgeLabels.appendChild(pill);
      }
    }

    // Render Nodes
    els.svgNodes.innerHTML = "";
    for (let i = 0; i < V; i++) {
      const p = state.positions[i];
      const g = document.createElementNS(SVG_NS, "g");
      let cls = "node-group";
      const isIsolated = inDeg[i] === 0 && outDeg[i] === 0;
      const isDeadEnd = inDeg[i] > 0 && outDeg[i] === 0;

      if (negSet.has(i)) cls += " is-neg";
      else if (snap.k === i) cls += " is-k";
      else if (activeUpd && activeUpd.i === i) cls += " is-i";
      else if (activeUpd && activeUpd.j === i) cls += " is-j";
      else if (queryNodeSet.has(i)) cls += " is-path";
      if (isIsolated || isDeadEnd) cls += " is-dead";

      g.setAttribute("class", cls);
      g.dataset.idx = String(i);
      g.setAttribute("transform", `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`);

      const halo = document.createElementNS(SVG_NS, "circle");
      halo.setAttribute("class", "node-halo");
      halo.setAttribute("r", NODE_RADIUS + 4);
      g.appendChild(halo);

      const circle = document.createElementNS(SVG_NS, "circle");
      circle.setAttribute("class", "node-circle");
      circle.setAttribute("r", NODE_RADIUS);
      g.appendChild(circle);

      const idxText = document.createElementNS(SVG_NS, "text");
      idxText.setAttribute("class", "node-idx");
      idxText.textContent = String(i);
      g.appendChild(idxText);

      // Barrier / Closed-road barricade icon next to dead ends (inDeg > 0, outDeg == 0)
      if (isDeadEnd) {
        const bx = NODE_RADIUS + 10;
        const by = -6;
        const barrier = document.createElementNS(SVG_NS, "g");
        barrier.setAttribute("transform", `translate(${bx}, ${by})`);
        barrier.innerHTML = `
          <rect x="0" y="0" width="24" height="11" rx="2" fill="#dc2626" stroke="#7f1d1d" stroke-width="1"></rect>
          <path d="M5,0 L9,0 L5,11 L1,11 z M14,0 L18,0 L14,11 L10,11 z" fill="#ffffff"></path>
          <line x1="4" y1="11" x2="4" y2="17" stroke="#475569" stroke-width="2"></line>
          <line x1="20" y1="11" x2="20" y2="17" stroke="#475569" stroke-width="2"></line>
        `;
        g.appendChild(barrier);
      }

      let badgeText = "";
      let badgeFill = "";
      if (snap.k === i) {
        badgeText = "k";
        badgeFill = "#d97706";
      } else if (activeUpd && activeUpd.i === i) {
        badgeText = "i";
        badgeFill = "#2563eb";
      } else if (activeUpd && activeUpd.j === i) {
        badgeText = "j";
        badgeFill = "#7c3aed";
      } else if (isIsolated) {
        badgeText = "ISO";
        badgeFill = "#64748b";
      } else if (isDeadEnd) {
        badgeText = "END";
        badgeFill = "#b45309";
      }

      if (badgeText) {
        const bw = badgeText.length > 1 ? 30 : 19;
        const br = document.createElementNS(SVG_NS, "rect");
        br.setAttribute("x", NODE_RADIUS - 8);
        br.setAttribute("y", -NODE_RADIUS - 7);
        br.setAttribute("width", bw);
        br.setAttribute("height", 17);
        br.setAttribute("rx", 8.5);
        br.setAttribute("fill", badgeFill);
        g.appendChild(br);

        const bt = document.createElementNS(SVG_NS, "text");
        bt.setAttribute("class", "node-tag");
        bt.setAttribute("x", NODE_RADIUS - 8 + bw / 2);
        bt.setAttribute("y", -NODE_RADIUS + 1.5);
        bt.textContent = badgeText;
        g.appendChild(bt);
      }

      const label = state.names[i];
      const lw = Math.max(60, label.length * 7.6 + 16);
      const lbg = document.createElementNS(SVG_NS, "rect");
      lbg.setAttribute("class", "node-label-bg");
      lbg.setAttribute("x", (-lw / 2).toFixed(1));
      lbg.setAttribute("y", NODE_RADIUS + 7);
      lbg.setAttribute("width", lw.toFixed(1));
      lbg.setAttribute("height", 21);
      g.appendChild(lbg);

      const lt = document.createElementNS(SVG_NS, "text");
      lt.setAttribute("class", "node-label");
      lt.setAttribute("x", 0);
      lt.setAttribute("y", NODE_RADIUS + 17.5);
      lt.textContent = label;
      g.appendChild(lt);

      g.addEventListener("pointerdown", onNodePointerDown);
      els.svgNodes.appendChild(g);
    }
  }

  function svgPointFromEvent(ev) {
    const pt = els.svg.createSVGPoint();
    pt.x = ev.clientX;
    pt.y = ev.clientY;
    const ctm = els.svg.getScreenCTM();
    return ctm ? pt.matrixTransform(ctm.inverse()) : { x: 0, y: 0 };
  }

  function onNodePointerDown(ev) {
    const idx = Number(ev.currentTarget.dataset.idx);
    if (Number.isNaN(idx)) return;
    state.dragIdx = idx;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    ev.preventDefault();
  }

  els.svg.addEventListener("pointermove", (ev) => {
    if (state.dragIdx === null) return;
    const p = svgPointFromEvent(ev);
    const padX = 56;
    const padY = 46;
    state.positions[state.dragIdx] = {
      x: Math.max(padX, Math.min(820 - padX, p.x)),
      y: Math.max(padY, Math.min(450 - padY - 14, p.y))
    };
    const snap = state.snapshots[state.stepIndex];
    renderGraph(snap, getNegCycleNodes(snap.dist));
  });

  window.addEventListener("pointerup", () => {
    state.dragIdx = null;
  });

  function renderQueryResult(snap, negNodes) {
    const u = state.queryFrom;
    const v = state.queryTo;
    const V = state.names.length;
    const d = snap.dist[u][v];

    if (d === INF || snap.next[u][v] === -1) {
      els.queryResult.innerHTML = `
        <div class="route-summary">
          <span class="inf-badge">INF</span>
          <strong>No route from [${u}] ${escapeHtml(state.names[u])} to [${v}] ${escapeHtml(state.names[v])}.</strong>
        </div>`;
      return;
    }

    if (negNodes.length > 0 && pathAffectedByNegCycle(snap.dist, u, v)) {
      els.queryResult.innerHTML = `
        <div class="route-summary" style="color:#991b1b">
          <strong>Route [${u}] ${escapeHtml(state.names[u])} &rarr; [${v}] ${escapeHtml(state.names[v])} is affected by a negative cycle.</strong>
          <span>No finite minimum travel time exists.</span>
        </div>`;
      return;
    }

    const path = extractPath(snap.next, snap.dist, u, v, V);
    const chips = path
      .map((n) => `<span class="route-chip">[${n}] ${escapeHtml(state.names[n])}</span>`)
      .join(`<span class="route-arrow">&rarr;</span>`);

    const direct = state.adj[u][v];
    let savingHtml = "";
    if (u !== v && direct !== INF && d < direct) {
      savingHtml = `<span class="route-saving">Direct was ${direct} min &mdash; saved ${direct - d} min</span>`;
    } else if (u !== v && direct === INF && path.length > 2) {
      savingHtml = `<span class="route-saving">Multi-hop detour</span>`;
    }

    const hops = [];
    for (let i = 0; i < path.length - 1; i++) {
      hops.push(`next[${path[i]}][${v}]=${path[i + 1]}`);
    }

    els.queryResult.innerHTML = `
      <div class="route-chips">${chips}</div>
      <div class="route-summary">
        <span class="route-total">Total: ${d} min</span>
        ${savingHtml}
      </div>
      ${hops.length > 0 ? `<div class="route-hops">next[][] trace: ${hops.join(" &rarr; ")}</div>` : `<div class="route-hops">Self-loop (0 min)</div>`}
    `;
  }

  function renderQ1() {
    const V = state.names.length;
    let chips = `
      <span class="stat-badge"><strong>V =</strong> ${V}</span>
      <span class="stat-badge"><strong>Roads =</strong> ${state.rawEdgeEvents.length}</span>
    `;
    if (state.duplicatesReplaced > 0 || state.duplicatesIgnored > 0) {
      chips += `<span class="stat-badge stat-accent">Duplicates: ${state.duplicatesReplaced} kept min, ${state.duplicatesIgnored} ignored</span>`;
    }
    els.q1Meta.innerHTML = chips;
    els.q1Matrix.innerHTML = buildMatrixHtml(state.adj, null, null, -1, false);
    bindMatrixHover(els.q1Matrix);
  }

  function renderQ2(snap) {
    if (snap.k === -1) {
      els.q2KBadge.textContent = "k = \u2013 (Initial)";
      els.q2Updates.innerHTML = `<div class="card-desc" style="margin:0">Click <strong>Next (k)</strong> or <strong>Play</strong> to see each detour tested.</div>`;
      return;
    }

    els.q2KBadge.textContent = `k = ${snap.k}: ${state.names[snap.k]}`;
    if (snap.updates.length === 0) {
      els.q2Updates.innerHTML = `<div class="card-desc" style="margin:0">No shorter path found through <strong>${escapeHtml(state.names[snap.k])}</strong>.</div>`;
      return;
    }

    els.q2Updates.innerHTML = snap.updates
      .map((u, idx) => {
        const oldStr = u.oldDist === INF ? "INF" : u.oldDist;
        const selected = state.selectedUpdateIdx === idx ? " selected" : "";
        return `
          <button type="button" class="update-item${selected}" data-upd-idx="${idx}">
            <span><strong>${escapeHtml(state.names[u.i])}</strong> &rarr; <strong>${escapeHtml(state.names[u.j])}</strong> via ${escapeHtml(state.names[u.k])} (${u.dik}+${u.dkj})</span>
            <span class="update-delta">${oldStr} &rarr; ${u.newDist}</span>
          </button>
        `;
      })
      .join("");

    els.q2Updates.querySelectorAll(".update-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.updIdx);
        state.selectedUpdateIdx = state.selectedUpdateIdx === idx ? null : idx;
        renderAll();
      });
    });
  }

  function renderQ3(snap, negNodes) {
    const isFinal = state.stepIndex === state.snapshots.length - 1;
    els.q3Title.textContent = isFinal
      ? "Final Shortest-Distance Matrix"
      : `Distances After k = ${snap.k} (${state.names[snap.k]})`;
    els.q3StageBadge.textContent = isFinal
      ? "Final"
      : snap.k === -1
        ? "Initial"
        : `Step ${state.stepIndex}/${state.snapshots.length - 1}`;

    if (negNodes.length > 0) {
      const details = negNodes
        .map((i) => `<code>[${i}] ${escapeHtml(state.names[i])}</code> (${snap.dist[i][i]})`)
        .join(", ");
      els.q3NegAlert.classList.remove("hidden");
      els.q3NegAlert.innerHTML = `<strong>Negative cycle detected!</strong> <code>dist[i][i] &lt; 0</code> at: ${details}. Distances through this cycle are invalid.`;
    } else {
      els.q3NegAlert.classList.add("hidden");
    }

    els.q3Matrix.innerHTML = buildMatrixHtml(
      snap.dist,
      state.adj,
      snap.updatedKeys,
      snap.k,
      true
    );
    bindMatrixHover(els.q3Matrix);

    els.q3Matrix.querySelectorAll("td.cell-clickable").forEach((td) => {
      td.addEventListener("click", () => {
        state.queryFrom = Number(td.dataset.i);
        state.queryTo = Number(td.dataset.j);
        state.selectedUpdateIdx = null;
        els.queryFrom.value = String(state.queryFrom);
        els.queryTo.value = String(state.queryTo);
        renderAll();
      });
    });
  }

  // Full non-truncated matrix headers with wrapped index + full junction name
  function buildMatrixHtml(mat, initialMat, updatedKeys, activeK, clickable) {
    const V = state.names.length;
    let html = `<table class="matrix-table"><thead><tr><th class="row-hdr">From \\ To</th>`;
    for (let j = 0; j < V; j++) {
      const kCls = j === activeK ? " hdr-k" : "";
      html += `<th class="col-hdr${kCls}" data-col="${j}"><span class="col-idx">[${j}]</span>${escapeHtml(state.names[j])}</th>`;
    }
    html += `</tr></thead><tbody>`;

    for (let i = 0; i < V; i++) {
      const kCls = i === activeK ? " hdr-k" : "";
      html += `<tr><th class="row-hdr${kCls}" data-row="${i}"><span class="col-idx">[${i}]</span>${escapeHtml(state.names[i])}</th>`;
      for (let j = 0; j < V; j++) {
        const val = mat[i][j];
        const classes = [];
        if (clickable) classes.push("cell-clickable");

        let inner = "";
        let title = `${state.names[i]} -> ${state.names[j]}`;

        if (val === INF) {
          classes.push("cell-inf");
          inner = `<span class="inf-badge">INF</span>`;
          title += ": unreachable (INF)";
        } else {
          if (i === j && val < 0) {
            classes.push("cell-neg");
            title += `: negative cycle (${val})`;
          } else if (i === j) {
            classes.push("cell-diag");
          }
          if (initialMat && val < initialMat[i][j]) {
            classes.push("cell-improved");
            const oldStr = initialMat[i][j] === INF ? "INF" : initialMat[i][j];
            inner = `${val}<span class="delta-badge">${oldStr} &rarr; ${val}</span>`;
            title += `: improved from ${oldStr} to ${val}`;
          } else {
            inner = `${val}`;
          }
        }

        if (updatedKeys && updatedKeys.has(`${i},${j}`)) {
          classes.push("cell-updated-now");
        }

        html += `<td class="${classes.join(" ")}" data-i="${i}" data-j="${j}" title="${escapeHtml(title)}">${inner}</td>`;
      }
      html += `</tr>`;
    }

    html += `</tbody></table>`;
    return html;
  }

  // Crosshair row/column hover highlight
  function bindMatrixHover(container) {
    const table = container.querySelector("table.matrix-table");
    if (!table) return;
    const clear = () => {
      table.querySelectorAll(".rc-hover, .rc-hover-hdr, .rc-hover-cell").forEach((el) => {
        el.classList.remove("rc-hover", "rc-hover-hdr", "rc-hover-cell");
      });
    };
    table.querySelectorAll("td").forEach((td) => {
      td.addEventListener("mouseenter", () => {
        clear();
        const r = td.dataset.i;
        const c = td.dataset.j;
        td.classList.add("rc-hover-cell");
        table.querySelectorAll(`td[data-i="${r}"], td[data-j="${c}"]`).forEach((x) => {
          x.classList.add("rc-hover");
        });
        const rh = table.querySelector(`th.row-hdr[data-row="${r}"]`);
        const ch = table.querySelector(`th.col-hdr[data-col="${c}"]`);
        if (rh) rh.classList.add("rc-hover-hdr");
        if (ch) ch.classList.add("rc-hover-hdr");
      });
    });
    table.addEventListener("mouseleave", clear);
  }

  function renderQ4(finalSnap) {
    const V = state.names.length;
    const { inDeg, outDeg } = getDegrees();
    const pairs = [];

    for (let i = 0; i < V; i++) {
      for (let j = 0; j < V; j++) {
        if (i === j) continue;
        if (finalSnap.dist[i][j] === INF) {
          let reason = "One-way only";
          let tagClass = "reason-oneway";
          if ((inDeg[i] === 0 && outDeg[i] === 0) || (inDeg[j] === 0 && outDeg[j] === 0)) {
            reason = "Isolated junction";
            tagClass = "reason-isolated";
          } else if (outDeg[i] === 0 || inDeg[j] === 0) {
            reason = "One-way dead end";
            tagClass = "reason-deadend";
          }
          pairs.push({ i, j, reason, tagClass });
        }
      }
    }

    els.q4CountBadge.textContent = `${pairs.length} ${pairs.length === 1 ? "pair" : "pairs"}`;
    if (pairs.length === 0) {
      els.q4List.innerHTML = `<div class="all-reachable-ok">None &mdash; strongly connected! Every junction can reach every other junction.</div>`;
      return;
    }

    els.q4List.innerHTML = pairs
      .map(
        (p) => `
        <div class="unreach-item">
          <span class="unreach-pair">[${p.i}] ${escapeHtml(state.names[p.i])} &rarr; [${p.j}] ${escapeHtml(state.names[p.j])}</span>
          <span class="reason-tag ${p.tagClass}">${p.reason}</span>
        </div>`
      )
      .join("");
  }

  function stopPlayback() {
    state.playing = false;
    clearInterval(state.playTimer);
    state.playTimer = null;
    if (els.btnPlay) {
      els.btnPlay.innerHTML = "&#9654; Play";
    }
  }

  function startPlayback() {
    if (state.stepIndex >= state.snapshots.length - 1) {
      state.stepIndex = 0;
      state.selectedUpdateIdx = null;
      renderAll();
    }
    state.playing = true;
    const ms = Number(els.speedSelect.value) || 1400;
    clearInterval(state.playTimer);
    state.playTimer = setInterval(() => {
      if (state.stepIndex < state.snapshots.length - 1) {
        state.stepIndex++;
        state.selectedUpdateIdx = null;
        renderAll();
      } else {
        stopPlayback();
        renderPlaybackBar(state.snapshots[state.stepIndex]);
      }
    }, ms);
    renderPlaybackBar(state.snapshots[state.stepIndex]);
  }

  function renderEditorLists() {
    if (state.rawEdgeEvents.length === 0) {
      els.roadsList.innerHTML = `<p class="form-note">No roads yet. Add one above.</p>`;
    } else {
      els.roadsList.innerHTML = state.rawEdgeEvents
        .map(
          (e, idx) => `
          <div class="editor-row">
            <span><strong>[${e.u}] ${escapeHtml(state.names[e.u])}</strong> &rarr; <strong>[${e.v}] ${escapeHtml(state.names[e.v])}</strong></span>
            <div style="display:flex;align-items:center;gap:6px">
              <input type="number" step="1" class="weight-edit" data-ridx="${idx}" value="${e.w}" aria-label="Road weight">
              <button type="button" class="btn btn-danger" data-del-road="${idx}">Delete</button>
            </div>
          </div>`
        )
        .join("");

      els.roadsList.querySelectorAll(".weight-edit").forEach((inp) => {
        inp.addEventListener("change", () => {
          const idx = Number(inp.dataset.ridx);
          const val = Number(inp.value);
          if (!Number.isInteger(val) || val >= INF || val <= -INF) {
            showToast(`Weight must be an integer strictly between -${INF} and ${INF}.`);
            inp.value = String(state.rawEdgeEvents[idx].w);
            return;
          }
          state.rawEdgeEvents[idx].w = val;
          state.presetKey = "custom";
          recomputeGraph();
          state.stepIndex = state.snapshots.length - 1;
          renderAll();
          showToast("Road weight updated (keeping minimum for parallel edges).");
        });
      });

      els.roadsList.querySelectorAll("[data-del-road]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.delRoad);
          state.rawEdgeEvents.splice(idx, 1);
          state.presetKey = "custom";
          recomputeGraph();
          state.stepIndex = state.snapshots.length - 1;
          renderEditorLists();
          renderAll();
          showToast("Road deleted.");
        });
      });
    }

    els.junctionsList.innerHTML = state.names
      .map(
        (name, idx) => `
        <div class="editor-row">
          <div style="display:flex;align-items:center;gap:8px;flex:1">
            <code>[${idx}]</code>
            <input type="text" maxlength="63" class="name-edit" data-jidx="${idx}" value="${escapeHtml(name)}" style="flex:1">
          </div>
          <button type="button" class="btn btn-danger" data-del-junction="${idx}" ${state.names.length <= 1 ? "disabled" : ""}>Delete</button>
        </div>`
      )
      .join("");

    els.junctionsList.querySelectorAll(".name-edit").forEach((inp) => {
      inp.addEventListener("change", () => {
        const idx = Number(inp.dataset.jidx);
        const clean = inp.value.trim();
        if (!clean) {
          inp.value = state.names[idx];
          return;
        }
        state.names[idx] = clean;
        state.presetKey = "custom";
        syncSelectOptions();
        renderEditorLists();
        renderAll();
      });
    });

    els.junctionsList.querySelectorAll("[data-del-junction]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.names.length <= 1) return;
        const idx = Number(btn.dataset.delJunction);
        state.names.splice(idx, 1);
        state.positions.splice(idx, 1);
        state.rawEdgeEvents = state.rawEdgeEvents
          .filter((e) => e.u !== idx && e.v !== idx)
          .map((e) => ({
            u: e.u > idx ? e.u - 1 : e.u,
            v: e.v > idx ? e.v - 1 : e.v,
            w: e.w
          }));
        state.presetKey = "custom";
        recomputeGraph();
        state.stepIndex = state.snapshots.length - 1;
        syncSelectOptions();
        renderEditorLists();
        renderAll();
        showToast("Junction removed.");
      });
    });
  }

  function openModal() {
    stopPlayback();
    syncSelectOptions();
    renderEditorLists();
    els.modal.classList.remove("hidden");
  }

  function closeModal() {
    els.modal.classList.add("hidden");
  }

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => loadPreset(btn.dataset.preset));
  });

  document.querySelectorAll(".view-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.view;
      if (mode === state.viewMode) return;
      state.viewMode = mode;
      document.querySelectorAll(".view-btn").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      if (PRESETS[state.presetKey]) {
        state.positions = getPresetPositions(state.presetKey);
      }
      renderAll();
    });
  });

  els.btnReset.addEventListener("click", () => {
    stopPlayback();
    state.stepIndex = 0;
    state.selectedUpdateIdx = null;
    renderAll();
  });

  els.btnPrev.addEventListener("click", () => {
    stopPlayback();
    if (state.stepIndex > 0) {
      state.stepIndex--;
      state.selectedUpdateIdx = null;
      renderAll();
    }
  });

  els.btnNext.addEventListener("click", () => {
    stopPlayback();
    if (state.stepIndex < state.snapshots.length - 1) {
      state.stepIndex++;
      state.selectedUpdateIdx = null;
      renderAll();
    }
  });

  els.btnFinal.addEventListener("click", () => {
    stopPlayback();
    state.stepIndex = state.snapshots.length - 1;
    state.selectedUpdateIdx = null;
    renderAll();
  });

  els.btnPlay.addEventListener("click", () => {
    if (state.playing) {
      stopPlayback();
      renderPlaybackBar(state.snapshots[state.stepIndex]);
    } else {
      startPlayback();
    }
  });

  els.speedSelect.addEventListener("change", () => {
    if (state.playing) startPlayback();
  });

  els.queryFrom.addEventListener("change", () => {
    state.queryFrom = Number(els.queryFrom.value);
    state.selectedUpdateIdx = null;
    renderAll();
  });

  els.queryTo.addEventListener("change", () => {
    state.queryTo = Number(els.queryTo.value);
    state.selectedUpdateIdx = null;
    renderAll();
  });

  els.btnSwap.addEventListener("click", () => {
    const tmp = state.queryFrom;
    state.queryFrom = state.queryTo;
    state.queryTo = tmp;
    els.queryFrom.value = String(state.queryFrom);
    els.queryTo.value = String(state.queryTo);
    state.selectedUpdateIdx = null;
    renderAll();
  });

  els.chkHighlightQuery.addEventListener("change", () => {
    state.highlightQuery = els.chkHighlightQuery.checked;
    renderAll();
  });

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab;
      state.activeTab = tab;
      document.querySelectorAll(".tab-btn").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      document.querySelectorAll(".rubric-card").forEach((card) => {
        card.classList.toggle("hidden", tab !== "all" && card.dataset.card !== tab);
      });
    });
  });

  document.querySelectorAll(".btn-copy").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent);
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = "Copy";
        }, 1500);
      } catch {
        showToast("Clipboard blocked — select text and copy manually.");
      }
    });
  });

  function toggleVivaMode() {
    state.vivaMode = !state.vivaMode;
    document.body.classList.toggle("viva-mode", state.vivaMode);
    els.btnViva.classList.toggle("active", state.vivaMode);
    els.btnViva.textContent = state.vivaMode ? "Exit Viva Mode" : "Viva Mode";
    if (state.vivaMode && state.activeTab !== "all") {
      document.querySelector('.tab-btn[data-tab="all"]').click();
    }
  }
  els.btnViva.addEventListener("click", toggleVivaMode);

  els.btnEdit.addEventListener("click", openModal);
  els.btnCloseModal.addEventListener("click", closeModal);
  els.modal.addEventListener("click", (ev) => {
    if (ev.target === els.modal) closeModal();
  });

  document.querySelectorAll(".modal-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".modal-tab").forEach((b) => b.classList.toggle("active", b === btn));
      const mtab = btn.dataset.mtab;
      document.getElementById("mtab-roads").classList.toggle("hidden", mtab !== "roads");
      document.getElementById("mtab-junctions").classList.toggle("hidden", mtab !== "junctions");
    });
  });

  els.formAddRoad.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const u = Number(els.roadFrom.value);
    const v = Number(els.roadTo.value);
    const w = Number(els.roadWeight.value);
    if (!Number.isInteger(w) || w >= INF || w <= -INF) {
      showToast(`Weight must be an integer strictly between -${INF} and ${INF}.`);
      return;
    }

    const hadEdge = state.hasEdge[u][v];
    const prevW = state.adj[u][v];
    state.rawEdgeEvents.push({ u, v, w });
    state.presetKey = "custom";
    recomputeGraph();
    state.stepIndex = state.snapshots.length - 1;
    els.roadWeight.value = "";
    renderEditorLists();
    renderAll();

    if (hadEdge) {
      if (w < prevW) {
        showToast(`Duplicate ${state.names[u]} → ${state.names[v]}: replaced ${prevW} with shorter ${w} min!`);
      } else {
        showToast(`Duplicate ${state.names[u]} → ${state.names[v]}: kept shorter ${prevW} min (ignored ${w}).`);
      }
    } else {
      showToast(`Added road ${state.names[u]} → ${state.names[v]} (${w} min).`);
    }
  });

  els.formAddJunction.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const name = els.junctionName.value.trim();
    if (!name) return;
    const V = state.names.length;
    const angle = (2 * Math.PI * V) / Math.max(6, V + 1);
    state.names.push(name);
    state.positions.push({
      x: Math.round(410 + 230 * Math.cos(angle)),
      y: Math.round(220 + 135 * Math.sin(angle))
    });
    state.presetKey = "custom";
    els.junctionName.value = "";
    recomputeGraph();
    state.stepIndex = state.snapshots.length - 1;
    syncSelectOptions();
    renderEditorLists();
    renderAll();
    showToast(`Added junction [${V}] ${name}.`);
  });

  window.addEventListener("keydown", (ev) => {
    if (ev.target.tagName === "INPUT" || ev.target.tagName === "SELECT" || ev.target.tagName === "TEXTAREA") {
      return;
    }
    if (ev.key === "Escape") {
      if (!els.modal.classList.contains("hidden")) closeModal();
      else if (state.vivaMode) toggleVivaMode();
    } else if (ev.key === " ") {
      ev.preventDefault();
      els.btnPlay.click();
    } else if (ev.key === "ArrowRight") {
      ev.preventDefault();
      els.btnNext.click();
    } else if (ev.key === "ArrowLeft") {
      ev.preventDefault();
      els.btnPrev.click();
    } else if (ev.key === "v" || ev.key === "V") {
      toggleVivaMode();
    }
  });

  loadPreset("normal");
})();
