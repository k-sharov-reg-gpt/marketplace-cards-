const fs = require("fs");

function clean(s) {
  return String(s)
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/`(.+?)`/g, "$1")
        .replace(/\u00a0/g, " ")
    .trim();
}

function stripLinks(s) {
  return String(s).replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1");
}

function isTableSeparator(cells) {
  return cells.every((c) => /^:?-{2,}:?$/.test(c.replace(/\s/g, "")));
}

function parseFile(file, opts = {}) {
  const cl = opts.plainLinks ? (s) => stripLinks(clean(s)) : clean;
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) { i++; continue; }

    if (line.startsWith("### ")) { blocks.push({ t: "h3", text: cl(line.slice(4)) }); i++; continue; }
    if (line.startsWith("## ")) { blocks.push({ t: "h2", text: cl(line.slice(3)) }); i++; continue; }
    if (line.startsWith("# ")) { blocks.push({ t: "h1", text: cl(line.slice(2)) }); i++; continue; }

    if (line.startsWith("|")) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const cells = lines[i].trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(cl);
        if (!isTableSeparator(cells)) rows.push(cells);
        i++;
      }
      const width = Math.max(...rows.map((r) => r.length));
      const norm = rows.map((r) => (r.length < width ? r.concat(Array(width - r.length).fill("")) : r));
      blocks.push({ t: "table", rows: norm });
      continue;
    }

    if (/^[-*]\s/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*]\s/.test(lines[i].trim())) {
        items.push(cl(lines[i].trim().slice(2)));
        i++;
      }
      blocks.push({ t: "list", items });
      continue;
    }

    if (/^\d+\.\s/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
        const m = lines[i].trim().match(/^(\d+)\.\s+(.*)$/);
        items.push({ n: m[1], text: cl(m[2]) });
        i++;
      }
      blocks.push({ t: "olist", items });
      continue;
    }

    blocks.push({ t: "p", text: cl(line) });
    i++;
  }
  return blocks;
}

const CHAPTERS = [
  "00-obzor",
  "01-mirovye-praktiki",
  "02-edinicy-i-pravila",
  "03-model-dannyh",
  "04-processy-i-scenarii",
  "05-chto-dovesti-do-ideala",
  "06-otkrytye-voprosy",
  "07-ekonomika-roli-metriki-etapy",
];

module.exports = { parseFile, CHAPTERS, clean, stripLinks };
