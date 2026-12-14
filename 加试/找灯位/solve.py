"""运行 python3 solve.py 即可。仅使用 Python 标准库，坐标单位为米。"""
import json
import math
from itertools import combinations
from pathlib import Path
from statistics import mean, pstdev
from typing import NamedTuple

ROOT = Path(__file__).resolve().parent
WALL = 4.92
BOUNDS = ((-8, -3), (-5, -.85), (0, 7))


def in_box(light):
    return all(lo <= p <= hi for p, (lo, hi) in zip(light, BOUNDS))


def edges(ring):
    return zip(ring, ring[1:] + ring[:1])


class Side(NamedTuple):
    panel: int
    x: float
    y: float
    z: float
    length: float
    angle: float


def candidate_pairs(panels):
    # 各外圈在 XZ 平面均为逆时针。平行于墙的板只发生正比例缩放和平移。
    sides = []
    for i, (ring, *holes) in enumerate(panels):
        assert sum(a[0]*b[2] - b[0]*a[2] for a, b in edges(ring)) > 0
        for a, b in edges(ring):
            assert a[1] == b[1]
            length = math.dist(a, b)
            if length >= .012:  # 避免过短边的舍入误差影响角度
                mid = [(u+v)/2 for u, v in zip(a, b)]
                sides.append(Side(i, *mid, length, math.atan2(b[2]-a[2], b[0]-a[0])))
    for a, b in combinations(sides, 2):
        if a.panel != b.panel and abs(abs(a.angle-b.angle)-math.pi) < .0005:
            yield a, b


def seed_pair(a, b):
    # 暂忽略缝宽，用投影等长条件估计 Y，再沿边中点连线外推。
    # 只用于初筛，最终拟合不要求等长或中点重合。
    if a.length == b.length or a.y == b.y:
        return False
    Y = (b.length*a.y - a.length*b.y)/(b.length-a.length)
    t = (Y-a.y)/(b.y-a.y)
    return in_box((a.x+t*(b.x-a.x), Y, a.z+t*(b.z-a.z)))


def least_squares(rows):
    # 三个未知量，法方程带选主元消元。
    cols = list(zip(*rows))
    mat = [[sum(u*v for u, v in zip(c, d)) for d in cols] for c in cols[:-1]]
    for i in range(3):
        k = max(range(i, 3), key=lambda j: abs(mat[j][i]))
        mat[i], mat[k] = mat[k], mat[i]
        pivot = mat[i][i]
        assert abs(pivot) > 1e-12
        mat[i] = [x/pivot for x in mat[i]]
        for j, row in enumerate(mat):
            if i != j:
                mat[j] = [x-row[i]*y for x, y in zip(row, mat[i])]
    return [row[-1] for row in mat]


def equation(a, b, Y):
    # n 指向 a 的外侧。令 n·(投影中点 b - 投影中点 a) = 公共缝宽 g。
    # 固定 Y 后，每行给出 A*X + B*Z - g = D。
    nx, nz = math.sin(a.angle), -math.cos(a.angle)
    u, v = (WALL-Y)/(a.y-Y), (WALL-Y)/(b.y-Y)
    D = nx*(u*a.x-v*b.x) + nz*(u*a.z-v*b.z)
    return (u-v)*nx, (u-v)*nz, -1., D


def fit(pairs):
    def profile(Y):
        rows = [equation(a, b, Y) for a, b in pairs]
        X, Z, g = least_squares(rows)
        err = sum((A*X+B*Z-g-D)**2 for A, B, _, D in rows)
        return err, (X, Y, Z), g

    # 全深度逐毫米扫描。放开 X、Z 的限制可得各深度的误差下界。
    lo, hi = BOUNDS[1]
    grid = [lo+i/1000 for i in range(round((hi-lo)*1000)+1)]
    errors = [profile(y)[0] for y in grid]
    minima = [i for i in range(1, len(grid)-1)
              if errors[i-1] > errors[i] < errors[i+1]]
    assert len(minima) == 1 and errors[minima[0]] == min(errors)
    i = minima[0]
    left, right = grid[i-1], grid[i+1]
    for _ in range(48):
        p, q = (2*left+right)/3, (left+2*right)/3
        if profile(p)[0] < profile(q)[0]:
            right = q
        else:
            left = p
    err, light, gap = profile((left+right)/2)
    assert in_box(light) and gap > 0
    print(len(pairs), 'pairs, fit (m)', light, 'gap (m)', gap, 'RMS (m)', math.sqrt(err/len(pairs)))
    return light, gap


def project(point, light):
    x, y, z = point[:3]
    X, Y, Z = light
    k = (WALL-Y)/(y-Y)
    return X+k*(x-X), Z+k*(z-Z)


def seam(a, b, light):
    X, Y, Z = light
    x, z = project(a[1:4], light)
    r, s = project(b[1:4], light)
    c, t = math.cos(a.angle), math.sin(a.angle)
    gap = t*(r-x)-c*(s-z)
    shift = c*(r-x)+t*(s-z)
    # 反向端点在切向的最大偏移，用来排除同直线上的远处线段。
    u = a.length*(WALL-Y)/(a.y-Y)
    v = b.length*(WALL-Y)/(b.y-Y)
    return gap, abs(shift)+abs(u-v)/2


def orient(a, b, p):
    return (b[0]-a[0])*(p[1]-a[1]) - (b[1]-a[1])*(p[0]-a[0])


def crosses(a, b, c, d):
    if any(max(a[i], b[i]) < min(c[i], d[i]) or max(c[i], d[i]) < min(a[i], b[i])
           for i in (0, 1)):
        return False
    return (orient(a,b,c)*orient(a,b,d) <= 0 and orient(c,d,a)*orient(c,d,b) <= 0)


def inside(p, ring):
    x, z = p
    return sum((a[1] > z) != (b[1] > z) and
               x < a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1])
               for a, b in edges(ring)) % 2


def verify(shadows, pairs):
    # 逐对检查投影外圈没有相交或包含，孔位于所属外圈内。
    for (p, *_), (q, *_) in combinations(shadows, 2):
        assert not any(crosses(a,b,c,d) for a,b in edges(p) for c,d in edges(q))
        assert not inside(p[0],q) and not inside(q[0],p)
    for p, *holes in shadows:
        for hole in holes:
            assert all(inside(v,p) for v in hole)
    seen = {0}
    for _ in shadows:
        for a,b in pairs:
            if a.panel in seen or b.panel in seen:
                seen.update((a.panel, b.panel))
    assert len(seen) == len(shadows)


def svg(shadows):
    # SVG 纵轴向下，采用 (X,-Z)。仅调整取景范围，所有环保持原顺序。
    xs, ys = zip(*[(x,-z) for p in shadows for ring in p for x,z in ring])
    pad = .045*max(max(xs)-min(xs), max(ys)-min(ys))
    w, h = max(xs)-min(xs)+2*pad, max(ys)-min(ys)+2*pad
    box = f'{min(xs)-pad:.9f} {min(ys)-pad:.9f} {w:.9f} {h:.9f}'
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}" '
           f'width="1200" height="{1200*h/w:.6f}" style="background:white" '
           'fill="black" fill-rule="evenodd" stroke="none">']
    for p in shadows:
        d = ' '.join('M'+' L'.join(f'{x:.9f},{-z:.9f}' for x,z in ring)+' Z' for ring in p)
        out.append(f'  <path d="{d}"/>')
    return '\n'.join(out+['</svg>', ''])


def main():
    panels = json.loads((ROOT/'panels.json').read_text())
    candidates = list(candidate_pairs(panels))
    initial = [pair for pair in candidates if seed_pair(*pair)]
    rough, gap = fit(initial)
    pairs = []
    for a,b in candidates:
        width, offset = seam(a,b,rough)
        if abs(width-gap) < .1*gap and offset < 3*gap:
            pairs.append((a,b))
    fitted, _ = fit(pairs)
    light = [round(value, 3) for value in fitted]
    shadows = [[[project(v, light) for v in ring] for ring in p] for p in panels]
    verify(shadows, pairs)
    widths = [1000*seam(a,b,light)[0] for a,b in pairs]
    print('light', light, 'gap in mm (mean, std, min, max)',
          mean(widths), pstdev(widths), min(widths), max(widths))
    answer = {
        'light': light,
        'shape': '一只向右飞的燕子，尖喙后有圆形眼孔，双翼向上、下展开，左侧的两根长尾羽形成深叉。',
        'method': (f'利用平行投影面保持边方向的性质，从不同片中找反向平行边。用等长近似和中点连线初筛出{len(initial)}对。'
                   '按 Q=L+(4.92-Ly)/(Py-Ly)·(P-L) 投影。按毫米扫描灯的 Y 坐标，每处用最小二乘求 X、Z 和公共缝宽，使配对边中点的法向间距尽量一致。'
                   f'按缝宽和端点切向偏移复筛后，用{len(pairs)}对边重新搜索，只有一个误差谷底，局部细化后将灯位取至毫米。'
                   f'用交付坐标复投，{len(panels)}片均由配对边相连且无重叠，缝宽均值{mean(widths):.3f}毫米，标准差{pstdev(widths):.3f}毫米。')
    }
    (ROOT/'answer.json').write_text(json.dumps(answer, ensure_ascii=False, indent=2)+'\n')
    (ROOT/'projection.svg').write_text(svg(shadows))


if __name__ == '__main__':
    main()
