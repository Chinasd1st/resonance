"""Exact in-place reproduction of BZ反应.流水.py (BZ reaction flow).

The original scans the cell list in posl order and mutates it in place.  For a
cell i, posl[i] = (x*d, y*d) with i = (x+H)*M + (y+H), while ptn() indexes the
same cell by (y+H)*M + (x+H); the colour plotted at posl[i] is coll[i], i.e.
the state of the transposed cell.  Both facts are reproduced literally here.

The neighbour index is ptn((pos[0] + i + d, pos[1] + j*d)), i.e. the window is
shifted one cell to the right and the right-hand column is counted twice.  With
d=2 and the (i!=0 and j!=0)==False filter the five counted cells are

    (X,   Y)      self
    (X+1, Y-1)
    (X+1, Y)      twice
    (X+1, Y+1)

with the original 0 <= ptn(...) < len guard, which also lets out-of-range
neighbours wrap into the next / previous row.

Nothing here is vectorised or reordered: every cell is visited in the same
order as the Python loop and sees the mutations made by earlier cells.
"""
import numpy as np
from numba import njit

_A = np.uint64(1103515245)
_B = np.uint64(12345)
_MASK = np.uint64(0x7FFFFFFF)


@njit(cache=True)
def _sim(state, H, init, steps, seed):
    M = H * 2 + 1
    L = M * M
    s = seed
    for _ in range(init):
        s = (s * _A + _B) & _MASK
        state[int(s) % L] = 1

    numl = np.empty(6, np.int64)
    chosen = np.empty(3, np.int64)
    inv = 1.0 / 2147483648.0

    for _ in range(steps):
        for i in range(L):
            xh = i // M            # x + H
            yh = i % M             # y + H
            p = yh * M + xh        # ptn(posl[i])
            if state[p] == 0:
                total = 0
                q = p - M + 1                       # (x+1, y-1)
                if 0 <= q < L and state[q] == 1:
                    total += 1
                q = p + 1                           # (x+1, y)
                if 0 <= q < L and state[q] == 1:
                    total += 1
                q = p + M + 1                       # (x+1, y+1)
                if 0 <= q < L and state[q] == 1:
                    total += 1
                q = p + 1                           # (x+1, y) again
                if 0 <= q < L and state[q] == 1:
                    total += 1
                if total >= 1:
                    s = (s * _A + _B) & _MASK
                    if int(s) * inv <= 1.0 and total % 2 == 0:
                        state[p] = 1
            elif state[p] == 1:
                # the (i=-1, j=0) slot maps back onto p itself: it is counted
                # in total and appended to numl a second time
                total = 1
                numl[0] = p
                numl[1] = p
                cnt = 2
                q = p - M + 1
                if 0 <= q < L and state[q] == 1:
                    total += 1
                    numl[cnt] = q
                    cnt += 1
                q = p + 1
                if 0 <= q < L and state[q] == 1:
                    total += 1
                    numl[cnt] = q
                    cnt += 1
                q = p + M + 1
                if 0 <= q < L and state[q] == 1:
                    total += 1
                    numl[cnt] = q
                    cnt += 1
                q = p + 1
                if 0 <= q < L and state[q] == 1:
                    total += 1
                    numl[cnt] = q
                    cnt += 1
                if total >= 3:
                    s = (s * _A + _B) & _MASK
                    if int(s) * inv <= 0.2 and total % 2 == 1:
                        k = 0
                        while k < 3:
                            s = (s * _A + _B) & _MASK
                            r = int(s) % cnt
                            dup = False
                            for t in range(k):
                                if chosen[t] == r:
                                    dup = True
                            if not dup:
                                chosen[k] = r
                                k += 1
                        for t in range(3):
                            state[numl[chosen[t]]] = 0
    return state


def simulate(a=720, init=2000, d=2.0, steps=500, seed=20261129):
    H = a // 2
    M = H * 2 + 1
    state = np.zeros(M * M, np.uint8)
    _sim(state, H, init, steps, np.uint64(seed))
    # index i = (x+H)*M + (y+H); display grid [y+H, x+H]
    return state.reshape(M, M)



@njit(cache=True)
def _sim_d1(state, H, init, steps, seed):
    """d=1: ptn((x+i+1, y+j)) puts the window on columns X, X+1, X+2."""
    M = H * 2 + 1
    L = M * M
    s = seed
    for _ in range(init):
        s = (s * _A + _B) & _MASK
        state[int(s) % L] = 1

    numl = np.empty(7, np.int64)
    chosen = np.empty(3, np.int64)
    inv = 1.0 / 2147483648.0

    for _ in range(steps):
        for i in range(L):
            xh = i // M
            yh = i % M
            p = yh * M + xh
            if state[p] == 0:
                total = 0
                q = p - M + 1
                if 0 <= q < L and state[q] == 1:
                    total += 1
                q = p + 1
                if 0 <= q < L and state[q] == 1:
                    total += 1
                q = p + M + 1
                if 0 <= q < L and state[q] == 1:
                    total += 1
                q = p + 2
                if 0 <= q < L and state[q] == 1:
                    total += 1
                if total >= 1:
                    s = (s * _A + _B) & _MASK
                    if int(s) * inv <= 1.0 and total % 2 == 0:
                        state[p] = 1
            elif state[p] == 1:
                total = 1
                numl[0] = p
                numl[1] = p
                cnt = 2
                q = p - M + 1
                if 0 <= q < L and state[q] == 1:
                    total += 1
                    numl[cnt] = q
                    cnt += 1
                q = p + 1
                if 0 <= q < L and state[q] == 1:
                    total += 1
                    numl[cnt] = q
                    cnt += 1
                q = p + M + 1
                if 0 <= q < L and state[q] == 1:
                    total += 1
                    numl[cnt] = q
                    cnt += 1
                q = p + 2
                if 0 <= q < L and state[q] == 1:
                    total += 1
                    numl[cnt] = q
                    cnt += 1
                if total >= 3:
                    s = (s * _A + _B) & _MASK
                    if int(s) * inv <= 0.2 and total % 2 == 1:
                        k = 0
                        while k < 3:
                            s = (s * _A + _B) & _MASK
                            r = int(s) % cnt
                            dup = False
                            for t in range(k):
                                if chosen[t] == r:
                                    dup = True
                            if not dup:
                                chosen[k] = r
                                k += 1
                        for t in range(3):
                            state[numl[chosen[t]]] = 0
    return state


def simulate_d1(a=720, init=2000, steps=500, seed=20261129):
    H = a // 2
    M = H * 2 + 1
    state = np.zeros(M * M, np.uint8)
    _sim_d1(state, H, init, steps, np.uint64(seed))
    return state.reshape(M, M)

def simulate_reference(a=120, init=200, d=2.0, steps=50, seed=20261129):
    """Same algorithm in plain Python, for verification only."""
    H = a // 2
    M = H * 2 + 1
    L = M * M
    state = [0] * L
    s = seed

    def nxt():
        nonlocal s
        s = (s * 1103515245 + 12345) & 0x7FFFFFFF
        return s

    for _ in range(init):
        state[nxt() % L] = 1
    for _ in range(steps):
        for i in range(L):
            xh, yh = divmod(i, M)
            p = yh * M + xh
            if state[p] == 0:
                tot = 0
                for q in (p - M + 1, p + 1, p + M + 1, p + 1):
                    if 0 <= q < L and state[q] == 1:
                        tot += 1
                if tot >= 1:
                    u = nxt() / 2147483648.0
                    if u <= 1.0 and tot % 2 == 0:
                        state[p] = 1
            elif state[p] == 1:
                tot = 1
                numl = [p, p]
                for q in (p - M + 1, p + 1, p + M + 1, p + 1):
                    if 0 <= q < L and state[q] == 1:
                        tot += 1
                        numl.append(q)
                if tot >= 3:
                    u = nxt() / 2147483648.0
                    if u <= 0.2 and tot % 2 == 1:
                        pick = []
                        while len(pick) < 3:
                            r = nxt() % len(numl)
                            if r not in pick:
                                pick.append(r)
                        for r in pick:
                            state[numl[r]] = 0
    return state