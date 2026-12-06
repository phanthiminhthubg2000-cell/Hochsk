"use client";
// ============================================================
// SƠN HẢI THƯ VIỆN 山海书院 — GIAO DIỆN TU TIÊN (v7, trước đây là HSK Garden)
// 5 khu: Động phủ (trang chủ) · Công pháp · Tu luyện · Độ kiếp · Giang hồ
// Một loại điểm duy nhất: "tu vi" (trường xp trong Firestore); cảnh giới tính trong ./tuVi.js
// Cảnh giới theo giáo trình đang học; mỗi bài đánh dấu "Đã học xong" = lĩnh ngộ một trọng công pháp
// ============================================================
import Link from "next/link";
import { STATIC_LECTURES } from "./staticLectures";
import { useAuth, useUser, SignInButton, UserButton } from "@clerk/nextjs";
import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { db } from "../firebase";
import { HSK3_BRIDGE, HSK3_STUDENT_MODE } from "./hsk3Bridge";
import { usePhoneticsResultSaver } from "../phoneticsResultSaver";
import { useHskkResultSaver } from "../hskkResultSaver";
import { BRAND, BrandMark, KimThiem, MountainScene, Seal, VText, Gourd, dayKey, dayNum, realmOf, judgeLinhCan, elementOf, ELEMENTS } from "./tuTien";
import { doc, setDoc, getDoc, collection, getDocs, query, where, addDoc, serverTimestamp, increment } from "firebase/firestore";
import { ThienBang } from "./giangHo";
import GardenNav from "./GardenNav";
import { attachTuTien, masteryOf, reviewOf, isTieuThanh, normKeys, stepByKey, CORRECT_QI, CORRECT_CAP } from "./tuTienLesson";
import { tuViState, realmQuest, nextStreak, REALMS8, LESSON_DONE_MIN_CORRECT, TIEU_THANH_TV } from "./tuVi";
import { DotPha, useDotPha } from "./dotPha";
import { TongMonMap, suPhuTip } from "./tongMon";
import { loadLD, ldStats } from "./luyenDan";
import { weekBump } from "./useTuVi";
import FlashcardPrev, { fcInfo } from "./FlashcardPrev";

// TỪ ĐIỂN LOCAL (dùng cho ô tìm kiếm trong khu Học)

// 6 CẤP ĐỘ HSK 3.0 (kho đề thi)
// Phòng thi HSK 3.0 dùng chung (chọn cấp độ + đề ngay trong phòng thi)
const EXAM_CENTER = { id: "hsk-exam-center", examName: "Phòng thi HSK 3.0", level: "HSK 3.0", fileUrl: "/hsk-exam/index.html", center: true };
// Phòng thi HSK 2.0 — đề thật HSK5 (H51xxx), cùng bộ máy với phòng 3.0 (public/hsk2-exam, dựng bằng tools/exam/make_hsk2_center.py)
const EXAM_CENTER_2 = { id: "hsk2-exam-center", examName: "Phòng thi HSK 2.0", level: "HSK 2.0", fileUrl: "/hsk2-exam/index.html", center: true, dir: "hsk2-exam" };

const HSK3_LEVELS = [
  "HSK 3.0 - Cấp độ 1",
  "HSK 3.0 - Cấp độ 2",
  "HSK 3.0 - Cấp độ 3",
  "HSK 3.0 - Cấp độ 4",
  "HSK 3.0 - Cấp độ 5",
  "HSK 3.0 - Cấp độ 6"
];

// Giáo trình (kho bài giảng): chọn chuẩn → chọn cấp; hai quyển (.1/.2) của một cấp gộp thành một danh sách
const LEVEL_OPTIONS = [
  "HSK4.1 2.0", "HSK4.2 2.0", "HSK5.1 2.0", "HSK5.2 2.0", "HSK6.1 2.0", "HSK6.2 2.0",
  "HSK1 3.0", "HSK2 3.0", "HSK3 3.0", "HSK4.1 3.0", "HSK4.2 3.0", "HSK5.1 3.0", "HSK5.2 3.0", "HSK6.1 3.0", "HSK6.2 3.0",
  "发展汉语 高级综合 I", "发展汉语 高级综合 II"
];
const COURSE_STDS = [
  { std: "3.0", name: "HSK 3.0 mới", sub: "Chuẩn 9 cấp (2025)", levels: [1, 2, 3, 4, 5, 6] },
  { std: "2.0", name: "HSK 2.0 tiêu chuẩn", sub: "Giáo trình 标准教程", levels: [4, 5, 6] },
  { std: "fz", name: "发展汉语 · Cao cấp", sub: "高级综合 I–II (lồng đọc & viết)", levels: [0] },
];
// mã nhóm cấp: "HSK4 2.0" … ; bộ 发展汉语 chỉ có một nhóm
const ckey = (n, std) => std === "fz" ? "发展汉语 高级" : `HSK${n} ${std}`;
// "HSK4.1 2.0" → { n: 4, book: 1, std: "2.0", key: "HSK4 2.0" }
const parseLv = (lv) => { if (/发展汉语/.test(lv || "")) return { n: 0, book: /\bII\b/.test(lv) ? 2 : 1, std: "fz", key: "发展汉语 高级" }; const m = /HSK\s*(\d)(?:\.(\d))?\s*(2\.0|3\.0)/i.exec(lv || ""); return m ? { n: +m[1], book: m[2] ? +m[2] : 0, std: m[3], key: `HSK${m[1]} ${m[3]}` } : null; };
const BOOK_NAME = { 0: "", 1: "Quyển 上", 2: "Quyển 下" };
// Bài ngữ âm (phát âm, pinyin) tách thành nhóm riêng, đứng trước các bài học chính
const partOf = (l) => /ngữ âm/i.test(l?.lectureName || "") ? 0 : 1;
const PART_NAME = ["Phần ngữ âm · 语音", "Bài học · 课文"];

// Đề HSKK dự phòng khi không đọc được /public/hskk-exam/exams.json
const HSKK_EXAMS_FALLBACK = [
  { level: 3, title: "HSK（三级）口语 · 样卷", label: "HSKK 3 · Đề 01", file: "/hskk-exam/HSK3_KHAU_NGU.html", questions: 15, minutes: 15, parts: "Nghe nhắc lại 8 câu · Nhìn tranh 5 câu · Trả lời 2 câu" },
  { level: 3, title: "HSK（三级）口语 · 模拟题 02", label: "HSKK 3 · Đề 02", file: "/hskk-exam/HSK3_KHAU_NGU_DE02.html", questions: 15, minutes: 15, parts: "Nghe nhắc lại 8 câu · Nhìn tranh 5 câu · Trả lời 2 câu" },
  { level: 4, title: "HSK（四级）口语", label: "HSKK 4", file: "/hskk-exam/HSK4_KHAU_NGU.html", questions: 5, minutes: 20, parts: "Nghe thuật lại 2 câu · Kể chuyện theo tranh · Trả lời 2 câu" },
  { level: 5, title: "HSK（五级）口语", label: "HSKK 5", file: "/hskk-exam/HSK5_KHAU_NGU.html", questions: 5, minutes: 23, parts: "Nghe thuật lại 2 câu · Kể chuyện theo tranh · Trả lời 2 câu" },
  { level: 6, title: "HSK（六级）口语", label: "HSKK 6", file: "/hskk-exam/HSK6_KHAU_NGU.html", questions: 5, minutes: 23, parts: "Nghe thuật lại 2 câu · Kể chuyện theo tranh · Trả lời 2 câu" },
];

const LEAF_PER_LESSON = 30;
const LOTUS_STAGES = 11; // /public/lotus/lotus_stage_01..11.webp

// Tải danh sách kho (bài giảng / đề) dạng gọn qua /api/bank (không kèm htmlContent nặng); lỗi thì đọc thẳng Firestore.
// Có bản lưu trên máy để hiện ngay lần sau.
const wrapTs = (x) => { for (const k in x) { const v = x[k]; if (v && typeof v === "object" && "__ts" in v) { const ms = v.__ts; x[k] = { toMillis: () => ms, toDate: () => new Date(ms), seconds: Math.floor(ms / 1000) }; } } return x; };
async function loadBank(col, onCached) {
  const ck = "bank_" + col;
  try { const c = JSON.parse(localStorage.getItem(ck) || "null"); if (Array.isArray(c) && c.length) onCached?.(c.map((x) => wrapTs({ ...x, _col: col }))); } catch (_) {}
  try {
    const r = await fetch(`/api/bank?col=${col}`);
    if (r.ok) { const l = await r.json(); if (Array.isArray(l)) { try { localStorage.setItem(ck, JSON.stringify(l)); } catch (_) {} return l.map((x) => wrapTs({ ...x, _col: col })); } }
  } catch (_) {}
  const snap = await getDocs(collection(db, col)); const l = []; snap.forEach((d) => l.push({ id: d.id, ...d.data() })); return l;
}

// Hiển thị tệp .html (đề thi / bài giảng) trong iframe.
function htmlFrameProps(item) {
  if (!item) return {};
  if (item.htmlContent) return { srcDoc: item.htmlContent };
  if (item.hasHtml && item._col) return { src: `/api/bank?col=${item._col}&id=${encodeURIComponent(item.id)}` };
  const url = item.fileUrl || "";
  if (/^https:\/\/(firebasestorage\.googleapis\.com|storage\.googleapis\.com|[^/]+\.firebasestorage\.app)\//.test(url)) {
    return { src: `/api/exam-html?u=${encodeURIComponent(url)}` };
  }
  return { src: url };
}

// Một câu viết mở gửi cho giáo viên: câu trả lời + đề (từ cho sẵn / yêu cầu) + tranh + đáp án tham khảo
const wItem = (x) => ({ n: Number(x.n) || 0, text: String(x.text || "").slice(0, 8000), ref: String(x.ref || "").slice(0, 4000), word: String(x.word || "").slice(0, 200), prompt: String(x.prompt || "").slice(0, 1000), img: /^https?:\/\//.test(String(x.img || "")) ? String(x.img).slice(0, 500) : "" });

// Thu bài làm từ iframe đề thi (đề không tự gửi kết quả): đọc các lựa chọn / ô viết + nội dung trang
function captureExamFrame() {
  try {
    const f = document.querySelector("iframe[data-hsk3-frame]");
    const doc = f && (f.contentDocument || f.contentWindow?.document);
    if (!doc || !doc.body) return null;
    const txt = (el) => (el?.textContent || "").replace(/\s+/g, " ").trim();
    const labelOf = (el) => {
      if (el.id) { const l = doc.querySelector(`label[for="${CSS.escape(el.id)}"]`); if (l) return txt(l); }
      const l = el.closest("label"); if (l) return txt(l);
      return txt(el.parentElement).slice(0, 60);
    };
    const choices = [];
    doc.querySelectorAll("input[type=radio]:checked, input[type=checkbox]:checked").forEach((el) => {
      choices.push(`${el.name || el.id || "?"}: ${el.value && el.value !== "on" ? el.value : ""} ${labelOf(el)}`.replace(/\s+/g, " ").trim().slice(0, 120));
    });
    doc.querySelectorAll("select").forEach((el) => { if (el.value) choices.push(`${el.name || el.id || "?"}: ${el.value}`); });
    const texts = [];
    doc.querySelectorAll("textarea, input[type=text], input:not([type]), [contenteditable=true]").forEach((el) => {
      const v = (el.value ?? el.innerText ?? "").trim();
      if (v) texts.push(`[${el.name || el.id || el.placeholder || "ô viết"}]\n${v}`);
    });
    return {
      capturedChoices: choices.join("\n").slice(0, 30000),
      capturedTexts: texts.join("\n\n").slice(0, 40000),
      capturedPageText: (doc.body.innerText || "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 20000),
    };
  } catch (e) { return { captureError: String(e && e.message || e) }; }
}

// ============================================================
// TỪ ĐIỂN
// ============================================================
// Từ điển ~3 MB chỉ được tải khi học viên gõ tra từ lần đầu (không làm nặng trang chủ).
let dictPromise = null;
const loadLocalDictionary = () => {
  if (!dictPromise) dictPromise = Promise.all([import("./cards.json"), import("./topics.json")]).then(([c, t]) => {
    const cardsData = c.default || c, topicData = t.default || t, dict = [];
    if (Array.isArray(cardsData)) cardsData.forEach(item => dict.push({
      hanzi: item.chinese || item.hanzi || item.front || item.word || "",
      pinyin: item.pinyin || item.ipa || "",
      meaning: item.vietnamese || item.meaning || item.back || "",
    }));
    if (Array.isArray(topicData)) topicData.forEach(topic => (topic.words || []).forEach(w => dict.push({
      hanzi: w.chinese || w.hanzi || w.word || "",
      pinyin: w.pinyin || "",
      meaning: w.vietnamese || w.meaning || "",
    })));
    return Array.from(new Map(dict.map(i => [i.hanzi, i])).values()).filter(i => i.hanzi);
  });
  return dictPromise;
};

// ============================================================
// BIỂU TƯỢNG (SVG nét, không dùng emoji)
// ============================================================
const Icon = ({ name, className = "w-6 h-6", strokeWidth = 2 }) => {
  const p = {
    leaf: <><path d="M5 19c8 0 14-6 14-14-8 0-14 6-14 14z" /><path d="M5 19l7-7" /></>,
    qi: <><path d="M12 3c1.2 4.2 3.6 6.6 7.8 7.8-4.2 1.2-6.6 3.6-7.8 7.8-1.2-4.2-3.6-6.6-7.8-7.8C8.4 9.6 10.8 7.2 12 3z" /><path d="M19 17.5c.4 1.2 1 1.9 2.2 2.3-1.2.4-1.8 1-2.2 2.2-.4-1.2-1-1.8-2.2-2.2 1.2-.4 1.8-1.1 2.2-2.3z" /></>,
    book: <><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 19V5" /></>,
    target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
    trophy: <><path d="M8 4h8v4a4 4 0 0 1-8 0z" /><path d="M12 12v4" /><path d="M8 20h8" /><path d="M16 5h3a3 3 0 0 1-3 3" /><path d="M8 5H5a3 3 0 0 0 3 3" /></>,
    flame: <path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-8z" />,
    search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
    sprout: <><path d="M12 21V11" /><path d="M12 11C12 7 9 4 5 4c0 4 3 7 7 7z" /><path d="M12 13c0-3 3-6 7-6 0 3-3 6-7 6z" /></>,
    blocks: <><rect x="3" y="4" width="7" height="6" rx="1.5" /><rect x="14" y="4" width="7" height="6" rx="1.5" /><rect x="3" y="14" width="18" height="6" rx="1.5" /></>,
    headphones: <><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /></>,
    translate: <><path d="M4 6h8" /><path d="M8 4v2c0 4-2 7-4 8" /><path d="M6 10c1 2 3 4 6 4" /><path d="M13 20l4-9 4 9" /><path d="M14.5 17h5" /></>,
    mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0" /><path d="M12 18v3" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    chevron: <path d="M9 6l6 6-6 6" />,
    back: <path d="M15 6l-6 6 6 6" />,
    gamepad: <><path d="M7 8h10a5 5 0 0 1 4.6 7l-.7 1.6a2.5 2.5 0 0 1-4.3.4L15 15H9l-1.6 2a2.5 2.5 0 0 1-4.3-.4L2.4 15A5 5 0 0 1 7 8z" /><path d="M7 11v3" /><path d="M5.5 12.5h3" /><circle cx="16" cy="11.5" r=".6" /><circle cx="18" cy="13.5" r=".6" /></>,
    close: <><path d="M6 6l12 12" /><path d="M18 6L6 18" /></>,
    check: <path d="M5 12l5 5 9-10" />,
    send: <><path d="M4 12l16-8-6 16-3-7z" /></>,
    shield: <path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z" />,
    clipboard: <><rect x="6" y="4" width="12" height="17" rx="2" /><path d="M9 4h6v3H9z" /><path d="M9 12h6" /><path d="M9 16h4" /></>,
    sparkle: <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />,
    play: <path d="M8 5l11 7-11 7z" fill="currentColor" />,
  }[name];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{p}</svg>
  );
};

// Trước là linh vật Ếch (HSK Garden) — v2 thay bằng ấn "Sư" của sư phụ Vân Tẩu; giữ tên Frog cho phần code cũ
const Frog = ({ mood = "happy", className = "w-12 h-10" }) => <span aria-hidden="true" className={`${className} !aspect-square !h-auto shrink-0 grid place-items-center rounded-full bg-[#1C1A17] text-[#E6B656] border-2 border-[#C9A24E] font-brush text-[22px] leading-none`}>{mood === "think" ? "思" : mood === "sleepy" ? "眠" : "师"}</span>;

// Dấu son "悟" — bài đã lĩnh ngộ (thay cho bông sen cũ)
const LotusMark = ({ className = "w-7 h-7" }) => (
  <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
    <rect x="4" y="4" width="36" height="36" rx="4" fill="#9E2F22" transform="rotate(-6 22 22)" />
    <text x="22" y="31" textAnchor="middle" fontFamily='"Noto Serif SC",serif' fontWeight="900" fontSize="24" fill="#FBF3E4">悟</text>
  </svg>
);

const Bar = ({ value, color = "bg-[#9E2F22]", track = "bg-[#E4DAC4]", h = "h-2" }) => (
  <div className={`${h} rounded-full ${track} overflow-hidden`}>
    <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
  </div>
);

const TABS = [
  { key: "home", label: "Động phủ", zh: "府", icon: "qi" },
  { key: "learn", label: "Công pháp", zh: "法", icon: "book" },
  { key: "practice", label: "Tu luyện", zh: "修", icon: "target" },
  { key: "exam", label: "Độ kiếp", zh: "劫", icon: "trophy" },
  { key: "play", label: "Giang hồ", zh: "江湖", icon: "gamepad" },
];

// KHU CHƠI — mỗi trò là một tệp .html trong /public
// ---------- Bìa minh hoạ riêng cho từng trò chơi ----------
const GAME_STYLE = {
  "nghieng-dau": { ink: "#5B33B0", soft: "#EEE7FB", badge: "📷 Camera", meta: "1 máy chiếu · cả lớp" },
  "trieu-phu": { ink: "#1D47B8", soft: "#E6EDFC", badge: "🏆 10 câu", meta: "1 máy chiếu · cả lớp" },
  "bom": { ink: "#C2410C", soft: "#FDEBDD", badge: "📱 Nhiều máy", meta: "Mỗi HS 1 điện thoại" },
  "duoi-hinh": { ink: "#6D3FD1", soft: "#F1EAFF", badge: "🧩 32 câu", meta: "Cả lớp chia đội · hoặc tự chơi" },
  "keo-co": { badge: "📱 Nhiều máy · 2 đội", meta: "Mỗi HS 1 điện thoại · 2 đội" },
  "dua": { badge: "📱 Nhiều máy", meta: "Mỗi HS 1 điện thoại" },
  "nhanh": { badge: "📱 Nhiều máy", meta: "Mỗi HS 1 điện thoại" },
};

// Cách chơi của từng trò — để lọc ở Giang hồ
const GAME_MODE = { "nghieng-dau": ["lop"], "trieu-phu": ["lop"], "san-bo-thu": ["tu"], "doan-thanh-ngu": ["lop", "tu"], "duoi-hinh": ["lop", "tu"], "bom": ["may"], "keo-co": ["may", "lop"], dua: ["may", "lop"], nhanh: ["may", "lop"] };
const GAME_FILTERS = [["all", "Tất cả"], ["lop", "Cả lớp · máy chiếu"], ["may", "Mỗi bạn 1 điện thoại"], ["tu", "Tự chơi"]];
function GameGrid() {
  const [f, setF] = useState("all");
  const list = GAMES.filter(g => f === "all" || (GAME_MODE[g.key] || []).includes(f));
  return (
    <section className="flex flex-col gap-3" aria-label="Trò chơi">
      <div className="flex items-baseline gap-2"><span className="font-brush text-[26px] text-[#9E2F22]" aria-hidden="true">游艺</span><h2 className="font-serif-vn text-[18px] font-extrabold">Trò chơi trên lớp</h2></div>
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="tablist">
        {GAME_FILTERS.map(([k, v]) => (
          <button key={k} role="tab" aria-selected={f === k} onClick={() => setF(k)}
            className={`shrink-0 h-9 px-3.5 rounded-full text-sm font-bold border ${f === k ? "bg-[#1C1A17] text-[#F3EEE2] border-[#1C1A17]" : "bg-[#FBF8F1] text-[#4A4238] border-[#D8CBAE]"}`}>{v}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2.5 md:gap-4 lg:grid-cols-3">
        {list.map(g => {
          const st = GAME_STYLE[g.key] || {}; const [ch, alias] = GAME_SEAL[g.key] || [g.face?.[0] || "戏", ""];
          return (
            <a key={g.key} href={g.href} target="_blank" rel="noopener" className="group tt-card p-3 md:p-4 flex flex-col gap-2 hover:-translate-y-0.5 transition-transform">
              <div className="flex items-center gap-2.5">
                <span className="w-12 h-12 md:w-14 md:h-14 shrink-0 rounded-[6px] grid place-items-center font-brush text-[30px] md:text-[34px] leading-none text-[#E6B656]" style={{ background: "linear-gradient(160deg,#24201B,#121014)" }} aria-hidden="true">{ch}</span>
                <span className="min-w-0 flex flex-col leading-tight">
                  <b className="font-extrabold text-[15px] md:text-[17px]">{g.title}</b>
                  <span className="text-[11px] md:text-xs text-[#6B6253]">{alias}</span>
                </span>
              </div>
              <p className="text-[12.5px] md:text-sm text-[#4A4238] leading-snug line-clamp-3">{g.desc}</p>
              <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] md:text-xs font-semibold text-[#7A2218] leading-tight">{st.meta || ((GAME_MODE[g.key] || []).includes("tu") ? "Tự chơi" : "")}</span>
                <span className="text-sm font-extrabold text-[#9E2F22] whitespace-nowrap">Chơi ›</span>
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
}

const GAME_COVERS = ["nghieng-dau", "trieu-phu", "san-bo-thu", "doan-thanh-ngu", "duoi-hinh", "bom", "keo-co", "dua", "nhanh"];

// Bìa trò chơi (v2): biển mực tàu chữ thư pháp — bỏ ảnh bìa có linh vật ếch của HSK Garden
const GAME_SEAL = { "nghieng-dau": ["倾", "Khuynh Thủ Trận"], "trieu-phu": ["富", "Vạn Kim Lâu"], "san-bo-thu": ["部", "Truy Bộ Thủ"], "doan-thanh-ngu": ["成", "Thành Ngữ Các"], "duoi-hinh": ["图", "Đồ Tự Cục"], bom: ["炸", "Lôi Hỏa Đạn"], "keo-co": ["拔", "Bạt Hà Đài"], dua: ["赛", "Trục Lộc Lộ"], nhanh: ["抢", "Tranh Phong Đài"] };
function GameCover({ g }) {
  const st = GAME_STYLE[g.key] || {}; const [ch, alias] = GAME_SEAL[g.key] || [g.face?.[0] || "戏", ""];
  return (
    <div className="relative aspect-[16/8] overflow-hidden" style={{ background: "radial-gradient(circle at 75% 35%, rgba(201,162,78,.28), transparent 55%), linear-gradient(160deg,#24201B,#121014)" }}>
      <div aria-hidden="true" className="absolute inset-0 text-[#C9A24E]/[.07] font-bold text-[40px] leading-[1.2] tracking-[.3em] select-none -rotate-12 scale-125 whitespace-pre" style={{ fontFamily: '"Noto Serif SC",serif' }}>{"山海书院江湖\n汉字论武天榜\n一书藏山海"}</div>
      <span aria-hidden="true" className="absolute right-5 top-1/2 -translate-y-1/2 font-brush text-[86px] leading-none text-[#E6B656] transition-transform duration-500 group-hover:scale-110" style={{ textShadow: "0 0 24px rgba(230,182,86,.35)" }}>{ch}</span>
      <span className="absolute left-4 bottom-3 flex flex-col leading-tight">
        <span className="font-serif-vn text-[12px] tracking-[0.14em] text-[#CFC3A8]">GIANG HỒ</span>
        <span className="font-serif-vn text-[19px] font-extrabold text-[#F6EBD2]">{alias}</span>
      </span>
      {st.badge && <span className="absolute top-3 left-3 text-[11px] font-extrabold text-[#121318] bg-[#E6B656] px-2 py-0.5 rounded-[3px]">{st.badge}</span>}
    </div>
  );
}

// Nghiêng đầu: khuôn mặt lắc trái/phải giữa 2 thẻ 左 右
function CoverTilt() {
  return (
    <div className="flex items-center gap-5">
      <span className="zh w-14 h-16 rounded-2xl bg-[#C9F2DF] text-[#1B1530] text-3xl font-bold grid place-items-center -rotate-12 shadow-lg transition-transform group-hover:-translate-x-1">左</span>
      <svg viewBox="0 0 100 110" className="w-24 h-24 gc-tilt drop-shadow-lg" aria-hidden="true">
        <rect x="18" y="98" width="64" height="12" rx="6" fill="#2A1650" opacity=".35" />
        <circle cx="50" cy="52" r="38" fill="#FFD9A8" />
        <path d="M14 46 q8 -36 36 -36 q28 0 36 36 q-14 -16 -36 -16 q-22 0 -36 16z" fill="#2A1650" />
        <circle cx="37" cy="56" r="5" fill="#2A1650" /><circle cx="63" cy="56" r="5" fill="#2A1650" />
        <circle cx="29" cy="68" r="5" fill="#FF9DB5" opacity=".7" /><circle cx="71" cy="68" r="5" fill="#FF9DB5" opacity=".7" />
        <path d="M40 72 q10 9 20 0" stroke="#2A1650" strokeWidth="4" fill="none" strokeLinecap="round" />
      </svg>
      <span className="zh w-14 h-16 rounded-2xl bg-[#F8D3EA] text-[#1B1530] text-3xl font-bold grid place-items-center rotate-12 shadow-lg transition-transform group-hover:translate-x-1">右</span>
    </div>
  );
}

// Triệu phú: đèn sân khấu + bảng đáp án + giải thưởng
function CoverMillion() {
  return (
    <div className="relative w-full h-full">
      <div aria-hidden="true" className="gc-glow absolute left-1/2 -translate-x-1/2 -top-10 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(255,214,90,.45), transparent 62%)" }} />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5">
        <div className="gc-float text-[#FFD25A] font-extrabold text-3xl tracking-wide drop-shadow">💰 1.000.000</div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 w-[230px]">
          {[["A", "学习"], ["B", "工作"], ["C", "朋友"], ["D", "老师"]].map(([k, w]) => (
            <span key={k} className={`zh h-8 rounded-full border-2 text-sm font-bold flex items-center gap-2 px-3 ${k === "C" ? "bg-[#FFB627] border-[#FFE29A] text-[#1B1530]" : "bg-[#0B1A5C]/80 border-[#6E8EF0] text-white"}`}>
              <b className={k === "C" ? "text-[#1B1530]" : "text-[#FFD25A]"}>{k}</b>{w}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// Bom: quả bom ngòi cháy + điện thoại quét QR
function CoverBomb() {
  return (
    <div className="flex items-end gap-4">
      <svg viewBox="0 0 120 120" className="w-32 h-32 gc-shake drop-shadow-xl" aria-hidden="true">
        <circle cx="56" cy="72" r="38" fill="#1F2A24" />
        <circle cx="44" cy="58" r="10" fill="#47564D" />
        <rect x="70" y="26" width="18" height="15" rx="4" transform="rotate(40 79 33)" fill="#47564D" />
        <path d="M86 26 q8 -12 20 -14" stroke="#E2B77A" strokeWidth="4" fill="none" strokeLinecap="round" />
        <g transform="translate(106 12)"><g className="gc-spark"><circle r="9" fill="#FFB627" /><circle r="4.5" fill="#FFF3C4" /></g></g>
        <text x="56" y="82" textAnchor="middle" fontSize="26" fontWeight="800" fill="#FFB627" fontFamily="Noto Sans SC, sans-serif">炸</text>
      </svg>
      <div className="gc-float w-[62px] h-[104px] rounded-[6px] bg-[#1B1530] border-[3px] border-white/80 p-1.5 flex flex-col items-center gap-1 shadow-xl -rotate-6">
        <div className="w-full flex-1 rounded-md bg-white grid grid-cols-5 grid-rows-5 gap-[2px] p-1">
          {[1,1,1,0,1, 1,0,1,1,0, 1,1,0,1,1, 0,1,1,0,1, 1,0,1,1,1].map((v, i) => <span key={i} className={v ? "bg-[#1B1530] rounded-[1px]" : ""} />)}
        </div>
        <span className="text-[9px] font-extrabold text-white tracking-wider">QUÉT QR</span>
      </div>
    </div>
  );
}

const GAMES = [
  {
    key: "nghieng-dau",
    title: "Quiz Nghiêng Đầu",
    zh: "汉字大挑战",
    desc: "Nghiêng đầu trái / phải để chọn đáp án. Mỗi lượt là toàn bộ từ vựng của bài đã chọn (HSK 1 · 2 · 3 · 4 · 5).",
    tags: ["Camera", "Cả bài / lượt", "Cả lớp"],
    href: "/tro-choi?g=nghieng-dau",
    bg: "from-[#2A1650] to-[#4B2A8A]",
    face: ["左", "右"],
  },
  {
    key: "trieu-phu",
    title: "Ai là triệu phú",
    zh: "百万富翁",
    desc: "Số câu hỏi bằng tổng số từ vựng của bài đã chọn, khó dần, 4 đáp án, 3 quyền trợ giúp (50:50 · hỏi cả lớp · đổi câu), cứ 5 câu một mốc an toàn.",
    tags: ["Cả bài / lượt", "Khó dần", "4 đáp án"],
    href: "/tro-choi?g=trieu-phu",
    bg: "from-[#050B2E] to-[#1D47B8]",
    face: ["百", "万"],
  },
  {
    key: "san-bo-thu",
    title: "Săn bộ thủ",
    zh: "找部首",
    desc: "Mỗi lượt một bộ thủ — chạm thật nhanh vào mọi chữ có bộ đó, coi chừng chữ bẫy trông giống. Xong lượt có giải thích nghĩa bộ và từ ví dụ.",
    tags: ["Bộ thủ", "HSK 1–4", "Tự chơi"],
    href: "/tro-choi?g=san-bo-thu",
    bg: "from-[#0B2E26] to-[#1E6B55]",
    face: ["氵", "扌"],
  },
  {
    key: "doan-thanh-ngu",
    title: "Đoán thành ngữ",
    zh: "看图猜成语",
    desc: "Nhìn chuỗi biểu tượng, đoán thành ngữ tiếng Trung (135 câu), hoặc đoán qua nghĩa với 888 thành ngữ trong kho từ vựng chủ đề. Có Hán Việt, pinyin, nghĩa.",
    tags: ["Biểu tượng", "Kho chủ đề", "Chia đội cả lớp"],
    href: "/tro-choi?g=doan-thanh-ngu",
    bg: "from-[#7A2E05] to-[#E8590C]",
    face: ["成", "语"],
  },
  {
    key: "duoi-hinh",
    title: "Đuổi hình bắt chữ",
    zh: "谐音梗看图猜词",
    desc: "Ô trên là một hình, ô dưới là hình đó bị “biến hình” — đọc lên ra từ hoặc thành ngữ đồng âm (草莓 lộn ngược → 倒霉). 21 câu đoán từ + 11 câu đoán thành ngữ, có gợi ý và giải thích chơi chữ.",
    tags: ["谐音梗", "Từ + thành ngữ", "Chia đội / tự chơi"],
    href: "/tro-choi?g=duoi-hinh",
    bg: "from-[#2A1660] to-[#6D3FD1]",
    face: ["倒", "霉"],
  },
  {
    key: "bom",
    title: "Bom nổ chậm",
    zh: "传炸弹",
    desc: "Học sinh quét QR, chơi trên điện thoại. Bom rơi vào tay ai thì người đó trả lời — đúng thì chuyền cho bạn kế tiếp theo thứ tự, ngòi nổ ngẫu nhiên. Màn hình giáo viên phát trực tiếp.",
    tags: ["Quét QR", "Điện thoại", "Cả lớp"],
    href: "/bom/host",
    bg: "from-[#3A1206] to-[#C2410C]",
    face: ["炸", "弹"],
  },
  {
    key: "keo-co",
    title: "Kéo co",
    zh: "拔河",
    desc: "Cả lớp chia 2 đội Đỏ – Xanh, quét QR chơi trên điện thoại. Ai cũng trả lời liên tục, mỗi câu đúng kéo dây về phía đội mình. Hết giờ dây nghiêng bên nào, đội đó thắng.",
    tags: ["Quét QR", "2 đội", "Cả lớp cùng lúc"],
    href: "/choi/keo-co",
    bg: "from-[#5B1414] via-[#3A2A5A] to-[#123A7A]",
    face: ["拔", "河"],
  },
  {
    key: "dua",
    title: "Đua về đích",
    zh: "赛跑",
    desc: "Mỗi bạn một con vật trên đường đua chiếu lên màn hình. Trả lời đúng trên điện thoại thì tiến 1 bước, sai thì lùi. Ba bạn về đích đầu tiên giành huy chương.",
    tags: ["Quét QR", "Cá nhân", "Cả lớp cùng lúc"],
    href: "/choi/dua",
    bg: "from-[#1F4D1A] to-[#7FB069]",
    face: ["赛", "跑"],
  },
  {
    key: "nhanh",
    title: "Ai nhanh nhất",
    zh: "抢答",
    desc: "Cả lớp cùng thấy một câu hỏi, trả lời trên điện thoại. Đúng càng nhanh càng nhiều điểm, có thưởng chuỗi đúng. Sau mỗi câu hiện đáp án, số bạn chọn và bảng xếp hạng.",
    tags: ["Quét QR", "Tính điểm tốc độ", "Bảng xếp hạng"],
    href: "/choi/nhanh",
    bg: "from-[#3B1C6B] to-[#E8590C]",
    face: ["抢", "答"],
  },
];

const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");

// ============================================================
// TRANG HỌC VIÊN
// ============================================================
export default function HomePage() {
  const { isSignedIn, userId } = useAuth();
  const { user } = useUser();

  usePhoneticsResultSaver({ role: "student", userId, userName: user?.fullName || "" });
  useHskkResultSaver({ userId, userName: user?.fullName || "", userEmail: user?.primaryEmailAddress?.emailAddress || "" });

  const [activeTab, setActiveTab] = useState("home");
  // Mở đúng khu khi quay về từ trang con: /?tab=learn | practice | exam | play
  useEffect(() => {
    try {
      const t = new URLSearchParams(window.location.search).get("tab");
      if (t && ["home", "learn", "practice", "exam", "play"].includes(t)) setActiveTab(t);
      // /?tab=exam&lv=6&src=hskkc → mở thẳng đúng cấp và nguồn đề
      const q = new URLSearchParams(window.location.search);
      if (q.get("lv") === "hskk") setExamLv("hskk");
      else if (+q.get("lv") >= 1 && +q.get("lv") <= 6) setExamLv(+q.get("lv"));
      if (q.get("src")) setExamSrc(q.get("src"));
    } catch (_) {}
  }, []);
  const [examLv, setExamLv] = useState(null);     // Khảo Thí Điện: cấp đang xem (null = theo cảnh giới)
  const [examSrc, setExamSrc] = useState("all");  // all | v3 | real | book | hskk | hskkc | gv
  const [papers3, setPapers3] = useState([]);     // /hsk-exam/papers.json
  const [papers2, setPapers2] = useState([]);     // /hsk2-exam/papers.json

  // --- NGƯỜI HỌC ---
  const [streak, setStreak] = useState(0);
  const [leaves, setLeaves] = useState(0); // = xp
  const [todayVocabLearned, setTodayVocabLearned] = useState(0);
  const [todayListeningLearned, setTodayListeningLearned] = useState(0);
  const [todayShadow, setTodayShadow] = useState(0); // số câu shadowing đã luyện hôm nay
  const [todayGrammarLearned, setTodayGrammarLearned] = useState(0);
  const [isTeacher, setIsTeacher] = useState(false);
  const [linhCan, setLinhCan] = useState(null); // {scores:{kim,moc,thuy,hoa,tho}, at}
  useEffect(() => { try { const x = JSON.parse(localStorage.getItem("sh_linh_can") || "null"); if (x?.scores) setLinhCan(l => l || x); } catch (_) {} }, []);
  const [skillMap, setSkillMap] = useState({ vocabulary: 0, grammar: 0, listening: 0, translation: 0, writing: 0, speaking: 0 });
  const [results, setResults] = useState([]); // bài thi đã nộp: HSK, HSKK, đánh giá năng lực, ngữ âm (đã chấm + chờ chấm)
  const [selectedResult, setSelectedResult] = useState(null);
  const [seenIds, setSeenIds] = useState(() => new Set());
  useEffect(() => { try { setSeenIds(new Set(JSON.parse(localStorage.getItem("hg_seen_results") || "[]"))); } catch (_) {} }, []);
  const newResults = results.filter(r => r.graded && !seenIds.has(r.type + r.id));
  const markSeen = (keys) => setSeenIds(prev => { const n = new Set(prev); keys.forEach(k => n.add(k)); try { localStorage.setItem("hg_seen_results", JSON.stringify([...n].slice(-300))); } catch (_) {} return n; });
  const openResult = (r) => { setSelectedResult(r); if (r.graded) markSeen([r.type + r.id]); };
  // Bài chữa đề cô đã gửi (exam_lessons) cho đề của kết quả đang mở
  const [gdLink, setGdLink] = useState("");
  useEffect(() => {
    setGdLink("");
    const m = String(selectedResult?.examId || "").match(/^(hsk-exam|hsk2-exam)\/(.+)$/);
    if (selectedResult?.type !== "hsk" || !m) return;
    const k = `${m[1]}__${m[2]}`;
    Promise.all([getDoc(doc(db, "exam_lessons", k)).catch(() => null), getDoc(doc(db, "schedule_config", "gd__" + k)).catch(() => null)]).then((r) => { if (r.some((s) => s?.exists() && s.data().published)) setGdLink(`/giang-de?p=${k}`); });
  }, [selectedResult]);
  // Mở lại bài đã nộp trong phòng thi ở chế độ chữa đề (đáp án của học viên + đáp án đúng + nghe lại + bài mẫu)
  const openReview = (r) => {
    const [dir, paper] = String(r.examId || "").split("/");
    let ans = {};
    try { ans = JSON.parse(r.review?.answersJson || "{}") || {}; } catch (_) { ans = {}; }
    if (!Object.keys(ans).length) {
      // bài nộp cũ chưa lưu đáp án đầy đủ: dựng lại từ chuỗi chấm tự động "12:B✓ 13:C✗A"
      String(r.review?.briefs || "").split(/\s+/).forEach((x) => { const m = x.match(/^(\d+):(.*?)(✓|✗)/); if (m && m[2] !== "-") ans[m[1]] = m[2]; });
      (r.review?.writing || []).forEach(([n, t]) => { if (n && t) ans[n] = t; });
    }
    try { localStorage.setItem("hsk_review", JSON.stringify({ paper, ans, name: user?.fullName || "", min: r.review?.min || 0 })); } catch (_) {}
    setSelectedResult(null);
    const base = dir === "hsk2-exam" ? EXAM_CENTER_2 : EXAM_CENTER;
    setActiveHskExamView({ ...base, review: true, examName: `Chữa đề · ${r.title}`, fileUrl: `/${dir}/index.html?paper=${encodeURIComponent(paper)}&review=1` });
  };

  // --- BÀI GIẢNG ---
  const [lecturesBankList, setLecturesBankList] = useState([]);
  const [selectedLectureLevel, setSelectedLectureLevel] = useState(null);
  const [selectedLecture, setSelectedLecture] = useState(null);
  // HSK6: mở bài giảng có 3 tab — Flashcard bài cũ · Bài giảng (PPT) · Vào ải tự học; mặc định mở Flashcard
  const [lecTab, setLecTab] = useState("ppt");
  useEffect(() => { setLecTab((fcInfo(selectedLecture)?.num || 0) > 1 ? "fc" : "ppt"); }, [selectedLecture?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Thanh tiêu đề bài học: cho phép thu gọn để bài giảng chiếm toàn màn hình (nhớ lựa chọn trên máy)
  const [lessonBarHidden, setLessonBarHidden] = useState(false);
  useEffect(() => { try { setLessonBarHidden(localStorage.getItem("hg_lesson_bar_hidden") === "1"); } catch (e) {} }, []);
  const toggleLessonBar = (v) => { setLessonBarHidden(v); try { localStorage.setItem("hg_lesson_bar_hidden", v ? "1" : "0"); } catch (e) {} };
  const [lastLecture, setLastLecture] = useState(null); // {id, level, name}
  const [cdIndex, setCdIndex] = useState({});            // tệp bài giảng → { id, vn, nodes }
  const [cdProg, setCdProg] = useState({});              // users.conDuong: { "hsk6-01": { v1-1: 1, … } }
  const [lessonsDone, setLessonsDone] = useState([]);   // [lectureId]
  // Linh khí theo từng bài: { [lectureId]: { s: [key phần đã đọc], t: tổng số phần, c: số câu đúng đã tính } }
  const [lessonQi, setLessonQi] = useState({});
  const lessonQiRef = useRef({});
  useEffect(() => { lessonQiRef.current = lessonQi; }, [lessonQi]);
  useEffect(() => { try { const x = JSON.parse(localStorage.getItem("sh_lesson_qi") || "null"); if (x && typeof x === "object") setLessonQi(q => (Object.keys(q).length ? q : x)); } catch (_) {} }, []);
  const [qiToast, setQiToast] = useState(null); // {n, zh, vn, k}
  // Chuỗi ngày + đan dược: pills = { trucCo, hoiXuan }, boostUntil = ms (Trúc Cơ Đan: linh khí ×2)
  const [pills, setPills] = useState({ trucCo: 0, hoiXuan: 0 });
  const [boostUntil, setBoostUntil] = useState(0);
  const tuRef = useRef({ streak: 0, last: "", pills: { trucCo: 0, hoiXuan: 0 }, boostUntil: 0 });
  // Độ kiếp: doKiep = { hsk4: {passed, pct, at} }, cooldown = ms (tẩu hỏa nhập ma: tĩnh dưỡng 24 giờ)
  const [doKiep, setDoKiep] = useState({});
  const [tuVi, setTuVi] = useState(null); // users.tuVi = { realm, base, src, at, placed }
  const [daoHieu, setDaoHieu] = useState(null); // users.daoHieu = { vn, zh }
  const [kiepLog, setKiepLog] = useState([]);   // lịch sử độ kiếp: [{ n, pct, pass, at, parts:[{k,c,t}] }]
  const kiepLogRef = useRef([]);
  const [ldStat, setLdStat] = useState(null);   // Luyện Đan Phòng: { due, tamMa, learned, … }
  const [uLoaded, setULoaded] = useState(false);
  const weekRef = useRef({ base: null, week: null });
  const tvRef = useRef({ xp: 0, tuVi: null, doKiep: {} }); // bản mới nhất cho các trình nghe sự kiện
  useEffect(() => { tvRef.current = { xp: leaves, tuVi, doKiep }; }, [leaves, tuVi, doKiep]);
  // Tu vi tuần: phần xp tăng trên trang chủ (trang con do thanh điều hướng ghi)
  useEffect(() => {
    const w = weekRef.current; if (!uLoaded || w.base == null || !userId) return;
    const n = leaves - w.base; if (n <= 0) return;
    const upd = weekBump({ week: w.week }, n); w.base = leaves; w.week = { k: upd.week.k, xp: 0 };
    setDoc(doc(db, "users", userId), upd, { merge: true }).catch(() => {});
  }, [leaves, uLoaded, userId]);
  const [doKiepCooldown, setDoKiepCooldown] = useState(0);
  const [doKiepResult, setDoKiepResult] = useState(null); // {pass, pct, n, mismatch, examLevel}
  const doKiepPendingRef = useRef(null); // cấp HSK đang độ kiếp
  const [nowMs, setNowMs] = useState(0);
  useEffect(() => { setNowMs(Date.now()); const t = setInterval(() => setNowMs(Date.now()), 30000); return () => clearInterval(t); }, []);
  const lessonFrameRef = useRef(null);
  const detachRef = useRef(null);
  const [bloomFx, setBloomFx] = useState(false);
  const [learnQuery, setLearnQuery] = useState("");
  const [localDictionary, setLocalDictionary] = useState([]);
  useEffect(() => { if (learnQuery.trim() && !localDictionary.length) loadLocalDictionary().then(setLocalDictionary).catch(() => {}); }, [learnQuery, localDictionary.length]);

  // --- ĐỀ THI ---
  const [hsk3ExamsList, setHsk3ExamsList] = useState([]);
  const [activeHskExamView, setActiveHskExamView] = useState(null);
  const [activeHskkExam, setActiveHskkExam] = useState(null);
  const [hskkExams, setHskkExams] = useState(HSKK_EXAMS_FALLBACK);

  // --- HỎI ẾCH (AI) ---
  const [aiResponse, setAiResponse] = useState(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // ---------- Đề HSK 3.0 gửi kết quả qua postMessage ----------
  const hsk3SavedRef = useRef(null);
  useEffect(() => { hsk3SavedRef.current = null; }, [activeHskExamView]);
  useEffect(() => { if (!activeHskExamView) doKiepPendingRef.current = null; }, [activeHskExamView]);
  useEffect(() => {
    // Chấm độ kiếp từ kết quả tự chấm của phòng thi (Nghe + Đọc + phần Viết tự chấm)
    const judgeKiep = (d) => {
      const n = doKiepPendingRef.current; if (!n) return;
      doKiepPendingRef.current = null;
      const lv = Number((String(d.level || "").match(/(\d)\s*$/) || [])[1] || 0);
      const parts = [d.listening, d.reading, d.writing?.auto].filter(x => x && x.total);
      // Phân tích từng đạo lôi để lưu lịch sử + chẩn đoán
      const named = [["Nghe", "kim", d.listening], ["Đọc", "thuy", d.reading], ["Viết", "tho", d.writing?.auto]].filter(([, , x]) => x && x.total).map(([k, el, x]) => ({ k, el, c: x.correct || 0, t: x.total || 0 }));
      const cor = parts.reduce((a, x) => a + (x.correct || 0), 0), tot = parts.reduce((a, x) => a + (x.total || 0), 0);
      const pct = tot ? Math.round((cor / tot) * 100) : 0;
      if (lv !== n) { setDoKiepResult({ mismatch: true, n, examLevel: lv, pct }); return; }
      const pass = pct >= 60;
      const entry = { n, pct, pass, at: Date.now(), parts: named };
      const log = [...kiepLogRef.current, entry].slice(-12); kiepLogRef.current = log; setKiepLog(log);
      if (userId) setDoc(doc(db, "users", userId), { kiepLog: log }, { merge: true }).catch(() => {});
      if (pass) {
        const rec = { passed: true, pct, at: Date.now() };
        // Đột phá: lên cảnh giới kế, tu vi trong cảnh giới mới tính từ 0 (base = tổng tu vi sau thưởng)
        const st = tuViState(tvRef.current.xp, tvRef.current.tuVi, tvRef.current.doKiep);
        const nextTv = { realm: Math.min(7, st.idx + 1), base: (tvRef.current.xp || 0) + 200, src: "do-kiep", at: rec.at, placed: true };
        setDoKiep(k => ({ ...k, [`hsk${n}`]: rec })); setLeaves(l => l + 200); setTuVi(nextTv);
        if (userId) setDoc(doc(db, "users", userId), { doKiep: { [`hsk${n}`]: rec }, xp: increment(200), tuVi: nextTv }, { merge: true }).catch(() => {});
      } else {
        const until = Date.now() + 864e5;
        setDoKiepCooldown(until);
        if (userId) setDoc(doc(db, "users", userId), { doKiepCooldown: until }, { merge: true }).catch(() => {});
      }
      setDoKiepResult({ pass, pct, n, parts: named });
    };
    const onMsg = async (e) => {
      const d = e.data;
      if (!d || d.source !== "hsk-garden-hsk3") return;
      const frame = Array.from(document.querySelectorAll("iframe")).find((f) => f.contentWindow === e.source);
      if (!frame) return;
      const reply = (m) => { try { e.source.postMessage({ source: "hsk-garden-dashboard", ...m }, "*"); } catch (_) {} };
      if (d.type === "HSK3_READY") {
        reply({ type: "HSK3_INIT", name: user?.fullName || "", email: user?.primaryEmailAddress?.emailAddress || "" });
        return;
      }
      if (d.type !== "HSK3_SUBMIT" || !activeHskExamView) return;
      if (hsk3SavedRef.current) { reply({ type: "HSK3_SAVED" }); return; }
      try {
        const brief = (det) => (Array.isArray(det) ? det.map((x) => `${x.n}:${x.your || "-"}${x.ok ? "✓" : "✗" + x.ans}`).join(" ") : "");
        const ref = await addDoc(collection(db, "hsk3_submissions"), {
          userId: userId || "guest",
          userName: user?.fullName || d.name || "Học viên ẩn danh",
          userEmail: user?.primaryEmailAddress?.emailAddress || d.email || "Không có",
          studentTypedName: d.name || "",
          examId: activeHskExamView.center ? `${activeHskExamView.dir || "hsk-exam"}/${d.examId || ""}` : activeHskExamView.id,
          examName: activeHskExamView.center ? `HSK ${String(d.level || "").replace(/\D+/g, " ").trim().split(" ").pop() || ""} · ${d.exam || ""}` : activeHskExamView.examName,
          level: activeHskExamView.center ? (d.level || activeHskExamView.level) : activeHskExamView.level,
          status: "pending_teacher",
          autoResult: true,
          listeningScore: d.listening?.score ?? null,
          listeningCorrect: d.listening?.correct ?? null,
          listeningTotal: d.listening?.total ?? null,
          readingScore: d.reading?.score ?? null,
          readingCorrect: d.reading?.correct ?? null,
          readingTotal: d.reading?.total ?? null,
          listeningDetail: brief(d.listening?.detail),
          readingDetail: brief(d.reading?.detail),
          bridge: d.bridge || null,
          writingItems: Array.isArray(d.writing?.items) ? d.writing.items.slice(0, 20).map(wItem) : [],
          writingAutoCorrect: d.writing?.auto?.correct ?? null,
          writingAutoTotal: d.writing?.auto?.total ?? null,
          writingAutoDetail: brief(d.writing?.auto?.detail),
          writing71: String(d.writing?.q71 || "").slice(0, 20000),
          writing72: String(d.writing?.q72 || "").slice(0, 20000),
          writing71Count: d.writing?.c71 ?? 0,
          writing72Count: d.writing?.c72 ?? 0,
          durationMin: d.durationMin ?? null,
          // toàn bộ đáp án đã chọn — để học viên mở lại và chữa đề sau này
          answersJson: (() => { try { return JSON.stringify(d.answers || {}).slice(0, 60000); } catch (_) { return ""; } })(),
          submittedAt: serverTimestamp()
        });
        hsk3SavedRef.current = ref.id;
        reply({ type: "HSK3_SAVED" });
        judgeKiep(d);
      } catch (err) {
        reply({ type: "HSK3_ERROR", message: err.message });
        judgeKiep(d);
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [activeHskExamView, user, userId]);

  // ---------- Tải danh sách đề / bài ----------
  useEffect(() => {
    fetch("/hskk-exam/exams.json", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(list => { if (Array.isArray(list) && list.length) setHskkExams(list.filter(e => e && e.file && !e.hidden)); })
      .catch(err => console.warn("Không đọc được /hskk-exam/exams.json, dùng danh sách dự phòng:", err));
  }, []);

  const fetchHsk3Exams = useCallback(async () => {
    // Đề tĩnh trong /public/hsk3-exam/exams.json (không cần tải lên Firestore)
    let statics = [];
    try {
      const r = await fetch("/hsk3-exam/exams.json", { cache: "no-store" });
      if (r.ok) statics = (await r.json()).filter(e => e && e.fileUrl && !e.hidden).map(e => ({ ...e, createdAt: e.addedAt ? { toMillis: () => Date.parse(e.addedAt) } : null }));
    } catch (err) { console.warn("Không đọc được /hsk3-exam/exams.json:", err); }
    if (statics.length) setHsk3ExamsList(prev => (prev.length ? prev : statics));
    const list = [];
    try {
      list.push(...await loadBank("hsk3_exams_bank"));
    } catch (err) { console.error("Lỗi tải kho đề thi HSK 3.0:", err); }
    const names = new Set(list.map(e => e.examName));
    setHsk3ExamsList([...list, ...statics.filter(e => !names.has(e.examName))]);
  }, []);

  const fetchLectures = useCallback(async () => {
    try {
      const build = (docs) => {
      const list = [...STATIC_LECTURES];
      // Bài tĩnh (bản bố cục mới) thay cho bài cùng cấp & cùng số bài đã tải lên Firestore
      // Chỉ coi là "trùng" khi tên là bài khoá đánh số (Bài 3 / Lesson 3 / 第3课) — không đụng tới bài ngữ âm, ôn tập, kiểm tra…
      const numOf = (n) => {
        const t = String(n || "");
        if (/ng[uữ]\s*[aâ]m|语音|phát âm|pinyin|ôn tập|kiểm tra|test|đề/i.test(t)) return "";
        const m = t.match(/(?:bài|lesson|第)\s*0*(\d+)/i);
        return m ? String(Number(m[1])) : "";
      };
      const staticKey = new Set(STATIC_LECTURES.map(x => x.level + "#" + numOf(x.lectureName)));
      const norm = (t) => String(t || "").normalize("NFC").toLowerCase().replace(/\s+/g, " ");
      const replacers = STATIC_LECTURES.filter(x => x.replaces);
      docs.forEach(x => {
        if (replacers.some(r => r.level === x.level && [].concat(r.replaces).some(t => norm(x.lectureName).includes(norm(t))))) return; // đã có bản sửa tĩnh
        const k = numOf(x.lectureName); if (!k || !staticKey.has(x.level + "#" + k)) list.push(x);
      });
      list.sort((a, b) => (a.lectureName || "").localeCompare(b.lectureName || "", undefined, { numeric: true, sensitivity: "base" }));
      setLecturesBankList(list);
      };
      build(await loadBank("lectures_bank", build));
    } catch (err) { console.error("Lỗi tải bài giảng:", err); setLecturesBankList([...STATIC_LECTURES]); }
  }, []);

  useEffect(() => { fetchHsk3Exams(); fetchLectures(); }, [fetchHsk3Exams, fetchLectures]);
  useEffect(() => {
    fetch("/data/con-duong/all-index.json").then((r) => (r.ok ? r.json() : [])).then((l) => {
      const m = {}; (l || []).forEach((x) => { if (x.lecture) m[x.lecture] = x; }); setCdIndex(m);
      const loc = {}; (l || []).forEach((x) => { try { const v = JSON.parse(localStorage.getItem(`cd_${x.id}`) || "null"); if (v) loc[x.id] = v; } catch (_) {} });
      setCdProg((p) => { const o = { ...p }; Object.entries(loc).forEach(([k, v]) => { o[k] = { ...(o[k] || {}), ...v }; }); return o; });
    }).catch(() => {});
  }, []);
  useEffect(() => {
    const get = (u, set) => fetch(u, { cache: "no-store" }).then((r) => (r.ok ? r.json() : [])).then((l) => set((l || []).filter((x) => x && !x.hidden))).catch(() => {});
    get("/hsk-exam/papers.json", setPapers3); get("/hsk2-exam/papers.json", setPapers2);
  }, []);

  // Bài học dở lần trước (lưu trên máy để mở nhanh khi chưa tải xong Firestore)
  useEffect(() => {
    try { const s = localStorage.getItem("hg_last_lecture"); if (s) setLastLecture(JSON.parse(s)); } catch (_) {}
  }, []);

  // ---------- Dữ liệu người học ----------
  useEffect(() => {
    if (!isSignedIn || !userId) return;
    const load = async () => {
      try {
        const userRef = doc(db, "users", userId);
        const uSnap = await getDoc(userRef);
        const uData = uSnap.exists() ? uSnap.data() : {};
        if (user) {
          await setDoc(userRef, {
            fullName: user.fullName || user.firstName || "Thư sinh",
            avatar: user.imageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`
          }, { merge: true });
        }
        const [upSnap, pSnap] = await Promise.all([getDoc(doc(db, "user_progress", userId)), getDoc(doc(db, "progress", userId))]);
        const upData = upSnap.exists() ? upSnap.data() : {};
        const pData = pSnap.exists() ? pSnap.data() : {};

        const tv = uData.todayVocabLearned ?? upData.todayVocabLearned ?? 0;
        const tl = uData.todayListeningLearned ?? upData.todayListeningLearned ?? 0;
        const tg = uData.todayGrammarLearned ?? upData.todayGrammarLearned ?? 0;
        setTodayShadow(uData.shadowDay?.d === dayKey() ? uData.shadowDay.n || 0 : 0);

        let teacherSkills = null;
        const list = [];
        try {
          const ms = (x) => x?.toMillis?.() || 0;
          const grab = async (col, field, fn) => {
            try { (await getDocs(query(collection(db, col), where(field, "==", userId)))).forEach(d => { const r = fn(d.data(), d.id); if (r) list.push(r); }); }
            catch (e) { console.warn("Không đọc được", col, e?.message); }
          };
          let latest = null;
          await Promise.all([
          grab("test_submissions", "userId", (t, id) => {
            const graded = t.status === "graded";
            if (graded && (!latest || ms(t.submittedAt) > ms(latest.submittedAt))) latest = t;
            return { id, type: "test", graded, title: "Thi đánh giá năng lực", score: t.teacherScore, level: t.evaluatedLevel, feedback: t.teacherFeedback, recommendation: t.recommendation, skills: t.skillsEvaluation, time: ms(t.gradedAt) || ms(t.submittedAt) };
          }),
          grab("hskk_exams", "userId", (h, id) => ({ id, type: "hskk", graded: h.status === "graded", title: "Thi khẩu ngữ HSKK", score: h.teacherScore, max: 100, report: h.report || null, level: h.level, feedback: h.teacherFeedback, time: ms(h.gradedAt) || ms(h.submittedAt) })),
          grab("hsk3_submissions", "userId", (h, id) => ({
            id, type: "hsk", graded: h.status === "graded", title: h.examName || "Bài thi HSK", score: h.teacherScore, max: h.maxScore || null, report: h.report || null, level: h.level, feedback: h.teacherFeedback, examId: h.examId || "",
            review: { answersJson: h.answersJson || "", briefs: [h.listeningDetail, h.readingDetail, h.writingAutoDetail].filter(Boolean).join(" "), writing: (h.writingItems || []).map((x) => [x.n, x.text]), min: h.durationMin || 0 },
            autoPct: (() => { const c = (h.listeningCorrect || 0) + (h.readingCorrect || 0) + (h.writingAutoCorrect || 0), t = (h.listeningTotal || 0) + (h.readingTotal || 0) + (h.writingAutoTotal || 0); return t ? Math.round((c / t) * 100) : null; })(),
            parts: [["Nghe", h.listeningCorrect, h.listeningTotal], ["Đọc", h.readingCorrect, h.readingTotal], ["Viết (tự chấm)", h.writingAutoCorrect, h.writingAutoTotal]].filter(x => x[2]),
            time: ms(h.gradedAt) || ms(h.submittedAt)
          })),
          grab("phonetics_tests", "studentUserId", (h, id) => ({
            id, type: "phonetics", graded: h.status === "graded", title: h.lessonName ? `Kiểm tra ngữ âm · ${h.lessonName}` : "Kiểm tra ngữ âm", score: h.totalScore, max: h.totalMax ?? 10, level: h.className || "", feedback: h.teacherFeedback,
            parts: [["Nghe", h.listeningScore, null], ["Đọc", h.readingScore, null]].filter(x => x[1] != null),
            time: ms(h.gradedAt) || ms(h.submittedAt)
          }))
          ]);
          list.sort((a, b) => b.time - a.time);
          setResults(list);
          if (latest?.skillsEvaluation) {
            const ev = latest.skillsEvaluation;
            teacherSkills = { listening: ev.listening?.score || 0, speaking: ev.speaking?.score || 0, translation: ev.reading?.score || 0, grammar: ev.reading?.score || 0, vocabulary: ev.reading?.score || 0, writing: ev.writing?.score || 0 };
          }
        } catch (error) { console.error("Lỗi lấy kết quả:", error); }

        const s = uData.skill_map || upData.skill_map || pData.skill_map || {};
        const pick = (k, fb) => (teacherSkills?.[k] !== undefined ? teacherSkills[k] : (s[k] ?? fb));
        setSkillMap({
          vocabulary: pick("vocabulary", Math.min(tv * 5, 100)),
          grammar: pick("grammar", Math.min(tg * 10, 100)),
          listening: pick("listening", Math.min(tl * 20, 100)),
          translation: pick("translation", Math.min((s.vocabulary || 0) * 0.8, 100)),
          writing: pick("writing", Math.min((s.grammar || 0) * 0.8, 100)),
          speaking: pick("speaking", 0),
        });

        setStreak(uData.streak ?? upData.profile?.streak_days ?? pData.streakCount ?? 0);
        setLeaves(uData.xp ?? upData.profile?.hsk_xp ?? pData.xp ?? 0);
        setTodayVocabLearned(tv); setTodayListeningLearned(tl); setTodayGrammarLearned(tg);
        if (Array.isArray(uData.lessonsDone)) setLessonsDone(uData.lessonsDone);
        if (uData.conDuong && typeof uData.conDuong === "object") setCdProg(uData.conDuong);
        if (uData.linhCan?.scores) setLinhCan(uData.linhCan);
        if (uData.lessonQi && typeof uData.lessonQi === "object") setLessonQi(uData.lessonQi);
        const pl = { trucCo: uData.pills?.trucCo || 0, hoiXuan: uData.pills?.hoiXuan || 0 };
        setPills(pl); setBoostUntil(uData.boostUntil || 0);
        tuRef.current = { streak: uData.streak ?? 0, last: uData.lastActiveDay || "", pills: pl, boostUntil: uData.boostUntil || 0 };
        if (uData.doKiep && typeof uData.doKiep === "object") setDoKiep(uData.doKiep);
        if (uData.tuVi && Number.isFinite(uData.tuVi.realm)) setTuVi(uData.tuVi);
        if (uData.daoHieu?.vn) setDaoHieu(uData.daoHieu);
        if (Array.isArray(uData.kiepLog)) { setKiepLog(uData.kiepLog); kiepLogRef.current = uData.kiepLog; }
        weekRef.current = { base: uData.xp ?? 0, week: uData.week || null };
        loadLD(userId).then((ld) => setLdStat(ldStats(ld))).catch(() => {});
        setULoaded(true);
        // Thư sinh mới: mở Vạn Chữ Thiên Thư một lần
        try { if (!uData.daoHieu && !uData.tuVi && !localStorage.getItem("sh_intro_seen")) { window.location.href = "/thien-thu"; return; } } catch (_) {}
        setDoKiepCooldown(uData.doKiepCooldown || 0);
        if (uData.lastLecture?.id) setLastLecture(uData.lastLecture);
        if (uData.lectureLevel) setSelectedLectureLevel(l => l || uData.lectureLevel);

        if (["teacher", "admin"].includes(uData.role) || ["teacher", "admin"].includes(user?.publicMetadata?.role)) setIsTeacher(true);
      } catch (err) { console.error("Lỗi đồng bộ dữ liệu:", err); }
    };
    load();
  }, [isSignedIn, userId, user]);

  // ---------- Suy ra trạng thái khu vườn ----------
  const levelsWithLessons = useMemo(
    () => LEVEL_OPTIONS.filter(l => lecturesBankList.some(x => x.level === l)),
    [lecturesBankList]
  );
  // nhóm cấp (gộp hai quyển): "HSK4 2.0"
  const courseKeys = useMemo(() => [...new Set(lecturesBankList.map(l => parseLv(l.level)?.key).filter(Boolean))], [lecturesBankList]);
  const defaultCourse = useMemo(() => {
    const n = Math.min(6, Math.max(1, tuVi?.realm || 1));
    return [`HSK${n} 3.0`, `HSK${n} 2.0`].find(k => courseKeys.includes(k)) || courseKeys[0] || null;
  }, [courseKeys, tuVi]);
  const currentCourse = parseLv(selectedLectureLevel)?.key || parseLv(lastLecture?.level)?.key || defaultCourse;
  const courseLessons = useMemo(() => lecturesBankList
    .map((l, i) => ({ l, i, p: parseLv(l.level) }))
    .filter(x => x.p?.key === currentCourse)
    .sort((a, b) => a.p.book - b.p.book || partOf(a.l) - partOf(b.l) || a.i - b.i)
    .map(x => x.l), [lecturesBankList, currentCourse]);
  const courseDone = courseLessons.filter(l => lessonsDone.includes(l.id)).length;
  const coursePct = courseLessons.length ? Math.round((courseDone / courseLessons.length) * 100) : 0;
  const lotusStage = String(Math.min(LOTUS_STAGES, 1 + Math.round((coursePct / 100) * (LOTUS_STAGES - 1)))).padStart(2, "0");

  // Bài nên học tiếp: bài mở gần nhất nếu chưa xong, nếu không thì bài đầu tiên chưa xong trong giáo trình
  const nextLesson = useMemo(() => {
    const last = lastLecture && lecturesBankList.find(l => l.id === lastLecture.id);
    if (last && !lessonsDone.includes(last.id)) return last;
    return courseLessons.find(l => !lessonsDone.includes(l.id)) || last || courseLessons[0] || null;
  }, [lastLecture, lecturesBankList, lessonsDone, courseLessons]);
  const nextIndex = nextLesson ? courseLessons.findIndex(l => l.id === nextLesson.id) + 1 : 0;

  const skills = [
    // v2: mỗi kỹ năng là một bí cảnh thuộc một hệ ngũ hành
    { key: "vocabulary", label: "Từ vựng", bc: "Vạn Từ Bí Cảnh", bcZh: "万字秘境", el: "moc", sub: "Thẻ từ theo bài · học mới và ôn", href: "/vocab", extra: { href: "/topic", label: "Vạn Tượng Lâm · từ theo chủ đề" } },
    { key: "grammar", label: "Ngữ pháp", bc: "Thiên Cơ Trận", bcZh: "天机阵", el: "tho", sub: "Sắp xếp câu cho đúng trận pháp", href: "/arrange" },
    { key: "listening", label: "Nghe", bc: "Thiên Âm Cốc", bcZh: "天音谷", el: "kim", sub: "Nghe và chép lại", href: "/dictation", extra: { href: "/shadowing", label: "Shadowing · nghe rồi nói nhại từng câu" } },
    { key: "translation", label: "Đọc · dịch", bc: "Văn Tự Tháp", bcZh: "文字塔", el: "thuy", sub: "Dịch Việt ⇄ Trung, đọc hiểu", href: "/translate" },
    { key: "speaking", label: "Nói", bc: "Khẩu Ngữ Đài", bcZh: "口语台", el: "hoa", sub: "Nhập vai hội thoại theo tình huống", href: "/roleplay", extra: { href: "/hskk", label: "Thiên Ngôn Điện · thi nói HSKK" }, extra2: { href: "/hskk-cao", label: "Luyện HSKK Cao cấp · nghe kể lại, trả lời câu hỏi" } },
  ].map(s => ({ ...s, value: Math.round(Math.min(skillMap[s.key] || 0, 100)) }));
  const weakest = [...skills].sort((a, b) => a.value - b.value)[0];

  const missions = [
    { label: "Ôn 20 từ vựng", done: todayVocabLearned >= 20, sub: `${Math.min(todayVocabLearned, 20)}/20`, href: "/vocab", leaf: 20 },
    { label: nextLesson ? `Học tiếp ${nextLesson.lectureName}` : "Học 1 bài mới", done: false, sub: `+${LEAF_PER_LESSON}`, lesson: nextLesson, leaf: LEAF_PER_LESSON },
    { label: "Nghe chép 1 bài", done: todayListeningLearned >= 1, sub: `${Math.min(todayListeningLearned, 1)}/1`, href: "/dictation", leaf: 15 },
    { label: "Shadowing 5 câu", done: todayShadow >= 5, sub: `${Math.min(todayShadow, 5)}/5`, href: "/shadowing", leaf: 15 },
    { label: "Sắp xếp 10 câu", done: todayGrammarLearned >= 10, sub: `${Math.min(todayGrammarLearned, 10)}/10`, href: "/arrange", leaf: 20 },
  ];
  // Bài đến hạn ôn (để lên Viên mãn)
  const reviewLesson = lecturesBankList.find(l => reviewOf(lessonQi[l.id], lessonsDone.includes(l.id)).due);
  if (reviewLesson) missions.splice(2, 0, { label: `Ôn công pháp: ${reviewLesson.lectureName}`, done: false, sub: "Viên mãn", lesson: reviewLesson, leaf: 0 });
  const missionsDone = missions.filter(m => m.done).length;

  // ---------- Hành động ----------
  const goTab = (key) => { setActiveTab(key); window.scrollTo({ top: 0, behavior: "smooth" }); };

  // Bài HSK6 có Con đường tu luyện (chuỗi ải kiểu trò chơi)
  // Bài có Con đường tự học: tra trong /data/con-duong/all-index.json (tệp bài giảng → mã con đường, tên tiếng Việt, số ải)
  const aiOf = (lec) => {
    const c = cdIndex[lec?.fileUrl || ""]; if (c) return `/con-duong/${c.id}`;
    // danh mục ải có thể là bản cũ trong bộ nhớ đệm → suy ra mã ải từ đường dẫn bài giảng (HSK6, 发展汉语)
    const u = String(lec?.fileUrl || ""), h = u.match(/\/lectures\/hsk6-[12]\/LESSON_(\d+)\.html/), f = u.match(/\/lectures\/fz-z([12])\/LESSON_(\d+)\.html/);
    return h ? `/con-duong/hsk6-${h[1]}` : f ? `/con-duong/fz${f[1]}-${f[2]}` : null;
  };
  const openLecture = async (lec) => {
    if (!lec) return;
    setSelectedLecture(lec);
    const info = { id: lec.id, level: lec.level, name: lec.lectureName };
    setLastLecture(info);
    try { localStorage.setItem("hg_last_lecture", JSON.stringify(info)); } catch (_) {}
    if (userId) { try { await setDoc(doc(db, "users", userId), { lastLecture: info }, { merge: true }); } catch (_) {} }
  };

  // Mở thẳng một bài giảng từ đường dẫn /?lec=<id> (ví dụ từ Thời khoá biểu)
  const lecOpened = useRef(false);
  useEffect(() => {
    if (lecOpened.current || !lecturesBankList.length) return;
    let id = ""; try { id = new URLSearchParams(window.location.search).get("lec") || ""; } catch (_) {}
    if (!id) return;
    const lec = lecturesBankList.find((x) => x.id === id) || STATIC_LECTURES.find((x) => x.id === id);
    lecOpened.current = true;
    if (lec) openLecture(lec);
  }, [lecturesBankList]); // eslint-disable-line

  const pickCourse = async (lvl) => {
    setSelectedLectureLevel(lvl);
    if (userId) { try { await setDoc(doc(db, "users", userId), { lectureLevel: lvl }, { merge: true }); } catch (_) {} }
  };

  const markLessonDone = async () => {
    if (!selectedLecture || lessonsDone.includes(selectedLecture.id)) return;
    const next = [...lessonsDone, selectedLecture.id];
    // Tu vi chỉ khi đã thật sự luyện bài: đúng ít nhất LESSON_DONE_MIN_CORRECT câu trong bài
    const earned = (lessonQiRef.current[selectedLecture.id]?.c || 0) >= LESSON_DONE_MIN_CORRECT;
    const gain = earned ? LEAF_PER_LESSON : 0;
    setLessonsDone(next);
    if (gain) setLeaves(l => l + gain);
    setBloomFx(earned ? "tv" : "no");
    setTimeout(() => setBloomFx(false), 2600);
    if (userId) {
      // increment: không ghi đè tu vi vừa nhận ở trang khác (luận võ, ôn từ…)
      try { await setDoc(doc(db, "users", userId), { lessonsDone: next, ...(gain ? { xp: increment(gain) } : {}) }, { merge: true }); }
      catch (err) { console.error("Lỗi lưu tiến độ:", err); }
    }
    if (gain) touchStreak();
  };

  // ---------- Chuỗi ngày tu luyện + đan dược ----------
  // Gọi mỗi khi thư sinh thật sự tu luyện (nhận linh khí). Lỡ đúng 1 ngày mà có Hồi Xuân Đan → tự dùng để giữ chuỗi.
  const touchStreak = () => {
    const today = dayKey(); const st = tuRef.current;
    const ns = nextStreak(st, today, dayNum); if (!ns) return;
    const p = ns.pills; const streakN = ns.streak; const notes = ns.notes;
    tuRef.current = { ...st, streak: streakN, last: today, pills: p };
    setStreak(streakN); setPills(p);
    if (userId) setDoc(doc(db, "users", userId), { streak: streakN, lastActiveDay: today, pills: p }, { merge: true }).catch(() => {});
    if (notes.length) setTimeout(() => showQi(0, "丹", notes.join(" · ")), 2400);
  };
  const boosted = () => (tuRef.current.boostUntil || 0) > Date.now();
  const eatTrucCo = () => {
    const st = tuRef.current; if ((st.pills.trucCo || 0) < 1) return;
    const p = { ...st.pills, trucCo: st.pills.trucCo - 1 };
    const until = Math.max(Date.now(), st.boostUntil || 0) + 3600000;
    tuRef.current = { ...st, pills: p, boostUntil: until };
    setPills(p); setBoostUntil(until);
    if (userId) setDoc(doc(db, "users", userId), { pills: p, boostUntil: until }, { merge: true }).catch(() => {});
  };

  // ---------- Lớp tu tiên trong bài giảng: linh khí theo từng bước ----------
  const saveLessonQi = (id, rec, gain) => {
    if (!rec.f && isTieuThanh(rec)) { rec = { ...rec, f: dayKey() }; gain += TIEU_THANH_TV; setTimeout(() => showQi(TIEU_THANH_TV, "小成", "Bài đạt Tiểu thành"), 2300); } // mốc để tính ôn tập Viên mãn
    const next = { ...lessonQiRef.current, [id]: rec };
    lessonQiRef.current = next;
    setLessonQi(next);
    try { localStorage.setItem("sh_lesson_qi", JSON.stringify(next)); } catch (_) {}
    if (gain > 0) setLeaves(l => l + gain);
    if (userId) setDoc(doc(db, "users", userId), { lessonQi: { [id]: rec }, ...(gain > 0 ? { xp: increment(gain) } : {}) }, { merge: true }).catch(err => console.warn("Lỗi lưu linh khí:", err?.message));
    if (gain > 0) touchStreak();
  };
  const showQi = (n, zh, vn) => {
    if (n > 0 && boosted()) vn = `${vn} · Trúc Cơ Đan ×2`;
    const k = Date.now();
    setQiToast({ n, zh, vn, k });
    setTimeout(() => setQiToast(t => (t && t.k === k ? null : t)), 2200);
  };
  const onLessonLoad = () => {
    try { detachRef.current && detachRef.current(); } catch (_) {}
    detachRef.current = null;
    const lec = selectedLecture; const frame = lessonFrameRef.current;
    if (!lec || !frame) return;
    const id = lec.id;
    // rec: s = bước đã đọc qua, d = bước đã đạt (có câu đúng), c = câu đúng (khóa bước cũ được quy về 5 bước)
    const cur = () => { const r = lessonQiRef.current[id] || { s: [], t: 0, c: 0 }; return { ...r, s: normKeys(r.s), d: normKeys(r.d) }; };
    // Ôn tập: ở lại bài ≥ 60 giây vào một ngày khác ngày đạt Tiểu thành → ghi một lần ôn
    const reviewTimer = setTimeout(() => {
      const r = cur(); const today = dayKey();
      if (!r.f || r.f === today || (r.r || []).includes(today)) return;
      saveLessonQi(id, { ...r, r: [...(r.r || []), today].slice(-6) }, 0);
      showQi(0, "温", "Đã ghi một lần ôn công pháp");
    }, 60000);
    const off = attachTuTien(frame, {
      seen: cur().s, passed: cur().d,
      onInit: ({ total }) => { const r = cur(); if (r.t !== total) saveLessonQi(id, { ...r, t: total }, 0); },
      onStep: ({ key, zh, vn, qi }) => {
        // v2: qua bước chỉ ghi tiến độ, không cộng tu vi (tu vi chỉ đến từ kết quả)
        const r = cur(); if (r.s.includes(key)) return;
        saveLessonQi(id, { ...r, s: [...r.s, key], ...(key === "khai-quyen" && !r.d.includes(key) ? { d: [...r.d, key] } : {}) }, 0);
        showQi(0, zh, `Đã đọc · ${vn}`);
      },
      onCorrect: ({ step } = {}) => {
        const r = cur(); const x2 = boosted() ? 2 : 1;
        // Bước 2–5 "đạt" khi có câu đúng đầu tiên trong bước → thưởng tu vi của bước (một lần)
        const st = step && step !== "khai-quyen" && !r.d.includes(step) ? stepByKey(step) : null;
        const capped = (r.c || 0) >= CORRECT_CAP;
        if (capped && !st) return;
        const g = (capped ? 0 : CORRECT_QI * x2) + (st ? st.qi * x2 : 0);
        saveLessonQi(id, { ...r, c: capped ? r.c : (r.c || 0) + 1, ...(st ? { d: [...r.d, st.key], s: r.s.includes(st.key) ? r.s : [...r.s, st.key] } : {}) }, g);
        showQi(g, st ? st.zh : "演武", st ? `Đạt bước ${st.vn}` : "Câu đúng");
      },
    });
    detachRef.current = () => { clearTimeout(reviewTimer); off(); };
  };
  useEffect(() => { if (!selectedLecture) { try { detachRef.current && detachRef.current(); } catch (_) {} detachRef.current = null; } }, [selectedLecture]);

  const handleAskFrog = async () => {
    if (!learnQuery.trim()) return;
    setIsAiLoading(true); setAiResponse(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: `Hãy giải thích chi tiết về từ vựng, đoạn văn hoặc ngữ pháp này trong tiếng Trung giúp tôi, format rõ ràng: ${learnQuery}` })
      });
      const data = await res.json();
      setAiResponse(data.reply || data.response || "Kim Thiềm đang bế quan, thử lại sau nhé.");
    } catch (_) {
      setAiResponse("Không kết nối được. Vui lòng thử lại sau.");
    } finally { setIsAiLoading(false); }
  };

  const q = learnQuery.trim().toLowerCase();
  const lessonHits = q ? lecturesBankList.filter(l => (l.lectureName || "").toLowerCase().includes(q)).slice(0, 8) : [];
  const dictHits = q ? localDictionary.filter(i => i.hanzi.includes(learnQuery.trim()) || i.pinyin.toLowerCase().includes(q) || i.meaning.toLowerCase().includes(q)).slice(0, 8) : [];

  const hour = new Date().getHours();
  const greet = hour < 11 ? "Chào buổi sáng" : hour < 14 ? "Chào buổi trưa" : hour < 18 ? "Chào buổi chiều" : "Chào buổi tối";
  const firstName = daoHieu?.vn || user?.firstName || (user?.fullName || "").split(" ").pop() || "bạn";
  const inFullscreen = selectedLecture || activeHskExamView || activeHskkExam;

  // ============================================================
  // KHỐI GIAO DIỆN DÙNG CHUNG
  // ============================================================
  const card = "tt-card";
  const eyebrow = "tt-eyebrow";

  const ContinueCard = () => (
    <section className={`${card} p-5 md:p-6 flex flex-col gap-4 relative overflow-hidden`} aria-label="Tàng Kinh Các · tu luyện tiếp">
      <div className="flex items-start gap-4">
        <div className="flex-1 min-w-0">
          <div className={eyebrow}>Tu luyện tiếp</div>
          {nextLesson ? (
            <>
              <h2 className="mt-1 font-serif-vn text-[22px] md:text-[26px] font-extrabold leading-tight">{nextLesson.lectureName}</h2>
              <p className="mt-1 text-[15px] text-[#4A4238]">{nextLesson.level}{nextIndex > 0 && ` · Bài ${nextIndex}/${courseLessons.length}`}</p>
            </>
          ) : (
            <h2 className="mt-1 font-serif-vn text-[22px] md:text-[26px] font-extrabold leading-tight">Chọn công pháp để bắt đầu</h2>
          )}
        </div>
        <span className="font-brush text-[44px] leading-none text-[#9E2F22]/80 shrink-0" aria-hidden="true">藏经</span>
      </div>
      {courseLessons.length > 0 && (
        <div className="flex items-center gap-3">
          <div className="flex-1"><Bar value={coursePct} h="h-2.5" /></div>
          <span className="text-sm font-bold text-[#7A2218] tabular-nums">{coursePct}%</span>
        </div>
      )}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={() => (nextLesson ? openLecture(nextLesson) : goTab("learn"))}
          className="tt-btn"
        >
          <Icon name="play" className="w-4 h-4" /> {nextLesson ? "Tu luyện tiếp" : "Chọn công pháp"}
        </button>
        <button onClick={() => goTab("learn")} className="tt-btn ghost">
          Chọn công pháp khác
        </button>
      </div>
    </section>
  );

  // Cảnh giới v2: theo tu vi (users.xp − tuVi.base), không theo giáo trình đang chọn
  const realm = tuViState(leaves, tuVi, doKiep);
  const quest = realmQuest(realm.idx, lecturesBankList, lessonQi, isTieuThanh);
  const [dotPha, closeDotPha] = useDotPha(realm);
  // Độ kiếp theo cảnh giới hiện tại (phòng thi có đề HSK 1–5); chỉ mở khi đạt Đỉnh phong
  const kiepN = realm.kiepN;
  const kiepRaw = kiepN ? doKiep[`hsk${kiepN}`] : null;
  const kiep = kiepRaw?.passed && (!tuVi?.at || kiepRaw.at > tuVi.at) ? kiepRaw : null; // lần đậu trước khi vào cảnh giới này không tính
  const kiepReady = realm.peak && quest.done;
  const kiepCool = doKiepCooldown > nowMs;
  const kiepAvail = kiepN >= 1 && kiepN <= 5;
  // Bản đồ tông môn: nhãn trạng thái + khu chưa mở + lời sư phụ
  const lcJudge = linhCan?.scores ? judgeLinhCan(linhCan.scores) : null;
  const tip = suPhuTip({ realm: isSignedIn ? realm : null, quest, linhCan: lcJudge, nextLesson, reviewLesson, tamMaCount: ldStat?.tamMa, dueWords: ldStat?.due });
  const mapTags = {
    ...(nextLesson ? { "tang-kinh": { text: `▶ ${String(nextLesson.lectureName || "").split(/[–—:·]/)[0].trim().slice(0, 18)}`, tone: "red" } } : {}),
    ...(ldStat?.due ? { "luyen-dan": { text: `${ldStat.due} từ đến hạn`, tone: "gold" } } : {}),
    ...(ldStat?.tamMa ? { "tam-ma": { text: `心魔 ${ldStat.tamMa}`, tone: "violet" } } : {}),
    ...(realm.provisional ? { "trac-linh": { text: "định cảnh giới", tone: "red" } } : {}),
    ...(realm.peak && quest.done && kiepAvail ? { "do-kiep": { text: "sẵn sàng độ kiếp", tone: "red" } } : {}),
  };
  const mapLock = isSignedIn && !(realm.peak && quest.done) && realm.idx > 0 ? { "do-kiep": "cần Đỉnh phong" } : {};
  const SuPhuCard = () => (isSignedIn && realm?.provisional) ? null : (
    <section className="tt-card p-4 flex gap-3 items-start" aria-label="Sư phụ chỉ điểm">
      <span className="w-12 h-12 shrink-0 rounded-full bg-[#1C1A17] text-[#E6B656] grid place-items-center font-brush text-[24px] border-2 border-[#D9A23A]" aria-hidden="true">师</span>
      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
        <div className="font-serif-vn text-[13px] font-extrabold text-[#7A2218]">Sư phụ Vân Tẩu · chỉ điểm hôm nay</div>
        <p className="text-[14px] leading-relaxed">“{tip.text}”</p>
        {tip.href ? <Link href={tip.href} className="self-start text-sm font-bold text-[#9E2F22] underline underline-offset-2">Đi ngay →</Link>
          : tip.tab ? <button onClick={() => goTab(tip.tab)} className="self-start text-sm font-bold text-[#9E2F22] underline underline-offset-2">Đi ngay →</button> : null}
      </div>
    </section>
  );
  // Phàm Nhân Đỉnh phong → nhập môn (không cần đề thi)
  const nhapMon = () => {
    const nextTv = { realm: 1, base: leaves, src: "nhap-mon", at: Date.now(), placed: true };
    setTuVi(nextTv);
    if (userId) setDoc(doc(db, "users", userId), { tuVi: nextTv }, { merge: true }).catch(() => {});
    showQi(0, "入门", "Nhập môn · bước vào Luyện Khí");
  };
  const startDoKiep = () => { doKiepPendingRef.current = kiepN; setActiveHskExamView(EXAM_CENTER); };
  const fmtTime = (ms) => new Date(ms).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
  // Ô cảnh giới (v2): thẻ mực tàu viền vàng — bỏ cảnh núi/mặt trời hoạt hình của HSK Garden
  const PondCard = () => (
    <section className="relative rounded-[6px] overflow-hidden text-[#F3EEE2] border border-[#C9A24E] shadow-[0_0_0_3px_#1C1A17] p-5 flex flex-col gap-4" style={{ background: "radial-gradient(circle at 85% 15%, rgba(201,162,78,.22), transparent 45%), linear-gradient(160deg,#24201B,#15130F)" }} aria-label="Cảnh giới">
      <div className="flex gap-4 items-start">
        <VText lines={realm.provisional ? "未定" : realm.zh} className="font-brush text-[52px] text-[#E6B656] shrink-0" aria-hidden="true" />
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <div className="font-serif-vn text-[12px] font-bold tracking-[0.14em] text-[#CFC3A8]">CẢNH GIỚI</div>
          {realm.provisional ? (
            <>
              <h3 className="font-serif-vn text-[22px] font-extrabold leading-tight">Chưa định cảnh giới</h3>
              <p className="text-[13px] text-[#CFC3A8] leading-snug">{currentCourse ? `Bạn đang học công pháp ${currentCourse}. ` : ""}Lên Trắc Linh Đài làm bài định cảnh (khoảng 8 phút) để được xếp đúng cảnh giới theo trình độ thật.</p>
              {(onbHide || !isSignedIn) && <Link href="/linh-can" className="self-start mt-1 tt-btn !h-10 !text-sm">Lên Trắc Linh Đài</Link>}
            </>
          ) : (
            <>
              <h3 className="font-serif-vn text-[24px] font-extrabold leading-tight">{realm.vn} <span className="text-[#E6B656]">· {realm.stage}</span></h3>
              <div className="text-[13px] text-[#CFC3A8]">{realm.hsk} · {realm.region}{currentCourse ? ` · công pháp ${currentCourse}` : ""}</div>
              {realm.peak && !quest.done ? <div className="text-[13px] font-bold text-[#E6B656]">Nhiệm vụ cảnh giới: {quest.label} ({quest.have}/{quest.need})</div>
                : realm.peak && realm.idx === 0 ? <button onClick={nhapMon} className="self-start mt-1 tt-btn !h-10 !text-sm">Nhập môn → Luyện Khí</button>
                : realm.peak && kiepAvail ? <button onClick={() => goTab("exam")} className="self-start mt-1 tt-btn !h-10 !text-sm">Đỉnh phong · độ kiếp</button> : null}
            </>
          )}
        </div>
      </div>
      {realm.provisional ? (
        <div className="flex justify-between text-[13px] text-[#CFC3A8] border-t border-[#C9A24E]/30 pt-3"><span>Tổng tu vi đã tích</span><b className="text-[#E6B656]">{fmt(leaves)}</b></div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-[13px] text-[#CFC3A8]">
            <span>Tu vi <b className="text-[#F3EEE2]">{fmt(realm.tv)}</b> / {fmt(realm.need)}</span>
            <span className="font-bold text-[#E6B656]">{realm.peak ? "Đỉnh phong" : `còn ${fmt(realm.toNext)} lên ${realm.tang + 1 > 9 ? "Đỉnh phong" : `tầng ${realm.tang + 1}`}`}</span>
          </div>
          <div className="relative h-2.5 rounded-[2px] bg-[#3A352C] overflow-hidden"><div className="h-full tt-shine transition-all duration-700" style={{ width: `${Math.max(2, realm.pct)}%`, background: "linear-gradient(90deg,#9E2F22,#D9A23A)" }} />
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => <span key={i} className="absolute top-0 bottom-0 w-px bg-[#15130F]" style={{ left: `${(i / 9) * 100}%` }} aria-hidden="true" />)}</div>
        </div>
      )}
    </section>
  );

  // Thẻ linh căn: chưa đo → mời đo; đã đo → tên linh căn + tâm ma + công pháp đề cử
  const LinhCanCard = () => {
    if (!linhCan?.scores) return null;
    if (false) return (
      <section className="tt-card p-5 flex flex-wrap sm:flex-nowrap items-center gap-4 self-start">
        <span className="font-brush text-[34px] sm:text-[40px] leading-none text-[#9E2F22] shrink-0" aria-hidden="true">灵根</span>
        <span className="flex-1 min-w-[180px]">
          <span className="block font-serif-vn font-extrabold text-[17px]">Lên Trắc Linh Đài</span>
          <span className="block text-sm text-[#4A4238]">Khoảng 8 phút — đo linh căn (hệ mạnh, hệ yếu) và định cảnh giới khởi đầu theo trình độ thật của bạn.</span>
        </span>
        <Link href="/linh-can" className="tt-btn shrink-0">Lên đài</Link>
      </section>
    );
    const j = judgeLinhCan(linhCan.scores); const w = elementOf(j.weak);
    return (
      <section className={`${card} p-5 flex flex-col gap-3`}>
        <div className="flex items-center gap-3">
          <span className="font-brush text-[30px] leading-none" aria-hidden="true">{j.zh}</span>
          <Seal chars={j.grade.zh + "天赋"} filled={false} rotate={-8} className="w-9 h-9 text-[15px]" />
        </div>
        <div className="font-serif-vn font-extrabold text-[16px]">{j.vn} · {j.grade.vn}</div>
        <div className="flex gap-1.5" aria-label="Điểm ngũ hành">
          {ELEMENTS.map(e => (
            <span key={e.key} className={`flex-1 rounded-md py-1.5 text-center text-xs font-bold ${e.key === j.weak ? "bg-[#F3E3D2] text-[#9E2F22]" : "bg-[#ECE3D0] text-[#1C1A17]"}`}>
              <span className="font-brush text-[18px] font-normal block leading-none">{e.zh}</span>{Math.round(linhCan.scores[e.key] || 0)}
            </span>
          ))}
        </div>
        <Link href={w.href} className="flex items-center gap-3 rounded-lg bg-[#1C1A17] text-[#F3EEE2] p-3 hover:bg-[#2A2622]">
          <VText lines="心魔" className="font-brush text-[20px] text-[#E6B656] shrink-0" />
          <span className="flex-1 min-w-0 text-sm"><b className="text-[#E6B656]">Tâm ma: hệ {w.vn} ({w.skill})</b><br />{w.book} — {w.tip}</span>
          <Icon name="chevron" className="w-4 h-4 shrink-0" />
        </Link>
      </section>
    );
  };

  // Màn chào cho khách chưa đăng nhập: slogan + nút đo linh căn
  const Splash = () => (
    <section className="relative overflow-hidden rounded-[6px] border border-[#D8CBAE] bg-[#F5EEDF] px-5 py-7 md:px-10 md:py-10 grid grid-cols-1 gap-6 md:grid-cols-[1fr_auto] items-center">
      <div className="flex flex-col gap-4 order-2 md:order-1">
        <div className="flex items-center gap-3"><Seal className="w-12 h-12 text-[22px] tt-stamp" rotate={6} /><span className="font-brush text-[34px] leading-none">{BRAND.zh}</span></div>
        <h1 className="font-serif-vn text-[26px] md:text-[34px] font-extrabold leading-tight">{BRAND.vn}</h1>
        <p className="text-[15px] text-[#4A4238] max-w-[520px] leading-relaxed">Học tiếng Trung, luyện thi HSK theo con đường tu tiên: đo linh căn, tu luyện từng trọng công pháp, độ kiếp lên cảnh giới mới.</p>
        <div className="flex flex-col sm:flex-row gap-3 tt-fade">
          <Link href="/linh-can" className="h-12 px-6 rounded-md bg-[#9E2F22] hover:bg-[#7A2218] text-white font-serif-vn font-extrabold inline-flex items-center justify-center shadow-[4px_4px_0_#1C1A17]">Đo linh căn · Nhập môn</Link>
          <SignInButton mode="modal"><button className="h-12 px-6 rounded-md border-2 border-[#1C1A17] font-semibold hover:bg-[#EFE7D6]">Đã là thư sinh? Đăng nhập</button></SignInButton>
        </div>
      </div>
      <div className="order-1 md:order-2 flex flex-col items-center gap-2">
        <p className="m-0 tt-ink" aria-label={BRAND.slogan}><VText lines={["一书藏山海，", "心明向远途。"]} className="font-brush text-[40px] md:text-[46px]" gap="gap-5" /></p>
        <p className="text-xs text-[#6B6253] italic text-center max-w-[220px]">Một cuốn sách chứa cả núi sông biển cả — lòng sáng tỏ, bước tới đường xa.</p>
      </div>
    </section>
  );

  const MissionsCard = () => (
    <section className={`${card} p-5 flex flex-col gap-3`}>
      <div className="flex items-baseline justify-between"><h3 className="tt-card-title"><span className="zh" aria-hidden="true">日课</span>Nhật khóa</h3><span className="text-sm text-[#6B6253]">{missionsDone} / {missions.length}</span></div>
      {missions.map((m, i) => {
        const inner = (
          <>
            <span className={`w-6 h-6 rounded-[3px] border-2 grid place-items-center shrink-0 ${m.done ? "bg-[#9E2F22] border-[#9E2F22] text-white" : "border-[#CDBF9F]"}`}>{m.done && <Icon name="check" className="w-4 h-4" strokeWidth={3} />}</span>
            <span className={`flex-1 min-w-0 truncate text-[15px] ${m.done ? "line-through text-[#6B6253]" : ""}`}>{m.label}</span>
            <span className="text-xs font-bold text-[#7A2218] shrink-0">{m.done ? `+${m.leaf}` : m.sub}</span>
          </>
        );
        const cls = `flex items-center gap-3 p-3 rounded-[4px] text-left min-h-[48px] transition-colors ${m.done ? "bg-[#F6EEDD]" : "border border-[#E4DAC4] bg-white hover:border-[#9E2F22]"}`;
        return m.href
          ? <Link key={i} href={m.href} className={cls}>{inner}</Link>
          : <button key={i} onClick={() => (m.lesson ? openLecture(m.lesson) : goTab("learn"))} className={cls}>{inner}</button>;
      })}
    </section>
  );

  const StreakCard = () => {
    const days = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
    const today = (new Date().getDay() + 6) % 7;
    return (
      <section className={`${card} p-5 flex flex-col gap-4`}>
        <div className="flex items-baseline justify-between"><h3 className="tt-card-title"><span className="zh" aria-hidden="true">恒心</span>Tu luyện liên tục</h3><span className="text-sm font-bold text-[#9E2F22]">{streak} ngày</span></div>
        <div className="grid grid-cols-7 gap-1.5">
          {days.map((d, i) => {
            const back = (today - i + 7) % 7;
            const lit = i <= today && back < streak;
            return (
              <div key={d} className="flex flex-col items-center gap-1.5">
                <span className={`w-9 h-9 rounded-[4px] grid place-items-center ${lit ? "bg-[#9E2F22] text-[#F2D58C]" : i === today ? "border-2 border-dashed border-[#C9A24E] text-[#9E2F22]" : "bg-[#ECE3D0] text-[#A89C84]"}`}>
                  <Icon name="flame" className="w-4 h-4" />
                </span>
                <span className={`text-[11px] font-semibold ${i === today ? "text-[#1C1A17]" : "text-[#6B6253]"}`}>{d}</span>
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-[#D8CBAE] bg-[#FBF8F1] p-2">
            <Gourd color="#9E2F22" ch="丹" />
            <div className="flex-1 min-w-0 leading-tight">
              <div className="text-sm font-bold">Trúc Cơ Đan ×{pills.trucCo || 0}</div>
              <div className="text-[11px] text-[#6B6253]">{boostUntil > nowMs ? `×2 tu vi đến ${new Date(boostUntil).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}` : "×2 tu vi trong 1 giờ"}</div>
            </div>
            <button onClick={eatTrucCo} disabled={!pills.trucCo} className="h-9 px-2.5 rounded-md bg-[#9E2F22] disabled:bg-[#CDBF9F] text-white text-xs font-bold shrink-0">Dùng</button>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-[#D8CBAE] bg-[#FBF8F1] p-2">
            <Gourd color="#2F6E5A" ch="春" />
            <div className="flex-1 min-w-0 leading-tight">
              <div className="text-sm font-bold">Hồi Xuân Đan ×{pills.hoiXuan || 0}</div>
              <div className="text-[11px] text-[#6B6253]">Tự giữ chuỗi khi lỡ 1 ngày</div>
            </div>
          </div>
        </div>
        <p className="text-[11px] text-[#6B6253] -mt-2">Cứ 3 ngày liên tục được 1 Trúc Cơ Đan, 7 ngày được 1 Hồi Xuân Đan.</p>
        <p className="text-sm text-[#4A4238] border-l-2 border-[#9E2F22] pl-3">{streak > 0 ? "Hôm nay nhận được tu vi là giữ được chuỗi ngày." : "Chuỗi ngày đã đứt — nhận tu vi hôm nay để khởi lại."}</p>
      </section>
    );
  };

  // Nhập môn 3 bước — hiện cho người mới đến khi làm đủ (hoặc bấm ẩn)
  const [onbHide, setOnbHide] = useState(false);
  useEffect(() => { try { setOnbHide(localStorage.getItem("shtv_onb_hide") === "1"); } catch (_) {} }, []);
  const OnboardCard = () => {
    const steps = [
      { done: !!(realm && !realm.provisional) || !!linhCan?.scores, t: "Lên Trắc Linh Đài", d: "Bài đo khoảng 8 phút để xếp đúng trình độ.", go: () => { window.location.href = "/linh-can"; } },
      { done: !!lastLecture, t: "Chọn giáo trình", d: "Vào Công pháp, chọn HSK đang học trên lớp.", go: () => goTab("learn") },
      { done: lessonsDone.length > 0, t: "Học xong bài đầu tiên", d: "Đọc bài giảng hoặc vượt chuỗi ải tự học.", go: () => nextLesson ? openLecture(nextLesson) : goTab("learn") },
    ];
    const n = steps.filter(x => x.done).length;
    if (!isSignedIn || onbHide || n === steps.length) return null;
    return (
      <section className={`${card} p-4 md:p-5 flex flex-col gap-3 !border-[#9E2F22]`} aria-label="Nhập môn">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="tt-card-title"><span className="zh" aria-hidden="true">入门</span>Nhập môn · 3 bước đầu</h2>
          <button onClick={() => { setOnbHide(true); try { localStorage.setItem("shtv_onb_hide", "1"); } catch (_) {} }} className="text-xs text-[#6B6253] underline">Ẩn</button>
        </div>
        <ol className="grid gap-2 md:grid-cols-3">
          {steps.map((x, i) => (
            <li key={i}>
              <button onClick={x.go} disabled={x.done} className={`w-full h-full text-left flex gap-3 items-start p-3 rounded-[6px] border ${x.done ? "bg-[#F4EEE1] border-[#E3D8C2] opacity-70" : i === n ? "bg-white border-[#9E2F22] shadow-[0_0_0_1px_#9E2F22]" : "bg-white border-[#D8CBAE]"}`}>
                <span className={`w-8 h-8 shrink-0 rounded-full grid place-items-center font-extrabold ${x.done ? "bg-[#2F6E5A] text-white" : "bg-[#9E2F22] text-white"}`}>{x.done ? "✓" : i + 1}</span>
                <span className="min-w-0"><b className="block text-[15px]">{x.t}</b><span className="block text-[13px] text-[#4A4238] leading-snug">{x.d}</span></span>
              </button>
            </li>
          ))}
        </ol>
      </section>
    );
  };
  // Tiến độ của bạn — bài đã học, từ đang nhớ / hay sai, điểm các bài thi gần đây
  const ProgressCard = () => {
    if (!isSignedIn) return null;
    const graded = results.filter(r => r.graded && r.score != null).slice(0, 8).reverse();
    const pct = (r) => Math.max(0, Math.min(100, Math.round(r.max ? (r.score / r.max) * 100 : r.score)));
    const tiles = [
      [lessonsDone.length, "bài đã học", "课"],
      [ldStat?.learned ?? "—", "từ đang nhớ", "词"],
      [ldStat?.due ?? 0, "từ đến hạn ôn", "温"],
      [ldStat?.tamMa ?? 0, "từ hay sai", "魔"],
    ];
    return (
      <section className={`${card} p-5 flex flex-col gap-3 min-w-0`} aria-label="Tiến độ của bạn">
        <h3 className="tt-card-title"><span className="zh" aria-hidden="true">进度</span>Tiến độ của bạn</h3>
        <div className="grid grid-cols-4 gap-2">
          {tiles.map(([v, l, z]) => (
            <div key={l} className="rounded-[6px] bg-[#F4EEE1] border border-[#E3D8C2] p-2 text-center">
              <div className="font-brush text-[16px] text-[#9E2F22] leading-none" aria-hidden="true">{z}</div>
              <div className="font-extrabold text-[20px] tabular-nums leading-tight">{v}</div>
              <div className="text-[11px] text-[#6B6253] leading-tight">{l}</div>
            </div>
          ))}
        </div>
        <div>
          <div className="text-[13px] font-bold text-[#4A4238] mb-1.5">Điểm các bài thi gần đây <span className="font-normal text-[#6B6253]">(% điểm tối đa)</span></div>
          {graded.length === 0 ? <p className="text-[13px] text-[#6B6253]">Chưa có bài nào được chấm. Vào Độ kiếp làm một đề để bắt đầu theo dõi.</p> : (
            <div className="flex items-end gap-1.5 h-[92px]" role="img" aria-label={`Điểm: ${graded.map(pct).join(", ")}`}>
              {graded.map((r, i) => (
                <button key={i} onClick={() => openResult(r)} title={`${r.title} · ${r.score}${r.max ? "/" + r.max : ""}`} className="flex-1 flex flex-col items-center justify-end gap-1 h-full min-w-0">
                  <span className="text-[10px] font-bold tabular-nums">{pct(r)}</span>
                  <span className={`w-full rounded-t-[3px] ${pct(r) >= 60 ? "bg-[#2F6E5A]" : "bg-[#C2410C]"}`} style={{ height: `${Math.max(6, pct(r) * 0.7)}px` }} />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  };
  const ResultsCard = ({ limit = 3 }) => {
    const pending = results.filter(r => !r.graded).length;
    return (
      <section className={`${card} p-5 flex flex-col gap-2 min-w-0`}>
        <div className="flex items-baseline justify-between gap-2"><h3 className="tt-card-title"><span className="zh" aria-hidden="true">批阅</span>Kết quả được chấm</h3>
          <span className="text-xs text-[#6B6253]">{newResults.length > 0 && <b className="text-[#C2410C]">{newResults.length} mới · </b>}{pending > 0 ? `${pending} chờ chấm` : results.length || ""}</span></div>
        {results.length === 0 ? (
          <p className="text-sm text-[#6B6253] py-3">Bạn chưa nộp bài thi nào. Bài nộp sẽ hiện ở đây, giáo viên chấm xong bạn sẽ thấy điểm và nhận xét.</p>
        ) : results.slice(0, limit).map(r => (
          <button key={r.type + r.id} onClick={() => openResult(r)} className="flex items-center gap-3 py-2.5 border-b border-[#ECE3D0] last:border-0 text-left hover:bg-[#FAF5E8] rounded-[4px] px-1 transition-colors">
            <span className={`w-12 h-12 rounded-[4px] grid place-items-center font-extrabold tabular-nums shrink-0 ${r.graded ? "bg-[#1C1A17] text-[#F2D58C]" : "bg-[#ECE3D0] text-[#6B6253] text-lg"}`}>{r.graded ? (r.score ?? "—") : "⏳"}</span>
            <span className="flex-1 min-w-0"><span className="block font-semibold text-sm truncate">{r.title}{seenIds.has(r.type + r.id) || !r.graded ? "" : <b className="ml-1.5 text-[10px] align-middle px-1.5 py-0.5 rounded-full bg-[#C2410C] text-white">MỚI</b>}</span>
              <span className="block text-xs text-[#6B6253] truncate">{r.graded ? "Đã chấm" : "Đang chờ giáo viên chấm"}{r.level ? ` · ${r.level}` : ""}{r.time ? ` · ${new Date(r.time).toLocaleDateString("vi-VN")}` : ""}</span></span>
            <Icon name="chevron" className="w-4 h-4 text-[#6B6253]" />
          </button>
        ))}
        {results.length > limit && <button onClick={() => goTab("exam")} className="text-xs font-semibold text-[#7A2218] pt-1 text-left">Xem tất cả {results.length} bài ở mục Thi →</button>}
      </section>
    );
  };

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="hg-garden min-h-screen bg-[#EFE7D6] text-[#1C1A17]">
      <style>{`.hg-garden{font-family:"Be Vietnam Pro","Noto Sans SC",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.hg-garden .zh{font-family:"Noto Sans SC","Be Vietnam Pro",sans-serif}
.hg-garden button:focus-visible,.hg-garden a:focus-visible,.hg-garden input:focus-visible{outline:3px solid #9E2F22;outline-offset:2px}
.hg-scroll::-webkit-scrollbar{display:none}.hg-scroll{scrollbar-width:none}
@keyframes hgPop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}`}</style>

      {/* ---------- THANH TRÊN + THANH DƯỚI (dùng chung với trang con) ---------- */}
      {!inFullscreen && <GardenNav active={activeTab} onTab={goTab} lite teacher={isTeacher} />}

      {/* ---------- NỘI DUNG ---------- */}
      {!inFullscreen && (
        <main className="max-w-[1200px] mx-auto px-4 md:px-8 pt-5 md:pt-8 pb-28 md:pb-16">

          {/* ===== VƯỜN ===== */}
          {activeTab === "home" && (
            <div className="flex flex-col gap-5 md:gap-6">
              {!isSignedIn && <Splash />}
              <div>
                <p className="tt-eyebrow">{greet}, thư sinh</p>
                <h1 className="font-serif-vn text-2xl md:text-[28px] font-extrabold tracking-tight">{isSignedIn ? firstName : "Thư sinh mới nhập môn"}{isSignedIn && realm && !realm.provisional ? <span className="ml-3 text-[15px] font-bold text-[#9E2F22] align-middle">{realm.zh} {realm.vn} · {realm.stage}</span> : null}</h1>
              </div>
              <OnboardCard />
              {isTeacher && (
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/truong-lao" className="flex items-center gap-3 rounded-[6px] bg-[#1C1A17] border border-[#9E7A2E] p-3 text-[#F3EEE2] hover:border-[#E6B656]">
                    <span className="w-10 h-10 shrink-0 rounded-[4px] bg-[#2A251E] text-[#E6B656] grid place-items-center font-brush text-[20px]" aria-hidden="true">长老</span>
                    <span className="min-w-0"><b className="block font-serif-vn text-[15px]">Trưởng lão</b><span className="block text-[12px] text-[#CFC3A8]">Chưởng Môn Điện</span></span>
                  </Link>
                  <Link href="/teacher" className="flex items-center gap-3 rounded-[6px] bg-white border border-[#D8CBAE] p-3 hover:border-[#9E2F22]">
                    <span className="w-10 h-10 shrink-0 rounded-[4px] bg-[#F3E3D2] text-[#9E2F22] grid place-items-center font-brush text-[22px]" aria-hidden="true">批</span>
                    <span className="min-w-0"><b className="block font-serif-vn text-[15px]">Chấm bài</b><span className="block text-[12px] text-[#6B6253]">Trang giáo viên</span></span>
                  </Link>
                </div>
              )}
              <Link href="/thoi-khoa-bieu" className="flex items-center gap-4 rounded-[6px] bg-white border border-[#D8CBAE] p-3.5 hover:border-[#9E2F22]">
                <span className="w-11 h-11 shrink-0 rounded-[4px] bg-[#F3E3D2] text-[#9E2F22] grid place-items-center font-brush text-[24px]" aria-hidden="true">課</span>
                <span className="flex-1 min-w-0"><b className="block font-serif-vn">Thời khoá biểu</b><span className="block text-sm text-[#6B6253]">Lịch học các lớp · bấm vào buổi học để mở đúng bài giảng</span></span>
                <span className="text-[#6B6253]">›</span>
              </Link>
              <Link href="/huyen-hoc" className="flex items-center gap-4 rounded-[6px] bg-white border border-[#D8CBAE] p-3.5 hover:border-[#9E2F22]">
                <span className="w-11 h-11 shrink-0 rounded-[4px] bg-[#1C1A17] text-[#E6B656] grid place-items-center font-brush text-[24px]" aria-hidden="true">玄</span>
                <span className="flex-1 min-w-0"><b className="block font-serif-vn">Huyền học 玄学</b><span className="block text-sm text-[#6B6253]">Ngũ hành · Can chi · Kinh Dịch · Bát tự · Phong thuỷ · Hoàng lịch — học từ vựng qua văn hoá</span></span>
                <span className="text-[#6B6253]">›</span>
              </Link>
              {newResults.length > 0 && (
                <button onClick={() => openResult(newResults[0])} className="flex items-center gap-4 rounded-[6px] bg-[#1C1A17] text-[#F3EEE2] border border-[#C9A24E] p-4 text-left hover:bg-[#2A2622] transition-colors">
                  <span className="w-12 h-12 shrink-0 rounded-[4px] bg-[#9E2F22] text-[#FBF3E4] grid place-items-center font-brush text-[24px] -rotate-3" aria-hidden="true">批</span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-serif-vn font-extrabold text-[#E6B656]">Trưởng lão đã phê {newResults.length > 1 ? `${newResults.length} bài` : "bài"} của bạn</span>
                    <span className="block text-sm text-[#CFC3A8] truncate">{newResults[0].title}{newResults[0].score != null ? ` · ${newResults[0].score}${newResults[0].max ? "/" + newResults[0].max : ""} điểm` : ""} — bấm để xem nhận xét</span>
                  </span>
                  <Icon name="chevron" className="w-5 h-5 text-[#E6B656]" />
                </button>
              )}
              {/* Ảnh tông môn 16:9 → bản đồ trải hết chiều ngang, các thẻ xếp bên dưới */}
              <div className="flex flex-col gap-5 md:gap-6">
                <div className="flex flex-col gap-3">
                  <TongMonMap tags={mapTags} lock={mapLock} glow={tip.glow} onTab={goTab} />
                </div>
                <div className="grid grid-cols-1 gap-5 md:gap-6 lg:grid-cols-[1fr_1fr_1.15fr] items-stretch">
                  <PondCard />
                  <SuPhuCard />
                  <ContinueCard />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-5 md:gap-6 md:grid-cols-2">
                <LinhCanCard />
                <MissionsCard />
                <StreakCard />
                <ProgressCard />
                <ResultsCard />
              </div>
            </div>
          )}

          {/* ===== HỌC ===== */}
          {activeTab === "learn" && (
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-3 flex-wrap"><h1 className="text-[26px] md:text-[32px] font-extrabold tracking-tight font-serif-vn flex items-baseline gap-3"><span className="font-brush font-normal text-[#9E2F22] text-[34px] md:text-[40px]" aria-hidden="true">法</span>Công pháp</h1><Link href="/thoi-khoa-bieu" className="ml-auto h-10 px-3 rounded-[6px] border border-[#D8CBAE] bg-white text-sm font-bold inline-flex items-center gap-1.5 hover:border-[#9E2F22]">🗓 Thời khoá biểu</Link></div>

              <label className="flex items-center gap-3 h-12 px-4 rounded-[6px] bg-white border border-[#D8CBAE] focus-within:border-[#9E2F22]">
                <Icon name="search" className="w-5 h-5 text-[#6B6253]" />
                <input
                  type="search" value={learnQuery}
                  onChange={(e) => { setLearnQuery(e.target.value); setAiResponse(null); }}
                  placeholder="Tìm bài, từ vựng, ngữ pháp…" aria-label="Tìm bài, từ vựng, ngữ pháp"
                  className="flex-1 min-w-0 bg-transparent outline-none text-[15px] placeholder:text-[#8C7F68]"
                />
              </label>

              {q ? (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <section className={`${card} p-5 flex flex-col gap-2`}>
                    <h2 className="text-[17px] font-bold">Bài học</h2>
                    {lessonHits.length === 0 ? <p className="text-sm text-[#6B6253]">Không có bài nào khớp.</p> : lessonHits.map(l => (
                      <button key={l.id} onClick={() => openLecture(l)} className="flex items-center gap-3 p-3 rounded-xl border border-[#E4DAC4] hover:border-[#9E2F22] text-left">
                        <span className="flex-1 min-w-0"><span className="block font-semibold truncate">{l.lectureName}</span><span className="block text-xs text-[#6B6253]">{l.level}</span></span>
                        <Icon name="chevron" className="w-4 h-4 text-[#6B6253]" />
                      </button>
                    ))}
                  </section>
                  <section className={`${card} p-5 flex flex-col gap-2`}>
                    <h2 className="text-[17px] font-bold">Từ điển</h2>
                    {dictHits.length === 0 ? <p className="text-sm text-[#6B6253]">Không có từ nào khớp.</p> : dictHits.map((w, i) => (
                      <div key={i} className="flex items-baseline gap-3 py-2 border-b border-[#ECE3D0] last:border-0">
                        <span className="zh text-xl font-bold text-[#2A2622]">{w.hanzi}</span>
                        <span className="text-sm text-[#6B6253]">{w.pinyin}</span>
                        <span className="text-sm flex-1 min-w-0 truncate">{w.meaning}</span>
                      </div>
                    ))}
                    <div className="mt-2 rounded-xl bg-[#F3E3D2] border border-[#E2C3AC] p-3 flex flex-col gap-2">
                      <div className="flex items-center gap-3">
                        <Frog mood={isAiLoading ? "think" : "happy"} className="w-10 h-8 shrink-0" />
                        <p className="flex-1 text-sm text-[#3A2A1E]">Muốn Kim Thiềm giải thích kỹ “{learnQuery.trim()}”?</p>
                        <button onClick={handleAskFrog} disabled={isAiLoading} className="h-10 px-4 rounded-xl bg-[#9E2F22] hover:bg-[#7A2218] disabled:opacity-60 text-white text-sm font-bold shrink-0">{isAiLoading ? "Đang nghĩ…" : "Hỏi sư phụ"}</button>
                      </div>
                      {aiResponse && <div className="text-sm leading-relaxed whitespace-pre-wrap bg-white rounded-lg p-3 border border-[#D8CBAE] max-h-[50vh] overflow-y-auto">{aiResponse}</div>}
                    </div>
                  </section>
                </div>
              ) : (
                <>
                  {(() => {
                    const cur = parseLv(currentCourse + "") || { n: 0, std: "3.0" };
                    const stdNow = COURSE_STDS.find(x => x.std === cur.std) || COURSE_STDS[0];
                    const lessonVN = (lec) => cdIndex[lec.fileUrl]?.vn || "";
                    const cdOf = (lec) => { const c = cdIndex[lec.fileUrl]; if (!c) return null; const d = Object.keys(cdProg[c.id] || {}).length; return { ...c, done: Math.min(d, c.nodes || d) }; };
                    const nxt = nextLesson && courseLessons.some(l => l.id === nextLesson.id) ? nextLesson : null;
                    let lastBook = -1, lastPart = -1, numInPart = 0;
                    return (
                      <>
                        <div className="flex flex-col gap-3">
                          <div role="tablist" aria-label="Chuẩn giáo trình" className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-3xl">
                            {COURSE_STDS.map(st => {
                              const on = st.std === stdNow.std;
                              const first = st.levels.map(n => ckey(n, st.std)).find(k => courseKeys.includes(k));
                              return (
                                <button key={st.std} role="tab" aria-selected={on} onClick={() => { if (!on && first) pickCourse(first); }}
                                  className={`rounded-[6px] px-3 py-2.5 text-left border transition-colors ${on ? "bg-[#1C1A17] text-[#F3EEE2] border-[#1C1A17] shadow-[3px_3px_0_#9E2F22]" : "bg-white border-[#D8CBAE] hover:border-[#9E2F22]"}`}>
                                  <span className="block font-serif-vn font-extrabold text-[15px]">{st.name}</span>
                                  <span className={`block text-xs ${on ? "text-[#CFC3A8]" : "text-[#6B6253]"}`}>{st.sub}</span>
                                </button>
                              );
                            })}
                          </div>
                          <div role="tablist" aria-label="Cấp độ" className="flex gap-2 flex-wrap">
                            {stdNow.levels.map(n => {
                              const k = ckey(n, stdNow.std); const has = courseKeys.includes(k); const on = k === currentCourse;
                              const cnt = lecturesBankList.filter(l => parseLv(l.level)?.key === k).length;
                              const mine = n === Math.min(6, Math.max(1, tuVi?.realm || 0));
                              return (
                                <button key={k} role="tab" aria-selected={on} aria-disabled={!has} onClick={() => has && pickCourse(k)}
                                  className={`relative h-14 min-w-[84px] px-3 rounded-[6px] border text-left transition-colors ${on ? "bg-[#9E2F22] border-[#9E2F22] text-white" : has ? "bg-white border-[#CDBF9F] text-[#1C1A17] hover:border-[#9E2F22]" : "bg-[#EFE7D6] border-dashed border-[#CDBF9F] text-[#8C7F68] cursor-default"}`}>
                                  <span className="block font-extrabold text-[15px] leading-tight">{stdNow.std === "fz" ? "高级综合" : `HSK ${n}`}</span>
                                  <span className={`block text-[11px] ${on ? "text-white/80" : "text-[#6B6253]"}`}>{has ? `${cnt} bài` : "Đang cập nhật"}</span>
                                  {mine && <span className={`absolute top-1 right-1.5 font-brush text-[13px] ${on ? "text-[#E6B656]" : "text-[#9E2F22]"}`} title="Cấp bạn đang tu" aria-label="cấp của bạn">我</span>}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {nxt && (
                          <section className="rounded-[8px] bg-[#1C1A17] text-[#F3EEE2] p-4 flex flex-col sm:flex-row sm:items-center gap-3 shadow-[4px_4px_0_#9E2F22]" aria-label="Học tiếp">
                            <span className="font-brush text-[34px] leading-none text-[#E6B656]" aria-hidden="true">续</span>
                            <div className="flex-1 min-w-0">
                              <div className="text-[11px] font-bold tracking-[0.14em] text-[#CFC3A8]">HỌC TIẾP · {currentCourse}</div>
                              <div className="font-bold text-[17px] leading-snug" lang="zh-CN">{nxt.lectureName}</div>
                              {lessonVN(nxt) && <div className="text-sm text-[#E9DFC8]">{lessonVN(nxt)}</div>}
                            </div>
                            <div className="flex gap-2 shrink-0">
                              <button onClick={() => openLecture(nxt)} className="h-11 px-4 rounded-[6px] border border-[#CFC3A8] font-bold">Đọc bài</button>
                              {aiOf(nxt) && <Link href={aiOf(nxt)} className="h-11 px-4 rounded-[6px] bg-[#E6B656] text-[#1C1A17] font-extrabold inline-flex items-center gap-1.5"><span className="font-brush font-normal text-[17px]" aria-hidden="true">关</span>Vào ải</Link>}
                            </div>
                          </section>
                        )}

                        {courseLessons.length > 0 && (
                          <div className="flex items-center gap-3 text-sm text-[#4A4238]">
                            <LotusMark className="w-5 h-5" /><span><b>{courseDone}</b> / {courseLessons.length} bài đã lĩnh ngộ</span>
                            <div className="flex-1 max-w-[240px]"><Bar value={coursePct} /></div>
                          </div>
                        )}

                        {courseLessons.length === 0 ? (
                          <div className={`${card} p-10 text-center flex flex-col items-center gap-3`}>
                            <span className="font-brush text-[44px] text-[#9E2F22]" aria-hidden="true">待</span>
                            <p className="text-[#6B6253]">Giáo trình này đang cập nhật.</p>
                          </div>
                        ) : (
                          <ol className="flex flex-col gap-2">
                            {courseLessons.map((lec, i) => {
                              const done = lessonsDone.includes(lec.id);
                              const current = nxt?.id === lec.id;
                              const pb = parseLv(lec.level)?.book || 0;
                              const bookChanged = pb !== lastBook;
                              const head = bookChanged && (cur.std === "fz" ? ["", "高级综合 I", "高级综合 II"][pb] : BOOK_NAME[pb]); lastBook = pb;
                              const pt = partOf(lec); const hasParts = courseLessons.some(l => partOf(l) === 0) && courseLessons.some(l => partOf(l) === 1);
                              const partHead = hasParts && (pt !== lastPart || bookChanged) ? PART_NAME[pt] : null;
                              if (pt !== lastPart || bookChanged) numInPart = 0; lastPart = pt; numInPart += 1;
                              const inBook = courseLessons.filter(l => (parseLv(l.level)?.book || 0) === pb);
                              const cd = cdOf(lec);
                              const status = (() => { const m = masteryOf(lessonQi[lec.id], done); const rv = reviewOf(lessonQi[lec.id], done); if (rv.crack) return ["裂 Lâu chưa ôn", "text-[#9E2F22]"]; if (rv.due) return [`${m.zh} ${m.vn} · đến hạn ôn`, "text-[#8A5A00]"]; if (done) return [m.n >= 2 ? `Đã lĩnh ngộ · ${m.vn}` : "Đã lĩnh ngộ", "text-[#2F6E5A]"]; if (cd?.done) return [`Đang học · ải ${cd.done}/${cd.nodes}`, "text-[#7A2218]"]; return [current ? "Học tiếp" : "Chưa học", current ? "text-[#7A2218]" : "text-[#8C7F68]"]; })();
                              return (
                                <li key={lec.id} className="flex flex-col gap-2">
                                  {head && <div className="mt-2 flex items-center gap-3 text-xs font-bold tracking-[0.12em] text-[#6B6253] uppercase"><span>{head}</span><span className="normal-case font-semibold tracking-normal">{inBook.filter(l => lessonsDone.includes(l.id)).length}/{inBook.length} đã lĩnh ngộ</span><span className="flex-1 h-px bg-[#D8CBAE]" /></div>}
                                  {partHead && <div className="mt-2 flex items-center gap-2 text-[13px] font-extrabold text-[#7A2218]"><span className="w-1.5 h-4 rounded-full bg-[#9E2F22]" aria-hidden="true" />{partHead}<span className="flex-1 h-px bg-[#D8CBAE]" /></div>}
                                  <div className={`flex items-center gap-3 p-3 rounded-[6px] ${current ? "bg-white border-2 border-[#9E2F22]" : "bg-white border border-[#D8CBAE]"}`}>
                                    <button onClick={() => openLecture(lec)} className="flex-1 min-w-0 flex items-center gap-3 text-left">
                                      <span className={`w-11 h-11 rounded-[6px] grid place-items-center shrink-0 font-extrabold ${done ? "bg-[#FDE3EC]" : current ? "bg-[#F3E3D2] text-[#7A2218]" : "bg-[#ECE3D0] text-[#7A6F5C]"}`}>{done ? <LotusMark className="w-6 h-6" /> : numInPart}</span>
                                      <span className="flex-1 min-w-0">
                                        <span className="block font-bold text-[15px] leading-snug truncate" lang="zh-CN">{lec.lectureName}</span>
                                        {lessonVN(lec) && <span className="block text-[13px] text-[#4A4238] truncate">{lessonVN(lec)}</span>}
                                        <span className={`block text-xs font-semibold ${status[1]}`}>{status[0]}</span>
                                      </span>
                                    </button>
                                    {cd ? (
                                      <Link href={aiOf(lec)} title="Tự học bài này theo chuỗi ải" className="h-10 px-3 rounded-[6px] bg-[#9E2F22] hover:bg-[#7A2218] text-white text-sm font-bold inline-flex items-center gap-1.5 shrink-0">
                                        <span className="font-brush font-normal text-[17px]" aria-hidden="true">关</span><span className="hidden sm:inline">Vào ải</span>
                                      </Link>
                                    ) : (
                                      <button onClick={() => openLecture(lec)} title="Mở bài giảng" className="h-10 px-3 rounded-[6px] border border-[#9E2F22] text-[#9E2F22] hover:bg-[#F3E3D2] text-sm font-bold inline-flex items-center gap-1.5 shrink-0">
                                        <span className="font-brush font-normal text-[17px]" aria-hidden="true">读</span><span className="hidden sm:inline">Đọc bài</span>
                                      </button>
                                    )}
                                  </div>
                                </li>
                              );
                            })}
                          </ol>
                        )}
                      </>
                    );
                  })()}
                </>
              )}
            </div>
          )}

          {/* ===== LUYỆN ===== */}
          {activeTab === "practice" && (
            <div className="flex flex-col gap-6">
              <h1 className="text-[26px] md:text-[32px] font-extrabold font-serif-vn flex items-baseline gap-3"><span className="font-brush font-normal text-[#9E2F22] text-[34px] md:text-[40px]" aria-hidden="true">修</span>Tu luyện</h1>
              {weakest && (
                <div className="tt-card p-4 flex items-center gap-3">
                  <span className="w-11 h-11 shrink-0 rounded-full bg-[#1C1A17] text-[#E6B656] grid place-items-center font-brush text-[22px] border-2 border-[#C9A24E]" aria-hidden="true">师</span>
                  <p className="flex-1 text-[15px] leading-snug"><b className="font-serif-vn text-[#7A2218]">Sư phụ chỉ điểm:</b> hệ <b>{elementOf(weakest.el).vn}</b> ({weakest.label}) của con đang yếu nhất. Vào <b>{weakest.bc}</b> luyện một khắc.</p>
                  <Link href={weakest.href} className="tt-btn hidden sm:inline-flex shrink-0">Vào bí cảnh</Link>
                </div>
              )}
              <section aria-label="Đan phòng và ma vực" className="grid grid-cols-3 gap-2.5 md:gap-4">
                {[
                  { href: "/luyen-dan", img: "/tt/luyendan.webp", zh: "炼丹房", vn: "Luyện Đan Phòng", sub: ldStat?.due ? `${ldStat.due} từ đến hạn ôn` : "Ôn từ vựng ngắt quãng, luyện thành đan", pos: "50% 55%" },
                  { href: "/tam-ma", img: null, zh: "心魔洞", vn: "Tâm Ma Động", sub: ldStat?.tamMa ? `${ldStat.tamMa} tâm ma đang ẩn nấp` : "Trảm những từ hay sai", pos: "" },
                  { href: "/ma-vuong", img: "/tt/mavuong.webp", zh: "魔王", vn: "Ma Vương", sub: `Khiêu chiến Ma Vương ${realm.vn}`, pos: "30% 40%" },
                ].map((x) => (
                  <Link key={x.href} href={x.href} className="group relative h-[112px] md:h-[150px] rounded-[6px] overflow-hidden border border-[#C9A24E] shadow-[0_0_0_2px_#1C1A17] md:shadow-[0_0_0_3px_#1C1A17] text-[#F6EBD2]">
                    {x.img ? <img src={x.img} alt="" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" style={{ objectPosition: x.pos }} />
                      : <span className="absolute inset-0" style={{ background: "radial-gradient(circle at 30% 30%, rgba(122,90,166,.75), transparent 60%), #17141C" }} />}
                    <span className="absolute inset-0" style={{ background: "linear-gradient(0deg, rgba(18,16,14,.9), rgba(18,16,14,.45) 65%, rgba(18,16,14,.15))" }} />
                    <span className="relative h-full p-2.5 md:p-4 flex flex-col justify-end gap-0.5">
                      <span className="font-brush text-[24px] md:text-[34px] leading-none text-[#E6B656]">{x.zh}</span>
                      <b className="font-serif-vn text-[13px] md:text-[18px] leading-tight">{x.vn}</b>
                      <span className="text-[11px] md:text-[13px] text-[#E9DFC8] leading-tight line-clamp-2">{x.sub}</span>
                    </span>
                  </Link>
                ))}
              </section>
              <section aria-label="Ngũ hành bí cảnh" className="flex flex-col gap-3">
                <div className="flex items-baseline gap-2"><span className="font-brush text-[26px] text-[#2F6E5A]">五行秘境</span><h2 className="font-serif-vn text-[18px] font-extrabold">Ngũ hành bí cảnh</h2><span className="text-sm text-[#6B6253]">mỗi bí cảnh nuôi một hệ linh căn</span></div>
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-5">
                  {skills.map((s) => {
                    const hot = s.key === weakest?.key; const e = elementOf(s.el);
                    return (
                      <div key={s.key} className={`tt-card relative p-4 flex flex-col gap-2 ${hot ? "!shadow-[0_0_0_3px_#FBF8F1,0_0_0_5px_#9E2F22]" : ""}`}>
                        <Link href={s.href} className="absolute inset-0 rounded-[6px]" aria-label={`Vào ${s.bc}`} />
                        <div className="flex items-center gap-2">
                          <span className="w-11 h-11 rounded-full grid place-items-center bg-[#1C1A17] text-[#E6B656] font-brush text-[24px] leading-none border border-[#C9A24E]" aria-hidden="true">{e.zh}</span>
                          <span className="flex flex-col leading-tight min-w-0"><b className="font-serif-vn text-[15px] leading-tight">{s.bc}</b><span className="text-xs font-bold text-[#2F6E5A]">{s.label}</span></span>
                        </div>
                        <p className="text-[13px] text-[#4A4238] leading-snug">{s.sub}</p>
                        <div className="flex items-center gap-2 mt-auto">
                          <div className="flex-1"><Bar value={s.value} h="h-1.5" color={hot ? "bg-[#9E2F22]" : "bg-[#2F6E5A]"} /></div>
                          <span className="text-xs font-bold tabular-nums">{s.value}</span>
                        </div>
                        {hot && <span className="absolute -top-2.5 right-3 text-[11px] font-bold text-white bg-[#9E2F22] px-2 py-0.5 rounded-[3px] shadow">nên luyện</span>}
                        {s.extra && <Link href={s.extra.href} className="relative z-10 self-start text-xs font-semibold text-[#7A2218] underline underline-offset-2">{s.extra.label}</Link>}
                        {s.extra2 && <Link href={s.extra2.href} className="relative z-10 self-start text-xs font-semibold text-[#7A2218] underline underline-offset-2">{s.extra2.label}</Link>}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* ===== CHƠI ===== */}
          {activeTab === "play" && (
            <div className="flex flex-col gap-5">
              <h1 className="text-[26px] md:text-[32px] font-extrabold tracking-tight font-serif-vn flex items-baseline gap-3"><span className="font-brush font-normal text-[#9E2F22] text-[34px] md:text-[40px]" aria-hidden="true">江湖</span>Giang hồ</h1>
              <p className="text-[15px] text-[#4A4238] -mt-2">Luận võ với đồng song, leo Thiên Bảng, hoặc mở một trận để cả lớp cùng tranh tài.</p>
              <div className="grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-[1.2fr_1fr] items-start">
                <Link href="/luan-vo" className="group relative overflow-hidden rounded-[6px] bg-[#121318] text-[#EDE8DC] p-6 flex flex-col gap-3 min-h-[220px] hover:shadow-[0_14px_30px_-12px_rgba(0,0,0,.5)] transition-shadow">
                  <svg viewBox="0 0 120 120" className="absolute -right-4 -bottom-4 w-40 h-40 opacity-20" aria-hidden="true"><path d="M20 100 L95 25 M95 25 l-14 2 M95 25 l-2 14 M100 100 L25 25 M25 25 l14 2 M25 25 l2 14" stroke="#E6B656" strokeWidth="6" strokeLinecap="round" fill="none" /></svg>
                  <div className="flex items-baseline gap-3"><span className="font-brush text-[44px] leading-none text-[#E6B656]" aria-hidden="true">论武</span><h2 className="font-serif-vn text-[24px] font-extrabold">Luận võ</h2></div>
                  <p className="text-sm text-[#C9CBD3] leading-relaxed max-w-[440px]">Đấu từ vựng một chọi một với đồng song theo thời gian thực: 10 câu, mỗi câu 10 giây. Thắng <b className="text-[#E6B656]">+50 tu vi</b>, hòa +25, thua +10.</p>
                  <span className="mt-auto self-start h-11 px-5 inline-flex items-center rounded-[4px] bg-[#E6B656] text-[#121318] font-serif-vn font-extrabold">Lên lôi đài</span>
                </Link>
                <ThienBang n={5} me={userId} compact tabs />
              </div>
              <GameGrid />
            </div>
          )}

          {/* ===== THI ===== */}
          {activeTab === "exam" && (
            <div className="flex flex-col gap-5">
              <h1 className="text-[26px] md:text-[32px] font-extrabold tracking-tight font-serif-vn flex items-baseline gap-3"><span className="font-brush font-normal text-[#9E2F22] text-[34px] md:text-[40px]" aria-hidden="true">劫</span>Độ kiếp</h1>
              <section className="relative overflow-hidden rounded-[6px] bg-[#121318] text-[#EDE8DC] p-5 md:p-6 flex flex-col md:flex-row gap-4 md:gap-6 md:items-center">
                <svg viewBox="0 0 120 160" className="absolute right-2 -top-2 w-32 h-44 opacity-25 md:opacity-40 pointer-events-none" aria-hidden="true"><path d="M70 0 L40 70 L62 70 L30 160 L96 52 L72 52 L92 0 Z" fill="#E6B656" /></svg>
                <VText lines="雷劫" className="font-brush text-[46px] md:text-[56px] text-[#EDE8DC] shrink-0 hidden md:inline-flex" />
                <div className="flex-1 min-w-0 flex flex-col gap-1.5 relative">
                  <div className="font-serif-vn text-xs font-bold tracking-[0.14em] text-[#A6A9B4]">THI ĐỘT PHÁ{kiepN ? ` · HSK ${kiepN}` : ""}</div>
                  <h2 className="font-serif-vn text-[22px] md:text-[26px] font-extrabold">{realm.provisional ? "Lôi kiếp · chưa định cảnh giới" : `Lôi kiếp ${realm.vn}${realm.next ? ` → ${realm.next.vn}` : ""}`}</h2>
                  <p className="text-sm text-[#C9CBD3] leading-relaxed max-w-[620px]">Đạt <b>Đỉnh phong</b> mới được độ kiếp. Ba đạo lôi <b>Nghe → Đọc → Viết</b> trong phòng thi HSK 3.0{kiepN ? <> (chọn <b>Cấp độ {kiepN}</b>)</> : ""}. Đúng từ <b>60%</b> số câu tự chấm là độ kiếp thành công: <b>+200 tu vi</b> và lên cảnh giới mới. Thất bại sẽ tẩu hỏa nhập ma, phải tĩnh dưỡng 24 giờ mới độ kiếp lại.</p>
                  <div className="text-sm font-bold" role="status">
                    {realm.provisional ? <span className="text-[#E6B656]">Bạn chưa định cảnh giới. <Link href="/linh-can" className="underline underline-offset-2">Lên Trắc Linh Đài</Link> để được xếp đúng trình độ.</span>
                      : realm.idx === 0 ? <span className="text-[#C9CBD3]">Phàm Nhân không cần độ kiếp: đủ Đỉnh phong là được nhập môn vào Luyện Khí.</span>
                      : realm.idx === 7 ? <span className="text-[#8FD3B5]">Đã Phi Thăng — cảnh giới cao nhất.</span>
                      : !kiepAvail ? <span className="text-[#C9CBD3]">Đề độ kiếp HSK {realm.idx} đang được chuẩn bị.</span>
                      : kiep?.passed ? <span className="text-[#8FD3B5]">✓ Đã độ kiếp ngày {new Date(kiep.at).toLocaleDateString("vi-VN")} · đạt {kiep.pct}%</span>
                      : kiepCool ? <span className="text-[#F08A7A]">Đang tĩnh dưỡng sau tẩu hỏa nhập ma — độ kiếp lại từ {fmtTime(doKiepCooldown)}</span>
                      : !realm.peak ? <span className="text-[#E6B656]">{realm.vn} {realm.stage} — còn {fmt(realm.toPeak)} tu vi nữa mới đến Đỉnh phong.{quest.need ? ` Nhiệm vụ cảnh giới: ${quest.label} (${quest.have}/${quest.need}).` : ""}</span>
                      : !quest.done ? <span className="text-[#E6B656]">Đã Đỉnh phong. Còn nhiệm vụ cảnh giới: {quest.label} — mới {quest.have}/{quest.need}.</span>
                      : <span className="text-[#E6B656]">{realm.vn} Đỉnh phong — sẵn sàng nghênh tiếp lôi kiếp.</span>}
                  </div>
                </div>
                {kiepAvail && !kiep?.passed && (
                  <button onClick={startDoKiep} disabled={kiepCool || !kiepReady}
                    className="relative h-12 px-6 rounded-[4px] bg-[#E6B656] disabled:bg-[#3A3D48] disabled:text-[#8A8D98] text-[#121318] font-serif-vn font-extrabold shrink-0 shadow-[0_0_0_3px_#121318,0_0_0_4px_#E6B656] disabled:shadow-none">Nghênh tiếp lôi kiếp</button>
                )}
              </section>
              {kiepLog.length > 0 && (
                <section className={`${card} p-5 flex flex-col gap-2`} aria-label="Lịch sử độ kiếp">
                  <h2 className="font-serif-vn text-[17px] font-extrabold">Lịch sử độ kiếp</h2>
                  <ol className="flex flex-col">
                    {[...kiepLog].reverse().map((k, i) => (
                      <li key={k.at} className={`flex items-center gap-3 py-2 ${i ? "border-t border-[#ECE3D0]" : ""}`}>
                        <span className={`font-brush text-[20px] ${k.pass ? "text-[#2F6E5A]" : "text-[#9E2F22]"}`} aria-hidden="true">{k.pass ? "渡" : "魔"}</span>
                        <span className="flex-1 text-sm"><b>HSK {k.n}</b> · {new Date(k.at).toLocaleDateString("vi-VN")} · {k.pass ? "thành công" : "tẩu hỏa"}</span>
                        <span className="text-xs text-[#6B6253] hidden sm:inline">{(k.parts || []).map((x) => `${x.k} ${x.t ? Math.round((x.c / x.t) * 100) : 0}%`).join(" · ")}</span>
                        <b className="text-sm tabular-nums">{k.pct}%</b>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr] items-start">
                <div className="flex flex-col gap-5 min-w-0">
              {(() => {
                // ---------- KHẢO THÍ ĐIỆN: mọi đề gộp theo cấp độ, bấm là vào phòng thi thật ----------
                const SRC = { v3: ["新", "Chuẩn 3.0"], real: ["真", "Đề thật 2.0"], book: ["书", "Sách luyện 2.0"], hskk: ["口", "Khẩu ngữ HSKK"], hskkz: ["中", "HSKK Trung cấp"], hskkc: ["高", "HSKK Cao cấp"], gv: ["师", "Giáo viên giao"] };
                const att = {};
                results.filter((r) => r.type === "hsk" && r.examId).forEach((r) => { const o = att[r.examId] || (att[r.examId] = { n: 0, best: null, pending: false }); o.n++; if (r.autoPct != null) o.best = Math.max(o.best ?? 0, r.autoPct); if (!r.graded) o.pending = true; });
                const items = [
                  ...papers3.map((p) => ({ key: `hsk-exam/${p.id}`, lv: +p.level, src: "v3", name: p.name, meta: "Nghe · Đọc · Viết", open: () => setActiveHskExamView({ ...EXAM_CENTER, examName: `HSK ${p.level} 3.0 · ${p.name}`, fileUrl: `/hsk-exam/index.html?level=${p.level}&paper=${encodeURIComponent(p.id)}` }) })),
                  ...papers2.map((p) => ({ key: `hsk2-exam/${p.id}`, lv: +p.level, src: /^(h[456]\d|zt\d)/.test(p.id) ? "real" : "book", name: p.name.replace(/^HSK[四五六]级/, ""), meta: +p.level === 4 ? "100 câu · 105 phút" : +p.level === 6 ? "101 câu · 140 phút" : "100 câu · 125 phút", open: () => setActiveHskExamView({ ...EXAM_CENTER_2, examName: `HSK ${p.level} 2.0 · ${p.name}`, fileUrl: `/hsk2-exam/index.html?level=${p.level}&paper=${encodeURIComponent(p.id)}` }) })),
                  // đề lẻ static-* đã có trong phòng thi 3.0 → chỉ lấy đề giáo viên tải lên
                  ...hsk3ExamsList.filter((e) => !String(e.id).startsWith("static-")).map((e) => ({ key: e.id, lv: +((String(e.level || "").match(/(\d)\s*$/) || [])[1] || 0), src: String(e.id).startsWith("static-") ? "v3" : "gv", name: e.examName, meta: e.level || "", open: () => setActiveHskExamView(e) })),
                ].filter((x) => x.lv >= 1 && x.lv <= 6).map((x) => ({ ...x, f: x.src }));
                // ô HSKK riêng: khẩu ngữ 3.0 (HSKK 3–6) + HSKK trung cấp / cao cấp 2.0
                const KG = { "k3": "HSKK 3 · 3.0", "k4": "HSKK 4 · 3.0", "k5": "HSKK 5 · 3.0", "k6": "HSKK 6 · 3.0", zhong: "Trung cấp 2.0", cao: "Cao cấp 2.0" };
                const kItems = hskkExams.map((e) => {
                  const f = e.tier === "cao" ? "cao" : e.tier === "zhong" ? "zhong" : "k" + e.level;
                  return { key: "hskk:" + e.file, lv: "hskk", f, src: e.tier === "cao" ? "hskkc" : e.tier === "zhong" ? "hskkz" : "hskk", tag: e.tier ? `HSKK ${e.tier === "cao" ? "Cao cấp" : "Trung cấp"} · Đề thật 2.0` : `HSKK ${e.level} · Chuẩn 3.0`, name: e.name || e.label, meta: `${e.questions || "–"} câu · ${e.minutes || "–"} phút${e.parts ? " · " + e.parts : ""}`, isNew: e.isNew, open: () => setActiveHskkExam(e) };
                }).sort((a, b) => Object.keys(KG).indexOf(a.f) - Object.keys(KG).indexOf(b.f));
                const lvs = [1, 2, 3, 4, 5, 6];
                const own = realm.provisional ? 0 : Math.min(6, Math.max(1, realm.idx));
                const isK = examLv === "hskk";
                const lv = isK ? "hskk" : examLv || (items.some((x) => x.lv === own) ? own : (items[0]?.lv || 1));
                const inLv = isK ? kItems : items.filter((x) => x.lv === lv);
                const FL = isK ? KG : Object.fromEntries(Object.entries(SRC).map(([k, v]) => [k, v[1]]));
                const srcs = Object.keys(FL).filter((k) => inLv.some((x) => x.f === k));
                const src = srcs.includes(examSrc) ? examSrc : "all";
                const shown = inLv.filter((x) => src === "all" || x.f === src);
                const done = inLv.filter((x) => att[x.key]);
                const best = done.reduce((m, x) => Math.max(m, att[x.key].best ?? 0), 0);
                const next = inLv.find((x) => !x.src.startsWith("hskk") && !att[x.key]);
                return (
                  <section className="flex flex-col gap-4" aria-label="Khảo Thí Điện">
                    <div className="flex items-end justify-between gap-3 flex-wrap">
                      <div>
                        <div className="tt-eyebrow">Khảo Thí Điện · 考试殿</div>
                        <h2 className="font-serif-vn text-[22px] font-extrabold">Kho đề thi theo cấp độ</h2>
                      </div>
                      <p className="text-sm text-[#4A4238]">{items.length} đề · bấm đề nào là vào phòng thi thật của đề đó</p>
                    </div>
                    <div role="tablist" aria-label="Cấp độ" className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                      {lvs.map((n) => {
                        const c = items.filter((x) => x.lv === n).length; const on = n === lv;
                        return (
                          <button key={n} role="tab" aria-selected={on} disabled={!c} onClick={() => { setExamLv(n); setExamSrc("all"); }}
                            className={`relative rounded-[6px] px-2 py-2.5 text-left border transition-colors disabled:opacity-40 ${on ? "bg-[#1C1A17] text-[#F3EEE2] border-[#1C1A17] shadow-[3px_3px_0_#9E2F22]" : "bg-[#FBF8F1] border-[#D8CBAE] hover:border-[#9E2F22]"}`}>
                            <span className="block font-serif-vn font-extrabold text-[15px]">HSK {n}</span>
                            <span className={`block text-[11px] ${on ? "text-[#CFC3A8]" : "text-[#6B6253]"}`}>{REALMS8[n]?.vn || ""} · {c} đề</span>
                            {n === own && <span className={`absolute top-1.5 right-1.5 font-brush text-[13px] ${on ? "text-[#E6B656]" : "text-[#9E2F22]"}`} title="Cấp bạn đang tu" aria-label="cấp của bạn">我</span>}
                          </button>
                        );
                      })}
                      <button role="tab" aria-selected={isK} disabled={!kItems.length} onClick={() => { setExamLv("hskk"); setExamSrc("all"); }}
                        className={`relative rounded-[6px] px-2 py-2.5 text-left border transition-colors disabled:opacity-40 ${isK ? "bg-[#1E4A3C] text-[#F3EEE2] border-[#1E4A3C] shadow-[3px_3px_0_#C9A24E]" : "bg-[#EEF4EF] border-[#9DBFAE] hover:border-[#1E4A3C]"}`}>
                        <span className="block font-serif-vn font-extrabold text-[15px]">HSKK <span className="font-brush font-normal">口语</span></span>
                        <span className={`block text-[11px] ${isK ? "text-[#CFE0D6]" : "text-[#4A6B5C]"}`}>Khẩu ngữ · {kItems.length} đề</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="Lọc nguồn đề">
                      {[["all", "Tất cả", inLv.length], ...srcs.map((k) => [k, FL[k], inLv.filter((x) => x.f === k).length])].map(([k, l, c]) => (
                        <button key={k} onClick={() => setExamSrc(k)} aria-pressed={src === k}
                          className={`h-9 px-3 rounded-full text-sm font-semibold border ${src === k ? "bg-[#9E2F22] text-white border-[#9E2F22]" : "bg-[#FBF8F1] border-[#D8CBAE] text-[#4A4238] hover:border-[#9E2F22]"}`}>{l} <span className="opacity-70">{c}</span></button>
                      ))}
                      <span className="ml-auto text-sm text-[#4A4238]">{isK ? "Thi nói: ghi âm trong phòng thi, nộp cho giáo viên chấm" : done.length ? <>Đã thi <b>{done.length}</b>/{inLv.length} đề HSK {lv} · cao nhất <b>{best}%</b></> : `Chưa thi đề HSK ${lv} nào`}</span>
                    </div>
                    {next && (
                      <button onClick={next.open} className="tt-card px-4 py-3 flex items-center gap-3 text-left hover:border-[#9E2F22]">
                        <span className="font-brush text-[26px] text-[#9E2F22]" aria-hidden="true">荐</span>
                        <span className="flex-1 min-w-0 text-sm"><b>Đề nên thi tiếp:</b> {SRC[next.src][1]} · {next.name}</span>
                        <span className="tt-btn shrink-0 !h-9 !px-4 text-sm">Vào thi</span>
                      </button>
                    )}
                    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {shown.map((x) => {
                        const a = att[x.key]; const [glyph, label] = SRC[x.src];
                        return (
                          <li key={x.key}>
                            <button onClick={x.open} className="w-full h-full tt-card p-4 flex gap-3 text-left hover:-translate-y-0.5 hover:shadow-[4px_4px_0_rgba(158,47,34,.35)] transition">
                              <span className={`w-12 h-12 shrink-0 rounded-[5px] grid place-items-center font-brush text-[26px] border ${x.src === "real" ? "bg-[#9E2F22] text-[#FBF3E4] border-[#7A2218]" : x.src === "hskk" ? "bg-[#2F6E5A] text-[#F3EEE2] border-[#1E4A3C]" : x.src === "hskkc" || x.src === "hskkz" ? "bg-[#1E4A3C] text-[#E6B656] border-[#C9A24E]" : "bg-[#1C1A17] text-[#E6B656] border-[#C9A24E]"}`} aria-hidden="true">{glyph}</span>
                              <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                                <span className="text-[11px] font-bold tracking-[0.08em] uppercase text-[#7A2218]">{x.tag || label}{x.isNew ? " · mới" : ""}</span>
                                <span className="font-serif-vn font-extrabold text-[16px] leading-snug" lang="zh-CN">{x.name}</span>
                                <span className="text-xs text-[#6B6253]">{x.meta}</span>
                                <span className={`text-xs font-bold mt-1 ${a ? (a.pending ? "text-[#B36B00]" : "text-[#2F6E5A]") : "text-[#8C7F68]"}`}>{a ? `${a.pending ? "Đang chờ chấm viết" : "Đã thi"} · ${a.n} lần${a.best != null ? ` · tự chấm ${a.best}%` : ""}` : "Chưa thi"}</span>
                              </span>
                              <span className="self-center text-sm font-extrabold text-[#9E2F22] shrink-0">{a ? "Thi lại" : "Vào thi"} ›</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    {shown.length === 0 && <p className="tt-card px-4 py-6 text-center text-sm text-[#6B6253]">Cấp này chưa có đề.</p>}
                    <section className="tt-card p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                      <span className="font-brush text-[30px] text-[#2F6E5A]" aria-hidden="true">问道</span>
                      <div className="flex-1"><b className="font-serif-vn">Vấn Đạo · thi đánh giá năng lực</b><p className="text-sm text-[#4A4238]">Bài tổng hợp Nghe · Nói · Đọc · Viết; giáo viên chấm và gợi ý cấp độ phù hợp.</p></div>
                      <Link href="/test" className="tt-btn shrink-0">Bắt đầu</Link>
                    </section>
                  </section>
                );
              })()}
                </div>
                <ResultsCard limit={50} />
              </div>
            </div>
          )}
        </main>
      )}

      {/* ---------- MÀN HÌNH BÀI HỌC ---------- */}
      {selectedLecture && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white">
          {!lessonBarHidden && <div className="h-14 md:h-16 px-3 md:px-6 bg-[#2A2622] text-white flex items-center gap-3 shrink-0">
            <button onClick={() => setSelectedLecture(null)} className="h-10 px-3 rounded-xl hover:bg-white/10 inline-flex items-center gap-1 text-sm font-semibold shrink-0" aria-label="Quay lại">
              <Icon name="back" className="w-5 h-5" /><span className="hidden sm:inline">Quay lại</span>
            </button>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-[15px] truncate">{selectedLecture.lectureName}</h3>
              <p className="text-xs text-[#E2C3AC] truncate">{selectedLecture.level}</p>
            </div>
            {(() => { const r = lessonQi[selectedLecture.id] || {}; const m = masteryOf(r, lessonsDone.includes(selectedLecture.id)); return (
              <span className="hidden sm:inline-flex flex-col items-end leading-tight shrink-0" title="Mức lĩnh ngộ: Nhập môn (đọc ≥ nửa bài) → Tiểu thành (đọc hết + 10 câu đúng) → Đại thành (+ đánh dấu học xong)">
                <span className="text-sm font-bold text-[#E6B656]"><span className="font-brush font-normal text-[17px] mr-1">{m.zh}</span>{m.vn}</span>
                <span className="text-[11px] text-[#E2C3AC]">{normKeys(r.d).length}/{r.t || "–"} bước đạt · {r.c || 0} câu đúng</span>
              </span>
            ); })()}
            
            {lessonsDone.includes(selectedLecture.id) ? (
              <span className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-white/10 text-sm font-semibold shrink-0"><LotusMark className="w-5 h-5" /><span className="hidden sm:inline">Đã lĩnh ngộ</span></span>
            ) : (
              <button onClick={markLessonDone} className="h-10 px-4 rounded-xl bg-[#FFB547] hover:bg-[#FFC56E] text-[#1C1A17] text-sm font-bold inline-flex items-center gap-1.5 shrink-0">
                <Icon name="check" className="w-4 h-4" strokeWidth={3} /><span className="hidden sm:inline">Đã học xong</span><span className="sm:hidden">Xong</span>
              </button>
            )}
            <button onClick={() => toggleLessonBar(true)} title="Ẩn thanh này để bài giảng rộng hơn" aria-label="Ẩn thanh tiêu đề"
              className="h-10 w-10 rounded-xl hover:bg-white/10 inline-flex items-center justify-center shrink-0">
              <Icon name="chevron" className="w-5 h-5 -rotate-90" />
            </button>
          </div>}
          {fcInfo(selectedLecture) && (
            <div className={`shrink-0 bg-[#1C1A17] flex items-center gap-1.5 px-2 md:px-4 py-1.5 overflow-x-auto ${lessonBarHidden ? "pl-24" : ""}`} role="tablist" aria-label="Phần của bài học">
              {[["fc", "🃏", "Flashcard bài cũ"], ["ppt", "📖", "Bài giảng"]].map(([k, ic, l]) => (
                <button key={k} role="tab" aria-selected={lecTab === k} onClick={() => setLecTab(k)}
                  className={`shrink-0 h-9 px-3.5 rounded-full text-sm font-bold inline-flex items-center gap-1.5 ${lecTab === k ? "bg-[#E6B656] text-[#1C1A17]" : "text-[#F3EEE2] hover:bg-white/10"}`}><span aria-hidden="true">{ic}</span>{l}</button>
              ))}
              {aiOf(selectedLecture) && <Link href={aiOf(selectedLecture)} className="shrink-0 h-9 px-3.5 rounded-full text-sm font-bold inline-flex items-center gap-1.5 text-[#F3EEE2] hover:bg-white/10"><span className="font-brush font-normal text-[17px]" aria-hidden="true">关</span>Vào ải tự học</Link>}
            </div>
          )}
          <div className="flex-1 bg-[#EFE7D6] relative overflow-hidden">
            {fcInfo(selectedLecture) && lecTab === "fc" && (
              <div className="absolute inset-0 z-[5] bg-[#FBF7F2]"><FlashcardPrev num={fcInfo(selectedLecture).num} src={fcInfo(selectedLecture).src} onGoLesson={() => setLecTab("ppt")} /></div>
            )}
            {lessonBarHidden && (
              <div className="absolute top-2 left-2 z-10 flex gap-1.5 opacity-60 hover:opacity-100 transition-opacity">
                <button onClick={() => setSelectedLecture(null)} aria-label="Quay lại" title="Quay lại"
                  className="h-9 w-9 rounded-full bg-[#2A2622] text-white shadow-lg inline-flex items-center justify-center">
                  <Icon name="back" className="w-4 h-4" />
                </button>
                <button onClick={() => toggleLessonBar(false)} aria-label="Hiện thanh tiêu đề" title="Hiện thanh tiêu đề"
                  className="h-9 w-9 rounded-full bg-[#2A2622] text-white shadow-lg inline-flex items-center justify-center">
                  <Icon name="chevron" className="w-4 h-4 rotate-90" />
                </button>
              </div>
            )}
            {aiOf(selectedLecture) && !fcInfo(selectedLecture) && (
              <Link href={aiOf(selectedLecture)} title="Học bài này theo chuỗi ải kiểu trò chơi"
                className="absolute bottom-3 md:bottom-4 left-2.5 md:left-4 z-10 h-10 md:h-11 px-3.5 md:px-4 rounded-full bg-[#9E2F22] hover:bg-[#7A2218] text-white text-sm font-extrabold shadow-[0_4px_14px_rgba(0,0,0,.25)] inline-flex items-center gap-2">
                <span className="font-brush font-normal text-[19px]" aria-hidden="true">关</span>Vào ải<span className="hidden md:inline"> · học kiểu trò chơi</span>
              </Link>
            )}
            <iframe
              {...htmlFrameProps(selectedLecture)}
              ref={lessonFrameRef}
              onLoad={onLessonLoad}
              title={selectedLecture.lectureName}
              className="w-full h-full border-0"
              sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"
              allow="microphone; autoplay; fullscreen; clipboard-write"
            />
            {qiToast && (
              <div key={qiToast.k} role="status" className="pointer-events-none absolute top-3 right-3 z-20 flex items-center gap-2 rounded-md bg-[#1C1A17] text-[#F3EEE2] pl-2 pr-3 py-1.5 shadow-lg" style={{ animation: "hgPop .35s ease-out" }}>
                <span className="font-brush text-[20px] text-[#E6B656] leading-none">{qiToast.zh}</span>
                <span className="text-sm">{qiToast.n > 0 && <><b className="text-[#E6B656]">+{qiToast.n} tu vi</b> · </>}{qiToast.vn}</span>
              </div>
            )}
            {bloomFx && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center bg-[#1C1A17]/30">
                <div className="bg-white rounded-3xl px-8 py-6 flex flex-col items-center gap-2 shadow-2xl" style={{ animation: "hgPop .5s ease-out" }}>
                  <div className="font-brush text-[56px] leading-none text-[#9E2F22]" aria-hidden="true">领悟</div>
                  <p className="font-extrabold text-lg font-serif-vn">Lĩnh ngộ thêm một trọng công pháp!</p>
                  <p className="text-sm font-bold text-[#7A2218]">{bloomFx === "tv" ? `+${LEAF_PER_LESSON} tu vi` : `Làm đúng từ ${LESSON_DONE_MIN_CORRECT} câu bài tập trong bài để nhận tu vi`}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---------- KẾT QUẢ ĐỘ KIẾP ---------- */}
      <DotPha ev={dotPha} onClose={closeDotPha} />
      {doKiepResult && !activeHskExamView && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Kết quả độ kiếp">
          <div className={`w-full max-w-md rounded-[6px] p-6 flex flex-col items-center text-center gap-3 ${doKiepResult.pass ? "bg-[#121318] text-[#EDE8DC]" : "bg-[#FBF8F1] text-[#1C1A17]"}`} style={{ animation: "hgPop .4s ease-out" }}>
            <div className={`font-brush text-[52px] leading-none ${doKiepResult.pass ? "text-[#E6B656]" : "text-[#9E2F22]"}`}>{doKiepResult.mismatch ? "未渡" : doKiepResult.pass ? "渡劫成功" : "走火入魔"}</div>
            <h2 className="font-serif-vn text-xl font-extrabold">{doKiepResult.mismatch ? "Lôi kiếp chưa được tính" : doKiepResult.pass ? "Độ kiếp thành công!" : "Tẩu hỏa nhập ma"}</h2>
            <p className="text-sm leading-relaxed">
              {doKiepResult.mismatch ? `Bạn vừa thi đề Cấp độ ${doKiepResult.examLevel || "?"}, còn lôi kiếp này là HSK ${doKiepResult.n}. Hãy chọn đúng Cấp độ ${doKiepResult.n} trong phòng thi.`
                : doKiepResult.pass ? `Đạt ${doKiepResult.pct}% câu tự chấm. +200 tu vi — đột phá lên ${REALMS8[Math.min(7, (doKiepResult.n || 0) + 1)].vn} tầng 1.`
                : `Đạt ${doKiepResult.pct}% (cần 60%). Hãy tĩnh dưỡng 24 giờ, ôn lại công pháp rồi độ kiếp lần nữa. Tu vi không bị mất.`}
            </p>
            {doKiepResult.parts?.length > 0 && (() => {
              const ps = doKiepResult.parts.map((x) => ({ ...x, p: x.t ? Math.round((x.c / x.t) * 100) : 0 })); const weak = [...ps].sort((a, b) => a.p - b.p)[0];
              const go = { kim: ["/dictation", "Thiên Âm Cốc (nghe chép)"], thuy: ["/translate", "Văn Tự Tháp (đọc · dịch)"], tho: ["/arrange", "Thiên Cơ Trận (sắp câu)"] }[weak.el];
              return (
                <div className="w-full flex flex-col gap-2 text-left">
                  {ps.map((x) => (
                    <div key={x.k} className="flex flex-col gap-1">
                      <div className="flex justify-between text-sm"><span>{elementOf(x.el).zh} {x.k}</span><b>{x.c}/{x.t} · {x.p}%</b></div>
                      <div className={`h-2 rounded-[2px] overflow-hidden ${doKiepResult.pass ? "bg-[#3A3D48]" : "bg-[#DCD1BA]"}`}><div className="h-full" style={{ width: `${x.p}%`, background: x === weak ? "#C9472F" : "#2F6E5A" }} /></div>
                    </div>
                  ))}
                  <p className="text-sm">Chẩn đoán: đạo lôi <b>{weak.k}</b> yếu nhất ({weak.p}%).{go ? <> Luyện thêm ở <Link href={go[0]} className="underline font-bold">{go[1]}</Link>.</> : ""}</p>
                </div>
              );
            })()}
            <button onClick={() => setDoKiepResult(null)} className={`h-11 px-6 rounded-[4px] font-bold ${doKiepResult.pass ? "bg-[#E6B656] text-[#121318]" : "bg-[#1C1A17] text-[#F3EEE2]"}`}>Đóng</button>
          </div>
        </div>
      )}

      {/* ---------- PHÒNG THI HSK 3.0 ---------- */}
      {activeHskExamView && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white">
          <div className="h-14 md:h-16 px-3 md:px-6 bg-[#1C1A17] text-white flex items-center gap-3 shrink-0">
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-[15px] truncate">{activeHskExamView.examName}</h3>
              <p className="text-xs text-[#E2C3AC] truncate">Thí sinh: {user?.fullName || "Học viên"} · {activeHskExamView.level}</p>
            </div>
            {activeHskExamView.review ? (
              <button onClick={() => setActiveHskExamView(null)} className="h-10 px-4 rounded-xl bg-[#9E2F22] hover:bg-[#C9962F] text-white text-sm font-bold inline-flex items-center gap-1.5 shrink-0"><Icon name="close" className="w-4 h-4" />Đóng chữa đề</button>
            ) : (<>
            <button
              onClick={async () => {
                if (activeHskExamView.center) {
                  const fw = document.querySelector("iframe[data-hsk3-frame]")?.contentWindow;
                  const st = fw && fw.__HSK;
                  if (hsk3SavedRef.current) { alert("Bài làm đã được gửi cho giáo viên."); setActiveHskExamView(null); return; }
                  if (st && st.started && !st.finished) {
                    if (window.confirm("Nộp bài ngay bây giờ? Các câu chưa làm sẽ tính là bỏ trống.")) fw.__HSK_fn.finish();
                    return;
                  }
                  if (st && st.finished) { alert("Đang gửi bài cho giáo viên, vui lòng chờ vài giây rồi bấm lại."); return; }
                  setActiveHskExamView(null);
                  return;
                }
                if (hsk3SavedRef.current) {
                  alert("Bài làm (kể cả phần Viết) đã được gửi tự động cho giáo viên.");
                  setActiveHskExamView(null);
                  return;
                }
                if (window.confirm("Bạn có chắc chắn muốn nộp bài thi này không?")) {
                  try {
                    const cap = captureExamFrame() || {};
                    try {
                      const fw = document.querySelector("iframe[data-hsk3-frame]")?.contentWindow;
                      const r = fw && fw.__hsk3BridgeCollect && fw.__hsk3BridgeCollect();
                      if (r) {
                        const brief = (det) => (Array.isArray(det) ? det.map((x) => `${x.n}:${x.your || "-"}${x.ok ? "✓" : "✗" + x.ans}`).join(" ") : "");
                        const it = (r.writing?.items || []).slice(0, 20).map(wItem);
                        Object.assign(cap, {
                          autoResult: true, partialSubmit: true, bridge: "manual",
                          listeningScore: r.listening?.score ?? null, listeningCorrect: r.listening?.correct ?? null, listeningTotal: r.listening?.total ?? null,
                          readingScore: r.reading?.score ?? null, readingCorrect: r.reading?.correct ?? null, readingTotal: r.reading?.total ?? null,
                          listeningDetail: brief(r.listening?.detail), readingDetail: brief(r.reading?.detail),
                          writingItems: it, writingAutoCorrect: r.writing?.auto?.correct ?? null, writingAutoTotal: r.writing?.auto?.total ?? null, writingAutoDetail: brief(r.writing?.auto?.detail),
                        });
                      }
                    } catch (_) {}
                    await addDoc(collection(db, "hsk3_submissions"), {
                      userId: userId || "guest",
                      userName: user?.fullName || "Học viên ẩn danh",
                      userEmail: user?.primaryEmailAddress?.emailAddress || "Không có",
                      examId: activeHskExamView.id,
                      examName: activeHskExamView.examName,
                      level: activeHskExamView.level,
                      status: "pending_teacher",
                      manualSubmit: true,
                      ...cap,
                      submittedAt: serverTimestamp()
                    });
                    alert("Nộp bài thành công! Kết quả đã được gửi về cho giáo viên.");
                    setActiveHskExamView(null);
                  } catch (err) {
                    alert("Lỗi khi nộp bài: " + err.message);
                  }
                }
              }}
              className="h-10 px-4 rounded-xl bg-[#9E2F22] hover:bg-[#C9962F] text-white text-sm font-bold inline-flex items-center gap-1.5 shrink-0"
            >
              <Icon name="send" className="w-4 h-4" /><span className="hidden sm:inline">Nộp bài & thoát</span><span className="sm:hidden">Nộp</span>
            </button>
            <button
              onClick={() => { if (window.confirm("Nếu thoát bây giờ, bài làm của bạn sẽ không được lưu. Bạn có muốn thoát không?")) setActiveHskExamView(null); }}
              className="h-10 w-10 rounded-xl bg-white/10 hover:bg-[#C2413B] grid place-items-center shrink-0" aria-label="Thoát phòng thi"
            >
              <Icon name="close" className="w-5 h-5" />
            </button>
            </>)}
          </div>
          <div className="flex-1 bg-[#EFE7D6] relative overflow-hidden">
            <iframe
              {...htmlFrameProps(activeHskExamView)}
              data-hsk3-frame=""
              onLoad={(e) => {
                try {
                  const w = e.currentTarget.contentWindow, d = e.currentTarget.contentDocument;
                  if (!w || !d || w.__hsk3Bridge || activeHskExamView.center) return;
                  const sc = d.createElement("script"); sc.textContent = HSK3_BRIDGE; (d.body || d.documentElement).appendChild(sc);
                  // Học viên: ẩn nút trình chiếu (lộ đáp án), đáp án tham khảo và ô chấm điểm dành cho giáo viên
                  if (!isTeacher) { const s2 = d.createElement("script"); s2.textContent = HSK3_STUDENT_MODE; (d.body || d.documentElement).appendChild(s2); }
                } catch (_) {}
              }}
              title={activeHskExamView.examName}
              className="w-full h-full border-0"
              sandbox="allow-scripts allow-same-origin allow-forms allow-modals"
              allow="microphone; autoplay; fullscreen; clipboard-write"
            />
          </div>
        </div>
      )}

      {/* ---------- PHÒNG THI HSKK ---------- */}
      {activeHskkExam && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white">
          <div className="h-14 md:h-16 px-3 md:px-6 bg-[#1C1A17] text-white flex items-center gap-3 shrink-0">
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-[15px] truncate">{activeHskkExam.title}</h3>
              <p className="text-xs text-[#E2C3AC] truncate">Thí sinh: {user?.fullName || "Học viên"} · {activeHskkExam.label}</p>
            </div>
            <button
              onClick={() => { if (window.confirm("Thoát phòng thi? Nếu bài chưa tự nộp xong, các bản ghi âm sẽ mất.")) setActiveHskkExam(null); }}
              className="h-10 w-10 rounded-xl bg-white/10 hover:bg-[#C2413B] grid place-items-center shrink-0" aria-label="Thoát phòng thi"
            >
              <Icon name="close" className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 bg-[#EFE7D6] relative overflow-hidden">
            <iframe
              src={`${activeHskkExam.file}?embed=1&name=${encodeURIComponent(user?.fullName || "")}&email=${encodeURIComponent(user?.primaryEmailAddress?.emailAddress || "")}`}
              title={activeHskkExam.title}
              className="w-full h-full border-0"
              allow="microphone; autoplay; fullscreen"
            />
          </div>
        </div>
      )}

      {/* ---------- CHI TIẾT KẾT QUẢ ---------- */}
      {selectedResult && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label={selectedResult.title}>
          <div className="absolute inset-0 bg-[#1C1A17]/50" onClick={() => setSelectedResult(null)} />
          <div className="relative w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl">
            <div className="p-6 flex items-center gap-4 border-b border-[#ECE3D0]">
              <Frog mood={(selectedResult.score ?? 0) > 0 ? "cheer" : "think"} className="w-16 h-14 shrink-0" />
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-extrabold">{selectedResult.title}</h2>
                {selectedResult.level && <p className="text-sm text-[#6B6253]">Cấp độ: {selectedResult.level}</p>}
              </div>
              <div className="text-right shrink-0">{selectedResult.graded === false
                ? <><div className="text-3xl">⏳</div><div className="text-xs text-[#8A5A00] font-semibold">Chờ chấm</div></>
                : <><div className="text-4xl font-extrabold text-[#2A2622] tabular-nums">{selectedResult.score ?? 0}{selectedResult.max ? <span className="text-lg text-[#6B6253]">/{selectedResult.max}</span> : null}</div><div className="text-xs text-[#6B6253]">điểm</div></>}</div>
            </div>
            <div className="p-6 flex flex-col gap-5">
              {selectedResult.type === "test" && selectedResult.skills && (
                <div className="grid grid-cols-4 gap-2">
                  {[["Nghe", "listening"], ["Nói", "speaking"], ["Đọc", "reading"], ["Viết", "writing"]].map(([l, k]) => (
                    <div key={k} className="rounded-xl bg-[#EFE7D6] p-3 text-center"><div className="text-xs text-[#6B6253]">{l}</div><div className="text-lg font-extrabold text-[#7A2218]">{selectedResult.skills[k]?.score || 0}</div></div>
                  ))}
                </div>
              )}
              {selectedResult.graded !== false && selectedResult.report?.sections?.length > 0 && (
                <div>
                  <h4 className={eyebrow}>Phiếu điểm 成绩报告</h4>
                  <div className="mt-2 rounded-xl border border-[#E4D9C3] overflow-hidden text-sm">
                    {selectedResult.report.sections.map((x) => (
                      <div key={x.name} className="flex items-center gap-3 px-4 py-2 border-b border-[#ECE3D0]">
                        <span className="flex-1">{x.name}</span>
                        <div className="w-24 h-1.5 rounded bg-[#EFE7D6] overflow-hidden"><div className="h-full bg-[#7A2218]" style={{ width: `${Math.min(100, (x.score / (x.max || 1)) * 100)}%` }} /></div>
                        <b className="tabular-nums w-16 text-right">{x.score}<span className="text-xs text-[#6B6253]">/{x.max}</span></b>
                      </div>
                    ))}
                    <div className="flex items-center gap-3 px-4 py-2.5 bg-[#FAF5E8]">
                      <span className="flex-1 font-bold">Tổng điểm 总分 <span className="text-xs font-normal text-[#6B6253]">· đạt từ {selectedResult.report.pass}</span></span>
                      <b className="tabular-nums text-lg">{selectedResult.report.total}<span className="text-xs text-[#6B6253]">/{selectedResult.report.max}</span></b>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded ${selectedResult.report.passed ? "bg-[#DCEFD9] text-[#2F6B2A]" : "bg-[#F6DCD7] text-[#7A2218]"}`}>{selectedResult.report.passed ? "Đạt 合格" : "Chưa đạt"}</span>
                    </div>
                  </div>
                </div>
              )}
              {selectedResult.parts?.length > 0 && !selectedResult.report && (
                <div>
                  <h4 className={eyebrow}>Máy chấm tự động</h4>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {selectedResult.parts.map(([l, c, t]) => (
                      <div key={l} className="rounded-xl bg-[#EFE7D6] p-3 text-center"><div className="text-xs text-[#6B6253]">{l}</div><div className="text-lg font-extrabold text-[#7A2218] tabular-nums">{c ?? "—"}{t ? <span className="text-sm text-[#6B6253]">/{t}</span> : null}</div></div>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <h4 className={eyebrow}>Giáo viên nhận xét</h4>
                <div className="mt-2 rounded-xl bg-[#EFE7D6] p-4 text-sm leading-relaxed whitespace-pre-wrap">{selectedResult.graded === false ? "Bài đã nộp, giáo viên chưa chấm. Khi chấm xong, điểm và nhận xét sẽ hiện ở đây và trên trang chủ." : (selectedResult.feedback || "Chưa có nhận xét.")}</div>
              </div>
              {selectedResult.recommendation && (
                <div>
                  <h4 className={eyebrow}>Lộ trình gợi ý</h4>
                  <div className="mt-2 rounded-xl bg-[#FFF8EA] border border-[#F6D99A] p-4 text-sm leading-relaxed whitespace-pre-wrap">{selectedResult.recommendation}</div>
                </div>
              )}
              {selectedResult.type === "hsk" && /^(hsk-exam|hsk2-exam)\/./.test(selectedResult.examId || "") && (
                <button onClick={() => openReview(selectedResult)} className="h-12 rounded-[6px] bg-[#1C1A17] hover:bg-[#2A2622] text-[#F2D58C] font-bold inline-flex items-center justify-center gap-2">📝 Xem lại bài làm & chữa đề</button>
              )}
              {gdLink && <Link href={gdLink} className="h-12 rounded-[6px] bg-[#F2D58C] hover:bg-[#E6C470] text-[#1C1A17] font-bold inline-flex items-center justify-center gap-2">🎓 Xem bài chữa đề của cô</Link>}
              <button onClick={() => setSelectedResult(null)} className="h-12 rounded-[6px] bg-[#9E2F22] hover:bg-[#7A2218] text-white font-bold">Đã hiểu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
