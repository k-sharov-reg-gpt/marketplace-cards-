# -*- coding: utf-8 -*-
"""Проверка собранных файлов: главы и карты в HTML, страницы PDF,
наличие ключевых разделов, отсутствие случайных имён и служебных слов."""
import io, logging, os, re, sys

logging.disable(logging.CRITICAL)
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

BAD = ["Петя", "Вывод для нас", "наш слой", "Евгени", "Леонидович", "заказачик"]
NEED = ["Как это сочетается с программой", "Если ситуация нестандартная",
        "F. Решения по пунктам B", "2.11. Отчёты", "16 правил", "12 нестандартных"]
MAP_MARKS = ["в журнал", "по расписанию, не из потока", "коробка BOX-000031 стоит на полке",
             "вынесли к выдаче", "решение руководителя", "возврат из цеха"]


def main():
    problems = []
    html_path = os.path.join(BASE, "Sklad-Sistema.html")
    pdf_path = os.path.join(BASE, "Sklad-Sistema.pdf")
    docx_path = os.path.join(BASE, "Sklad-Sistema.docx")
    brief_path = os.path.join(BASE, "Kratko-o-sklade.html")

    for p in (html_path, pdf_path, docx_path, brief_path):
        if not os.path.exists(p):
            problems.append(f"нет файла {os.path.basename(p)}")
    if problems:
        print("\n".join(problems)); return 1

    html = io.open(html_path, encoding="utf-8").read()
    chapters = len(re.findall(r'<h1 id="ch\d+"', html))
    maps = html.count('class="mapembed"')
    if chapters != 8:
        problems.append(f"глав в HTML: {chapters}, ожидалось 8")
    if maps != 2:
        problems.append(f"карт в HTML: {maps}, ожидалось 2")
    if not html.count('href="Kratko-o-sklade.html"'):
        problems.append("нет ссылки на краткую версию")
    for s in BAD:
        if s in html:
            problems.append(f"в HTML осталось «{s}»")
    for s in MAP_MARKS:
        if s not in html:
            problems.append(f"в HTML нет свежей подписи карты «{s}»")

    pages = 0
    pt = ""
    try:
        from pypdf import PdfReader
        pdf = PdfReader(pdf_path)
        pages = len(pdf.pages)
        pt = re.sub(r"\s+", " ", " ".join((p.extract_text() or "") for p in pdf.pages))
        for s in NEED:
            if s not in pt:
                problems.append(f"в PDF нет раздела «{s}»")
        if pt.count("](#"):
            problems.append("в PDF остались markdown-ссылки")
    except Exception as e:
        problems.append(f"PDF не прочитан: {e}")

    brief = io.open(brief_path, encoding="utf-8").read()
    if 'href="Sklad-Sistema.html"' not in brief:
        problems.append("в краткой версии нет ссылки на основной файл")

    print("ПРОВЕРКА СБОРКИ")
    print(f"  HTML: глав {chapters}, карт {maps}, {round(len(html.encode('utf-8')) / 1024)} КБ")
    print(f"  PDF: страниц {pages}")
    print(f"  DOCX: {round(os.path.getsize(docx_path) / 1024)} КБ (страницы проверяет build-docx.cjs)")
    print("  замечаний:", len(problems))
    for p in problems:
        print("   -", p)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
