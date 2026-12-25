"""Things that turn: the barber's pole of France and the big wheel of London."""

import sys, math
from city import *

WRAP = False
R = 0
SEA = None
LIVE = ()
SUN = (-0.86, -0.20, 0.25)


def build(part):
    k = Kit(part)
    if part == "pole":  # stands on the origin, turns around z
        cols = [
            mat("pole a", "#FFFDF6", rough=0.3),
            mat("pole b", "#E0283E", rough=0.3),
            mat("pole a", "#FFFDF6", rough=0.3),
            mat("pole c", "#1C3FA8", rough=0.3),
        ]
        seg, rows, h, r = 24, 40, 0.92, 0.13
        for m in range(4):
            v, f = [], []
            for i in range(rows + 1):
                for j in range(seg // 4 + 1):
                    a = (j + m * seg / 4) / seg * TAU + i / rows * TAU * 1.5
                    v.append((r * math.cos(a), r * math.sin(a), 0.16 + h * i / rows))
            n = seg // 4 + 1
            for i in range(rows):
                for j in range(n - 1):
                    f.append((i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j))
            k.add(v, f, cols[m])
    if part == "pole-frame":
        g = mat("gold", "#F2B84B", rough=0.3)
        k.lathe(g, [(0.17, 0), (0.17, 0.05), (0.145, 0.07), (0.15, 0.15), (0.165, 0.16)], 20)
        k.lathe(g, [(0.165, 1.08), (0.15, 1.09), (0.15, 1.15), (0.10, 1.20), (0.10, 1.21)], 20)
        k.ball(mat("lamp glow", "#FFC070", emit=5), 0, 0, 1.31, 0.115, 16, 10)
    if part == "wheel":  # turns around y
        w = mat("wheel white", "#FFFFFF", rough=0.4)
        n = 24
        r = 1.45
        for y in (-0.055, 0.055):
            k.tube(
                w,
                [(r * math.cos(i / 48 * TAU), y, r * math.sin(i / 48 * TAU)) for i in range(49)],
                0.017,
                5,
                False,
            )
            k.tube(
                w,
                [
                    (
                        (r - 0.10) * math.cos(i / 48 * TAU),
                        y * 0.4,
                        (r - 0.10) * math.sin(i / 48 * TAU),
                    )
                    for i in range(49)
                ],
                0.010,
                4,
                False,
            )
        for i in range(n):
            a = i / n * TAU
            c, s = math.cos(a), math.sin(a)
            k.tube(w, [(0, 0, 0), (r * c, 0, r * s)], 0.0045, 3, False)
            k.tube(w, [(r * c, -0.055, r * s), (r * c, 0.055, r * s)], 0.010, 4)
            k.tag = i / n
            k.ball(
                mat("capsule", "#FFD08A", emit=1.6),
                (r + 0.075) * c,
                0,
                (r + 0.075) * s,
                0.062,
                8,
                6,
                0.8,
            )
            k.tag = 0
        k.at(rx=math.pi / 2)
        k.lathe(w, [(0, -0.10), (0.07, -0.10), (0.07, 0.10), (0, 0.10)], 14)
        k.pop()
    return {part: k.build(40)}
