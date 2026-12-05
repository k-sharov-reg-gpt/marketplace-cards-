const os = require("os");
const path = require("path");
const CFG = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config");
const H = require(path.join(CFG, "gigatool", "skills", "pdf", "helpers", "index.cjs"));
const { parseFile, CHAPTERS } = require("./sklad-parse.cjs");

const DIR = __dirname;

(async () => {
  const doc = await H.createDoc();

  H.paragraph(doc, "СКЛАДСКАЯ СИСТЕМА УЧЁТА ДЕТАЛЕЙ", { size: 9.5, color: doc.theme.accent, gap: 2 });
  H.heading(doc, "Система, процессы и порядок запуска", 1);
  H.paragraph(doc, "Комплект документов: восемь глав, карты и навигатор", { size: 12, color: doc.theme.muted, gap: 4 });
  H.paragraph(doc, "Собрано 3 декабря 2026 года", { size: 9.5, color: doc.theme.muted, gap: 12 });
  H.hr(doc);
  H.paragraph(doc,
    "Что внутри: зачем нужен слой «где лежит», чем он отличается от учётной программы, " +
    "как устроены место, коробка и деталь, какие правила держат целостность, как выглядит " +
    "рабочий день склада, что осталось довести до идеала и в каком порядке запускать.",
    { size: 10.5, gap: 10 });

  let first = true;
  for (const name of CHAPTERS) {
    const blocks = parseFile(path.join(DIR, "txt", name + ".txt"), { plainLinks: true });
    for (const b of blocks) {
      if (b.t === "h1") {
        if (!first) H.newPage(doc);
        first = false;
        H.heading(doc, b.text, 1);
        H.hr(doc);
      } else if (b.t === "h2") {
        H.heading(doc, b.text, 2);
      } else if (b.t === "h3") {
        H.heading(doc, b.text, 3);
      } else if (b.t === "p") {
        H.paragraph(doc, b.text, { size: 10.5, gap: 6 });
      } else if (b.t === "list") {
        H.bullets(doc, b.items, { size: 10.5, color: doc.theme.ink });
      } else if (b.t === "olist") {
        b.items.forEach((it) => H.paragraph(doc, it.n + ". " + it.text, { size: 10.5, gap: 3 }));
      } else if (b.t === "table") {
        const cols = b.rows[0].length;
        H.table(doc, b.rows, { widths: Array(cols).fill(1 / cols), size: 8.5 });
      }
    }
  }

  const out = path.join(DIR, "Sklad-Sistema.pdf");
  await H.save(doc, out);
  console.log("готово:", out);
})();
