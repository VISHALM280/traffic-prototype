# Q6 Demo UI — City Traffic Network (All-Pairs Shortest Paths)

Offline, zero-dependency, vanilla HTML/CSS/JavaScript web interface for presenting and exploring the **Q6 Floyd-Warshall** C11 prototype (`../traffic_apsp.c`).

> **Note:** The core C11 submission (`../traffic_apsp.c`, `../Makefile`, and `../tests/*.txt`) is untouched.

## One-Command Launch

From inside `G:\q6-traffic-prototype\demo-ui\`:

```powershell
python -m http.server 8000
```

Then open in your browser:

```text
http://localhost:8000
```

*(If `python` isn't mapped on Windows, run `py -m http.server 8000` instead.)*

## Features

- **Preset Switcher (mirrors `../tests/`):**
  - `Bengaluru Normal` (`Jayanagar`, `Lalbagh`, `Koramangala`, `BTM_Layout`, `SilkBoard` — highlights `0 → 4` improving from `30` to `18` min via `BTM_Layout`).
  - `Dead End & Isolated` (`DeadEnd_CulDeSac` one-way dead end + `Isolated_Depot`).
  - `Negative Cycle` (`Hub_A → Hub_B → Hub_C → Hub_A`, cycle weight `-1`).
- **Graph Editing:** Add/rename/delete junctions and add/edit/delete directed weighted roads. Duplicate parallel roads keep the minimum weight, matching `traffic_apsp.c`.
- **Interactive SVG Graph & Playback:** Drag junctions, step backward/forward by intermediate vertex `k`, Play/Pause with speed control, Reset, or Jump to Final. Click any update row in Q2 to highlight its `(i → k)` and `(k → j)` legs.
- **Route Query (`next[][]`):** Pick any source and destination (or click any matrix cell) to trace the reconstructed path and total travel time.
- **Q6 Answers & Rubric Panel:** Always-accessible Q1–Q4 tabs/cards with initial matrix, embedded read-only C11 code snippets, Floyd-Warshall formula and overflow guard notes, final distance matrix with improved-cell deltas and negative-cycle alerts, and categorized unreachable directed pairs.
- **Viva / Presentation Mode (`V` key or button):** Hides editing controls and enlarges the graph, matrices, and Q1–Q4 cards for classroom projection.

## Keyboard Shortcuts

- `Space` — Play / Pause Floyd-Warshall playback
- `←` / `→` — Step back / forward by `k`
- `V` — Toggle Viva / Presentation Mode
- `Esc` — Close modal or exit Viva Mode
