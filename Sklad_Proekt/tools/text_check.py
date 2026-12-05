# -*- coding: utf-8 -*-
"""Смысловая проверка текста глав: нумерация правил и ситуаций,
единый словарь типов мест, состояния на карте, ключевые формулировки."""
import io, os, re, sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TXT = os.path.join(BASE, "txt")


def read(name):
    return io.open(os.path.join(TXT, name), encoding="utf-8").read()


def section(txt, start, end):
    i = txt.find(start)
    if i < 0:
        return ""
    j = txt.find(end, i + 1) if end else len(txt)
    return txt[i:j]


def main():
    c00 = read("00-obzor.txt")
    c02 = read("02-edinicy-i-pravila.txt")
    c03 = read("03-model-dannyh.txt")
    c04 = read("04-processy-i-scenarii.txt")
    c05 = read("05-chto-dovesti-do-ideala.txt")
    c07 = read("07-ekonomika-roli-metriki-etapy.txt")
    problems = []

    sit_txt = section(c04, "## 3. Нестандартные ситуации", "## 4.")
    sit = [int(n) for n in re.findall(r"^\| (\d+) \|", sit_txt, re.M)]
    if sit != list(range(1, 13)):
        problems.append(f"список ситуаций: {sit}")

    for m in re.finditer(r"ситуаци[яи]\s*(\d+)(?:\s*и\s*(\d+))?", c04):
        for g in m.groups():
            if g and int(g) not in sit:
                problems.append(f"ссылка на ситуацию {g}, которой нет")

    proc = [int(x) for x in re.findall(r"^### 2\.(\d+)\.", c04, re.M)]
    for m in re.finditer(r"(?<![\d«])2\.(\d+)(?![\d.])", c04):
        n = int(m.group(1))
        if n not in proc:
            problems.append(f"ссылка на процесс 2.{n}, которого нет")

    states = ["Ожидает приёмки", "На месте", "В пути", "На карантине", "В браке", "К выдаче", "Выбыла"]
    for s in states:
        for name, txt in (("02", c02), ("03", c03)):
            if s not in txt:
                problems.append(f"статус «{s}» отсутствует в главе {name}")

    rules_txt = section(c02, "## 6. Правила", "## 7.")
    rules = [int(x) for x in re.findall(r"^(\d+)\. \*\*", rules_txt, re.M)]
    if rules != list(range(1, 17)):
        problems.append(f"нумерация правил: {rules}")
    if c02.count("16 правил") != 1 or c00.count("16 правил") != 1:
        problems.append("счёт правил в 02/00 не 16")

    for t in ["STORAGE", "PICK", "QUARANTINE", "DEFECT", "OUTBOUND"]:
        if t not in c02:
            problems.append(f"тип места {t} не описан в главе 02")
        if t not in c03:
            problems.append(f"тип места {t} не упомянут в главе 03")

    if "12 нестандартных" not in c00:
        problems.append("в обзоре нет «12 нестандартных»")
    if "десять вопросов" not in c00:
        problems.append("в обзоре нет «десять вопросов»")
    if "95" not in c07 or "98" not in c05:
        problems.append("нет ориентиров точности 95/98")
    if "Возврат — только из цеха" not in c02:
        problems.append("нет правила про возврат только из цеха")

    mp = os.path.join(BASE, "maps", "karta-1-sostoyaniya.html")
    mc = io.open(mp, encoding="utf-8").read()
    titles = re.findall(r'class="t"[^>]*>([^<]+)<', mc)
    for s in states:
        if s not in titles:
            problems.append(f"на карте 1 нет блока «{s}»")

    print("ПРОВЕРКА ЛОГИКИ")
    print("  правил:", len(rules), "| ситуаций:", len(sit), "| процессов:", len(proc), "| состояний:", len(states))
    print("  блоков на карте 1:", len(titles))
    print("  замечаний:", len(problems))
    for p in problems:
        print("   -", p)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
