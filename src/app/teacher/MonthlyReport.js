"use client";
// Báo cáo nhận xét – đánh giá học viên theo lớp, mỗi cuối tháng.
// Số liệu tự lấy: số buổi (thời khoá biểu), bài tập về nhà đã nộp, kiểm tra bài cũ; giáo viên nhập chuyên cần, đánh giá kỹ năng, nhận xét.
// Có mẫu báo cáo soạn sẵn + AI viết lại theo lời nhận xét của giáo viên; sao chép từng bạn hoặc cả lớp.
// Lưu trong tài liệu lớp: classes/{id}.reports["YYYY-MM"]
import { useEffect, useMemo, useState, useCallback } from "react";
import { collection, doc, onSnapshot, getDocs, query, where, updateDoc } from "firebase/firestore";
import { gen, ymd } from "@/lib/tkb";

const SKILLS = [["nghe", "Nghe"], ["noi", "Nói"], ["doc", "Đọc hiểu"], ["viet", "Viết"], ["tv", "Từ vựng"], ["np", "Ngữ pháp"], ["db", "Đọc bài (phát âm)"]];
const LV = ["Tốt", "Khá", "Trung bình", "Cần cố gắng"];
const LEVEL = ["Giỏi", "Khá", "Trung bình", "Yếu"];
const LV_C = { "Tốt": "bg-emerald-600 text-white border-emerald-600", "Khá": "bg-sky-600 text-white border-sky-600", "Trung bình": "bg-amber-500 text-white border-amber-500", "Cần cố gắng": "bg-rose-600 text-white border-rose-600", "Giỏi": "bg-emerald-600 text-white border-emerald-600", "Yếu": "bg-rose-600 text-white border-rose-600" };
const curMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const mLabel = (m) => { const [y, mm] = m.split("-"); return `${Number(mm)}/${y}`; };
const tsMonth = (x) => { const t = x?.toMillis ? x.toMillis() : typeof x === "number" ? x : null; return t ? ymd(new Date(t)).slice(0, 7) : ""; };
const emptyStu = () => ({ abP: 0, abU: 0, hwDone: null, hwTotal: null, level: "", r: {}, note: "", ai: "" });
const btn = "rounded-xl font-bold transition-all disabled:opacity-50";

async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; }
  catch { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); } catch {} a.remove(); return true; }
}

export default function MonthlyReport({ db }) {
  const [classes, setClasses] = useState([]);
  const [hol, setHol] = useState({});
  const [cid, setCid] = useState("");
  const [month, setMonth] = useState(curMonth());
  const [rep, setRep] = useState(null); // báo cáo đang sửa
  const [dirty, setDirty] = useState(false);
  const [hw, setHw] = useState({}); // studentId -> số bài đã nộp trong tháng
  const [hwTotal, setHwTotal] = useState(0);
  const [rv, setRv] = useState({}); // studentId -> {n, avg}
  const [busy, setBusy] = useState("");
  const [toast, setToast] = useState("");
  const [open, setOpen] = useState({});
  const [audience, setAudience] = useState("parent");
  const [teacher, setTeacher] = useState("");

  useEffect(() => {
    const u1 = onSnapshot(collection(db, "classes"), (s) => setClasses(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.className || "").localeCompare(b.className || ""))), () => {});
    const u2 = onSnapshot(doc(db, "schedule_config", "main"), (s) => setHol((s.exists() && s.data().holidays) || {}), () => {});
    try { setTeacher(localStorage.getItem("mr_teacher") || ""); } catch {}
    return () => { u1(); u2(); };
  }, [db]);
  useEffect(() => { try { localStorage.setItem("mr_teacher", teacher); } catch {} }, [teacher]);

  const cls = classes.find((c) => c.id === cid);
  const students = useMemo(() => (cls?.students || []).filter((s) => s && s.name), [cls]);

  // Buổi học trong tháng (theo thời khoá biểu)
  const sess = useMemo(() => {
    if (!cls?.tkb) return null;
    try {
      const g = gen({ ...cls.tkb, name: cls.className }, cls.id, hol);
      const inM = g.list.filter((s) => s.date.slice(0, 7) === month);
      const done = inM.filter((s) => !s.off && s.date <= ymd(new Date()));
      const lessons = [...new Set(done.map((s) => (typeof s.lesson === "string" ? s.lesson : s.lesson?.t || s.lesson?.name || "")).filter(Boolean))];
      return { total: done.length, planned: inM.filter((s) => !s.off).length, off: inM.filter((s) => s.off).length, lessons, subs: done.filter((s) => s.sub).length };
    } catch { return null; }
  }, [cls, hol, month]);

  // Nạp báo cáo đã lưu + số liệu bài tập / bài cũ
  useEffect(() => {
    if (!cls) { setRep(null); return; }
    const saved = cls.reports?.[month];
    setRep(saved ? JSON.parse(JSON.stringify(saved)) : { general: "", aiGeneral: "", sessions: null, students: {} });
    setDirty(false); setOpen({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cid, month, classes.length]);
  useEffect(() => {
    if (!cls) return;
    let stop = false;
    (async () => {
      try {
        const s = await getDocs(query(collection(db, "homework_submissions"), where("classId", "==", cls.id)));
        const per = {}, keys = new Set();
        s.docs.forEach((d) => { const h = d.data(); if (tsMonth(h.createdAt) !== month) return; const k = `${h.lectureId || h.lectureName}|${h.session || 1}`; keys.add(k); (per[h.studentId] ||= new Set()).add(k); });
        if (!stop) { setHw(Object.fromEntries(Object.entries(per).map(([k, v]) => [k, v.size]))); setHwTotal(keys.size); }
      } catch { if (!stop) { setHw({}); setHwTotal(0); } }
      try {
        const s = await getDocs(query(collection(db, "review_results"), where("classId", "==", cls.id)));
        const per = {};
        s.docs.forEach((d) => { const r = d.data(); if (String(r.date || tsMonth(r.ts)).slice(0, 7) !== month) return; (per[r.studentId] ||= []).push(Number(r.score) || 0); });
        if (!stop) setRv(Object.fromEntries(Object.entries(per).map(([k, v]) => [k, { n: v.length, avg: Math.round(v.reduce((a, b) => a + b, 0) / v.length) }])));
      } catch { if (!stop) setRv({}); }
    })();
    return () => { stop = true; };
  }, [db, cls, month]);

  const say = (m) => { setToast(m); setTimeout(() => setToast(""), 2500); };
  const stu = (id) => ({ ...emptyStu(), ...(rep?.students?.[id] || {}) });
  const setStu = (id, patch) => { setRep((r) => ({ ...r, students: { ...r.students, [id]: { ...emptyStu(), ...(r.students?.[id] || {}), ...patch } } })); setDirty(true); };
  const nSess = rep?.sessions ?? sess?.total ?? 0;

  // Dữ liệu đầy đủ của 1 học viên (số liệu tự động nếu giáo viên chưa sửa)
  const full = useCallback((s) => {
    const x = stu(s.id);
    const hwDone = x.hwDone ?? hw[s.id] ?? 0, hwT = x.hwTotal ?? hwTotal;
    const present = Math.max(0, nSess - (Number(x.abP) || 0) - (Number(x.abU) || 0));
    return { ...x, name: s.name, hwDone, hwTotal: hwT, present, rvN: rv[s.id]?.n || 0, rvAvg: rv[s.id]?.avg ?? null };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rep, hw, hwTotal, rv, nSess]);

  const summary = useMemo(() => {
    if (!cls) return null;
    const xs = students.map(full);
    const abP = xs.reduce((a, x) => a + (Number(x.abP) || 0), 0), abU = xs.reduce((a, x) => a + (Number(x.abU) || 0), 0);
    const slots = nSess * xs.length;
    const hwD = xs.reduce((a, x) => a + (Number(x.hwDone) || 0), 0), hwT = xs.reduce((a, x) => a + (Number(x.hwTotal) || 0), 0);
    const lv = {}; xs.forEach((x) => { if (x.level) lv[x.level] = (lv[x.level] || 0) + 1; });
    return { siSo: xs.length, soBuoi: nSess, baiDaHoc: sess?.lessons || [], nghiCoPhep: abP, nghiKhongPhep: abU, tiLeChuyenCan: slots ? Math.round(((slots - abP - abU) / slots) * 100) + "%" : "", baiTapDaNop: `${hwD}/${hwT}`, tiLeNopBai: hwT ? Math.round((hwD / hwT) * 100) + "%" : "", lucHoc: lv };
  }, [cls, students, full, nSess, sess]);

  // ---- Mẫu báo cáo (không cần AI)
  const tplStudent = (s) => {
    const x = full(s);
    const sk = SKILLS.filter(([k]) => x.r?.[k]).map(([k, n]) => `${n}: ${x.r[k]}`);
    const L = [`📋 NHẬN XÉT HỌC TẬP THÁNG ${mLabel(month)}`, `Học viên: ${s.name} — Lớp: ${cls.className}${cls.level ? ` (${cls.level})` : ""}`, "",
      `• Chuyên cần: có mặt ${x.present}/${nSess} buổi${x.abP || x.abU ? ` (nghỉ có phép: ${x.abP || 0}, không phép: ${x.abU || 0})` : ", không nghỉ buổi nào"}.`,
      `• Bài tập về nhà: đã nộp ${x.hwDone}/${x.hwTotal} bài.`];
    if (x.rvN) L.push(`• Kiểm tra bài cũ: ${x.rvN} lần, điểm trung bình ${x.rvAvg}/100.`);
    if (x.level) L.push(`• Lực học: ${x.level}.`);
    if (sk.length) L.push(`• Kỹ năng: ${sk.join(" · ")}.`);
    if (x.note?.trim()) L.push("", `💬 Nhận xét của giáo viên: ${x.note.trim()}`);
    return L.join("\n");
  };
  const tplGeneral = () => {
    const m = summary; if (!m) return "";
    const lv = Object.entries(m.lucHoc).map(([k, v]) => `${k}: ${v}`).join(", ");
    const L = [`📊 BÁO CÁO LỚP ${cls.className}${cls.level ? ` (${cls.level})` : ""} — THÁNG ${mLabel(month)}`, "",
      `• Sĩ số: ${m.siSo} học viên · Số buổi đã học: ${m.soBuoi}${sess?.off ? ` (nghỉ ${sess.off} buổi theo lịch)` : ""}.`];
    if (m.baiDaHoc.length) L.push(`• Nội dung đã học: ${m.baiDaHoc.join("; ")}.`);
    L.push(`• Chuyên cần: ${m.tiLeChuyenCan || "—"} (nghỉ có phép ${m.nghiCoPhep} lượt, không phép ${m.nghiKhongPhep} lượt).`);
    L.push(`• Bài tập về nhà: đã nộp ${m.baiTapDaNop}${m.tiLeNopBai ? ` (${m.tiLeNopBai})` : ""}.`);
    if (lv) L.push(`• Lực học: ${lv}.`);
    if (rep?.general?.trim()) L.push("", `💬 Nhận xét chung: ${rep.general.trim()}`);
    return L.join("\n");
  };
  const textStudent = (s) => (stu(s.id).ai?.trim() ? stu(s.id).ai.trim() : tplStudent(s));
  const textGeneral = () => (rep?.aiGeneral?.trim() ? rep.aiGeneral.trim() : tplGeneral());
  const textAll = () => [textGeneral(), ...students.map((s) => "────────────\n" + textStudent(s))].join("\n\n");

  // ---- AI
  const callAI = async (body) => {
    const r = await fetch("/api/monthly-report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ audience, teacher, month: mLabel(month), cls: { name: cls.className, level: cls.level || "" }, sessions: nSess, lessons: sess?.lessons || [], ...body }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.text) throw new Error(d.error || "AI lỗi");
    return d.text;
  };
  const aiStudent = async (s) => {
    const x = full(s);
    const data = { name: s.name, present: x.present, abP: x.abP, abU: x.abU, hwDone: x.hwDone, hwTotal: x.hwTotal, rvN: x.rvN, rvAvg: x.rvAvg, level: x.level, r: Object.fromEntries(SKILLS.filter(([k]) => x.r?.[k]).map(([k, n]) => [n, x.r[k]])), note: x.note };
    const t = await callAI({ mode: "student", student: data });
    setStu(s.id, { ai: t });
    return t;
  };
  const runOne = async (s) => { setBusy(s.id); try { await aiStudent(s); say("✨ Đã viết xong nhận xét cho " + s.name); } catch (e) { say(e.message); } setBusy(""); };
  const runGeneral = async () => { setBusy("general"); try { const t = await callAI({ mode: "general", summary, note: rep.general }); setRep((r) => ({ ...r, aiGeneral: t })); setDirty(true); say("✨ Đã viết phần tình hình chung"); } catch (e) { say(e.message); } setBusy(""); };
  const runAll = async () => {
    if (!confirm(`AI sẽ viết nhận xét cho phần chung và ${students.length} học viên (bạn nào đã có bản AI sẽ được viết lại). Tiếp tục?`)) return;
    setBusy("all");
    try { const t = await callAI({ mode: "general", summary, note: rep.general }); setRep((r) => ({ ...r, aiGeneral: t })); } catch (e) { say(e.message); }
    let i = 0, err = 0;
    const worker = async () => { while (i < students.length) { const s = students[i++]; try { await aiStudent(s); } catch { err++; } } };
    await Promise.all([worker(), worker(), worker()]);
    setDirty(true); setBusy(""); say(err ? `Xong, ${err} bạn chưa viết được — bấm viết lại từng bạn.` : "✨ Đã viết xong cả lớp — nhớ bấm Lưu");
  };

  const save = async () => {
    if (!cls || !rep) return;
    setBusy("save");
    try { await updateDoc(doc(db, "classes", cls.id), { [`reports.${month}`]: { ...rep, updatedAt: Date.now() } }); setDirty(false); say("💾 Đã lưu báo cáo tháng " + mLabel(month)); }
    catch (e) { say("Chưa lưu được: " + (e.code || e.message)); }
    setBusy("");
  };
  const cp = async (t, m) => { await copyText(t); say(m || "📋 Đã sao chép"); };

  const sel = "h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white";
  const months = useMemo(() => { const out = []; const d = new Date(); for (let k = 0; k < 12; k++) { const x = new Date(d.getFullYear(), d.getMonth() - k, 1); out.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`); } return out; }, []);

  return (
    <div className="grid gap-4">
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#142033] text-white text-sm font-bold px-4 py-2.5 rounded-xl shadow-lg">{toast}</div>}
      <div className="rounded-[20px] bg-white border border-slate-200 p-4 md:p-5 shadow-sm grid gap-3">
        <div className="flex flex-wrap gap-2 items-center">
          <select className={sel} value={cid} onChange={(e) => { if (dirty && !confirm("Báo cáo chưa lưu. Vẫn đổi lớp?")) return; setCid(e.target.value); }}>
            <option value="">— Chọn lớp —</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.className}{c.level ? ` · ${c.level}` : ""} ({(c.students || []).length} HV)</option>)}
          </select>
          <select className={sel} value={month} onChange={(e) => { if (dirty && !confirm("Báo cáo chưa lưu. Vẫn đổi tháng?")) return; setMonth(e.target.value); }}>
            {months.map((m) => <option key={m} value={m}>Tháng {mLabel(m)}</option>)}
          </select>
          <select className={sel} value={audience} onChange={(e) => setAudience(e.target.value)} title="Giọng văn của bản AI">
            <option value="parent">AI viết: gửi phụ huynh</option><option value="center">AI viết: báo cáo trung tâm</option>
          </select>
          <input className={sel + " w-40"} placeholder="Tên cô (ký cuối)" value={teacher} onChange={(e) => setTeacher(e.target.value)} />
          {cls && <button onClick={save} disabled={busy === "save"} className={`${btn} h-10 px-4 text-sm ${dirty ? "bg-[#10B981] text-white" : "bg-slate-100 text-slate-500"}`}>💾 {dirty ? "Lưu báo cáo" : "Đã lưu"}</button>}
        </div>
        {!cls && <p className="text-sm text-slate-500">Chọn lớp và tháng. Số buổi học lấy từ <b>Thời khoá biểu</b>, số bài tập lấy từ <b>Bài tập về nhà</b>, điểm kiểm tra lấy từ <b>Bài cũ</b>; cô nhập thêm buổi nghỉ, đánh giá kỹ năng và vài dòng nhận xét — rồi dùng <b>mẫu báo cáo</b> có sẵn hoặc bấm <b>✨ AI viết</b> để có lời nhận xét hoàn chỉnh, sao chép gửi phụ huynh.</p>}
      </div>

      {cls && rep && (<>
        {/* Tình hình chung */}
        <div className="rounded-[20px] bg-white border border-slate-200 p-4 md:p-5 shadow-sm grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-black text-[#142033]">📊 Tình hình chung · {cls.className} · tháng {mLabel(month)}</h3>
            <div className="flex flex-wrap gap-2">
              <button onClick={runAll} disabled={!!busy} className={`${btn} h-9 px-3 text-sm bg-violet-600 text-white`}>{busy === "all" ? "⏳ AI đang viết cả lớp…" : "✨ AI viết cả lớp"}</button>
              <button onClick={() => cp(textAll(), "📋 Đã sao chép báo cáo cả lớp")} className={`${btn} h-9 px-3 text-sm bg-[#142033] text-white`}>📋 Sao chép báo cáo cả lớp</button>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-sm">
            <Stat k="Sĩ số" v={students.length} />
            <Stat k="Số buổi đã học" v={<span className="inline-flex items-center gap-1"><input type="number" min="0" className="w-16 h-8 px-2 rounded-lg border border-slate-300" value={nSess} onChange={(e) => { setRep((r) => ({ ...r, sessions: e.target.value === "" ? null : Number(e.target.value) })); setDirty(true); }} />{sess ? <span className="text-xs text-slate-400">(lịch: {sess.total})</span> : <span className="text-xs text-slate-400">(lớp chưa có lịch)</span>}</span>} />
            <Stat k="Chuyên cần" v={summary?.tiLeChuyenCan || "—"} />
            <Stat k="Bài tập đã nộp" v={`${summary?.baiTapDaNop}${summary?.tiLeNopBai ? ` · ${summary.tiLeNopBai}` : ""}`} />
            <Stat k="Lực học" v={Object.entries(summary?.lucHoc || {}).map(([k, v]) => `${k} ${v}`).join(" · ") || "—"} />
          </div>
          {sess?.lessons?.length > 0 && <div className="text-sm text-slate-600"><b>Bài đã học:</b> {sess.lessons.join(" · ")}</div>}
          <label className="text-sm font-bold text-slate-700">Nhận xét chung của cô (vài ý ngắn, AI sẽ viết thành đoạn hoàn chỉnh)
            <textarea rows={3} className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-sm font-normal" placeholder="VD: lớp học sôi nổi, phần nghe còn yếu, nhiều bạn chưa thuộc từ, tháng sau ôn tập bài 1–8 và thi thử…" value={rep.general || ""} onChange={(e) => { setRep((r) => ({ ...r, general: e.target.value })); setDirty(true); }} />
          </label>
          <ReportBox title="Báo cáo tình hình chung" ai={rep.aiGeneral} tpl={tplGeneral()} busy={busy === "general"} onAI={runGeneral} disabled={!!busy}
            onEdit={(t) => { setRep((r) => ({ ...r, aiGeneral: t })); setDirty(true); }} onCopy={(t) => cp(t)} />
        </div>

        {/* Bảng nhanh */}
        <div className="rounded-[20px] bg-white border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm min-w-[860px]">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase"><tr>
              <th className="p-2 text-left">Học viên</th><th className="p-2">Có mặt</th><th className="p-2">Nghỉ có phép</th><th className="p-2">Nghỉ không phép</th><th className="p-2">Bài tập</th><th className="p-2">Bài cũ</th><th className="p-2">Lực học</th><th className="p-2">Nhận xét</th><th className="p-2"></th>
            </tr></thead>
            <tbody>{students.map((s) => { const x = full(s); return (
              <tr key={s.id} className="border-t border-slate-100">
                <td className="p-2 font-bold text-[#142033]">{s.name}</td>
                <td className="p-2 text-center">{x.present}/{nSess}</td>
                <td className="p-2 text-center"><Num v={x.abP} on={(v) => setStu(s.id, { abP: v })} /></td>
                <td className="p-2 text-center"><Num v={x.abU} on={(v) => setStu(s.id, { abU: v })} /></td>
                <td className="p-2 text-center whitespace-nowrap"><Num v={x.hwDone} on={(v) => setStu(s.id, { hwDone: v })} />/<Num v={x.hwTotal} on={(v) => setStu(s.id, { hwTotal: v })} /></td>
                <td className="p-2 text-center text-xs">{x.rvN ? `${x.rvN} lần · ${x.rvAvg}đ` : "—"}</td>
                <td className="p-2 text-center"><select className="h-8 px-1 rounded-lg border border-slate-300 text-xs" value={x.level} onChange={(e) => setStu(s.id, { level: e.target.value })}><option value="">—</option>{LEVEL.map((l) => <option key={l}>{l}</option>)}</select></td>
                <td className="p-2 text-center">{x.ai ? "✨ AI" : x.note ? "✍️" : "—"}</td>
                <td className="p-2 text-right"><button onClick={() => setOpen((o) => ({ ...o, [s.id]: !o[s.id] }))} className={`${btn} h-8 px-3 text-xs bg-slate-100`}>{open[s.id] ? "Thu gọn" : "Chi tiết"}</button></td>
              </tr>); })}</tbody>
          </table>
          {!students.length && <p className="p-4 text-sm text-slate-500">Lớp chưa có học viên — thêm học viên ở mục <b>Bài cũ → Quản lý lớp</b>.</p>}
        </div>

        {/* Từng học viên */}
        {students.map((s) => { const x = full(s); const isOpen = open[s.id] ?? false; return (
          <div key={s.id} className="rounded-[20px] bg-white border border-slate-200 shadow-sm">
            <button onClick={() => setOpen((o) => ({ ...o, [s.id]: !isOpen }))} className="w-full flex flex-wrap items-center justify-between gap-2 p-4 text-left">
              <span className="font-black text-[#142033] text-base">👤 {s.name}</span>
              <span className="text-xs text-slate-500">Có mặt {x.present}/{nSess} · Bài tập {x.hwDone}/{x.hwTotal}{x.level ? ` · ${x.level}` : ""} {isOpen ? "▲" : "▼"}</span>
            </button>
            {isOpen && (
              <div className="px-4 pb-4 grid gap-3">
                <div className="grid sm:grid-cols-2 gap-2">
                  <div className="text-sm"><div className="font-bold text-slate-700 mb-1">Lực học</div><Chips opts={LEVEL} v={x.level} on={(v) => setStu(s.id, { level: v })} /></div>
                  {SKILLS.map(([k, n]) => <div key={k} className="text-sm"><div className="font-bold text-slate-700 mb-1">{n}</div><Chips opts={LV} v={x.r?.[k] || ""} on={(v) => setStu(s.id, { r: { ...(x.r || {}), [k]: v } })} /></div>)}
                </div>
                <label className="text-sm font-bold text-slate-700">Nhận xét của cô (ghi ý chính, không cần câu cú)
                  <textarea rows={3} className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-sm font-normal" placeholder="VD: phát âm tiến bộ, hay quên từ mới, viết chữ còn sai nét, cần đọc to bài khoá mỗi ngày 10 phút…" value={x.note} onChange={(e) => setStu(s.id, { note: e.target.value })} />
                </label>
                <ReportBox title={`Nhận xét tháng ${mLabel(month)} · ${s.name}`} ai={x.ai} tpl={tplStudent(s)} busy={busy === s.id} onAI={() => runOne(s)} disabled={!!busy}
                  onEdit={(t) => setStu(s.id, { ai: t })} onCopy={(t) => cp(t, "📋 Đã sao chép nhận xét của " + s.name)} />
              </div>
            )}
          </div>); })}
        {dirty && <div className="sticky bottom-3 flex justify-center"><button onClick={save} className={`${btn} h-11 px-6 bg-[#10B981] text-white shadow-lg`}>💾 Lưu báo cáo tháng {mLabel(month)}</button></div>}
      </>)}
    </div>
  );
}

function Stat({ k, v }) { return <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5"><div className="text-[11px] uppercase font-bold text-slate-400">{k}</div><div className="font-black text-[#142033] mt-0.5">{v}</div></div>; }
function Num({ v, on }) { return <input type="number" min="0" className="w-12 h-8 px-1 text-center rounded-lg border border-slate-300" value={v ?? 0} onChange={(e) => on(e.target.value === "" ? 0 : Number(e.target.value))} />; }
function Chips({ opts, v, on }) {
  return <div className="flex flex-wrap gap-1.5">{opts.map((o) => <button key={o} type="button" onClick={() => on(v === o ? "" : o)} className={`h-8 px-3 rounded-full border text-xs font-bold ${v === o ? LV_C[o] : "bg-white text-slate-600 border-slate-300"}`}>{o}</button>)}</div>;
}
// Ô báo cáo: bản AI (sửa được) hoặc mẫu soạn sẵn
function ReportBox({ title, ai, tpl, busy, onAI, onEdit, onCopy, disabled }) {
  const [tab, setTab] = useState(ai ? "ai" : "tpl");
  useEffect(() => { if (ai) setTab("ai"); }, [ai]);
  const t = tab === "ai" ? ai || "" : tpl;
  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-3 grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          <button onClick={() => setTab("tpl")} className={`h-8 px-3 rounded-full text-xs font-bold border ${tab === "tpl" ? "bg-[#142033] text-white border-[#142033]" : "bg-white border-slate-300"}`}>📄 Mẫu báo cáo</button>
          <button onClick={() => setTab("ai")} className={`h-8 px-3 rounded-full text-xs font-bold border ${tab === "ai" ? "bg-violet-600 text-white border-violet-600" : "bg-white border-slate-300"}`}>✨ Bản AI {ai ? "" : "(chưa có)"}</button>
        </div>
        <div className="flex gap-1.5">
          <button onClick={onAI} disabled={disabled} className="h-8 px-3 rounded-full text-xs font-bold bg-violet-600 text-white disabled:opacity-50">{busy ? "⏳ Đang viết…" : ai ? "✨ Viết lại" : "✨ AI viết"}</button>
          <button onClick={() => onCopy(t)} disabled={!t} className="h-8 px-3 rounded-full text-xs font-bold bg-[#142033] text-white disabled:opacity-50">📋 Sao chép</button>
        </div>
      </div>
      <div className="text-[11px] font-bold uppercase text-slate-400">{title}</div>
      {tab === "ai"
        ? (ai ? <textarea rows={Math.min(16, Math.max(6, (ai.match(/\n/g) || []).length + 3))} className="w-full rounded-lg border border-violet-200 bg-white p-2.5 text-sm leading-relaxed" value={ai} onChange={(e) => onEdit(e.target.value)} /> : <p className="text-sm text-slate-500">Bấm <b>✨ AI viết</b> — AI dựa vào số liệu, đánh giá kỹ năng và lời nhận xét của cô để viết đoạn nhận xét hoàn chỉnh (sửa trực tiếp được).</p>)
        : <pre className="whitespace-pre-wrap text-sm leading-relaxed bg-white rounded-lg border border-slate-200 p-2.5 font-sans">{tpl}</pre>}
    </div>
  );
}
