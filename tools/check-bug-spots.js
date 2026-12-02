// Проверка разметки вопросов «найди ошибку» (type: "bug") во всех уроках:
// у каждого есть spots, каждое место находится в коде (тем же разбором строки, что и на сайте), строки мест — из answer.
//   node tools/check-bug-spots.js            — все уроки
//   node tools/check-bug-spots.js m01 m02    — только эти модули
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const w = fs.readFileSync(path.join(root, "site/js/widgets.js"), "utf8");
const a = w.indexOf("// <bugspots>"), b = w.indexOf("// </bugspots>");
if (a < 0 || b < 0) throw new Error("в widgets.js нет меток <bugspots>");
const { codeTokens, resolveSpot } = new Function(w.slice(a, b) + "; return { codeTokens, resolveSpot };")();
const only = process.argv.slice(2);
let total = 0, bad = 0, noSpots = 0;
for (const m of fs.readdirSync(path.join(root, "site/lessons")).filter((x) => /^m\d\d$/.test(x) && (!only.length || only.includes(x))))
  for (const f of fs.readdirSync(path.join(root, "site/lessons", m)).filter((x) => x.endsWith(".html"))) {
    const s = fs.readFileSync(path.join(root, "site/lessons", m, f), "utf8");
    for (const x of s.matchAll(/<script type="application\/json">([\s\S]*?)<\/script>/g)) {
      let j; try { j = JSON.parse(x[1]); } catch (e) { console.log("BAD JSON", m + "/" + f, e.message); bad++; continue; }
      const walk = (o) => {
        if (Array.isArray(o)) return o.forEach(walk);
        if (!o || typeof o !== "object") return;
        if (o.type === "bug") {
          total++;
          const where = `${m}/${f} «${String(o.q || "").slice(0, 40)}»`;
          const lines = String(o.code).split("\n");
          if (!Array.isArray(o.spots) || !o.spots.length) { noSpots++; console.log("НЕТ spots:", where); }
          else o.spots.forEach((sp, k) => {
            const alts = [sp, ...(sp.or || [])];
            alts.forEach((alt) => {
              const r = resolveSpot(lines, alt);
              if (!r) { bad++; console.log(`НЕ НАЙДЕНО место ${k + 1}:`, where, JSON.stringify(alt), "| строка:", JSON.stringify(lines[alt.line - 1]), "| кусочки:", codeTokens(lines[alt.line - 1] || "").map((t) => t.t).join(" ")); }
            });
            if (Array.isArray(o.answer) && !o.answer.includes(sp.line)) console.log(`предупреждение: место ${k + 1} на строке ${sp.line}, а answer = ${JSON.stringify(o.answer)}:`, where);
          });
        }
        Object.values(o).forEach(walk);
      };
      walk(j);
    }
  }
console.log(`вопросов «найди ошибку»: ${total}, без spots: ${noSpots}, ошибок разметки: ${bad}`);
process.exitCode = noSpots || bad ? 1 : 0;
