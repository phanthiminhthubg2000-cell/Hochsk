"use client";
// FLASHCARD TỪ VỰNG BÀI CŨ (HSK6) — tab đầu tiên khi mở bài giảng: ôn toàn bộ từ mới của bài trước.
// Lật thẻ, tự đánh dấu đã nhớ / chưa nhớ (lưu trên máy), xáo trộn, đảo mặt (Hán → Việt / Việt → Hán), xem dạng danh sách.
import { useEffect, useMemo, useState } from "react";

const ZH = { fontFamily: '"Noto Serif SC","Noto Sans SC",serif' };
const say = (t) => { try { const u = new SpeechSynthesisUtterance(t); u.lang = "zh-CN"; u.rate = 0.85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (_) {} };

// số bài HSK6 từ đường dẫn bài giảng: /lectures/hsk6-1/LESSON_05.html → 5
export const hsk6Num = (lec) => { const m = String(lec?.fileUrl || "").match(/\/lectures\/hsk6-[12]\/LESSON_(\d+)\.html/); return m ? +m[1] : 0; };
// bộ có tab Flashcard bài cũ: HSK6 (40 bài) và 发展汉语·高级综合 I+II (bài 1–15 + 16–30, đánh số liên tục)
export const fcInfo = (lec) => {
  const u = String(lec?.fileUrl || "");
  const h = hsk6Num(lec); if (h) return { num: h, src: "/data/hsk6-vocab.json" };
  const f = u.match(/\/lectures\/fz-z([12])\/LESSON_(\d+)\.html/); if (f) return { num: (+f[1] - 1) * 15 + +f[2], src: "/data/fz-vocab.json" };
  return null;
};

export default function FlashcardPrev({ num, src = "/data/hsk6-vocab.json", onGoLesson }) {
  const [data, setData] = useState(null); // { title, vn, V:[[hz, py, hanviet, nghĩa, ví dụ, dịch]] }
  const [err, setErr] = useState("");
  const prevNum = num - 1;
  useEffect(() => {
    setData(null); setErr("");
    if (prevNum < 1) return;
    fetch(src).then((r) => r.json()).then((d) => (d[prevNum] ? setData(d[prevNum]) : setErr("Chưa có dữ liệu từ vựng bài trước."))).catch(() => setErr("Không tải được từ vựng."));
  }, [prevNum, src]);
  const KEY = src.includes("fz-") ? `fcfz_seen_${prevNum}` : `fc6_seen_${prevNum}`;
  const [known, setKnown] = useState({});
  useEffect(() => { try { setKnown(JSON.parse(localStorage.getItem(KEY) || "{}") || {}); } catch (_) { setKnown({}); } }, [KEY]);
  const save = (k) => { setKnown(k); try { localStorage.setItem(KEY, JSON.stringify(k)); } catch (_) {} };
  const [order, setOrder] = useState([]);
  useEffect(() => { if (data) setOrder(data.V.map((_, i) => i)); }, [data]);
  const [pos, setPos] = useState(0); const [flip, setFlip] = useState(false);
  const [dir, setDir] = useState("zh"); const [showPy, setShowPy] = useState(false);
  const [onlyNew, setOnlyNew] = useState(false); const [list, setList] = useState(false);
  const deck = useMemo(() => (data ? order.filter((i) => !onlyNew || !known[data.V[i]?.[0]]) : []), [data, order, onlyNew, known]);
  const cur = deck.length ? data.V[deck[Math.min(pos, deck.length - 1)]] : null;
  const nk = data ? data.V.filter((v) => known[v[0]]).length : 0;
  const go = (d) => { setFlip(false); setPos((p) => (deck.length ? (p + d + deck.length) % deck.length : 0)); };
  const mark = (ok) => {
    if (!cur) return;
    const k = { ...known }; if (ok) k[cur[0]] = 1; else delete k[cur[0]]; save(k);
    setFlip(false);
    if (onlyNew && ok) setPos((p) => (p >= deck.length - 1 ? 0 : p)); else go(1);
  };
  useEffect(() => {
    const h = (e) => {
      if (list || e.target?.closest?.("input,textarea,select")) return;
      if (e.key === " ") { e.preventDefault(); setFlip((f) => !f); }
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  });

  if (prevNum < 1) return (
    <div className="h-full grid place-items-center p-6 text-center">
      <div><div className="text-5xl mb-2">🌱</div><p className="text-lg font-bold">Đây là bài đầu tiên — chưa có từ của bài cũ để ôn.</p>
        <button onClick={onGoLesson} className="mt-4 h-11 px-5 rounded-xl bg-[#9E2F22] text-white font-bold">Vào bài giảng →</button></div>
    </div>
  );
  if (err) return <div className="p-6 text-center text-[#9E2F22]">{err}</div>;
  if (!data) return <div className="p-6 text-center text-[#6B6253]">Đang tải từ vựng…</div>;

  const chip = (on) => `h-9 px-3 rounded-full text-sm font-bold border ${on ? "bg-[#5b2c4f] text-white border-[#5b2c4f]" : "bg-white text-[#2b1a27] border-[#e7d7e2] hover:border-[#5b2c4f]"}`;
  return (
    <div className="h-full overflow-auto">
      <div className="max-w-3xl mx-auto px-4 py-5 md:py-8">
        <div className="text-[12px] tracking-[0.2em] font-bold text-[#8C7550] uppercase">复习 · Ôn từ bài cũ</div>
        <h2 className="text-2xl md:text-3xl font-black text-[#2b1a27] mt-1">{data.label || `Bài ${prevNum}`}: <span style={ZH}>{data.title}</span></h2>
        <p className="text-sm text-[#7a6274] mt-1">{data.vn} · {data.V.length} từ mới · đã nhớ <b className="text-[#2f7d4f]">{nk}/{data.V.length}</b></p>
        <div className="h-1.5 bg-[#e7d7e2] rounded mt-2 overflow-hidden"><i className="block h-full bg-[#2f7d4f] transition-all" style={{ width: `${Math.round((nk / data.V.length) * 100)}%` }} /></div>

        <div className="flex flex-wrap gap-2 mt-4">
          <button className={chip(dir === "vn")} onClick={() => { setDir((d) => (d === "zh" ? "vn" : "zh")); setFlip(false); }}>Mặt trước: {dir === "zh" ? "chữ Hán" : "nghĩa Việt"}</button>
          {dir === "zh" && <button className={chip(showPy)} onClick={() => setShowPy((v) => !v)}>Pinyin mặt trước</button>}
          <button className={chip(onlyNew)} onClick={() => { setOnlyNew((v) => !v); setPos(0); setFlip(false); }}>Chỉ từ chưa nhớ</button>
          <button className={chip(false)} onClick={() => { const o = [...order]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } setOrder(o); setPos(0); setFlip(false); }}>⇄ Xáo trộn</button>
          <button className={chip(list)} onClick={() => setList((v) => !v)}>☰ Danh sách</button>
          <button className={chip(false)} onClick={() => { if (confirm("Xoá đánh dấu đã nhớ, ôn lại từ đầu?")) { save({}); setPos(0); setFlip(false); setOnlyNew(false); } }}>↺ Làm lại</button>
        </div>

        {list ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2 mt-4">
            {data.V.map((v) => (
              <button key={v[0]} onClick={() => say(v[0])} className={`text-left rounded-xl border p-3 ${known[v[0]] ? "bg-[#e4f3ea] border-[#2f7d4f]" : "bg-white border-[#e7d7e2]"}`}>
                <b className="text-2xl" style={ZH}>{v[0]}</b> <span className="text-[#5b2c4f] font-bold">{v[1]}</span>
                <div className="text-sm">{v[3]}</div>
              </button>
            ))}
          </div>
        ) : !cur ? (
          <div className="mt-4 rounded-3xl border-2 border-[#2f7d4f] bg-[#e4f3ea] p-10 text-center">
            <div className="text-4xl">🎉</div><p className="text-xl font-black mt-2">Đã nhớ hết {data.V.length} từ của {data.label || `bài ${prevNum}`}</p>
            <button onClick={onGoLesson} className="mt-4 h-11 px-5 rounded-xl bg-[#9E2F22] text-white font-bold">Vào bài giảng mới →</button>
          </div>
        ) : (
          <>
            <div className="text-sm font-bold text-[#5b2c4f] mt-4">Thẻ {Math.min(pos, deck.length - 1) + 1} / {deck.length}</div>
            <div role="button" tabIndex={0} onClick={() => setFlip((f) => !f)}
              className={`relative mt-2 min-h-[300px] md:min-h-[340px] rounded-3xl border-2 border-[#5b2c4f] p-6 md:p-8 flex flex-col items-center justify-center text-center cursor-pointer select-none shadow-[0_14px_30px_-20px_rgba(0,0,0,.4)] ${flip ? "bg-[#f5edf3]" : "bg-white"}`}>
              {known[cur[0]] && <span className="absolute top-3 left-4 text-xs font-bold px-2.5 py-1 rounded-full bg-[#e4f3ea] text-[#2f7d4f]">✓ đã nhớ</span>}
              <button onClick={(e) => { e.stopPropagation(); say(cur[0]); }} aria-label="Nghe" className="absolute top-3 right-3 w-10 h-10 rounded-full border border-[#e7d7e2] bg-white text-lg">🔊</button>
              {!flip ? (dir === "zh" ? <>
                <div className="text-6xl md:text-7xl font-black leading-tight" style={ZH}>{cur[0]}</div>
                {showPy && <div className="text-2xl font-bold text-[#5b2c4f] mt-2">{cur[1]}</div>}
              </> : <>
                <div className="text-3xl md:text-4xl font-black">{cur[3]}</div>
                {cur[2] && <div className="text-sm uppercase tracking-widest text-[#7a6274] mt-2">{cur[2]}</div>}
              </>) : <>
                <div className="text-5xl md:text-6xl font-black leading-tight" style={ZH}>{cur[0]}</div>
                <div className="text-2xl font-bold text-[#5b2c4f] mt-1">{cur[1]}</div>
                {cur[2] && <div className="text-sm uppercase tracking-widest text-[#7a6274] mt-1">{cur[2]}</div>}
                <div className="text-2xl font-black mt-2">{cur[3]}</div>
                {cur[4] && <div className="mt-4 text-xl max-w-2xl" style={{ fontFamily: '"Noto Sans SC",sans-serif' }}>{cur[4]}<div className="text-sm text-[#7a6274] font-sans mt-1">{cur[5]}</div></div>}
              </>}
              {!flip && <div className="absolute bottom-3 inset-x-0 text-xs text-[#7a6274]">Bấm vào thẻ (hoặc phím Space) để lật</div>}
            </div>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              <button onClick={() => go(-1)} className="h-11 px-4 rounded-full border border-[#e7d7e2] bg-white font-bold">← Trước</button>
              <button onClick={() => mark(false)} className="h-11 px-4 rounded-full border-2 border-[#b23b32] text-[#b23b32] bg-white font-bold">✗ Chưa nhớ</button>
              <button onClick={() => mark(true)} className="h-11 px-4 rounded-full bg-[#2f7d4f] text-white font-bold">✓ Đã nhớ</button>
              <button onClick={() => go(1)} className="h-11 px-4 rounded-full border border-[#e7d7e2] bg-white font-bold">Sau →</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
