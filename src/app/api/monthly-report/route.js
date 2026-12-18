// Báo cáo nhận xét tháng (trang giáo viên): AI viết lại nhận xét từ số liệu + lời nhận xét ngắn của giáo viên.
import { guard } from "@/lib/apiGuard";
import { NextResponse } from "next/server";
import { raceJSON } from "@/lib/geminiRace";

export const maxDuration = 60;

const STYLE = `GIỌNG VĂN: như cô giáo chủ nhiệm người Việt viết thật lòng — xưng "cô", gọi học viên bằng tên (vd "bạn Lan", "Lan"); câu ngắn, cụ thể, tự nhiên.
- Chỉ dựa vào SỐ LIỆU và NHẬN XÉT CỦA GIÁO VIÊN được cung cấp. TUYỆT ĐỐI không bịa thêm sự việc, điểm số, ví dụ hay lời khen không có trong dữ liệu. Mục nào không có dữ liệu thì bỏ qua, không nhắc tới.
- Không sáo rỗng: cấm các cụm "nhìn chung", "tổng thể", "tuyệt vời", "xuất sắc", "hãy tiếp tục phát huy", "chỉn chu", "đáng khen ngợi"; không dùng dấu chấm than; không dùng tiếng Anh.
- Mặt chưa tốt nói thẳng nhưng nhẹ nhàng, kèm 1–2 việc cụ thể nên làm trong tháng tới.
- Không dùng markdown (không **, không #). Được xuống dòng và dùng gạch đầu dòng "- ".`;

function studentPrompt(b) {
  const s = b.student || {};
  const aud = b.audience === "center" ? "báo cáo nội bộ gửi trung tâm/quản lý (giọng khách quan, gọn)" : `tin nhắn gửi phụ huynh qua Zalo (mở đầu "Kính gửi phụ huynh bạn ${s.name}," — lời lẽ lịch sự, ấm áp)`;
  return `Bạn là giáo viên tiếng Trung. Viết NHẬN XÉT HỌC TẬP THÁNG ${b.month} cho một học viên, dạng ${aud}.
Lớp: ${b.cls?.name || ""} (${b.cls?.level || ""}). Số buổi lớp đã học trong tháng: ${b.sessions ?? "?"}. Bài đã học: ${(b.lessons || []).slice(0, 12).join("; ") || "không rõ"}.
DỮ LIỆU HỌC VIÊN:
${JSON.stringify(s, null, 1)}
(r = đánh giá từng kỹ năng; level = lực học chung; abP = buổi nghỉ có phép; abU = buổi nghỉ không phép; hwDone/hwTotal = bài tập về nhà đã nộp / cần nộp; rvN, rvAvg = số lần kiểm tra bài cũ và điểm trung bình (thang 100); note = nhận xét của giáo viên — quan trọng nhất, phải giữ đủ ý.)
Cấu trúc (mỗi phần 1–3 câu, tổng 120–220 chữ):
1. Chuyên cần và bài tập (nêu số liệu cụ thể).
2. Kết quả học tập: lực học, kỹ năng tốt, kỹ năng còn yếu.
3. Nhận xét thêm theo ý giáo viên.
4. Đề xuất cho tháng tới (cụ thể, làm được).
5. Một câu kết ngắn${b.audience === "center" ? "" : ' ký "Cô ' + (b.teacher || "giáo") + '"'}.
${STYLE}
Trả JSON: {"text": "..."}`;
}
function generalPrompt(b) {
  return `Bạn là giáo viên tiếng Trung. Viết phần TÌNH HÌNH CHUNG CỦA LỚP trong báo cáo tháng ${b.month}${b.audience === "center" ? " gửi trung tâm" : " gửi phụ huynh cả lớp (đăng nhóm Zalo lớp, mở đầu \"Kính gửi quý phụ huynh lớp " + (b.cls?.name || "") + ",\")"}.
Lớp: ${b.cls?.name || ""} (${b.cls?.level || ""}).
SỐ LIỆU: ${JSON.stringify(b.summary || {}, null, 1)}
NHẬN XÉT CỦA GIÁO VIÊN (giữ đủ ý): ${b.note || "(không có)"}
Cấu trúc (150–250 chữ): 1) nội dung đã học trong tháng; 2) chuyên cần, bài tập của cả lớp (số liệu); 3) điểm mạnh và điểm cần cải thiện của lớp; 4) kế hoạch / đề nghị cho tháng tới (kể cả việc phụ huynh có thể hỗ trợ ở nhà). KHÔNG nêu tên học viên cụ thể khi chê.
${STYLE}
Trả JSON: {"text": "..."}`;
}

export async function POST(req) {
  const blocked = await guard("monthly-report", 300);
  if (blocked) return blocked;
  try {
    const b = await req.json();
    const key = process.env.GEMINI_API_KEY;
    if (!key) return NextResponse.json({ error: "Thiếu GEMINI_API_KEY" }, { status: 500 });
    const p = b.mode === "general" ? generalPrompt(b) : studentPrompt(b);
    const d = await raceJSON(key, p, { head: 20000, deadline: 55000, temperature: 0.6 });
    const text = String(d.text || "").replace(/\*\*/g, "").trim();
    if (!text) throw new Error("AI không trả về nội dung");
    return NextResponse.json({ text });
  } catch (e) {
    return NextResponse.json({ error: "AI chưa viết được: " + String(e.message || e).slice(0, 200) }, { status: 500 });
  }
}
