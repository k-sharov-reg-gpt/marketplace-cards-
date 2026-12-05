const os = require("os");
const path = require("path");
const CFG = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config");
const W = require(path.join(CFG, "gigatool", "skills", "word", "helpers", "index.cjs"));
const { parseFile, CHAPTERS } = require("./sklad-parse.cjs");

const DIR = __dirname;

(async () => {
  const doc = W.createDoc({ title: "Складская система учёта деталей" });

  doc.heading("Складская система учёта деталей", 1);
  doc.paragraph("Система, процессы и порядок запуска. Комплект документов: восемь глав, карты и навигатор.", { gap: 120 });
  doc.paragraph("Собрано 3 декабря 2026 года", { gap: 240 });
  doc.paragraph(
    "Что внутри: зачем нужен слой «где лежит», чем он отличается от учётной программы, как устроены место, " +
    "коробка и деталь, какие правила держат целостность, как выглядит рабочий день склада, что осталось " +
    "довести до идеала и в каком порядке запускать.",
    { gap: 240 },
  );

  let first = true;
  for (const name of CHAPTERS) {
    const blocks = parseFile(path.join(DIR, "txt", name + ".txt"), { plainLinks: true });
    for (const b of blocks) {
      if (b.t === "h1") {
        if (!first) doc.pageBreak();
        first = false;
        doc.heading(b.text, 1);
      } else if (b.t === "h2") {
        doc.heading(b.text, 2);
      } else if (b.t === "h3") {
        doc.heading(b.text, 3);
      } else if (b.t === "p") {
        doc.paragraph(b.text, { gap: 120 });
      } else if (b.t === "list") {
        doc.bullets(b.items);
      } else if (b.t === "olist") {
        b.items.forEach((it) => doc.paragraph(it.n + ". " + it.text, { gap: 60 }));
      } else if (b.t === "table") {
        const cols = b.rows[0].length;
        doc.table(b.rows, { widths: Array(cols).fill(1 / cols) });
      }
    }
  }

  const out = path.join(DIR, "Sklad-Sistema.docx");
  await doc.save(out);
  console.log("готово:", out);
})();
