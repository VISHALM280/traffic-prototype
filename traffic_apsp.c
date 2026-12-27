#include <errno.h>
#include <limits.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define INF 1000000000LL
#define MAX_NAME_LEN 64

/* Helper macro for indexing a flat V x V matrix. */
#define IDX(i, j, n) ((size_t)(i) * (size_t)(n) + (size_t)(j))

typedef struct {
    int V;
    char (*names)[MAX_NAME_LEN];
    long long *adj;
    long long *dist;
    int *next;
    unsigned char *has_edge;
} TrafficGraph;

static void free_graph(TrafficGraph *g) {
    if (!g) {
        return;
    }
    free(g->names);
    free(g->adj);
    free(g->dist);
    free(g->next);
    free(g->has_edge);
    g->names = NULL;
    g->adj = NULL;
    g->dist = NULL;
    g->next = NULL;
    g->has_edge = NULL;
    g->V = 0;
}

static int init_graph(TrafficGraph *g, int V) {
    size_t cells;
    size_t i, j;

    memset(g, 0, sizeof(*g));
    if (V <= 0) {
        fprintf(stderr, "Error: Number of junctions V must be positive.\n");
        return 0;
    }

    if ((size_t)V > SIZE_MAX / (size_t)V) {
        fprintf(stderr, "Error: Graph size V=%d is too large.\n", V);
        return 0;
    }
    cells = (size_t)V * (size_t)V;

    g->V = V;
    g->names = malloc((size_t)V * sizeof(*g->names));
    g->adj = malloc(cells * sizeof(*g->adj));
    g->dist = malloc(cells * sizeof(*g->dist));
    g->next = malloc(cells * sizeof(*g->next));
    g->has_edge = calloc(cells, sizeof(*g->has_edge));

    if (!g->names || !g->adj || !g->dist || !g->next || !g->has_edge) {
        fprintf(stderr, "Error: Memory allocation failed.\n");
        free_graph(g);
        return 0;
    }

    for (i = 0; i < (size_t)V; i++) {
        for (j = 0; j < (size_t)V; j++) {
            size_t k = IDX(i, j, V);
            if (i == j) {
                g->adj[k] = 0;
                g->dist[k] = 0;
                g->next[k] = (int)i;
            } else {
                g->adj[k] = INF;
                g->dist[k] = INF;
                g->next[k] = -1;
            }
        }
    }

    return 1;
}

static int can_add_safely(long long a, long long b) {
    if (b > 0 && a > LLONG_MAX - b) {
        return 0;
    }
    if (b < 0 && a < LLONG_MIN - b) {
        return 0;
    }
    return 1;
}

static int read_graph(TrafficGraph *g) {
    int V, E;
    int i;
    int duplicates_replaced = 0;
    int duplicates_ignored = 0;

    printf("=== Q6: City Traffic Network (All-Pairs Shortest Paths) ===\n");
    printf("Input format: V, V junction names, E, then E lines of \"u v w\" (0-indexed).\n");
    fflush(stdout);

    if (scanf("%d", &V) != 1 || V <= 0) {
        fprintf(stderr, "Error: Invalid or missing junction count V.\n");
        return 0;
    }

    if (!init_graph(g, V)) {
        return 0;
    }

    for (i = 0; i < V; i++) {
        /* Width matches MAX_NAME_LEN - 1 (63). */
        if (scanf("%63s", g->names[i]) != 1) {
            fprintf(stderr, "Error: Missing junction name for index %d.\n", i);
            free_graph(g);
            return 0;
        }
    }

    if (scanf("%d", &E) != 1 || E < 0) {
        fprintf(stderr, "Error: Invalid or missing road count E.\n");
        free_graph(g);
        return 0;
    }

    for (i = 0; i < E; i++) {
        int u, v;
        long long w;
        size_t pos;

        if (scanf("%d %d %lld", &u, &v, &w) != 3) {
            fprintf(stderr, "Error: Invalid or missing road entry #%d.\n", i + 1);
            free_graph(g);
            return 0;
        }
        if (u < 0 || u >= V || v < 0 || v >= V) {
            fprintf(stderr,
                    "Error: Road #%d (%d -> %d) has out-of-range junction index (valid: 0..%d).\n",
                    i + 1, u, v, V - 1);
            free_graph(g);
            return 0;
        }
        if (w >= INF || w <= -INF) {
            fprintf(stderr,
                    "Error: Road #%d weight %lld must be strictly between -%lld and %lld.\n",
                    i + 1, w, INF, INF);
            free_graph(g);
            return 0;
        }

        pos = IDX(u, v, V);

        /* Keep minimum weight for duplicate parallel roads. */
        if (g->has_edge[pos]) {
            if (w < g->adj[pos]) {
                g->adj[pos] = w;
                g->dist[pos] = w;
                g->next[pos] = v;
                duplicates_replaced++;
            } else {
                duplicates_ignored++;
            }
        } else {
            g->has_edge[pos] = 1;
            if (w < g->adj[pos]) {
                g->adj[pos] = w;
                g->dist[pos] = w;
                g->next[pos] = v;
            }
        }
    }

    printf("\nLoaded %d junctions and %d directed road entries", V, E);
    if (duplicates_replaced > 0 || duplicates_ignored > 0) {
        printf(" (duplicates: %d replaced with shorter road, %d ignored)",
               duplicates_replaced, duplicates_ignored);
    }
    printf(".\n");

    printf("\nJunctions:\n");
    for (i = 0; i < V; i++) {
        printf("  %d: %s\n", i, g->names[i]);
    }

    return 1;
}

static void floyd_warshall(TrafficGraph *g) {
    int n = g->V;
    int k, i, j;

    for (k = 0; k < n; k++) {
        for (i = 0; i < n; i++) {
            long long dik = g->dist[IDX(i, k, n)];
            if (dik == INF) {
                continue;
            }
            for (j = 0; j < n; j++) {
                long long dkj = g->dist[IDX(k, j, n)];
                long long candidate;
                size_t ij;

                if (dkj == INF) {
                    continue;
                }
                /* Prevent signed integer overflow before adding distances. */
                if (!can_add_safely(dik, dkj)) {
                    continue;
                }
                candidate = dik + dkj;
                ij = IDX(i, j, n);
                if (candidate < g->dist[ij]) {
                    g->dist[ij] = candidate;
                    g->next[ij] = g->next[IDX(i, k, n)];
                }
            }
        }
    }
}

static int compute_col_width(const TrafficGraph *g, const long long *matrix) {
    int n = g->V;
    int max_w = 3; /* Minimum width for "INF" */
    int i, j;
    char buf[32];

    for (i = 0; i < n; i++) {
        int len = (int)strlen(g->names[i]);
        if (len > max_w) {
            max_w = len;
        }
    }
    for (i = 0; i < n; i++) {
        for (j = 0; j < n; j++) {
            long long val = matrix[IDX(i, j, n)];
            if (val != INF) {
                int len = snprintf(buf, sizeof(buf), "%lld", val);
                if (len > max_w) {
                    max_w = len;
                }
            }
        }
    }
    return max_w + 2;
}

static void print_matrix(const TrafficGraph *g, const char *title, const long long *matrix) {
    int n = g->V;
    int label_w = 0;
    int col_w = compute_col_width(g, matrix);
    int i, j;

    for (i = 0; i < n; i++) {
        int len = (int)strlen(g->names[i]);
        if (len > label_w) {
            label_w = len;
        }
    }
    if (label_w < 8) {
        label_w = 8;
    }

    printf("\n%s:\n", title);
    printf("%*s", label_w + 2, "");
    for (j = 0; j < n; j++) {
        printf("%*s", col_w, g->names[j]);
    }
    printf("\n");

    printf("%*s", label_w + 2, "");
    for (j = 0; j < n * col_w; j++) {
        putchar('-');
    }
    printf("\n");

    for (i = 0; i < n; i++) {
        printf("%-*s |", label_w, g->names[i]);
        for (j = 0; j < n; j++) {
            long long val = matrix[IDX(i, j, n)];
            if (val == INF) {
                printf("%*s", col_w, "INF");
            } else {
                printf("%*lld", col_w, val);
            }
        }
        printf("\n");
    }
}

static void print_unreachable_pairs(const TrafficGraph *g) {
    int n = g->V;
    int i, j;
    int count = 0;

    printf("\nUnreachable directed junction pairs (i != j):\n");
    for (i = 0; i < n; i++) {
        for (j = 0; j < n; j++) {
            if (i == j) {
                continue;
            }
            if (g->dist[IDX(i, j, n)] == INF) {
                printf("  - [%d] %s -> [%d] %s\n", i, g->names[i], j, g->names[j]);
                count++;
            }
        }
    }
    if (count == 0) {
        printf("  None (all junctions can reach every other junction).\n");
    } else {
        printf("Total unreachable directed pairs: %d\n", count);
    }
}

static int report_negative_cycles(const TrafficGraph *g) {
    int n = g->V;
    int i;
    int found = 0;

    for (i = 0; i < n; i++) {
        long long d = g->dist[IDX(i, i, n)];
        if (d < 0) {
            if (!found) {
                printf("\n[WARNING] Negative-weight cycle detected!\n");
                printf("Junctions with negative self-distance (dist[i][i] < 0):\n");
                found = 1;
            }
            printf("  - [%d] %s (dist[%d][%d] = %lld)\n", i, g->names[i], i, i, d);
        }
    }

    if (found) {
        printf("Shortest path distances affected by a negative cycle are not well-defined.\n");
    } else {
        printf("\nNegative cycle check: OK (no negative-weight cycles detected).\n");
    }

    return found;
}

static int path_affected_by_neg_cycle(const TrafficGraph *g, int u, int v) {
    int n = g->V;
    int k;
    for (k = 0; k < n; k++) {
        if (g->dist[IDX(k, k, n)] < 0 &&
            g->dist[IDX(u, k, n)] != INF &&
            g->dist[IDX(k, v, n)] != INF) {
            return 1;
        }
    }
    return 0;
}

static void print_shortest_route(const TrafficGraph *g, int u, int v, int has_neg_cycle) {
    int n = g->V;
    int cur;
    int steps = 0;
    long long total;

    if (u < 0 || u >= n || v < 0 || v >= n) {
        printf("  Invalid junction indices. Valid range is 0..%d.\n", n - 1);
        return;
    }

    total = g->dist[IDX(u, v, n)];
    if (total == INF || g->next[IDX(u, v, n)] == -1) {
        printf("  No route from [%d] %s to [%d] %s (unreachable).\n",
               u, g->names[u], v, g->names[v]);
        return;
    }

    if (has_neg_cycle && path_affected_by_neg_cycle(g, u, v)) {
        printf("  Route from [%d] %s to [%d] %s is affected by a negative-weight cycle "
               "(no finite minimum distance).\n",
               u, g->names[u], v, g->names[v]);
        return;
    }

    printf("  Shortest route ([%d] %s -> [%d] %s): %s",
           u, g->names[u], v, g->names[v], g->names[u]);

    cur = u;
    while (cur != v && steps < n) {
        cur = g->next[IDX(cur, v, n)];
        if (cur < 0 || cur >= n) {
            printf(" -> [broken path]\n");
            return;
        }
        printf(" -> %s", g->names[cur]);
        steps++;
    }

    if (cur != v) {
        printf(" -> [cycle detected]\n");
        return;
    }

    printf(" (total: %lld min)\n", total);
}

static void handle_route_queries(const TrafficGraph *g, int has_neg_cycle) {
    char token[32];
    int printed_prompt = 0;

    for (;;) {
        int u, v;
        char *end = NULL;
        long long parsed_u;

        if (!printed_prompt) {
            printf("\nRoute query (enter \"<from> <to>\" using 0..%d, or \"q\" to quit):\n",
                   g->V - 1);
            printed_prompt = 1;
        }
        fflush(stdout);

        if (scanf("%31s", token) != 1) {
            /* Clean EOF for redirected file input. */
            break;
        }

        if (token[0] == 'q' || token[0] == 'Q') {
            break;
        }

        errno = 0;
        parsed_u = strtoll(token, &end, 10);
        if (errno == ERANGE || end == token || *end != '\0' ||
            parsed_u < INT_MIN || parsed_u > INT_MAX) {
            printf("  Invalid input '%s'. Enter two junction indices or 'q' to quit.\n", token);
            continue;
        }
        u = (int)parsed_u;

        if (scanf("%d", &v) != 1) {
            break;
        }

        if (u == -1 && v == -1) {
            break;
        }

        print_shortest_route(g, u, v, has_neg_cycle);
    }
}

int main(void) {
    TrafficGraph g;
    int has_neg_cycle;

    if (!read_graph(&g)) {
        return 1;
    }

    print_matrix(&g, "Initial Adjacency Matrix (travel time in min)", g.adj);

    floyd_warshall(&g);

    print_matrix(&g, "Final Shortest-Distance Matrix (travel time in min)", g.dist);
    print_unreachable_pairs(&g);
    has_neg_cycle = report_negative_cycles(&g);

    handle_route_queries(&g, has_neg_cycle);

    free_graph(&g);
    return 0;
}
