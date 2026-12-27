# Q6: All-Pairs Shortest Paths for a City Traffic Network

Standalone C11 CLI tool implementing the **Floyd-Warshall** algorithm on a directed, weighted city traffic network using an adjacency matrix and path reconstruction matrix (`next[][]`).

## Folder Structure

```text
q6-traffic-prototype/
├── traffic_apsp.c
├── Makefile
├── README.md
└── tests/
    ├── normal.txt
    ├── dead_end.txt
    └── negative_cycle.txt
```

## Features

- **Pure C11, zero external libraries** — compiles cleanly with `gcc -std=c11 -Wall -Wextra -O2`.
- **Adjacency Matrix Representation** — named junctions (`0..V-1`) and directed weighted roads (travel time in minutes).
- **Floyd-Warshall APSP** — $O(V^3)$ time and $O(V^2)$ space using `INF = 1000000000` with explicit reachability and signed-overflow checks before adding distances.
- **Duplicate Parallel Roads** — automatically keeps the minimum travel-time weight.
- **Path Reconstruction (`next[][]`)** — supports optional interactive junction-by-junction shortest-route queries (`u -> v`) and stops safely if a query is affected by a negative cycle.
- **Full Reporting** — prints the initial adjacency matrix, final shortest-distance matrix (`INF` for unreachable pairs), all unreachable directed pairs (`i != j`), and negative-cycle warnings (`dist[i][i] < 0`).
- **Flexible Input** — works identically with interactive `stdin` and redirected files.

## Build & Run

```bash
make
make test
make clean
```

To compile manually without `make`:

```bash
gcc -std=c11 -Wall -Wextra -O2 -o traffic_apsp traffic_apsp.c
./traffic_apsp < tests/normal.txt
```

## Input Format

```text
<V>
<junction_name_0>
...
<junction_name_V-1>
<E>
<u> <v> <weight>
...
```

After printing the report, the program accepts optional route queries as `<u> <v>` (using indices `0..V-1`). Enter `q` (or `-1 -1`) to quit, or let redirected input end at EOF.

## Test Cases

- `tests/normal.txt` — 5-junction Bengaluru dataset (`Jayanagar`, `Lalbagh`, `Koramangala`, `BTM_Layout`, `SilkBoard`). Demonstrates Floyd-Warshall improving direct road `0 -> 4` (30 min) to detour `0 -> 3 -> 4` (18 min) and handles the one-way link `Lalbagh -> Koramangala` (15 min).
- `tests/dead_end.txt` — 5-junction network containing a one-way dead end (`DeadEnd_CulDeSac`) and a completely isolated junction (`Isolated_Depot`).
- `tests/negative_cycle.txt` — 4-junction network containing negative cycle `Hub_A -> Hub_B -> Hub_C -> Hub_A` (total weight `-1`) to verify detection and warning output.
