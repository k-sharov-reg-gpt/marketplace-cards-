const fs = require("fs");
const path = require("path");
const { parseFile, CHAPTERS } = require("./sklad-parse.cjs");

const DIR = __dirname;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s) =>
  esc(s).replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, t, u) => `<a href="${u.replace(/&amp;/g, "&")}">${t}</a>`);

const escAttr = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const MONTHS = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const now = new Date();
const dateStr = now.getDate() + ' ' + MONTHS[now.getMonth()] + ' ' + now.getFullYear();

const chapters = CHAPTERS.map((name) => ({ name, blocks: parseFile(path.join(DIR, "txt", name + ".txt")) }));

const nav = [];
const sections = [];

chapters.forEach((ch, ci) => {
  const id = "ch" + ci;
  const h1 = ch.blocks.find((b) => b.t === "h1");
  const title = h1 ? h1.text : ch.name;
  const subs = [];
  let num = 0;
  const html = [];
  let openList = false;

  for (const b of ch.blocks) {
    if (b.t === "h1") {
      if (openList) { html.push("</ul>"); openList = false; }
      html.push(`<h1 id="${id}">${inline(b.text)}</h1>`);
    } else if (b.t === "h2") {
      if (openList) { html.push("</ul>"); openList = false; }
      num++;
      const sid = `${id}-${num}`;
      subs.push({ id: sid, text: b.text });
      html.push(`<h2 id="${sid}">${inline(b.text)}</h2>`);
    } else if (b.t === "h3") {
      if (openList) { html.push("</ul>"); openList = false; }
      html.push(`<h3>${inline(b.text)}</h3>`);
    } else if (b.t === "p") {
      if (openList) { html.push("</ul>"); openList = false; }
      html.push(`<p>${inline(b.text)}</p>`);
    } else if (b.t === "list") {
      if (!openList) { html.push("<ul>"); openList = true; }
      b.items.forEach((it) => html.push(`<li>${inline(it)}</li>`));
    } else if (b.t === "olist") {
      if (openList) { html.push("</ul>"); openList = false; }
      html.push("<ol>");
      b.items.forEach((it) => html.push(`<li>${inline(it.text)}</li>`));
      html.push("</ol>");
    } else if (b.t === "table") {
      if (openList) { html.push("</ul>"); openList = false; }
      const [head, ...body] = b.rows;
      html.push("<table><thead><tr>" + head.map((c) => `<th>${inline(c)}</th>`).join("") + "</tr></thead><tbody>");
      body.forEach((r) => html.push("<tr>" + r.map((c) => `<td>${inline(c)}</td>`).join("") + "</tr>"));
      html.push("</tbody></table>");
    }
  }
  if (openList) html.push("</ul>");

  nav.push({ id, title, subs });
  sections.push(`<section>\n${html.join("\n")}\n</section>`);
});

// --- карты внутри файла: каждая живёт в своём iframe (srcdoc), чтобы её тёмная
//     тема не спорила с этим документом и файл оставался автономным
function scopeCss(css) {
  return css.replace(/([^{}]+)\{/g, (m, sel) => {
    const parts = sel
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => {
        if (s === ":root" || s === "body") return ".mapembed";
        if (s.startsWith(".mapembed")) return s;
        return ".mapembed " + s;
      });
    if (!parts.length) return m;
    return parts.join(", ") + "{";
  });
}

function mapEmbed(file) {
  const src = fs.readFileSync(path.join(DIR, "maps", file), "utf8");
  const css = (src.match(/<style>([\s\S]*?)<\/style>/) || ["", ""])[1];
  let body = (src.match(/<body>([\s\S]*?)<\/body>/) || ["", ""])[1];
  body = body.replace(/<footer>[\s\S]*?<\/footer>/i, "");
  return `<style>${scopeCss(css)}\n.mapembed{background:#0f1417;border-radius:10px;padding:18px 18px 8px;color:#e8eef2}
.mapembed .wrap{overflow-x:auto;overflow-y:visible;border:0;background:transparent;padding:0}
.mapembed svg{width:100%;height:auto;min-width:860px;display:block}
.mapembed header{margin-bottom:6px}
.mapembed h1{color:#e8eef2;font-size:19px;margin:0 0 4px}
.mapembed .sub{font-size:12px;line-height:1.45}
.mapembed .legend{font-size:11.5px;margin:6px 0 0;gap:12px}
.mapembed .legend .dot{width:8px;height:8px}</style>
<div class="mapembed">${body}</div>`;
}

const mapsHtml = `<section>
<h1 id="maps">Карты</h1>
<p>Две схемы, на которые удобно смотреть вместе с текстом: состояния одной вещи и путь «от ворот до руки» с адресами склада.</p>
<h2 id="map1">Карта состояний и переходов вещи</h2>
<p>Семь состояний и все переходы между ними: что наступает после скана «что», что после скана «куда», откуда вещь выбывает и куда возвращается. Возврат возможен только для выданного в цех — списанное и проданное не возвращается, для него есть только архив.</p>
${mapEmbed("karta-1-sostoyaniya.html")}
<h2 id="map2">Путь «от ворот до руки» и адреса склада</h2>
<p>Как выглядит движение детали от приёмки до выдачи и как устроена адресация зона / стеллаж / полка / ячейка.</p>
${mapEmbed("karta-2-potok-i-sklad.html")}
</section>`;
nav.push({ id: "maps", title: "Карты", subs: [{ id: "map1", text: "Состояния и переходы" }, { id: "map2", text: "Путь и адреса" }] });
sections.push(mapsHtml);

const navHtml = nav
  .map(
    (n) =>
      `<a href="#${n.id}" class="lvl1">${esc(n.title)}</a>` +
      n.subs.map((s) => `<a href="#${s.id}" class="lvl2">${esc(s.text)}</a>`).join(""),
  )
  .join("\n");

const spy = `
(function () {
  var KEY = "sklad-progress-v2";
  var links = Array.prototype.slice.call(document.querySelectorAll('aside a[href^="#"]'));
  var items = links.map(function (a) {
    var el = document.getElementById(a.getAttribute("href").slice(1));
    return { a: a, el: el };
  }).filter(function (x) { return x.el; });
  var bar = document.getElementById("progbar");
  var resume = document.getElementById("resume");
  var pending = false, saveTimer = null;

  function activeIndex() {
    var line = window.scrollY + Math.round(window.innerHeight * 0.35);
    var last = -1;
    for (var i = 0; i < items.length; i++) if (items[i].el.offsetTop <= line) last = i;
    return last;
  }

  function paint() {
    pending = false;
    var last = activeIndex();
    items.forEach(function (x, i) {
      x.a.classList.toggle("read", i < last);
      x.a.classList.toggle("active", i === last);
    });
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = (h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0) + "%";
  }

  function store() {
    var last = activeIndex();
    try {
      localStorage.setItem(KEY, JSON.stringify({
        href: last >= 0 ? items[last].a.getAttribute("href") : "",
        y: Math.round(window.scrollY),
        at: Date.now()
      }));
    } catch (e) {}
  }

  function onScroll() {
    if (!pending) { pending = true; requestAnimationFrame(paint); }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(store, 350);
  }

  function restore() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
    if (!saved) return false;
    var target = saved.href ? document.querySelector(saved.href) : null;
    var y = typeof saved.y === "number" && saved.y > 40 ? saved.y : (target ? target.offsetTop - 20 : 0);
    if (y <= 40) return false;
    var prev = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, y);
    document.documentElement.style.scrollBehavior = prev;
    if (resume) {
      var name = target ? target.textContent.trim() : "";
      resume.hidden = false;
      resume.innerHTML = "Открыто там, где вы остановились" + (name ? ": «" + name + "»" : "") +
        " · <a href='#' id='reset'>начать сначала</a>";
      resume.querySelector("#reset").addEventListener("click", function (e) {
        e.preventDefault();
        try { localStorage.removeItem(KEY); } catch (err) {}
        window.scrollTo({ top: 0, behavior: "smooth" });
        resume.hidden = true;
        setTimeout(paint, 120);
      });
    }
    return true;
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  window.addEventListener("beforeunload", store);
  document.addEventListener("visibilitychange", function () { if (document.hidden) store(); });
  paint();
  if (restore()) paint();

  document.querySelectorAll("iframe.mapframe").forEach(function (f) {
    function fit() {
      try {
        var d = f.contentDocument;
        if (d && d.documentElement) f.style.height = (d.documentElement.scrollHeight + 10) + "px";
      } catch (e) {}
    }
    f.addEventListener("load", fit);
    fit();
  });
})();
`;

const html = `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Складская система учёта деталей — полное описание</title>
<style>
:root{--bg:#f7f8f9;--ink:#1d2529;--muted:#5c6b73;--line:#d5dde2;--accent:#1f6f8b}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 "Segoe UI",system-ui,sans-serif}
aside{position:fixed;top:0;left:0;bottom:0;width:310px;overflow:auto;background:#fff;border-right:1px solid var(--line);padding:20px 14px 40px}
aside .brand{font-size:12.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:0 0 8px}
.prog{height:4px;background:#e8eef1;border-radius:2px;overflow:hidden;margin:0 10px 12px}
.prog i{display:block;height:100%;width:0;background:var(--accent);transition:width .12s linear}
aside a{display:block;padding:6px 10px;border-radius:7px;color:var(--ink);text-decoration:none;font-size:14px;transition:background .12s ease,color .12s ease}
aside a.lvl1{font-weight:600;margin-top:10px}
aside a.lvl2{font-size:12.5px;color:var(--muted);padding-left:22px}
aside a:hover{background:#eef4f6}
aside a.read{background:rgba(31,111,139,.10);color:#3c5a66}
aside a.lvl2.read{background:rgba(31,111,139,.07)}
aside a.active{background:var(--accent);color:#fff}
aside a.active.lvl2{color:#eaf4f8}
aside .resume{margin:10px 10px 0;padding:8px 10px;border-radius:7px;background:#eef4f6;font-size:12.5px;color:var(--muted);line-height:1.45}
aside .resume a{display:inline;padding:0;color:var(--accent);text-decoration:underline;font-size:12.5px;border-radius:0}
aside .resume a:hover{background:none}
main{margin-left:310px;padding:34px 46px 90px;max-width:1000px}
h1{font-size:26px;margin:0 0 16px}
section+section h1{margin-top:46px}
h2{font-size:20px;margin:28px 0 10px;border-bottom:1px solid var(--line);padding-bottom:6px}
h3{font-size:17px;margin:22px 0 8px}
p{margin:0 0 10px}
main a{color:var(--accent);text-decoration:none;border-bottom:1px solid rgba(31,111,139,.35)}
main a:hover{border-bottom-color:var(--accent);background:rgba(31,111,139,.06)}
td a{font-weight:600}
ul,ol{margin:0 0 12px;padding-left:22px}
li{margin:3px 0}
table{border-collapse:collapse;width:100%;margin:12px 0 18px;font-size:14px;background:#fff}
th,td{border:1px solid var(--line);padding:7px 9px;text-align:left;vertical-align:top}
th{background:#eef4f6;font-weight:600}
.top{border-left:3px solid var(--accent);padding:10px 14px;background:#fff;margin:0 0 22px;color:var(--muted)}
figure.map{margin:16px 0 28px;background:#fff;border:1px solid var(--line);border-radius:10px;padding:8px}
figure.map figcaption{font-size:12.5px;color:var(--muted);padding:2px 4px 8px}
iframe.mapframe{width:100%;height:620px;border:0;border-radius:8px;background:#0f1417;display:block}
main .mapembed{width:calc(100vw - 402px);max-width:1400px}
@media print{main .mapembed{width:100%;max-width:none}}
@media print{aside{display:none}main{margin:0;padding:0;max-width:none}h2{page-break-after:avoid}section{page-break-before:always}iframe.mapframe{height:520px}}
</style></head><body>
<aside><div class="brand">Склад деталей</div><div class="prog"><i id="progbar"></i></div><div class="resume" id="resume" hidden></div>${navHtml}
<div style="margin-top:18px;font-size:12px;color:var(--muted);padding:0 10px">Прочитанное подсвечивается в оглавлении: текущий раздел — плотным цветом, пройденные — полупрозрачным.<div style="margin-top:10px;font-size:12px;color:var(--muted);padding:0 10px">Версия от ${dateStr}</div></div></aside>
<main>
<div class="top"><p><strong>Если времени мало</strong> — откройте короткую версию: <a href="Kratko-o-sklade.html">Kratko-o-sklade.html</a>, две страницы. Здесь — полное описание: восемь глав и две карты, от «зачем» до критериев готовности. Слева оглавление: видно, где вы сейчас и что уже прочитано.</p></div>
${sections.join("\n")}
</main>
<script>${spy}</script>
</body></html>`;

const out = path.join(DIR, "Sklad-Sistema.html");
fs.writeFileSync(out, html, "utf8");
console.log("готово:", out, "| глав:", chapters.length, "+ карты | размер, КБ:", Math.round(html.length / 1024));
