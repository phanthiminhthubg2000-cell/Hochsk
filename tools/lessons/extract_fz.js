// Trích window.LESSON của bài giảng 发展汉语·高级综合 (public/lectures/fz-z1, fz-z2) thành JSON cho trang Con Đường (/con-duong/fz1-XX)
// Kèm "seg": câu → các mảnh từ (tách theo từ điển thẻ HSK + từ của bài), dùng cho dạng xếp mảnh.
// Chạy lại khi sửa bài giảng:  node tools/lessons/extract_fz.js && node tools/lessons/build_index.mjs
// Ngoài ra ghi public/data/fz-vocab.json cho Flashcard bài cũ.
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const LDIR = path.join(ROOT, "public", "lectures");
const OUT = path.join(ROOT, "public", "data", "con-duong");
fs.mkdirSync(OUT, { recursive: true });

const dict = new Set();
for (const f of fs.readdirSync(path.join(ROOT, "public", "data", "cards"))) {
  if (!f.endsWith(".json")) continue;
  for (const c of JSON.parse(fs.readFileSync(path.join(ROOT, "public", "data", "cards", f), "utf8"))) if (c[0]) dict.add(c[0].replace(/[（(].*?[)）]/g, ""));
}
const strip = (x) => String(x || "").replace(/<[^>]+>/g, "");
const isHan = (c) => /[㐀-鿿]/.test(c);
// Ưu tiên jieba (cài tạm: npm i --no-save jieba-wasm); không có thì tách theo từ điển thẻ HSK
let jieba = null;
try { jieba = require(process.env.JIEBA || "jieba-wasm"); } catch (_) { console.log("Không có jieba-wasm — tách theo từ điển thẻ"); }
function seg(s, local) {
  if (jieba) {
    if (jieba.add_word) local.forEach((w) => { try { jieba.add_word(w); } catch (_) {} });
    // dấu câu trong câu → "|" (ranh giới vế, để khi ghép mảnh không ghép xuyên dấu phẩy)
    const t = jieba.cut(s, true).map((x) => x.trim()).filter(Boolean).map((x) => (/[\u3400-\u9fffA-Za-z0-9]/.test(x) ? x : "|"));
    return t.filter((x, i) => !(x === "|" && (i === 0 || i === t.length - 1 || t[i - 1] === "|")));
  }
  const out = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (!isHan(c)) {
      if (/[A-Za-z0-9]/.test(c)) { let j = i; while (j < s.length && /[A-Za-z0-9.%]/.test(s[j])) j++; out.push(s.slice(i, j)); i = j; continue; }
      i++; continue; // bỏ dấu câu
    }
    let w = c;
    for (let n = 6; n >= 2; n--) { const t = s.slice(i, i + n); if (t.length === n && [...t].every(isHan) && (local.has(t) || dict.has(t))) { w = t; break; } }
    out.push(w); i += w.length;
  }
  return out;
}

const files = [];
for (const [d, book] of [["fz-z1", 1], ["fz-z2", 2]]) {
  const dir = path.join(LDIR, d); if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).sort()) if (/^LESSON_\d+\.html$/.test(f)) files.push([path.join(dir, f), book]);
}
const vocab = {};
for (const [f, book] of files) {
  const s = fs.readFileSync(f, "utf8");
  const m = s.match(/<script>(\(function\(\)\{[\s\S]*?window\.LESSON=L;\}\)\(\);)<\/script>/);
  if (!m) { console.log("bỏ qua", f); continue; }
  const window = {}; eval(m[1]); const L = window.LESSON;
  const local = new Set([...(L.V || []).map(v => v[1]), ...(L.extra || []).map(x => x[0]), ...(L.G || []).map(g => g.word).filter(Boolean)]);
  const sents = new Set();
  (L.G || []).forEach(g => { (g.ex || []).forEach(e => sents.add(e[0])); (g.practice?.items || []).forEach(it => sents.add(it[1])); });
  (L.V || []).forEach(v => v[10] && sents.add(v[10]));
  const segMap = {}; sents.forEach(x => { const t = strip(x); segMap[t] = seg(t, local); });
  // Luyện tập: câu chọn từ (综合练习 + 字词准备) và sắp xếp câu
  const FILL = [], ORDER = [], HSKQ = [];
  const fillBlocks = [...(L.EX || []).filter(k => k.type === "fill"), ...((L.WARM && L.WARM.tasks) || []).filter(k => k.type === "fill")];
  fillBlocks.forEach(k => k.items.forEach(it => { const mm = /\{([^}]+)\}/.exec(it[0]); if (mm) FILL.push({ sent: it[0].replace(/\{[^}]+\}/, "＿＿"), ans: mm[1], opts: k.bank }); }));
  (L.EX || []).filter(k => k.type === "order").forEach(k => k.sets.forEach(st => ORDER.push({ tokens: st.ans.split("").map(c => (st.items.find(r => r[0] === c) || [])[1]).filter(Boolean), ans: st.full })));
  // Thí luyện: câu hỏi đọc hiểu (阅读)
  ((L.READ && L.READ.A) || []).forEach(a => {
    const passage = a.paras.join("\n").replace(/\(\d\)/g, "＿＿");
    (a.qs || []).forEach(q => {
      if (q.type === "mcq") q.items.forEach(it => HSKQ.push({ ins: strip(it.q), passage, fold: true, o: it.o, a: it.a, why: strip(it.why || "") }));
      if (q.type === "tf") q.items.forEach(it => HSKQ.push({ ins: "Theo bài đọc, câu sau đúng hay sai?", sent: it[0], passage, fold: true, o: ["√ 对", "× 错"], a: it[1] ? 0 : 1, why: strip(it[2] || "") }));
    });
  });
  const id = `fz${book}-${String(L.num).padStart(2, "0")}`;
  const keep = { id, num: L.num, unit: L.unit || null, title: L.title, vn: L.vn, goals: L.goals, outline: L.outline, vgroups: L.vgroups, V: L.V, extra: L.extra, T: L.T, G: L.G, BX: L.BX, FILL, ORDER, HSKQ, W: { task: L.W.task, target: L.W.target, model: L.W.model }, SUM: L.SUM, lecture: "/" + path.relative(path.join(ROOT, "public"), f).split(path.sep).join("/"), seg: segMap };
  fs.writeFileSync(path.join(OUT, id + ".json"), JSON.stringify(keep));
  vocab[L.gnum || L.num] = { title: L.title, vn: L.vn, label: `${L.bookShort} · Bài ${L.num}`, V: L.V.map(v => [v[1], v[2], v[4], strip(v[5]), strip(v[10]), strip(v[11])]) };
  console.log(id, "V", L.V.length, "FILL", FILL.length, "ORDER", ORDER.length, "HSKQ", HSKQ.length);
}
fs.writeFileSync(path.join(ROOT, "public", "data", "fz-vocab.json"), JSON.stringify(vocab));
console.log("Đã ghi", files.length, "bài");
