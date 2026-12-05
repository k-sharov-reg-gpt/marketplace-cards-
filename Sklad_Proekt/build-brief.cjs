const fs = require("fs");
const path = require("path");
const os = require("os");
const CFG = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config");
const H = require(path.join(CFG, "gigatool", "skills", "pdf", "helpers", "index.cjs"));

const DIR = __dirname;

const blocks = [
  { t: "p", x: "Сейчас на складе уже есть программа, в которой ищут детали, и сотрудник, который этим занимается. Я не предлагаю ни выкидывать программу, ни менять сотрудника. Речь о другом: у детали нет адреса, а у склада нет записи, кто и когда её взял." },
  { t: "h2", x: "Что происходит сейчас" },
  { t: "p", x: "Когда нужна деталь, начинается поиск: «кажется, подшипники на третьем стеллаже, во второй коробке». Иногда находит быстро, иногда обходит весь склад. Это не лень и не невнимательность — просто у вещи нет постоянного места, которое записано где-то, кроме памяти." },
  { t: "h2", x: "Что предлагаю" },
  { t: "p", x: "Три простые вещи, без сложной техники." },
  { t: "ul", x: ["На каждую полку — номер: зона, стеллаж, полка. Один раз наклеили — и полка перестала быть «третьей слева».", "На коробку и на деталь — наклейка с номером. Номер маленький, а за ним в программе всё: что внутри, откуда пришло, где лежало.", "Взял или переставил — один скан. Сканируется то, что берёшь, и то, куда кладёшь. Всё, поиск закончился."] },
  { t: "h2", x: "Что это даёт" },
  { t: "ul", x: ["Любую деталь находят за секунды, а не за полчаса.", "Видно, где что лежит — без звонков и расспросов.", "Видно, кто взял и когда: если деталь не вернули, это факт, а не догадка.", "Меньше потерь: то, что пришло без бумаг или испортилось, лежит отдельно и не мешает работе."] },
  { t: "h2", x: "Сколько это стоит" },
  { t: "p", x: "Наклейки и обычный телефон с камерой — самое дешёвое из всего. Принтер этикеток нужен только при большом потоке коробок. Программу имеет смысл писать не сразу: сначала проверяем порядок на одном стеллаже, две–три недели, и смотрим, стало ли быстрее." },
  { t: "h2", x: "Что нужно от вас" },
  { t: "p", x: "Двадцать–тридцать минут на складе: посмотреть, как сейчас ищут деталь, и задать несколько вопросов. Готовить ничего не нужно, бумаги и документы — какие есть, показывать не обязательно." },
  { t: "h2", x: "Если захотите подробностей" },
  { t: "p", x: "Всё описание — в отдельном файле Sklad-Sistema.html: восемь глав, две карты, правила, процессы и порядок запуска. Открывается двойным щелчком, интернет не нужен. Читать целиком не нужно — достаточно первых двух страниц." },
  { t: "p", x: "Это ни к чему Вас не обязывает." }
];

const htmlBody = blocks
  .map((b) => {
    if (b.t === "h2") return `<h2>${b.x}</h2>`;
    if (b.t === "ul") return "<ul>" + b.x.map((i) => `<li>${i}</li>`).join("") + "</ul>";
    if (b.x.includes("Sklad-Sistema.html"))
      return `<p>${b.x.replace("Sklad-Sistema.html", '<a href="Sklad-Sistema.html">Sklad-Sistema.html</a>')}</p>`;
    return `<p>${b.x}</p>`;
  })
  .join("\n");

const html = `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Склад без поисков — коротко</title>
<style>
:root{--bg:#fbfaf7;--ink:#22292d;--muted:#5c6b73;--line:#e2dcd2;--accent:#1f6f8b}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:19px/1.65 "Segoe UI",system-ui,sans-serif}
.page{max-width:760px;margin:0 auto;padding:44px 28px 70px}
.kicker{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);margin:0 0 10px}
h1{font-size:32px;line-height:1.25;margin:0 0 8px;font-weight:700}
.lead{font-size:19px;color:var(--muted);margin:0 0 26px}
h2{font-size:22px;margin:32px 0 10px;padding-bottom:6px;border-bottom:1px solid var(--line)}
p{margin:0 0 14px}
ul{margin:0 0 16px;padding-left:24px}
li{margin:8px 0}
a{color:var(--accent);text-decoration:none;border-bottom:1px solid rgba(31,111,139,.35)}
a:hover{border-bottom-color:var(--accent)}
.foot{margin-top:34px;padding-top:16px;border-top:1px solid var(--line);font-size:15px;color:var(--muted)}
@media print{body{font-size:12pt;background:#fff}.page{padding:0;max-width:none}h2{page-break-after:avoid}}
</style></head><body><div class="page">
<p class="kicker">Коротко о предложении</p>
<h1>Склад без поисков</h1>
<p class="lead">Евгений Леонидович, здесь на двух страницах — суть. Подробное описание лежит отдельно, ссылка в конце.</p>
${htmlBody}
<div class="foot">Подробное описание: <a href="Sklad-Sistema.html">Sklad-Sistema.html</a> · то же в PDF: Sklad-Sistema.pdf</div>
</div></body></html>`;

fs.writeFileSync(path.join(DIR, "Kratko-o-sklade.html"), html, "utf8");
console.log("готово: Kratko-o-sklade.html");

(async () => {
  const doc = await H.createDoc();
  H.paragraph(doc, "КОРОТКО О ПРЕДЛОЖЕНИИ", { size: 9.5, color: doc.theme.accent, gap: 2 });
  H.heading(doc, "Склад без поисков", 1);
  H.paragraph(doc, "Евгений Леонидович, здесь на двух страницах — суть. Подробное описание лежит отдельно.", { size: 11, color: doc.theme.muted, gap: 12 });
  H.hr(doc);
  for (const b of blocks) {
    if (b.t === "h2") H.heading(doc, b.x, 2);
    else if (b.t === "ul") H.bullets(doc, b.x, { size: 11 });
    else H.paragraph(doc, b.x, { size: 11.5, gap: 8 });
  }
  await H.save(doc, path.join(DIR, "Kratko-o-sklade.pdf"));
  console.log("готово: Kratko-o-sklade.pdf");
})();
