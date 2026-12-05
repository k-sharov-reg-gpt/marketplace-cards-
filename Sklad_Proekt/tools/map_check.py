# -*- coding: utf-8 -*-
"""Геометрическая проверка карт: концы стрелок на границах блоков,
линии не проходят сквозь блоки, подписи не лежат на блоках, линиях и друг на друге."""
import io, os, re, sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAPS = [os.path.join(BASE, "maps", "karta-1-sostoyaniya.html"),
        os.path.join(BASE, "maps", "karta-2-potok-i-sklad.html")]
FONT = 5.6


def path_points(d):
    tokens = re.findall(r"[MHLQCZVS]|-?\d+(?:\.\d+)?", d)
    pts, cur, i, cmd = [], (0.0, 0.0), 0, None
    while i < len(tokens):
        t = tokens[i]
        if t.isalpha():
            cmd = t
            i += 1
            if cmd == "Z":
                break
            continue
        if cmd == "M":
            cur = (float(tokens[i]), float(tokens[i + 1])); pts.append(cur); i += 2; cmd = "L"
        elif cmd == "L":
            cur = (float(tokens[i]), float(tokens[i + 1])); pts.append(cur); i += 2
        elif cmd == "H":
            cur = (float(tokens[i]), cur[1]); pts.append(cur); i += 1
        elif cmd == "V":
            cur = (cur[0], float(tokens[i])); pts.append(cur); i += 1
        elif cmd == "Q":
            pts.append((float(tokens[i]), float(tokens[i + 1])))
            cur = (float(tokens[i + 2]), float(tokens[i + 3])); pts.append(cur); i += 4
        elif cmd == "C":
            pts.append((float(tokens[i]), float(tokens[i + 1])))
            cur = (float(tokens[i + 4]), float(tokens[i + 5])); pts.append(cur); i += 6
        else:
            i += 1
    return pts


def segments(d):
    p = path_points(d)
    return list(zip(p[:-1], p[1:]))


def parse(path):
    c = io.open(path, encoding="utf-8").read()
    svg = re.search(r"<svg([\s\S]*?)</svg>", c).group(1)
    nodes = []
    for n in re.findall(r'<g class="(?:node|b)"[\s\S]*?</g>', svg):
        r = re.search(r'<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"', n)
        t = re.search(r'class="t"[^>]*>([^<]+)</', n)
        if r:
            nodes.append({"name": (t.group(1).strip() if t else "?"),
                          "x": float(r.group(1)), "y": float(r.group(2)),
                          "w": float(r.group(3)), "h": float(r.group(4))})
    edges = [{"d": m.group(2)} for m in re.finditer(r'<path class="edge([^"]*)" d="([^"]+)"', svg)]
    labels = []
    for m in re.finditer(r'<text class="elabel"([^>]*)>([^<]+)</text>', svg):
        attrs, text = m.group(1), m.group(2)
        x = re.search(r'x="([\d.]+)"', attrs); y = re.search(r'y="([\d.]+)"', attrs)
        labels.append({"text": text, "x": float(x.group(1)), "y": float(y.group(1)), "rot": "rotate" in attrs})
    return nodes, edges, labels


def on_border(pt, n, tol=3):
    px, py = pt
    inx = n["x"] - tol <= px <= n["x"] + n["w"] + tol
    iny = n["y"] - tol <= py <= n["y"] + n["h"] + tol
    v = (abs(px - n["x"]) <= tol or abs(px - (n["x"] + n["w"])) <= tol) and iny
    h = (abs(py - n["y"]) <= tol or abs(py - (n["y"] + n["h"])) <= tol) and inx
    return v or h


def crosses(seg, n):
    (x1, y1), (x2, y2) = seg
    x, y, w, h = n["x"] + 4, n["y"] + 4, n["w"] - 8, n["h"] - 8
    if abs(x1 - x2) < 0.5:
        return x <= x1 <= x + w and max(y1, y2) > y and min(y1, y2) < y + h
    if abs(y1 - y2) < 0.5:
        return y <= y1 <= y + h and max(x1, x2) > x and min(x1, x2) < x + w
    return False


def box(l):
    w = len(l["text"]) * FONT
    h = 12
    if l["rot"]:
        return (l["x"] - h / 2, l["y"] - w / 2, h, w)
    return (l["x"], l["y"] - 10, w, h)


def overlap(a, b, pad=2):
    ax, ay, aw, ah = a; bx, by, bw, bh = b
    return not (ax + aw + pad < bx or bx + bw + pad < ax or ay + ah + pad < by or by + bh + pad < ay)


def line_hits_box(seg, b, tol=2):
    (x1, y1), (x2, y2) = seg
    bx, by, bw, bh = b[0] - tol, b[1] - tol, b[2] + 2 * tol, b[3] + 2 * tol
    if abs(x1 - x2) < 0.5:
        return bx <= x1 <= bx + bw and max(y1, y2) > by and min(y1, y2) < by + bh
    if abs(y1 - y2) < 0.5:
        return by <= y1 <= by + bh and max(x1, x2) > bx and min(x1, x2) < bx + bw
    return False


def check(path):
    nodes, edges, labels = parse(path)
    problems = []
    for i, e in enumerate(edges):
        segs = segments(e["d"])
        if not segs:
            problems.append(f"стрелка {i + 1}: нет координат"); continue
        start, end = segs[0][0], segs[-1][1]
        if not any(on_border(start, n) for n in nodes):
            problems.append(f"стрелка {i + 1}: начало {start} не на блоке")
        if not any(on_border(end, n) for n in nodes):
            problems.append(f"стрелка {i + 1}: конец {end} не на блоке")
        for s in segs:
            for n in nodes:
                if crosses(s, n):
                    problems.append(f"стрелка {i + 1}: проходит сквозь «{n['name']}»")
    for n in nodes:
        nb = (n["x"], n["y"], n["w"], n["h"])
        for l in labels:
            if overlap(box(l), nb, 0):
                problems.append(f"подпись «{l['text'][:26]}» на блоке «{n['name']}»")
    for i in range(len(labels)):
        for j in range(i + 1, len(labels)):
            if overlap(box(labels[i]), box(labels[j])):
                problems.append(f"подписи «{labels[i]['text'][:22]}» и «{labels[j]['text'][:22]}» пересекаются")
    for l in labels:
        b = box(l)
        for i, e in enumerate(edges):
            for s in segments(e["d"]):
                if line_hits_box(s, b):
                    problems.append(f"подпись «{l['text'][:26]}» лежит на линии стрелки {i + 1}")
    return len(nodes), len(edges), len(labels), problems


def main():
    total = 0
    for p in MAPS:
        n, e, l, probs = check(p)
        print(f"===== {os.path.basename(p)}: блоков {n}, стрелок {e}, подписей {l}, проблем {len(probs)}")
        for x in probs:
            print("   -", x)
        total += len(probs)
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main())
