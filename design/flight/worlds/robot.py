"""The robot of Sousse, in parts that move: body, head, two arms."""

import sys, math
from city import *

WRAP = False
R = 0
SEA = None
LIVE = ()
SUN = (-0.86, -0.20, 0.25)
SHELL = lambda: mat("robot shell", "#FFF6E8", rough=0.32, spec=0.6)
CORAL = lambda: mat("robot coral", "#FF6F52", rough=0.35, spec=0.5)
STEEL = lambda: mat("robot steel", "#8E96B8", rough=0.35)
DARK = lambda: mat("robot dark", "#2A2A55", rough=0.35, spec=0.7)


def pill(k, m, x, y, z, w, d, h, r, seg=6):
    """Box with round vertical edges and a soft top."""

    def ring(q, zz):
        a, b, rr = w / 2 - q, d / 2 - q, max(r - q, 0.004)
        out = []
        for cx, cy, t0 in (
            (a - rr, b - rr, 0),
            (-a + rr, b - rr, 1),
            (-a + rr, -b + rr, 2),
            (a - rr, -b + rr, 3),
        ):
            for i in range(seg + 1):
                t = (t0 + i / seg) * math.pi / 2
                out.append((x + cx + rr * math.cos(t), y + cy + rr * math.sin(t), zz))
        return out

    e = min(r, h * 0.3)
    prof = [
        (e * (1 - math.sin(t)), z + e * (1 - math.cos(t)))
        for t in [i / 4 * math.pi / 2 for i in range(5)]
    ] + [
        (e * (1 - math.cos(t)), z + h - e * (1 - math.sin(t)))
        for t in [i / 4 * math.pi / 2 for i in range(5)]
    ]
    rings = [ring(q, zz) for q, zz in prof]
    n = len(rings[0])
    v = sum(rings, [])
    f = []
    for i in range(len(rings) - 1):
        for j in range(n):
            f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    k.add(
        v, f + [tuple(range(n - 1, -1, -1)), tuple(range((len(rings) - 1) * n, len(rings) * n))], m
    )


def build(part):
    k = Kit(part)
    if part == "body":
        k.lathe(
            STEEL(),
            [(0.46, 0), (0.46, 0.05), (0.36, 0.09), (0.16, 0.12), (0.14, 0.34), (0, 0.34)],
            28,
        )
        k.lathe(CORAL(), [(0.465, 0.012), (0.475, 0.02), (0.475, 0.036), (0.465, 0.045)], 28)
        pill(k, SHELL(), 0, 0, 0.30, 0.86, 0.62, 0.92, 0.20)
        pill(k, CORAL(), 0, 0, 0.52, 0.875, 0.635, 0.10, 0.20)
        k.at(0, -0.315, 0.74)
        pill(k, DARK(), 0, 0, 0, 0.50, 0.03, 0.32, 0.014)
        g = mat("robot screen", "#5FF0D0", emit=2.6)
        k.tag = 0.02
        k.tube(g, [(-0.13, -0.02, 0.16), (-0.04, -0.02, 0.075), (0.14, -0.02, 0.245)], 0.020, 6)
        k.pop()
        k.tag = 0
        for s in (-1, 1):
            k.at(s * 0.43, 0, 0.98, ry=math.pi / 2)
            k.lathe(STEEL(), [(0, -0.07), (0.13, -0.07), (0.13, 0.07), (0, 0.07)], 18)
            k.pop()
        k.lathe(STEEL(), [(0.13, 1.20), (0.11, 1.24), (0.11, 1.32), (0, 1.32)], 16)
        for i in range(3):
            k.lathe(
                DARK(),
                [(0.125, 1.232 + i * 0.026), (0.128, 1.24 + i * 0.026), (0.125, 1.248 + i * 0.026)],
                16,
            )
    if part == "head":
        pill(k, SHELL(), 0, 0, 0, 0.82, 0.58, 0.50, 0.19)
        k.at(0, -0.275, 0.09)
        pill(k, DARK(), 0, 0, 0, 0.62, 0.06, 0.32, 0.028)
        e = mat("robot eye", "#5FF0D0", emit=4.2)
        k.tag = 0.02
        for s in (-1, 1):
            k.at(s * 0.145, -0.034, 0.175, rx=math.pi / 2)
            k.lathe(e, [(0, 0), (0.062, 0), (0.062, 0.012), (0, 0.012)], 20)
            k.pop()
        k.tube(
            e,
            [
                (-0.07, -0.034, 0.075),
                (-0.03, -0.034, 0.058),
                (0.03, -0.034, 0.058),
                (0.07, -0.034, 0.075),
            ],
            0.010,
            5,
        )
        k.pop()
        k.tag = 0
        for s in (-1, 1):
            k.at(s * 0.41, 0, 0.25, ry=math.pi / 2)
            k.lathe(
                CORAL(), [(0, -0.045), (0.10, -0.045), (0.12, 0), (0.10, 0.045), (0, 0.045)], 18
            )
            k.pop()
        k.tube(STEEL(), [(0, 0, 0.49), (0, 0, 0.68)], 0.014, 6)
        k.tag = 0.02
        k.ball(mat("robot lamp", "#FFB52E", emit=4), 0, 0, 0.72, 0.052, 12, 8)
        k.tag = 0
    if part == "arm":  # hangs from its shoulder, which is the origin
        k.ball(CORAL(), 0, 0, 0, 0.135, 14, 9)
        k.tube(SHELL(), [(0, 0, 0), (0, -0.02, -0.44)], [0.085, 0.070], 14)
        k.ball(STEEL(), 0, -0.02, -0.46, 0.088, 12, 8)
        k.tube(SHELL(), [(0, -0.02, -0.46), (0, -0.42, -0.60)], [0.072, 0.060], 14)
        k.ball(STEEL(), 0, -0.45, -0.61, 0.070, 12, 8)
        for s in (-1, 1):
            k.tube(
                CORAL(),
                [(s * 0.035, -0.47, -0.61), (s * 0.095, -0.56, -0.63), (s * 0.080, -0.66, -0.66)],
                [0.030, 0.028, 0.018],
                8,
            )
    return {part: k.build(40)}
