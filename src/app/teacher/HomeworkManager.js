"use client";
// TRANG GIÁO VIÊN · BÀI TẬP VỀ NHÀ — học viên gửi ảnh bài viết tay (tóm tắt 课文 / bài văn) qua nhóm Zalo;
// cô tải ảnh lên đây theo lớp/học viên → AI đọc chữ + chấm → cô duyệt, sửa điểm/nhận xét, sao chép gửi lại Zalo.
import { useEffect, useMemo, useRef, useState } from "react";
import { collection, doc, getDoc, getDocs, setDoc, onSnapshot, updateDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import { HW_COL, HW_IMG, PARTS, partName, kwNums, hasEssay, isHsk5, zhReview, lectureText, lectureHw, lectureEssays, sessionOf, fmtTime, compressImage, rotateDataUrl } from "../../lib/homework";
import { STATIC_LECTURES } from "../staticLectures";

const btn = "rounded-xl font-bold text-sm transition-colors disabled:opacity-50";
const SC = { summary: "Tóm tắt", essay: "Bài văn", content: "Nội dung", structure: "Bố cục", vocab: "Từ vựng", grammar: "Ngữ pháp", length: "Độ dài", coverage: "Đủ ý", own: "Lời của mình" };
const tone = (v) => (v >= 80 ? "bg-emerald-50 text-emerald-700 border-emerald-200" : v >= 60 ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-rose-50 text-rose-600 border-rose-200");

// Tô đỏ các cụm sai trong bản chép
function Marked({ text, errors }) {
  const parts = useMemo(() => {
    const ws = (errors || []).map((e) => e.wrong).filter((w) => w && text.includes(w)).sort((a, b) => b.length - a.length);
    if (!ws.length) return [text];
    const re = new RegExp("(" + ws.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "g");
    return text.split(re);
  }, [text, errors]);
  return <>{parts.map((p, i) => { const e = (errors || []).find((x) => x.wrong === p); return e ? <mark key={i} title={`→ ${e.right} · ${e.why || ""}`} className="bg-rose-100 text-rose-700 rounded px-0.5 underline decoration-rose-400">{p}<sup className="text-emerald-700 font-bold ml-0.5 no-underline">{e.right}</sup></mark> : <span key={i}>{p}</span>; })}</>;
}

// Kết quả AI có thể lệch khuôn (chuỗi thay vì mảng, đối tượng thay vì chữ…) → chuẩn hoá trước khi hiển thị để trang không lỗi
const S = (x) => (x == null ? "" : typeof x === "string" ? x : typeof x === "number" || typeof x === "boolean" ? String(x) : Array.isArray(x) ? x.map(S).filter(Boolean).join("\n") : Object.entries(x).map(([k, v]) => `${k}: ${S(v)}`).join("\n"));
const A = (x) => (Array.isArray(x) ? x : x == null || x === "" ? [] : [x]);
const N = (x) => { const n = Number(x); return Number.isFinite(n) ? n : null; };
const scoreMap = (o) => { const r = {}; if (o && typeof o === "object") Object.entries(o).forEach(([k, v]) => { const n = N(v); if (n != null) r[k] = n; }); return r; };
// lỗi thuộc phần nào: "kw1".."kw5" (bài khoá), "essay" (bài văn), "" (không rõ)
const CNN = "一二三四五";
function secKey(x) {
  const t = S(x).trim(); if (!t) return "";
  if (/作文|văn|essay/i.test(t)) return "essay";
  const d = t.match(/\d/); if (d) return "kw" + d[0];
  const c = [...t].find((ch) => CNN.includes(ch)); return c ? "kw" + (CNN.indexOf(c) + 1) : "";
}
export function normAI(ai) {
  if (!ai || typeof ai !== "object") return null;
  const pt = (p) => (p && typeof p === "object" ? { vi: S(p.vi ?? p.text ?? p.point ?? ""), hit: !!p.hit } : { vi: S(p), hit: false });
  return {
    ...ai,
    ocr: S(ai.ocr), hand: S(ai.hand), comment: S(ai.comment), sample: S(ai.sample), source_title: S(ai.source_title), fixed: S(ai.fixed),
    chars: N(ai.chars), score: scoreMap(ai.score),
    errors: A(ai.errors).filter((e) => e && typeof e === "object").map((e) => ({ sec: secKey(e.sec), wrong: S(e.wrong), right: S(e.right), type: S(e.type), why: S(e.why) })),
    upgrades: A(ai.upgrades).map((x) => (x && typeof x === "object" ? { orig: S(x.orig), better: S(x.better) } : { orig: "", better: S(x) })),
    strengths: A(ai.strengths).map(S).filter(Boolean),
    crossed: A(ai.crossed).map(S).filter(Boolean), unclear: A(ai.unclear).map(S).filter(Boolean),
    tips: A(ai.tips).map(S).filter(Boolean),
    points: A(ai.points).map(pt),
    req_check: A(ai.req_check).map((r) => (r && typeof r === "object" ? { req: S(r.req), ok: !!r.ok, note: S(r.note) } : { req: S(r), ok: false, note: "" })),
    sections: A(ai.sections).filter((x) => x && typeof x === "object").map((x, i) => ({ ...x, n: N(x.n) || i + 1, title: S(x.title), score: N(x.score), comment: S(x.comment), fixed: S(x.fixed), points: A(x.points).map(pt), kw_used: A(x.kw_used).map(S), kw_missing: A(x.kw_missing).map(S) })),
    essay: ai.essay && typeof ai.essay === "object" ? { ...ai.essay, topic: S(ai.essay.topic), comment: S(ai.essay.comment), fixed: S(ai.essay.fixed), chars: N(ai.essay.chars), score: scoreMap(ai.essay.score) } : null,
  };
}

// Chữa lỗi của một bài khoá / bài văn: danh sách lỗi → sửa + giải thích, và bản đã sửa hoàn chỉnh
function SecFix({ errs, fixed }) {
  if (!errs.length && !fixed) return null;
  const zh = { fontFamily: '"Noto Sans SC",sans-serif' };
  return (
    <div className="mt-2 border-t border-slate-100 pt-2 grid gap-1.5">
      {errs.length > 0 && <div className="text-xs font-bold text-slate-500">Chữa lỗi ({errs.length})</div>}
      {errs.map((e, i) => (
        <div key={i} className="text-sm grid grid-cols-[auto_1fr] gap-x-2">
          <span className="text-slate-400 text-xs pt-0.5">{i + 1}.</span>
          <div><span className="text-rose-600 line-through decoration-rose-300" style={zh}>{e.wrong}</span> → <b className="text-emerald-700" style={zh}>{e.right}</b>
            {(e.why || e.type) && <div className="text-xs text-slate-600">{e.type && <span className="text-slate-400">[{e.type}] </span>}{e.why}</div>}</div>
        </div>
      ))}
      {fixed && <details className="text-sm"><summary className="cursor-pointer text-xs font-bold text-emerald-700">✍️ Bản đã sửa hoàn chỉnh</summary><div className="mt-1 rounded-lg bg-emerald-50/60 border border-emerald-100 p-2 whitespace-pre-wrap leading-relaxed" style={zh}>{fixed}</div></details>}
    </div>
  );
}

function Item({ db, h, open, setOpen, regrade, grading }) {
  const [imgs, setImgs] = useState(null); const [big, setBig] = useState(null);
  const ai = useMemo(() => normAI(h.ai), [h.ai]);
  const [score, setScore] = useState(""); const [cmt, setCmt] = useState(""); const [fix, setFix] = useState(true); const [saving, setSaving] = useState(false);
  useEffect(() => { if (open && !imgs) getDoc(doc(db, HW_IMG, h.id)).then((s) => setImgs(s.data()?.images || [])).catch(() => setImgs([])); }, [open, imgs, db, h.id]);
  useEffect(() => {
    setScore(h.teacherScore ?? (ai?.score?.total != null ? Math.round(ai.score.total / 10) : ""));
    setCmt(h.teacherComment ?? (ai?.comment || ""));
  }, [h.id, ai, h.teacherScore, h.teacherComment]);
  const zh5 = zhReview(h.level || h.lectureLevel); // HSK5: tin nhắn gửi học viên toàn tiếng Trung
  const [withFixed, setWithFixed] = useState(false);
  const fixesText = useMemo(() => {
    if (!ai) return "";
    const line = (e) => `✗ ${e.wrong} → ✓ ${e.right}${e.why ? ` (${e.why})` : ""}`;
    const one = isHsk5(h.level || h.lectureLevel) && (ai.sections || []).length <= 1;
    const head = (k) => k === "essay" ? (zh5 ? "【作文】" : "✍️ Bài văn 作文") : (zh5 ? `【课文${one ? "" : CNN[+k.slice(2) - 1] || ""}】` : `📖 Bài khoá ${one ? "" : k.slice(2) + " · 课文" + (CNN[+k.slice(2) - 1] || "")}`.trim());
    const groups = [...(ai.sections || []).map((x) => ({ k: "kw" + x.n, fixed: x.fixed })), ...(ai.essay ? [{ k: "essay", fixed: ai.essay.fixed || ai.fixed }] : kwNums(h.part).length ? [] : [{ k: "essay", fixed: ai.fixed }])];
    const out = []; const used = new Set();
    groups.forEach((g) => {
      const es = (ai.errors || []).filter((e) => e.sec === g.k); es.forEach((e) => used.add(e));
      const fx = withFixed && g.fixed ? `${zh5 ? "修改后：" : "Bản đã sửa:"}\n${g.fixed}` : "";
      if (es.length || fx) out.push([head(g.k), ...es.map(line), fx].filter(Boolean).join("\n"));
    });
    const rest = (ai.errors || []).filter((e) => !used.has(e));
    if (rest.length) out.push([out.length ? (zh5 ? "【其他】" : "📌 Lỗi khác") : "", ...rest.map(line)].filter(Boolean).join("\n"));
    return out.join("\n\n");
  }, [ai, withFixed, zh5, h.part, h.level, h.lectureLevel]);
  const ret = async () => {
    setSaving(true);
    try { await updateDoc(doc(db, HW_COL, h.id), { status: "returned", teacherScore: score === "" ? null : Number(score), teacherComment: cmt.trim(), teacherFixes: fix ? fixesText : "", returnedAt: serverTimestamp() }); setOpen(null); }
    catch (e) { alert("Chưa lưu được: " + (e.message || e)); }
    setSaving(false);
  };
  const [copied, setCopied] = useState(false); const [up2, setUp2] = useState(false);
  const partZh = [kwNums(h.part).length ? "课文缩写" : "", hasEssay(h.part) ? "作文" : ""].filter(Boolean).join(" + ");
  const zalo = () => [`📝 ${h.studentName} · ${h.lectureName} · ${zh5 ? partZh : partName(h.part, h.level || h.lectureLevel)}`, score !== "" && score != null ? (zh5 ? `分数：${score}/10` : `Điểm: ${score}/10`) : "", cmt.trim(), fix && fixesText ? (zh5 ? "改错：\n" : "Sửa lỗi:\n") + fixesText : "", up2 && ai?.upgrades?.length ? (zh5 ? "这样写更自然：\n" : "Viết thế này tự nhiên hơn:\n") + ai.upgrades.map((x) => "→ " + x.better).join("\n") : ""].filter(Boolean).join("\n\n");
  const copy = async () => { const t = zalo(); try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); } setCopied(true); setTimeout(() => setCopied(false), 2000); };
  const del = async () => { if (!confirm(`Xoá bài của ${h.studentName}?`)) return; await deleteDoc(doc(db, HW_COL, h.id)).catch(() => {}); await deleteDoc(doc(db, HW_IMG, h.id)).catch(() => {}); };
  const total = ai?.score?.total;
  const rest = useMemo(() => { if (!ai) return []; const shownIn = new Set([...(ai.sections || []).map((x) => "kw" + x.n), ...(ai.essay ? ["essay"] : [])]); return (ai.errors || []).filter((e) => !shownIn.has(e.sec)); }, [ai]);
  return (
    <div className={`rounded-2xl border bg-white shadow-sm ${open ? "border-emerald-300" : "border-[#E2E8F0]"}`}>
      <button onClick={() => setOpen(open ? null : h.id)} className="w-full text-left p-3 md:p-4 flex items-center gap-3">
        <div className={`w-12 h-12 shrink-0 rounded-xl border grid place-items-center font-black ${total != null ? tone(total) : "bg-slate-50 text-slate-400 border-slate-200"}`}>{grading ? "…" : total != null ? total : h.aiError ? "!" : "–"}</div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-[#142033] break-words">{h.studentName} <span className="font-normal text-slate-500 text-sm">· {h.className}</span></div>
          <div className="text-xs text-slate-500 break-words"><b className="text-slate-700">{partName(h.part, h.level || h.lectureLevel)}</b> · {h.lectureName} · <b className="text-[#9E2F22]">buổi {sessionOf(h)}</b> · {fmtTime(h.createdAt)} · {h.pages || "?"} trang</div>
        </div>
        <span className={`text-[11px] font-bold px-2 py-1 rounded-full shrink-0 ${h.status === "returned" ? "bg-emerald-50 text-emerald-700" : grading ? "bg-sky-50 text-sky-700" : h.aiError ? "bg-rose-50 text-rose-600" : ai ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"}`}>
          {h.status === "returned" ? "Đã chữa" : grading ? "AI đang chấm" : h.aiError ? "AI lỗi" : ai ? "Chờ cô duyệt" : "Chưa chấm"}
        </span>
      </button>
      {open && (
        <div className="border-t border-slate-100 p-3 md:p-4 grid gap-4">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {imgs == null ? <span className="text-sm text-slate-400">Đang tải ảnh…</span> : imgs.map((src, i) => <button key={i} onClick={() => setBig(src)} className="shrink-0"><img src={src} alt={`Trang ${i + 1}`} className="h-44 rounded-lg border border-slate-200 object-contain bg-slate-50" /></button>)}
          </div>
          {big && <div className="fixed inset-0 z-[300] bg-black/85 grid place-items-center p-3" onClick={() => setBig(null)}><img src={big} alt="" className="max-w-full max-h-full object-contain" /></div>}
          {h.topic && <div className="text-sm"><b>Đề bài:</b> {h.topic}</div>}
          {h.aiError && !ai && <div className="text-sm text-rose-600">AI chưa chấm được: {h.aiError}</div>}
          {ai && (
            <>
              <div className="flex flex-wrap gap-2">
                {Object.entries(ai.score || {}).filter(([k]) => k !== "total").map(([k, v]) => <span key={k} className={`text-xs font-bold px-2 py-1 rounded-lg border ${tone(v)}`}>{SC[k] || k}: {v}</span>)}
                <span className={`text-xs font-black px-2 py-1 rounded-lg border ${tone(total)}`}>Tổng AI: {total}/100</span>
                {ai.chars != null && <span className="text-xs px-2 py-1 rounded-lg border border-slate-200 text-slate-600">{ai.chars} chữ</span>}
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500 mb-1">Bản chép bài viết tay (cụm đỏ = lỗi, chữ xanh nhỏ = sửa)</div>
                <div className="rounded-xl bg-[#FFFDF7] border border-amber-100 p-3 text-[17px] leading-[2.1] whitespace-pre-wrap" style={{ fontFamily: '"Noto Serif SC","Noto Sans SC",serif' }}><Marked text={ai.ocr || ""} errors={ai.errors} /></div>
                {ai.hand && <div className="text-xs text-slate-500 mt-1">✍️ Chữ viết: {ai.hand}</div>}
                {ai.crossed?.length > 0 && <div className="text-xs text-slate-500 mt-1">✂️ Chữ học viên đã gạch xoá (AI bỏ qua, không tính lỗi): <span style={{ fontFamily: '"Noto Sans SC",sans-serif' }}>{ai.crossed.join("、")}</span></div>}
                {ai.unclear?.length > 0 && <div className="text-xs text-amber-700 mt-1">❓ Chỗ AI không đọc rõ (ghi [?] trong bản chép, cô xem ảnh để kiểm tra): {ai.unclear.join(" · ")}</div>}
              </div>
              {ai.sections?.length > 0 && (
                <div className="grid gap-2">
                  {ai.sections.map((sec) => (
                    <div key={sec.n} className="rounded-xl border border-slate-200 p-3">
                      <div className="flex flex-wrap items-baseline gap-2"><b className="text-[#142033]" style={{ fontFamily: '"Noto Sans SC",sans-serif' }}>课文{isHsk5(h.level || h.lectureLevel) && ai.sections.length === 1 ? "" : "一二三四五"[sec.n - 1] || sec.n}</b>{sec.title && <span className="text-xs text-slate-500" style={{ fontFamily: '"Noto Sans SC",sans-serif' }}>{sec.title}</span>}{sec.score != null && <span className={`text-xs font-bold px-1.5 rounded border ${tone(sec.score)}`}>{sec.score}</span>}{sec.written === false && <span className="text-xs font-bold text-rose-600">Chưa làm phần này</span>}</div>
                      {sec.points?.length > 0 && <ul className="grid gap-0.5 text-sm mt-1">{sec.points.map((p, i) => <li key={i} className={p.hit ? "text-emerald-700" : "text-rose-600"}>{p.hit ? "✓" : "✗"} {p.vi}</li>)}</ul>}
                      {(sec.kw_used?.length > 0 || sec.kw_missing?.length > 0) && <div className="text-xs mt-1" style={{ fontFamily: '"Noto Sans SC",sans-serif' }}>{sec.kw_used?.length > 0 && <span className="text-emerald-700">Từ mới đã dùng: {sec.kw_used.join("、")}　</span>}{sec.kw_missing?.length > 0 && <span className="text-slate-500">Chưa dùng: {sec.kw_missing.join("、")}</span>}</div>}
                      {sec.comment && <div className="text-sm text-slate-600 mt-1">{sec.comment}</div>}
                      <SecFix errs={(ai.errors || []).filter((e) => e.sec === "kw" + sec.n)} fixed={sec.fixed} />
                    </div>
                  ))}
                </div>
              )}
              {ai.essay && (
                <div className="rounded-xl border border-slate-200 p-3">
                  <div className="flex flex-wrap items-baseline gap-2"><b className="text-[#142033]">Bài văn 作文</b>{ai.essay.topic && <span className="text-xs text-slate-500">{ai.essay.topic}</span>}{ai.essay.score?.total != null && <span className={`text-xs font-bold px-1.5 rounded border ${tone(ai.essay.score.total)}`}>{ai.essay.score.total}</span>}{ai.essay.written === false && <span className="text-xs font-bold text-rose-600">Chưa làm phần này</span>}</div>
                  <div className="flex flex-wrap gap-1.5 mt-1">{Object.entries(ai.essay.score || {}).filter(([k]) => k !== "total").map(([k, v]) => <span key={k} className={`text-[11px] font-bold px-1.5 py-0.5 rounded border ${tone(v)}`}>{SC[k] || k}: {v}</span>)}{ai.essay.chars != null && <span className="text-[11px] px-1.5 py-0.5 rounded border border-slate-200 text-slate-600">{ai.essay.chars} chữ</span>}</div>
                  {ai.essay.comment && <div className="text-sm text-slate-600 mt-1">{ai.essay.comment}</div>}
                  <SecFix errs={(ai.errors || []).filter((e) => e.sec === "essay")} fixed={ai.essay.fixed} />
                </div>
              )}
              {ai.req_check?.length > 0 && <div className="text-sm"><div className="text-xs font-bold text-slate-500 mb-1">Yêu cầu bài tập</div>{ai.req_check.map((r, i) => <div key={i} className={r.ok ? "text-emerald-700" : "text-rose-600"}>{r.ok ? "✓" : "✗"} {r.req}{r.note ? ` — ${r.note}` : ""}</div>)}</div>}
              {ai.points?.length > 0 && (
                <div>
                  <div className="text-xs font-bold text-slate-500 mb-1">Ý chính của bài khoá{ai.source_title ? ` · ${ai.source_title}` : ""}</div>
                  <ul className="grid gap-1 text-sm">{ai.points.map((p, i) => <li key={i} className={p.hit ? "text-emerald-700" : "text-rose-600"}>{p.hit ? "✓" : "✗"} {p.vi}</li>)}</ul>
                </div>
              )}
              {ai.source_found === false && kwNums(h.part).length > 0 && <div className="text-xs text-amber-700">AI không tìm thấy văn bản bài khoá trong bài giảng — chỉ chấm ngôn ngữ, chưa so ý chính.</div>}
              {!kwNums(h.part).length && !ai.essay && ai.fixed && <SecFix errs={[]} fixed={ai.fixed} />}
              {rest.length > 0 && (
                <div className="overflow-x-auto">
                  {rest.length < (ai.errors || []).length && <div className="text-xs font-bold text-slate-500 mb-1">📌 Lỗi khác (không rõ thuộc bài nào)</div>}
                  <table className="w-full text-sm"><thead><tr className="text-left text-xs text-slate-500"><th className="py-1 pr-2">Sai</th><th className="py-1 pr-2">Sửa</th><th className="py-1 pr-2">Loại</th><th className="py-1">Giải thích</th></tr></thead>
                    <tbody>{rest.map((e, i) => <tr key={i} className="border-t border-slate-100 align-top"><td className="py-1.5 pr-2 text-rose-600" style={{ fontFamily: '"Noto Sans SC",sans-serif' }}>{e.wrong}</td><td className="py-1.5 pr-2 text-emerald-700 font-bold" style={{ fontFamily: '"Noto Sans SC",sans-serif' }}>{e.right}</td><td className="py-1.5 pr-2 text-xs text-slate-500 whitespace-nowrap">{e.type}</td><td className="py-1.5 text-slate-600">{e.why}</td></tr>)}</tbody></table>
                </div>
              )}
              {ai.upgrades?.length > 0 && <div><div className="text-xs font-bold text-slate-500 mb-1">Câu nâng cấp</div>{ai.upgrades.map((x, i) => <div key={i} className="text-sm mb-1" style={{ fontFamily: '"Noto Sans SC",sans-serif' }}><span className="text-slate-500">{x.orig}</span> → <b className="text-sky-700">{x.better}</b></div>)}</div>}
              {ai.strengths?.length > 0 && <div className="text-sm text-emerald-700">👍 {ai.strengths.join(" · ")}</div>}
              {ai.sample && <details className="text-sm"><summary className="cursor-pointer font-bold text-slate-600">Bài mẫu tham khảo (AI)</summary><div className="mt-1 whitespace-pre-wrap leading-relaxed" style={{ fontFamily: '"Noto Sans SC",sans-serif' }}>{ai.sample}</div></details>}
            </>
          )}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 grid gap-2">
            <div className="text-sm font-bold text-[#142033]">Chữa bài gửi học viên <span className="font-normal text-xs text-slate-500">— sửa lại rồi bấm “Sao chép” để dán vào Zalo</span></div>
            <div className="flex items-center gap-2 text-sm"><span>Điểm (thang 10)</span><input type="number" min="0" max="10" step="0.5" value={score} onChange={(e) => setScore(e.target.value)} className="w-24 h-9 px-2 rounded-lg border border-slate-300" /></div>
            <textarea rows={4} value={cmt} onChange={(e) => setCmt(e.target.value)} className="w-full rounded-lg border border-slate-300 p-2 text-sm" placeholder="Nhận xét gửi học viên…" />
            {fixesText && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={fix} onChange={(e) => setFix(e.target.checked)} /> Kèm phần chữa lỗi theo từng bài ({ai.errors.length} lỗi)</label>}
            {fix && ai && ((ai.sections || []).some((x) => x.fixed) || ai.essay?.fixed || ai.fixed) && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={withFixed} onChange={(e) => setWithFixed(e.target.checked)} /> Kèm bản đã sửa hoàn chỉnh của từng bài</label>}
            {ai?.upgrades?.length > 0 && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={up2} onChange={(e) => setUp2(e.target.checked)} /> Kèm câu viết tự nhiên hơn</label>}
            <div className="flex flex-wrap gap-2">
              <button onClick={copy} className={`${btn} px-4 py-2 bg-[#0068FF] hover:bg-[#0052CC] text-white`}>{copied ? "✓ Đã sao chép" : "📋 Sao chép gửi Zalo"}</button>
              <button onClick={ret} disabled={saving} className={`${btn} px-4 py-2 bg-[#10B981] hover:bg-[#059669] text-white`}>{h.status === "returned" ? "Lưu lại" : "✓ Đánh dấu đã chữa"}</button>
              <button onClick={() => regrade(h)} disabled={grading} className={`${btn} px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100`}>{grading ? "AI đang chấm…" : "↻ Chấm lại bằng AI"}</button>
              <button onClick={del} className={`${btn} px-4 py-2 bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 ml-auto`}>Xoá</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Cô tải bài học viên gửi qua Zalo: chọn lớp – bài – dạng bài một lần, rồi thêm ảnh cho từng học viên
function Uploader({ db, onDone, list = [] }) {
  const [classes, setClasses] = useState([]); const [lectures, setLectures] = useState(STATIC_LECTURES);
  const [clsId, setClsId] = useState(""); const [lecId, setLecId] = useState(""); const [topic, setTopic] = useState("");
  // kws: các bài khoá cần tóm tắt (HSK4: 3 bài, HSK5: 1 bài); essay: có viết bài văn — hai phần có thể nộp cùng
  const [kws, setKws] = useState([1, 2, 3]); const [essay, setEssay] = useState(false);
  const part = [kws.length ? "kw" + [...kws].sort().join("") : "", essay ? "essay" : ""].filter(Boolean).join("+") || "kw1";
  const mode = kws.length ? "kw" : "essay";
  const [hw, setHw] = useState([]); const [taskIx, setTaskIx] = useState(0);
  const [pics, setPics] = useState({}); const [active, setActive] = useState(""); const [extra, setExtra] = useState(""); const [busy, setBusy] = useState(""); const [msg, setMsg] = useState("");
  useEffect(() => {
    getDocs(collection(db, "classes")).then((s) => setClasses(s.docs.map((d) => ({ id: d.id, ...d.data() })))).catch(() => {});
    getDocs(collection(db, "lectures_bank")).then((s) => { const fs = s.docs.map((d) => ({ id: d.id, ...d.data() })); setLectures([...STATIC_LECTURES, ...fs.filter((x) => !STATIC_LECTURES.some((y) => y.level === x.level && y.lectureName === x.lectureName))]); }).catch(() => {});
  }, [db]);
  const cls = classes.find((c) => c.id === clsId);
  const lecs = lectures.filter((l) => (cls?.level ? l.level === cls.level : /HSK\s*[45]/i.test(l.level || ""))).sort((a, b) => (a.lectureName || "").localeCompare(b.lectureName || "", undefined, { numeric: true }));
  const lec = lecs.find((l) => l.id === lecId);
  const h5 = isHsk5(cls?.level || lec?.level);
  useEffect(() => { if (h5) { setKws([1]); setEssay(true); } else { setKws([1, 2, 3]); setEssay(false); } }, [h5]); // HSK5: 1 bài khoá + bài văn
  const KW = h5 ? [["kw1", "课文"]] : PARTS;
  // bài tập về nhà ghi trong slide (HSK4) → hiện cho cô xem & gửi kèm yêu cầu cho AI
  useEffect(() => { setHw([]); setTaskIx(0); if (lec) lectureHw(lec).then((h) => setHw(h.flatMap((b) => (b.tasks || []).filter((t) => /viết/i.test(t.kind || "")).map((t) => ({ ...t, range: b.range, s: b.s }))))); }, [lec]);
  const task = hw[taskIx];
  // buổi học: lấy theo bài tập đang chọn trong slide ("Buổi 1"/"Buổi 2"), không có thì đoán theo phần chấm; cô đổi được
  const [sess, setSess] = useState(1); const sessTouched = useRef(false);
  useEffect(() => { sessTouched.current = false; }, [lec]);
  useEffect(() => { if (sessTouched.current) return; const m = String(task?.s || "").match(/(\d)/); setSess(m ? +m[1] : essay && !kws.length ? 2 : 1); }, [task, essay, kws]);
  // đề bài văn lấy từ bài giảng: HSK4 = khẩu ngữ bài tập buổi 2; HSK5 = 口语专题 hoặc câu 72 (HSK 3.0)
  const [essays, setEssays] = useState([]); const [essayK, setEssayK] = useState("");
  useEffect(() => { setEssays([]); setEssayK(""); if (lec) lectureEssays(lec).then((es) => { setEssays(es); const d = es.find((x) => x.k === "hw2") || es[0]; if (d) { setEssayK(d.k); setTopic(d.prompt); } }); }, [lec]);
  const essayRef = essays.find((x) => x.k === essayK && x.prompt === topic);
  useEffect(() => { if (!task) return; const ns = [...(task.range || "").matchAll(/课文([一二三四五])/g)].map((m) => "一二三四五".indexOf(m[1]) + 1); if (/tóm tắt/i.test(task.t || "")) { if (!h5 && ns.length >= 2 && /～|~|-/.test(task.range)) { const r = []; for (let i = ns[0]; i <= ns[ns.length - 1]; i++) r.push(i); setKws(r.filter((x) => x <= 3)); } } else if (!h5) { setKws([]); setEssay(true); } }, [task]); // eslint-disable-line
  const students = [...(cls?.students || []), ...(pics["x:" + extra] && extra ? [{ id: "x:" + extra, name: extra }] : [])];
  // bài đã nộp của lớp cho bài học đang chọn → biết ai đã nộp, tránh tải trùng
  const subOf = (st) => list.filter((h) => h.classId === cls?.id && h.lectureId === lec?.id && sessionOf(h) === sess && (h.studentId === st.id || (h.studentName || "").trim() === (st.name || "").trim()));
  const nSub = cls && lec ? (cls.students || []).filter((st) => subOf(st).length).length : 0;
  const add = async (sid, files) => {
    setBusy("Đang nén ảnh…"); setActive(sid);
    try { const out = []; for (const f of [...files].slice(0, 6)) out.push(await compressImage(f, 1500, 150000)); setPics((p) => ({ ...p, [sid]: [...(p[sid] || []), ...out].slice(0, 6) })); } catch { setMsg("Không đọc được ảnh."); }
    setBusy("");
  };
  // dán ảnh (Ctrl+V) từ Zalo PC vào học viên đang chọn
  useEffect(() => {
    const h = (e) => { if (!active) return; const fs = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith("image/")); if (fs.length) { e.preventDefault(); add(active, fs); } };
    window.addEventListener("paste", h); return () => window.removeEventListener("paste", h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  const ready = Object.entries(pics).filter(([, v]) => v.length);
  const save = async () => {
    if (!cls || !lec) return setMsg("Chọn lớp và bài học trước.");
    if (!ready.length) return setMsg("Chưa có ảnh bài làm nào.");
    setBusy("Đang lưu…"); setMsg("");
    try {
      for (const [sid, imgs] of ready) {
        const st = students.find((x) => x.id === sid) || { id: sid, name: sid.replace(/^x:/, "") };
        const ref = doc(collection(db, HW_COL));
        await setDoc(doc(db, HW_IMG, ref.id), { images: imgs, createdAt: serverTimestamp() });
        await setDoc(ref, { classId: cls.id, className: cls.className || "", level: cls.level || lec.level || "", studentId: st.id, studentName: st.name, lectureId: lec.id, lectureName: lec.lectureName || "", lectureLevel: lec.level || "", lectureUrl: lec.fileUrl || "", part, session: sess, topic: essay ? topic.trim() : "", essayRef: essay && essayRef ? { k: essayRef.k, label: essayRef.label, min: essayRef.min || 0, sample: essayRef.sample || "" } : null, task: task ? { t: task.t, req: task.req || [], kw: (task.kw || []).filter(([k]) => essay || h5 || kwNums(part).some((n) => k.includes("一二三四五"[n - 1]))).map(([k, v]) => ({ k, v })) } : null, pages: imgs.length, status: "new", source: "teacher", createdAt: serverTimestamp() });
      }
      setMsg(`✅ Đã lưu ${ready.length} bài — AI đang chấm ở danh sách bên dưới.`); setPics({}); setActive(""); onDone?.();
    } catch (e) { setMsg("Chưa lưu được: " + (e.code === "permission-denied" ? "Firestore chưa cho phép ghi vào homework_submissions / homework_images." : e.message || e)); }
    setBusy("");
  };
  const sel = "h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white w-full";
  return (
    <div className="rounded-[24px] bg-white border border-emerald-200 p-5 md:p-6 shadow-sm grid gap-3">
      <h3 className="text-lg font-black text-[#142033]">＋ Tải bài học viên gửi qua Zalo</h3>
      <div className="grid sm:grid-cols-2 gap-2">
        <select className={sel} value={clsId} onChange={(e) => { setClsId(e.target.value); setLecId(""); setPics({}); }}><option value="">— Chọn lớp —</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.className}{c.level ? ` · ${c.level}` : ""}</option>)}</select>
        <select className={sel} value={lecId} onChange={(e) => setLecId(e.target.value)} disabled={!cls}><option value="">— Chọn bài học —</option>{lecs.map((l) => <option key={l.id} value={l.id}>{l.lectureName}</option>)}</select>
      </div>
      {hw.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-sm">
          <div className="font-bold text-amber-800 mb-1">📌 Bài tập về nhà trong slide bài này — AI chấm theo đúng yêu cầu</div>
          {hw.length > 1 && <div className="flex flex-wrap gap-1.5 mb-1.5">{hw.map((t, i) => <button key={i} onClick={() => setTaskIx(i)} className={`${btn} px-2.5 py-1 text-xs ${i === taskIx ? "bg-amber-600 text-white" : "bg-white border border-amber-200 text-amber-800"}`}>{t.s} · {t.t}</button>)}</div>}
          <div><b>{task.t}</b> <span className="text-xs text-slate-500">({task.range})</span></div>
          <ul className="list-disc ml-5 text-slate-700">{(task.req || []).map((r) => <li key={r}>{r}</li>)}</ul>
          {task.kw?.length > 0 && <div className="mt-1 grid gap-0.5">{task.kw.map(([k, v]) => <div key={k} style={{ fontFamily: '"Noto Sans SC",sans-serif' }}><b>{k}</b>：{v}</div>)}</div>}
        </div>
      )}
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-sm font-bold text-slate-600">Tóm tắt:</span>
        {KW.map(([k, l]) => { const n = +k.slice(2), on = kws.includes(n); return <button key={k} onClick={() => setKws((x) => (x.includes(n) ? (x.length > 1 || essay ? x.filter((y) => y !== n) : x) : [...x, n]))} className={`${btn} px-3 py-2 ${on ? "bg-[#142033] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`} style={{ fontFamily: '"Noto Sans SC",sans-serif' }}>{on ? "✓ " : ""}{l}</button>; })}
        {!h5 && <button onClick={() => setKws([1, 2, 3])} className={`${btn} px-3 py-2 text-xs underline text-slate-500`}>chọn cả 3</button>}
        <span className="text-slate-300">+</span>
        <button onClick={() => setEssay((e) => (e && !kws.length ? e : !e))} className={`${btn} px-3 py-2 ${essay ? "bg-[#142033] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{essay ? "✓ " : ""}Viết bài văn 作文</button>
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-sm font-bold text-slate-600">Buổi:</span>
        {[1, 2].map((n) => <button key={n} onClick={() => { sessTouched.current = true; setSess(n); }} className={`${btn} px-3 py-1.5 ${sess === n ? "bg-[#9E2F22] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>Buổi {n}</button>)}
        <span className="text-xs text-slate-500">— bài nộp được lưu riêng theo buổi</span>
      </div>
      <p className="text-xs text-slate-500 -mt-1">Đang chấm: <b>{partName(part, cls?.level || lec?.level)}</b>{kws.length && essay ? " — hai phần nằm trên cùng các ảnh, AI tự tách." : ""}</p>
      {essay && essays.length > 0 && (
        <div className="flex flex-wrap gap-1.5 items-center text-xs">
          <span className="font-bold text-slate-500">Đề bài văn trong bài giảng:</span>
          {essays.map((x) => <button key={x.k} onClick={() => { setEssayK(x.k); setTopic(x.prompt); }} className={`${btn} px-2.5 py-1 ${essayK === x.k && topic === x.prompt ? "bg-[#142033] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{x.label}</button>)}
        </div>
      )}
      {essay && <textarea rows={2} className={`${sel} h-auto py-2`} style={{ fontFamily: '"Noto Sans SC",sans-serif' }} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Đề bài / chủ đề bài văn đã giao" />}
      {essay && essayRef?.vn && <p className="text-xs text-slate-500 -mt-1">{essayRef.vn}{essayRef.min ? ` · tối thiểu ${essayRef.min} chữ` : ""}</p>}
      {cls && (
        <>
          {lec && <p className="text-sm font-bold text-[#142033]">Đã nộp bài này · buổi {sess}: {nSub}/{(cls.students || []).length} bạn <span className="font-normal text-xs text-slate-500">— nhãn xanh/vàng cạnh tên = đã có bài trên hệ thống</span></p>}
          <p className="text-xs text-slate-500">Bấm <b>📷 Thêm ảnh</b> ở dòng học viên để chọn ảnh (tối đa 6 trang/bạn). Trên máy tính: bấm vào tên học viên rồi <b>Ctrl+V</b> để dán ảnh vừa sao chép từ Zalo.</p>
          <div className="grid gap-1.5">
            {students.map((st) => { const ps = pics[st.id] || []; return (
              <div key={st.id} onClick={() => setActive(st.id)} className={`rounded-xl border p-2 flex flex-wrap items-center gap-2 cursor-pointer ${active === st.id ? "border-emerald-400 bg-emerald-50/40" : "border-slate-200"}`}>
                <span className="font-bold text-sm text-[#142033] min-w-[140px] flex-1 break-words">{st.name}{active === st.id && <span className="ml-1 text-[10px] text-emerald-600 font-bold">● dán ảnh vào đây</span>}
                  {lec && subOf(st).map((h) => <span key={h.id} className={`ml-1.5 inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-full align-middle ${h.status === "returned" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`} title={partName(h.part, h.level || h.lectureLevel)}>✓ đã nộp {fmtTime(h.createdAt)}{h.status === "returned" ? " · đã chữa" : ""}</span>)}
                </span>
                <div className="flex gap-1.5 flex-wrap">{ps.map((src, i) => (
                  <span key={i} className="relative"><img src={src} alt="" className="h-14 w-11 object-cover rounded border border-slate-200" />
                    <button onClick={async (e) => { e.stopPropagation(); const r = await rotateDataUrl(src); setPics((p) => ({ ...p, [st.id]: p[st.id].map((y, j) => (j === i ? r : y)) })); }} className="absolute -left-1 -top-1 w-5 h-5 rounded-full bg-white border text-[10px]" aria-label="Xoay">⟳</button>
                    <button onClick={(e) => { e.stopPropagation(); setPics((p) => ({ ...p, [st.id]: p[st.id].filter((_, j) => j !== i) })); }} className="absolute -right-1 -top-1 w-5 h-5 rounded-full bg-white border text-[10px]" aria-label="Xoá">✕</button></span>
                ))}</div>
                <label className={`${btn} px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer text-xs`} onClick={(e) => e.stopPropagation()}>📷 Thêm ảnh<input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { add(st.id, e.target.files || []); e.target.value = ""; }} /></label>
              </div>
            ); })}
            <div className="flex gap-2 items-center"><input className={sel + " flex-1"} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Học viên ngoài danh sách (gõ tên)…" />
              {extra.trim() && <label className={`${btn} px-3 py-2 bg-slate-100 hover:bg-slate-200 text-xs cursor-pointer shrink-0`}>📷 Thêm ảnh<input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { add("x:" + extra.trim(), e.target.files || []); e.target.value = ""; }} /></label>}</div>
          </div>
        </>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={save} disabled={!!busy || !ready.length} className={`${btn} px-5 py-2.5 bg-[#10B981] hover:bg-[#059669] text-white`}>{busy || `Lưu & chấm AI${ready.length ? ` (${ready.length} bài)` : ""}`}</button>
        {msg && <span className="text-sm">{msg}</span>}
      </div>
    </div>
  );
}

// Bảng theo dõi nộp bài: chọn lớp → mỗi bài học một dòng: ai đã nộp (đã chữa / chờ duyệt), ai chưa nộp
function Roster({ db, list, cls }) {
  const [classes, setClasses] = useState([]);
  useEffect(() => { getDocs(collection(db, "classes")).then((s) => setClasses(s.docs.map((d) => ({ id: d.id, ...d.data() })))).catch(() => {}); }, [db]);
  const k = classes.find((c) => c.id === cls);
  if (!cls || !k) return <div className="rounded-[20px] bg-white border border-[#E2E8F0] p-4 text-sm text-slate-500 shadow-sm">📋 Chọn một lớp ở ô “Tất cả lớp” để xem bảng <b>ai đã nộp – ai chưa nộp</b> từng bài.</div>;
  const studs = k.students || [];
  const subs = list.filter((h) => h.classId === cls);
  // mỗi cột = một buổi của một bài (bài 4 · buổi 1, bài 4 · buổi 2…)
  const colKey = (h) => h.lectureId + "|" + sessionOf(h);
  const lecs = [...new Map(subs.map((h) => [colKey(h), { id: colKey(h), lid: h.lectureId, s: sessionOf(h), name: h.lectureName || h.lectureId }])).values()]
    .map((l) => ({ ...l, t: Math.max(...subs.filter((h) => h.lectureId === l.lid).map((h) => h.createdAt?.toMillis?.() || 0)) }))
    .sort((a, b) => b.t - a.t || String(a.lid).localeCompare(String(b.lid)) || a.s - b.s); // bài mới nhất trước, buổi 1 rồi buổi 2
  const of = (st, key) => subs.filter((h) => colKey(h) === key && (h.studentId === st.id || (h.studentName || "").trim() === (st.name || "").trim()));
  return (
    <div className="rounded-[20px] bg-white border border-[#E2E8F0] p-4 shadow-sm overflow-x-auto">
      <div className="font-bold text-[#142033] mb-2">📋 Tình hình nộp bài · {k.className}</div>
      {!lecs.length ? <p className="text-sm text-slate-500">Lớp này chưa có bài nộp nào.</p> : (
        <table className="text-sm min-w-full">
          <thead><tr className="text-left text-xs text-slate-500"><th className="py-1 pr-3 sticky left-0 bg-white">Học viên</th>{lecs.map((l) => <th key={l.id} className="py-1 px-2 whitespace-nowrap font-bold" title={l.name}>{(l.name.match(/^Bài\s*(\d+)/i) ? "B" + l.name.match(/^Bài\s*(\d+)/i)[1] : l.name.slice(0, 12))} · buổi {l.s}</th>)}</tr></thead>
          <tbody>
            {studs.map((st) => (
              <tr key={st.id} className="border-t border-slate-100">
                <td className="py-1.5 pr-3 font-bold text-[#142033] whitespace-nowrap sticky left-0 bg-white">{st.name}</td>
                {lecs.map((l) => { const hs = of(st, l.id); const done = hs.some((h) => h.status === "returned"); return (
                  <td key={l.id} className="py-1.5 px-2 text-center whitespace-nowrap" title={hs.map((h) => `${partName(h.part, h.level || h.lectureLevel)} · ${fmtTime(h.createdAt)}`).join("\n")}>
                    {hs.length ? <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${done ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{done ? "✓ đã chữa" : "✓ đã nộp"}{hs.length > 1 ? ` ×${hs.length}` : ""}</span> : <span className="text-xs text-rose-500">— chưa nộp</span>}
                  </td>
                ); })}
              </tr>
            ))}
            <tr className="border-t-2 border-slate-200 text-xs text-slate-500"><td className="py-1.5 pr-3 sticky left-0 bg-white">Đã nộp</td>{lecs.map((l) => <td key={l.id} className="py-1.5 px-2 text-center font-bold">{studs.filter((st) => of(st, l.id).length).length}/{studs.length}</td>)}</tr>
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function HomeworkManager({ db }) {
  const [list, setList] = useState([]); const [cls, setCls] = useState(""); const [tab, setTab] = useState("todo"); const [open, setOpen] = useState(null);
  const [grading, setGrading] = useState({}); const tried = useRef(new Set()); const lecCache = useRef({}); const [up, setUp] = useState(false);
  useEffect(() => onSnapshot(collection(db, HW_COL), (s) => setList(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))), (e) => console.error("homework:", e)), [db]);

  const grade = async (h) => {
    setGrading((g) => ({ ...g, [h.id]: true }));
    try {
      const im = await getDoc(doc(db, HW_IMG, h.id)); const images = im.data()?.images || [];
      if (!images.length) throw new Error("không tìm thấy ảnh bài làm");
      let text = lecCache.current[h.lectureId];
      if (text == null) {
        let lec = STATIC_LECTURES.find((x) => x.id === h.lectureId);
        if (!lec && h.lectureId) { const s = await getDoc(doc(db, "lectures_bank", h.lectureId)).catch(() => null); lec = s?.exists() ? s.data() : null; }
        if (!lec && h.lectureUrl) lec = { fileUrl: h.lectureUrl };
        text = lecCache.current[h.lectureId] = await lectureText(lec);
      }
      const body = JSON.stringify({ images, part: h.part, level: h.level || h.lectureLevel, prompt: h.topic, essayRef: h.essayRef || null, task: h.task || null, lectureText: text });
      let d = null, last = "";
      for (let k = 0; k < 2 && !d; k++) { // quá tải / hết giờ → tự thử lại một lần sau 15 giây
        if (k) await new Promise((ok) => setTimeout(ok, 15000));
        const r = await fetch("/api/homework", { method: "POST", headers: { "Content-Type": "application/json" }, body }).catch(() => null);
        const j = r ? await r.json().catch(() => ({})) : {};
        if (r?.ok && !j.error) d = j; else { last = j.error || (r ? "Lỗi " + r.status : "Mất kết nối"); if (r && ![429, 500, 502, 503, 504].includes(r.status)) break; }
      }
      if (!d) throw new Error(last);
      await updateDoc(doc(db, HW_COL, h.id), { ai: d, aiAt: serverTimestamp(), aiError: null, ...(h.status === "new" ? { status: "ai" } : {}) });
    } catch (e) { await updateDoc(doc(db, HW_COL, h.id), { aiError: String(e.message || e).slice(0, 300) }).catch(() => {}); }
    setGrading((g) => { const n = { ...g }; delete n[h.id]; return n; });
  };
  // tự chấm bài mới (2 bài một lúc)
  useEffect(() => {
    const todo = list.filter((h) => !h.ai && !h.aiError && !tried.current.has(h.id));
    const free = 2 - Object.keys(grading).length;
    todo.slice(0, Math.max(0, free)).forEach((h) => { tried.current.add(h.id); grade(h); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list, grading]);

  const classes = [...new Map(list.map((h) => [h.classId, h.className])).entries()];
  const inCls = list.filter((h) => !cls || h.classId === cls);
  const TABS = [["todo", "Chưa chữa xong", (h) => h.status !== "returned"], ["done", "Đã chữa", (h) => h.status === "returned"], ["all", "Tất cả", () => true]];
  const shown = inCls.filter(TABS.find((t) => t[0] === tab)[2]);
  // lỗi hay gặp của lớp đang lọc
  const common = useMemo(() => {
    const m = new Map();
    inCls.forEach((h) => (normAI(h.ai)?.errors || []).forEach((e) => { const k = (e.type || "khác") + "|" + (e.why || "").slice(0, 60); const v = m.get(k) || { type: e.type, why: e.why, n: 0, ex: e }; v.n++; m.set(k, v); }));
    return [...m.values()].filter((x) => x.n > 1).sort((a, b) => b.n - a.n).slice(0, 8);
  }, [inCls]);

  return (
    <div className="grid gap-4">
      <div className="rounded-[24px] bg-white border border-[#E2E8F0] p-5 md:p-6 shadow-sm">
        <h2 className="text-2xl font-black text-[#142033]">📝 Bài tập về nhà</h2>
        <p className="text-sm text-slate-500 mt-1">Tải ảnh bài viết tay học viên gửi qua Zalo (tóm tắt 课文一/二/三 hoặc bài văn). AI đọc chữ và chấm ngay; cô duyệt, sửa điểm – nhận xét rồi bấm <b>📋 Sao chép gửi Zalo</b>.</p>
        <button onClick={() => setUp(!up)} className={`${btn} mt-3 px-4 py-2.5 ${up ? "bg-slate-100 text-slate-700" : "bg-[#10B981] hover:bg-[#059669] text-white"}`}>{up ? "Ẩn khung tải bài" : "＋ Tải bài lên"}</button>
        <div className="flex flex-wrap gap-2 mt-4 items-center">
          <select value={cls} onChange={(e) => setCls(e.target.value)} className="h-10 px-3 rounded-xl border border-slate-300 text-sm"><option value="">Tất cả lớp</option>{classes.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
          {TABS.map(([k, l, f]) => <button key={k} onClick={() => setTab(k)} className={`${btn} px-3 py-2 ${tab === k ? "bg-[#142033] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{l} ({inCls.filter(f).length})</button>)}
          {Object.keys(grading).length > 0 && <span className="text-xs text-sky-700 font-bold">AI đang chấm {Object.keys(grading).length} bài…</span>}
        </div>
      </div>
      {up && <Uploader db={db} list={list} onDone={() => setTab("todo")} />}
      <Roster db={db} list={list} cls={cls} />
      {common.length > 0 && (
        <details className="rounded-[20px] bg-white border border-[#E2E8F0] p-4 shadow-sm">
          <summary className="cursor-pointer font-bold text-[#142033]">📊 Lỗi hay gặp {cls ? "của lớp" : "của các lớp"} — để chữa chung trên lớp</summary>
          <ul className="mt-2 grid gap-1 text-sm">{common.map((c, i) => <li key={i}><b className="text-rose-600">{c.n}×</b> <span className="text-xs text-slate-500">[{c.type}]</span> {c.why} — <span style={{ fontFamily: '"Noto Sans SC",sans-serif' }}>{c.ex.wrong} → <b className="text-emerald-700">{c.ex.right}</b></span></li>)}</ul>
        </details>
      )}
      {shown.length === 0 ? <div className="rounded-[20px] bg-white border border-[#E2E8F0] p-6 text-center text-slate-500">Chưa có bài nào.</div>
        : shown.map((h) => <Item key={h.id} db={db} h={h} open={open === h.id} setOpen={setOpen} regrade={grade} grading={!!grading[h.id]} />)}
    </div>
  );
}
