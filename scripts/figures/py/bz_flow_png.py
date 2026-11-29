"""Render the two BZ flow figures from the exact simulation (bz_exact.py)."""
import argparse, os, sys
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.font_manager import FontProperties

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bz_exact

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
FONT = os.path.join(ROOT, "fonts", "GSF-Text-Regular.ttf")
RED = (249 / 255, 56 / 255, 1 / 255)
BLUE = (144 / 255, 151 / 255, 221 / 255)


def render(a, init, steps, seed, out, size=3.4, dpi=300, s=None, tick=200, view=None,
           d=2.0):
    H = a // 2
    if d == 1.0:
        grid = bz_exact.simulate_d1(a=a, init=init, steps=steps, seed=seed)
    else:
        grid = bz_exact.simulate(a=a, init=init, d=d, steps=steps, seed=seed)
    M = H * 2 + 1
    coords = (np.arange(M) - H) * d
    xs = np.repeat(coords, M)   # index i = (x+H)*M + (y+H)
    ys = np.tile(coords, M)
    colors = np.where(grid.ravel()[:, None] == 1, BLUE, RED)

    fig = plt.figure(figsize=(size, size), dpi=dpi)
    ax = fig.add_axes([0.115, 0.115, 0.87, 0.87])
    if s is None:
        # one grid step is 2 units; make the dot 1.6x that pitch so the
        # circles overlap and no white shows through
        pitch_pt = 72.0 * 0.87 * size / a
        s = (2.0 * pitch_pt) ** 2
    ax.scatter(xs, ys, s=s, c=colors, marker="o", linewidths=0,
               antialiaseds=False, rasterized=True)
    lim = H * d if view is None else float(view)
    ax.set_xlim(-lim, lim)
    ax.set_ylim(-lim, lim)
    ax.set_aspect("equal")
    n = int(lim) // tick
    ticks = np.arange(-n * tick, n * tick + 1, tick)
    ax.set_xticks(ticks)
    ax.set_yticks(ticks)
    fp = FontProperties(fname=FONT, size=6)
    for lab in ax.get_xticklabels() + ax.get_yticklabels():
        lab.set_fontproperties(fp)
    ax.tick_params(length=2, width=0.4, pad=2)
    for sp in ax.spines.values():
        sp.set_linewidth(0.4)
    fig.savefig(out, dpi=dpi, facecolor="white")
    plt.close(fig)
    print(out, "view", lim, "blue", int(grid.sum()), "of", grid.size)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--a", type=int, default=720)
    p.add_argument("--init", type=int, default=2000)
    p.add_argument("--steps", type=int, default=500)
    p.add_argument("--seed", type=int, default=20261129)
    p.add_argument("--out", default="scripts/figures/out/2-11-bz-10.png")
    p.add_argument("--size", type=float, default=3.4)
    p.add_argument("--s", type=float, default=None)
    p.add_argument("--tick", type=int, default=200)
    p.add_argument("--view", type=float, default=None)
    p.add_argument("--d", type=float, default=2.0)
    o = p.parse_args()
    render(o.a, o.init, o.steps, o.seed, o.out, size=o.size, s=o.s, tick=o.tick,
           view=o.view, d=o.d)