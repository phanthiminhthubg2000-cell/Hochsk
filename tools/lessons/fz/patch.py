import re
s=open('engine.js').read()
def R(a,b,cnt=1):
    global s
    assert s.count(a)==cnt, (s.count(a), a[:80]); s=s.replace(a,b)
R('a = "hg6_" + t.id + "_"','a = "fz_" + t.id + "_"')
# danh sách mục
R('''    id: "s-hsk",
    zh: "模拟",
    vn: "Luyện đề HSK6",
    t: "40 phút",''','''    id: "s-read",
    zh: "阅读",
    vn: "Đọc mở rộng",
    t: "45 phút",''')
R('''    zh: t.W.zh || "缩写",
    vn: t.W.vn || "Viết tóm tắt",
    t: t.W.t || "30 phút",''','''    zh: "写作",
    vn: "Viết",
    t: t.W.t || "45 phút",''')
R('''    zh: "热身",
    vn: "Khởi động",
    t: "5 phút",''','''    zh: "热身",
    vn: "Khởi động",
    t: "10 phút",''')
R('''    zh: "练习",
    vn: "Bài tập",
    t: "25 phút",''','''    zh: "练习",
    vn: "Bài tập",
    t: "35 phút",''')
# hero
i0=s.index('function w() {'); i1=s.index('return n += \'<div class="grid2">',i0)
s=s[:i0]+'''function w() {
    var n = '<header class="hero" id="top"><div class="num">' + t.num + '</div><div class="unit">' + i(t.book) + '</div><h1 class="zh">' + t.title + '</h1><div class="vn">Bài ' + t.num + " · " + t.vn + '</div><div class="meta"><span class="chip">📖 ' + t.chars + ' chữ</span><span class="chip">🧩 ' + t.V.length + ' từ mới</span><span class="chip">✍️ Ngữ pháp ' + t.G.length + ' điểm</span><span class="chip">📚 Đọc ' + t.READ.A.length + ' bài</span><span class="chip">📝 Viết ~' + t.W.target + ' chữ</span><span class="chip">🗓 2 buổi</span></div></header>';
    '''+s[i1:]
# thẻ 起承转合 lấy từ dữ liệu
R('var n, e = s < 3 ? "起" : s < 5 ? "转" : "合";','var n, e = a.tag || (s < 3 ? "起" : s < 5 ? "转" : "合");')
# mcq nhóm tuỳ ý
R('''return P[T][n(".mcq[data-g='" + T + "']").indexOf(E)] = q === C ? 1 : 0, void U()''','''return (P[T] = P[T] || {})[n(".mcq[data-g='" + T + "']").indexOf(E)] = q === C ? 1 : 0, void U()''')
R('''    s("#hsk-tot").textContent = "Nghe " + t + "/17 · Đọc " + a + "/19"''','''    s("#hsk-tot") && (s("#hsk-tot").textContent = "Nghe " + t + "/17 · Đọc " + a + "/19")''')
# nhãn sách
R('''n = '<h1 class="zh">HSK 6 · 第' + t.num + "课 " + t.title + "</h1>''','''n = '<h1 class="zh">' + t.bookShort + ' · 第' + t.num + "课 " + t.title + "</h1>''')
R('''R("HSK6 · Bài " + t.num''','''R(t.bookShort + " · Bài " + t.num''')
R('''I = '<div class="lt">HSK 6 · Bài ' + t.num + '</div>''','''I = '<div class="lt">' + t.bookShort + ' · Bài ' + t.num + '</div>''')
R('''    hsk: "Luyện đề",''','''    read: "Đọc mở rộng",''')
# in phiếu: mục 5 dùng W.zh/target/task — giữ, đổi tiêu đề
R('''n += "<h2>5. " + (t.W.zh || "缩写") + "（≈" + t.W.target''','''n += "<h2>5. 课后作文（≈" + t.W.target''')
# thay các khối render
a=s.index('+ function() {\n      var a = t.warm1,'); b=s.index('}() + L() + E() + function() {',a)
s=s[:a]+'+ WM() + L() + E() + PR'+s[b+len('}() + L() + E() + '):]
# bây giờ: "... PRfunction() { var a = '<section ... s-prac" — cắt đến B()
a=s.index('PRfunction() {'); b=s.index('}() + B() + function() {',a)
s=s[:a]+'PR() + B() + RD() + WR() + '+s[b+len('}() + B() + '):]
# bỏ IIFE luyện đề + viết cũ: từ "RD() + WR() + function() {\n      var a = t.HSK" đến "}() + function() {\n      var a = t.SUM"
a=s.index('RD() + WR() + function() {\n      var a = t.HSK'); b=s.index('}() + function() {\n      var a = t.SUM',a)
s=s[:a]+'RD() + WR() + '+s[b+len('}() + '):]
R('''return n += "<h3>" + a.words.length + ' từ trọng tâm</h3>''','''return n += "<h3>" + a.words.length + ' từ trọng tâm</h3>''')
R('''"HSK Garden · ' + i(t.book)''','''"HSK Garden · ' + i(t.book)''') if '"HSK Garden · \' + i(t.book)' in s else None
# chèn phần mở rộng trước khi dựng trang
ext=open('ext.js').read()
R('  document.body.classList.add("nopy"), document.getElementById("app").innerHTML','\n'+ext+'\n  document.body.classList.add("nopy"), document.getElementById("app").innerHTML')
open('fz-engine.js','w').write(s)
print('ok', len(s))
