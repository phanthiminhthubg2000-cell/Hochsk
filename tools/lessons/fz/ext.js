var UH = function(h) { return h.replace(/&lt;(\/?(?:br|b|u|table|tr|th|td)(?: class='tb')?)&gt;/g, "<$1>") };
  // ===== FZ: các phần riêng cho bộ 发展汉语 (chèn vào trong IIFE của engine H6) =====
  var ZN = "一二三四五六七八九十", LT = "ABCDEFGH";
  function RAD(k) { if (k.rad) return k.rad; var q = k.q || "", m = q.match(/以“([^”]{1,2})”为偏旁/) || q.match(/偏旁“([^”]{1,2})”/) || q.match(/“([^”]{1,2})”/); return m ? m[1] : "扌" }
  function FILLB(k, id) {
    // ô chọn từ: bank + câu có {đáp án}
    var o = (k.groups ? '<div class="card zh small">' + k.groups.map(function(g) { return "<div><b>" + g[0] + "：</b>" + g[1] + "</div>" }).join("") + "</div>" : "") + '<div class="bank zh">' + k.bank.map(function(b) { return "<span>" + b + "</span>" }).join("") + "</div>";
    o += k.items.map(function(it, ix) {
      var c = 0, h = i(it[0]).replace(/\{([^}]+)\}/g, function(m, a) {
        c++;
        return '<select data-a="' + a + '" data-fg="' + id + '" aria-label="Chỗ trống"><option value="">（' + (ix + 1) + (c > 1 ? "-" + c : "") + "）</option>" + k.bank.map(function(b) { return "<option>" + b + "</option>" }).join("") + "</select>"
      });
      return '<div class="it"><div class="fill zh">' + (ix + 1) + ". " + h + "</div>" + (it[1] ? '<div class="small muted fzwhy">' + it[1] + "</div>" : "") + "</div>"
    }).join("");
    return o + '<div class="row"><button class="btn pri" data-fill="' + id + '">Chấm điểm</button><button class="btn" data-fillshow="' + id + '">Hiện đáp án</button><span class="score" id="fs-' + id + '"></span></div>'
  }
  function INL(k, id) {
    // câu có {đáp án} → ô nhập ngay trong câu
    return k.items.map(function(it, ix) {
      var h = i(it[0]).replace(/\{([^}]+)\}/g, function(m, a) { return '<input class="txt inl" data-chk="' + a + '" style="width:' + Math.max(3, a.split("/")[0].length * 1.4 + 1) + 'em">' });
      return '<div class="it"><div class="fill zh">' + (ix + 1) + ". " + h + '</div><div class="row" style="margin-top:4px"><button class="btn sm" data-fzchk>Kiểm tra</button><button class="btn sm" data-show>Đáp án</button><span class="res small"></span></div><div class="ans zh">' + it[0].replace(/\{([^}]+)\}/g, "<b>$1</b>") + "</div></div>"
    }).join("")
  }
  function OPEN(items, ph) {
    return items.map(function(it, ix) {
      return '<div class="it"><div class="zh"><b>' + (ix + 1) + ".</b> " + it[0] + '</div><textarea rows="2" placeholder="' + (ph || "Viết câu trả lời…") + '"></textarea><div class="row" style="margin-top:4px"><button class="btn sm" data-show>Gợi ý trả lời</button></div><div class="ans zh">' + it[1] + "</div></div>"
    }).join("")
  }
  function GL(g) {
    return g && g.length ? '<div class="gloss">' + g.map(function(w) { return '<span class="gw"><b class="zh">' + w[0] + "</b> <i>" + w[1] + "</i> " + w[2] + "</span>" }).join("") + "</div>" : ""
  }
  function WRITEBOX(words, model, target, key) {
    return '<div class="wbox fzw"><div class="wchips zh">' + words.map(function(w) { return '<span class="wck" data-w="' + i(w) + '">' + w + "</span>" }).join("") + '</div><textarea class="grid-paper" rows="6" data-fzw="' + key + '" data-target="' + (target || 0) + '" placeholder="Viết bài của bạn…">' + i(e("fzw_" + key, "")) + '</textarea><div class="row" style="margin-top:6px"><span class="cnt fzcnt"></span><span style="flex:1"></span><button class="btn sm" data-show>Xem bài mẫu</button></div><div class="ans"><div class="model zh">' + i(model) + "</div></div></div>"
  }
  function WM() {
    var w = t.WARM, o = '<section class="sec" id="s-warm">' + x(0);
    o += '<h3>1 · 题解 <small>Giải đề</small></h3><div class="card tijie"><div class="zh bigq">' + w.tijie.zh + " " + p(w.tijie.zh) + '</div><div class="small muted" style="margin-top:6px">' + w.tijie.vn + "</div></div>";
    o += '<div class="card"><b>💬 Thảo luận trước khi học:</b><ol class="zh fzol">' + w.talk.map(function(q) { return "<li>" + q + "</li>" }).join("") + '</ol><div class="small muted">' + w.talkVn + "</div></div>";
    o += '<h3>2 · 字词准备 <small>Chuẩn bị chữ & từ</small></h3>';
    w.tasks.forEach(function(k, ix) {
      o += '<div class="ex"><div class="eh"><span class="n">' + (ix + 1) + '</span><span class="q zh">' + k.q + '</span></div><div class="small muted">' + k.vn + "</div>";
      if ("radical" === k.type) o += '<div class="it"><div class="row"><span class="zh" style="font-size:1.5em;letter-spacing:.3em">' + k.given.join(" ") + '</span><input class="txt" style="flex:1;min-width:180px" placeholder="Viết thêm chữ có bộ ' + RAD(k) + '…"><button class="btn sm" data-show>Gợi ý</button></div><div class="ans zh">' + k.ans + "</div></div>";
      else if ("pairs" === k.type) o += '<div class="it"><div class="prow zh">' + k.top.map(function(a) { return "<span>" + a + "</span>" }).join("") + '</div><div class="prow zh">' + k.bottom.map(function(a) { return "<span>" + a + "</span>" }).join("") + '</div><div class="row" style="margin-top:8px">' + k.add.map(function(a) { return '<span class="zh addk">' + a[0] + ' + ' + RAD(k) + ' =</span><input class="txt inl" data-chk="' + a[1] + '" style="width:3em">' }).join("") + '</div><div class="row" style="margin-top:6px"><button class="btn sm" data-fzchk>Kiểm tra chữ</button><button class="btn sm" data-show>Đáp án nối từ</button><span class="res small"></span></div><div class="ans">' + k.ans.map(function(a) { return '<div><b class="zh">' + a[2] + "</b> · " + a[3] + "</div>" }).join("") + "</div></div>";
      else if ("fill" === k.type) o += FILLB(k, "w" + ix);
      o += "</div>"
    });
    return o + f("warm", "Khởi động") + "</section>"
  }
  function PR() {
    var o = '<section class="sec" id="s-prac">' + x(3);
    o += '<p class="lead">综合练习 — bài tập tổng hợp trong sách, làm trực tiếp, có chấm và đáp án.</p>';
    t.EX.forEach(function(k, ix) {
      o += '<div class="ex"><div class="eh"><span class="n">' + (ix + 1) + '</span><span class="q zh">' + k.q + '</span></div><div class="small muted">' + (k.vn || "") + "</div>";
      if ("fill" === k.type) o += FILLB(k, "x" + ix);
      else if ("pinyin" === k.type) o += k.items.map(function(it, j) {
        var plain = it[0].replace(/<[^>]+>|[①②③④⑤]/g, "");
        return '<div class="it"><div class="zh">' + (j + 1) + ". " + it[0] + " " + p(plain) + '</div><div class="row" style="margin-top:4px">' + it[1].map(function(a, m) { return (it[1].length > 1 ? '<span class="small">' + "①②③④"[m] + "</span>" : "") + '<input class="txt inl" data-py="' + a + '" style="width:7em" placeholder="pinyin">' }).join("") + '<button class="btn sm" data-fzpy>Kiểm tra</button><button class="btn sm" data-show>Đáp án</button><span class="res small"></span></div><div class="ans">' + it[1].join(" · ") + "</div></div>"
      }).join("") + (k.tip ? '<div class="card small">💡 ' + k.tip + "</div>" : "");
      else if ("dialog" === k.type) o += k.items.map(function(it, j) {
        return '<div class="it"><div class="zh"><b>' + (j + 1) + ". 甲：</b>" + it[0] + '</div><div class="row" style="margin-top:4px"><b class="zh">乙：</b><textarea rows="1" style="flex:1" placeholder="Dùng: ' + i(it[1]) + '"></textarea><span class="hint zh">（' + it[1] + '）</span></div><div class="row" style="margin-top:4px"><button class="btn sm" data-show>Câu mẫu</button></div><div class="ans zh">' + it[2] + "</div></div>"
      }).join("");
      else if ("read" === k.type) o += k.items.map(function(it, j) { return '<div class="it"><div class="zh" style="font-size:1.15em">' + (j + 1) + ". " + it[0] + " " + p(it[0]) + '</div><div class="small muted">' + it[1] + "</div></div>" }).join("") + (k.tip ? '<div class="card small">💡 ' + k.tip + "</div>" : "");
      else if ("order" === k.type) o += k.sets.map(function(st, j) {
        return '<div class="it"><div class="zh"><b>' + (j + 1) + ".</b>" + st.items.map(function(r) { return "<div><b>" + r[0] + ".</b> " + r[1] + "</div>" }).join("") + '</div><div class="row" style="margin-top:6px"><input class="txt" style="width:180px" data-chk="' + st.ans + '" placeholder="VD: ' + "abcde".slice(0, st.items.length) + '"><button class="btn sm" data-check>Kiểm tra</button><button class="btn sm" data-show>Đáp án</button><span class="res small"></span></div><div class="ans zh"><b>' + st.ans.split("").join(" → ") + "</b><div>" + st.full + "</div></div></div>"
      }).join("");
      else if ("idiom" === k.type) o += '<div class="it"><div class="row zh" style="font-size:1.2em;gap:14px">' + k.parts.map(function(pt) { var j = pt[0].indexOf(pt[1]); return "<span>" + i(pt[0].slice(0, j)) + '<input class="txt inl" data-chk="' + pt[1] + '" style="width:2.4em">' + i(pt[0].slice(j + pt[1].length)) + "</span>" }).join("") + '</div><div class="row" style="margin-top:6px"><button class="btn sm" data-fzchk>Kiểm tra</button><button class="btn sm" data-show>Đáp án</button><span class="res small"></span></div><div class="ans zh">' + k.parts.map(function(pt) { return pt[0] }).join(" · ") + "</div></div>" + k.items.map(function(it, j) { return '<div class="it"><div class="row"><span class="zh" style="flex:1;min-width:220px">' + (j + 1) + ". " + it[0] + '</span><input class="txt" style="width:9em" data-chk="' + it[1] + '" placeholder="成语"><button class="btn sm" data-check>Kiểm tra</button><span class="res small"></span></div><div class="ans zh">' + it[1] + "</div></div>" }).join("");
      else if ("open" === k.type) o += OPEN(k.items, k.ph || "Đồng ý / không đồng ý vì…");
      else if ("inline" === k.type) o += INL(k, "x" + ix);
      else if ("talk" === k.type) o += '<h4 class="zh" style="text-align:center">' + k.title + '</h4><div class="passage zh">' + i(k.text) + "</div>" + GL(k.gloss) + OPEN(k.items, "Thảo luận rồi ghi ý chính…");
      else if ("write" === k.type) o += WRITEBOX(k.words, k.model, 150, "ex" + ix);
      else if ("mcq" === k.type) o += '<h4 class="zh" style="text-align:center">' + k.title + '</h4><div class="passage zh">' + i(k.text) + " " + p(k.text) + "</div>" + GL(k.gloss) + k.qs.map(function(q) { return X(q, "x", !0) }).join("");
      o += "</div>"
    });
    return o + f("prac", "Bài tập") + "</section>"
  }
  function RQ(q, ai, qi) {
    var id = ai + "-" + qi, o = '<div class="rq"><div class="rqh zh"><b>' + q.q + "</b></div>";
    if ("slot" === q.type) o += '<div class="card zh">' + q.opts.map(function(a, k) { return "<div><b>" + LT[k] + ".</b> " + a + "</div>" }).join("") + '</div><div class="row"><button class="btn pri sm" data-rchk="' + id + '">Chấm (chọn trong bài ở trên)</button><span class="res small" id="rr-' + id + '"></span></div>';
    else if ("cloze" === q.type) o += '<div class="small muted">Chọn đáp án ngay trong đoạn ' + (q.para || "[5]") + ' ở trên.</div><div class="row"><button class="btn pri sm" data-rchk="' + id + '">Chấm</button><span class="res small" id="rr-' + id + '"></span></div><div class="small muted fzwhy">' + (q.why || "") + "</div>";
    else if ("sumcloze" === q.type) o += '<div class="passage zh rpass"><p>' + i(q.text).replace(/\((\d)\)/g, function(m, d) { var c = q.items[d - 1]; return '<select class="rsel" data-grp="' + id + '" data-a="' + c[4] + '" aria-label="Chỗ trống ' + d + '"><option value="">（' + d + "）</option>" + c.slice(0, 4).map(function(x, k2) { return '<option value="' + k2 + '">' + LT[k2] + ". " + x + "</option>" }).join("") + "</select>" }) + '</p></div><div class="row"><button class="btn pri sm" data-rchk="' + id + '">Chấm</button><span class="res small" id="rr-' + id + '"></span></div>';
    else if ("heading" === q.type) o += '<div class="card zh">' + q.opts.map(function(a, k) { return "<div><b>" + LT[k] + ".</b> " + a + "</div>" }).join("") + '</div><div class="row" style="gap:10px">' + q.ans.map(function(a, k) { return '<label class="zh">' + (q.labels ? q.labels[k] : "第[" + (k + 1) + "]段") + ' <select class="rsel" data-grp="' + id + '" data-a="' + a + '"><option value="">—</option>' + q.opts.map(function(x, k2) { return '<option value="' + k2 + '">' + LT[k2] + "</option>" }).join("") + "</select></label>" }).join("") + '</div><div class="row"><button class="btn pri sm" data-rchk="' + id + '">Chấm</button><span class="res small" id="rr-' + id + '"></span></div>';
    else if ("mcq" === q.type) o += q.items.map(function(m) { return X(m, "r") }).join("");
    else if ("multi" === q.type) o += '<div class="it" data-mans="' + q.ans.join(",") + '"><div class="mopts">' + q.opts.map(function(a, k) { return '<button class="opt" data-mopt="' + k + '"><b>' + LT[k] + '</b><span class="zh">' + a + "</span></button>" }).join("") + '</div><div class="row"><button class="btn pri sm" data-mchk>Chấm</button><span class="res small"></span></div><div class="ans small">' + (q.why || "") + "</div></div>";
    else if ("tf" === q.type) o += (q.three ? '<div class="small muted">√ đúng · × sai · ○ bài không nhắc tới</div>' : "") + q.items.map(function(r, k) { return '<div class="tfr" data-tfa="' + r[1] + '"><span class="zh">' + (k + 1) + ". " + r[0] + '</span><span class="tfb"><button data-tf="1">√</button><button data-tf="0">×</button>' + (q.three ? '<button data-tf="2">○</button>' : "") + '</span><div class="why small">' + r[2] + "</div></div>" }).join("");
    else if ("seq" === q.type) o += '<div class="it"><div class="zh">' + q.items.map(function(r, k) { return "<div><b>" + (k + 1) + ".</b> " + r + "</div>" }).join("") + '</div><div class="row" style="margin-top:6px"><input class="txt" style="width:200px" data-chk="' + q.ans + '" placeholder="VD: 1234567"><button class="btn sm" data-check>Kiểm tra</button><button class="btn sm" data-show>Đáp án</button><span class="res small"></span></div><div class="ans"><b>' + q.ans.split("").join(" → ") + "</b></div></div>";
    else if ("fill" === q.type) o += INL(q, id);
    else if ("open" === q.type) o += '<div class="it"><textarea rows="3" placeholder="Viết câu trả lời…"></textarea><div class="row" style="margin-top:4px"><button class="btn sm" data-show>Gợi ý trả lời</button></div><div class="ans zh">' + q.ans + "</div></div>";
    else if ("match" === q.type) {
      o += '<div class="small muted">Với mỗi loại mì, bấm chọn đặc điểm và nhóm người phù hợp (có thể chọn nhiều), rồi bấm Chấm.</div><div style="overflow-x:auto"><table class="bj mt" data-mtid="' + id + '"><tr><th>面条</th><th>特点</th><th>适合人群</th></tr>' + q.noodles.map(function(nd) {
        var a = q.ans[nd];
        return '<tr data-nd="' + i(nd) + '" data-fa="' + a[0].join(",") + '" data-pa="' + a[1].join(",") + '"><td><b class="zh">' + nd + '</b></td><td class="zh">' + q.feats.map(function(fe, k) { return '<button class="mtc" data-mtk="f" data-v="' + k + '">' + fe + "</button>" }).join("") + '</td><td class="zh">' + q.people.map(function(pe, k) { return '<button class="mtc" data-mtk="p" data-v="' + k + '">' + pe + "</button>" }).join("") + "</td></tr>"
      }).join("") + '</table></div><div class="row"><button class="btn pri sm" data-mtchk="' + id + '">Chấm</button><span class="res small"></span></div>'
    }
    return o + "</div>"
  }
  function RD() {
    var R = t.READ, o = '<section class="sec" id="s-read">' + x(5);
    o += '<p class="lead">' + R.intro + '</p><div class="small muted" style="margin-bottom:8px">Nguồn: <span class="zh">《发展汉语（第二版）' + R.book + "》</span></div>";
    o += '<nav class="rnav">' + R.A.map(function(a, ai) { return '<a href="#ra-' + ai + '"><span class="rk">' + a.kind + '</span> <span class="zh">' + a.title + "</span></a>" }).join("") + "</nav>";
    R.A.forEach(function(a, ai) {
      var qs = a.qs || [], slot = null, cloze = null;
      qs.forEach(function(q, qi) { "slot" === q.type && (slot = [q, qi]), "cloze" === q.type && (cloze = [q, qi]) });
      o += '<div class="rart" id="ra-' + ai + '"><div class="rh"><span class="rk">' + a.kind + '</span><h3 class="zh">' + (a.practical ? "实用阅读 · " : "文章" + ZN[ai] + " · ") + a.title + '</h3><span class="small muted">' + (a.chars ? "约" + a.chars + "字" : "") + (a.min ? " · 参考时间 " + a.min + " 分钟" : "") + "</span></div>";
      o += '<div class="rbar"><button class="btn sm pri" data-rtimer="' + ai + '" data-min="' + (a.min || 0) + '">⏱ Bắt đầu</button><span class="rtime" id="rt-' + ai + '">0:00</span><button class="btn sm" data-rvn="' + ai + '">🇻🇳 Ý chính</button><button class="btn sm" data-say="' + i(a.paras.join("\n").replace(/\(\d\)/g, "").replace(/<[^>]+>/g, " ")) + '" data-rate=".9">🔊 Nghe</button><button class="btn sm" data-act="stop">⏹</button></div><div class="rvn small" id="rv-' + ai + '">💡 ' + a.vn + "</div>";
      o += '<div class="passage zh rpass">' + a.paras.map(function(pp, k) {
        var h = UH(i(pp)).replace(/\((\d)\)/g, function(m, d) {
          if (slot) return '<select class="rsel" data-grp="' + ai + "-" + slot[1] + '" data-a="' + slot[0].ans[d] + '" aria-label="Chỗ trống ' + d + '"><option value="">（' + d + "）</option>" + slot[0].opts.map(function(x, k2) { return '<option value="' + k2 + '">' + LT[k2] + "</option>" }).join("") + "</select>";
          if (cloze) { var c = cloze[0].items[d - 1]; return '<select class="rsel" data-grp="' + ai + "-" + cloze[1] + '" data-a="' + c[4] + '" aria-label="Chỗ trống ' + d + '"><option value="">（' + d + "）</option>" + c.slice(0, 4).map(function(x, k2) { return '<option value="' + k2 + '">' + LT[k2] + ". " + x + "</option>" }).join("") + "</select>" }
          return "（" + d + "）"
        });
        var MAN = a.paras.some(function(x) { return /^\[\d+\]/.test(x) });
        return "<p>" + (MAN ? h.replace(/^\[(\d+)\]\s*/, '<span class="pnum">[$1]</span> ') : (a.practical ? "" : '<span class="pnum">[' + (k + 1) + "]</span> ") + h) + "</p>"
      }).join("") + '<div class="src zh">（' + a.src + "）</div></div>" + GL(a.gloss);
      o += qs.map(function(q, qi) { return RQ(q, ai, qi) }).join("") + "</div>"
    });
    return o + f("read", "Đọc mở rộng") + "</section>"
  }
  function GRID(lines) {
    return '<div class="gridp zh">' + lines.map(function(ln) { var a = Array.from(ln); while (a.length < 17) a.push(""); return '<div class="gr">' + a.map(function(ch) { return "<span>" + i(ch) + "</span>" }).join("") + "</div>" }).join("") + "</div>"
  }
  function WB(b, n, key) {
    var o = '<div class="ex"><div class="eh"><span class="n">' + n + '</span><span class="q zh">' + b.q + '</span></div>' + (b.vn ? '<div class="small muted">' + b.vn + "</div>" : "");
    if (b.title) o += '<h4 class="zh" style="text-align:center;margin:10px 0 2px">' + b.title + (b.sub ? '<div class="small" style="font-weight:600">' + b.sub + "</div>" : "") + "</h4>";
    if (b.paras) o += '<div class="passage zh rpass">' + b.paras.map(function(pp, k) { return "<p>" + (b.num ? '<span class="pnum">[' + (k + 1) + "]</span> " : "") + UH(i(pp)) + "</p>" }).join("") + "</div>" + GL(b.gloss);
    if (b.type === "paraSum") o += b.ans.map(function(a, k) { return '<div class="it"><div class="row"><b>[' + (k + 1) + ']</b><input class="txt" style="flex:1" placeholder="Một câu tóm ý đoạn ' + (k + 1) + '…"><button class="btn sm" data-show>Gợi ý</button></div><div class="ans zh">' + a + "</div></div>" }).join("");
    else if (b.type === "write") o += WRITEBOX(b.words || [], b.model, b.target || 100, key);
    else if (b.type === "open") o += '<div class="it"><textarea rows="3" placeholder="' + (b.ph || "Viết câu trả lời…") + '"></textarea><div class="row" style="margin-top:4px"><button class="btn sm" data-show>' + (b.btn || "Gợi ý") + '</button></div><div class="ans">' + b.ans + "</div></div>";
    else if (b.type === "grid") o += GRID(b.bad) + '<div class="it"><textarea rows="2" placeholder="Ghi các lỗi bạn tìm được…"></textarea><div class="row" style="margin-top:4px"><button class="btn sm" data-show>Đáp án</button></div><div class="ans">' + b.ans + "</div></div>";
    else if (b.type === "order") o += '<div class="it"><div class="zh">' + b.items.map(function(r) { return "<div><b>" + r[0] + ".</b> " + r[1] + "</div>" }).join("") + '</div><div class="row" style="margin-top:6px"><input class="txt" style="width:200px" data-chk="' + b.key + '" placeholder="VD: abcdefg"><button class="btn sm" data-check>Kiểm tra</button><button class="btn sm" data-show>Đáp án</button><span class="res small"></span></div><div class="ans"><b>' + b.key.split("").join(" → ") + '</b><div class="zh">' + b.full + "</div>" + (b.note ? '<div class="small">' + b.note + "</div>" : "") + "</div></div>";
    return o + "</div>"
  }
  function WR() {
    var a = t.W, m = a.modelText, o = '<section class="sec" id="s-write">' + x(6), dr = e("draft", ""), wc = e("wchk", {});
    o += '<p class="lead">Lấy từ <span class="zh">《发展汉语（第二版）' + a.book + "》</span> — học văn mẫu, kỹ năng viết, rồi viết bài.</p>";
    o += '<h3>1 · 本课导入 <small>Khởi động viết</small></h3><div class="card"><ol class="zh fzol">' + a.intro.q.map(function(q) { return "<li>" + q + "</li>" }).join("") + '</ol><div class="small muted">' + a.intro.vn + "</div></div>";
    o += '<h3>2 · 范文讨论与学习 <small>Học văn mẫu</small></h3><p class="zh"><b>' + m.q + '</b></p><div class="modelart"><h4 class="zh">' + m.title + " " + p(m.paras.map(function(x) { return x[0] }).join("\n")) + '</h4><div class="zh small" style="text-align:center;margin-bottom:8px">' + m.author + "</div>" + m.paras.map(function(pp, k) { return '<div class="mp"><p class="zh">' + pp[0] + '</p><div class="mpn small">Đoạn ' + (k + 1) + " · " + pp[1] + "</div></div>" }).join("") + '<div class="src zh">（' + m.src + "）</div></div>" + GL(m.gloss);
    o += '<div class="ex"><div class="eh"><span class="n">2</span><span class="q zh">从范文中查找下列问题的答案，每题写出两到三个重点词语或句子，理解这篇文章的写作思路。</span></div><div class="small muted">' + a.thinkVn + "</div>" + OPEN(a.think, "Ghi 2–3 từ khóa…") + "</div>";
    o += '<div class="ex"><div class="eh"><span class="n">3</span><span class="q zh">' + a.sum.q + '</span></div>' + (a.sum.frame ? '<div class="card zh small" style="color:var(--accent)">' + a.sum.frame + "</div>" : "") + WRITEBOX(a.sum.words || [], a.sum.model, a.sum.target, "sum") + "</div>";
    o += '<div class="ex"><div class="eh"><span class="n">4</span><span class="q zh">试一试，写一写。</span></div><div class="small muted">Viết lại câu bằng mẫu cho sẵn, rồi tự đặt một câu mới.</div>' + a.tryit.map(function(r, k) {
      return '<div class="it"><div><b>(' + (k + 1) + ')</b> Dùng <span class="form zh">' + r.pat + '</span></div><div class="zh srcs">' + r.src + '</div><textarea rows="1" placeholder="Viết lại câu…"></textarea><textarea rows="1" placeholder="Câu mới của bạn với ' + i(r.pat) + '…"></textarea><div class="row" style="margin-top:4px"><button class="btn sm" data-show>Câu mẫu</button></div><div class="ans zh"><div>✍ ' + r.model + "</div><div>✍ " + r.own + "</div></div></div>"
    }).join("") + "</div>";
    if (a.bdl) {
      o += '<h3>3 · 边读边练 <small>Vừa đọc vừa luyện</small></h3>' + a.bdl.map(function(b, k) { return WB(b, k + 1, 'b' + k) }).join('');
      if (a.ref) o += '<h3>4 · 参考练习 <small>Luyện thêm</small></h3>' + a.ref.map(function(b, k) { return WB(b, '★', 'r' + k) }).join('');
    } else {
      var F = a.format;
      o += '<h3>3 · 边读边练 <small>Vừa đọc vừa luyện</small></h3><div class="ex"><div class="eh"><span class="n">1</span><span class="q zh">' + F.q + '</span></div><div class="small muted">Tìm lỗi trình bày trên giấy ô vuông (đoạn đầu bài “我学汉语的原因”).</div>' + GRID(F.bad) + '<div class="it"><textarea rows="2" placeholder="Ghi các lỗi bạn tìm được…"></textarea><div class="row" style="margin-top:4px"><button class="btn sm" data-show>Đáp án & bài đã sửa</button></div><div class="ans"><ul>' + F.fixes.map(function(z) { return "<li>" + z + "</li>" }).join("") + '</ul><div class="model zh" style="white-space:pre-wrap">' + i(F.fixed) + "</div></div></div></div>";
      var TI = a.title;
      o += '<div class="ex"><div class="eh"><span class="n">2</span><span class="q zh">' + TI.q + '</span></div><div class="passage zh" style="white-space:pre-wrap">' + i(TI.text) + "</div>" + GL(TI.gloss) + '<div class="it"><input class="txt" style="width:100%" placeholder="Tiêu đề bạn đặt…"><div class="row" style="margin-top:4px"><button class="btn sm" data-show>Gợi ý</button></div><div class="ans">' + TI.ans + "</div></div></div>";
      o += '<div class="ex"><div class="eh"><span class="n">3</span><span class="q zh">' + TI.sumQ + "</span></div>" + WRITEBOX(TI.words, TI.sumModel, TI.target, "anda") + "</div>";
      var OR = a.order;
      o += '<h3>4 · 参考练习 <small>Luyện thêm</small></h3><div class="ex"><div class="eh"><span class="n">★</span><span class="q zh">' + OR.q + '</span></div><div class="it"><div class="zh">' + OR.items.map(function(r) { return "<div><b>" + r[0] + ".</b> " + r[1] + "</div>" }).join("") + '</div><div class="row" style="margin-top:6px"><input class="txt" style="width:200px" data-chk="' + OR.ans + '" placeholder="VD: abcdefg"><button class="btn sm" data-check>Kiểm tra</button><button class="btn sm" data-show>Đáp án</button><span class="res small"></span></div><div class="ans"><b>' + OR.ans.split("").join(" → ") + '</b><div class="zh">' + OR.full + '</div><div class="small">' + OR.note + "</div></div></div></div>";
    }
    o += '<h3>5 · 本课写作知识要点 <small>Kiến thức viết</small></h3>' + a.know.map(function(kb) { return '<div class="card know"><h4 class="zh">' + kb.h + "</h4>" + kb.items.map(function(r, k) { return '<div class="kn"><span class="kno">' + (k + 1) + '</span><div><b>' + r[0] + '</b><div class="zh small">' + r[1] + "</div></div></div>" }).join("") + "</div>" }).join("");
    o += '<h3>6 · 课后作文 <small>Bài viết về nhà</small></h3><div class="card"><b>Đề bài:</b> <span class="zh" style="white-space:pre-wrap">' + a.task + "</span></div>";
    o += '<h3>Các bước viết</h3><div class="grid2">' + a.steps.map(function(r, k) { return '<div class="card" style="margin:0"><b>' + (k + 1) + ". " + r[0] + '</b><div class="small">' + r[1] + "</div></div>" }).join("") + "</div>";
    o += '<h3>Dàn ý gợi ý</h3><div class="card small zh">' + a.outline.map(function(r) { return "<div><b>" + r[0] + "</b> · " + r[1] + "</div>" }).join("") + "</div>";
    o += '<h3>Bài viết của bạn</h3><div class="wbox"><textarea id="draft" class="grid-paper" placeholder="标题……&#10;正文……">' + i(dr) + '</textarea><div class="row" style="margin-top:6px"><span class="cnt" id="draft-cnt"></span><span style="flex:1"></span><button class="btn sm" data-act="copy-draft">📋 Chép bài</button><button class="btn sm" data-show>Xem bài mẫu</button></div><div class="ans"><div class="model zh">' + i(a.model) + '</div><div class="small" style="margin-top:6px">Bài mẫu: ' + H(a.model) + " chữ Hán.</div></div></div>";
    o += '<h3>Tự kiểm tra</h3><div class="card checks">' + a.check.map(function(z, k) { return '<label><input type="checkbox" data-wchk="' + k + '"' + (wc[k] ? " checked" : "") + "> " + z + "</label>" }).join("") + "</div>";
    return o + f("write", "Viết") + "</section>"
  }
  function PYN(s) {
    // pinyin → [chữ cái không dấu, dãy thanh điệu]
    var M = { "ā": "a1", "á": "a2", "ǎ": "a3", "à": "a4", "ē": "e1", "é": "e2", "ě": "e3", "è": "e4", "ī": "i1", "í": "i2", "ǐ": "i3", "ì": "i4", "ō": "o1", "ó": "o2", "ǒ": "o3", "ò": "o4", "ū": "u1", "ú": "u2", "ǔ": "u3", "ù": "u4", "ǖ": "v1", "ǘ": "v2", "ǚ": "v3", "ǜ": "v4", "ü": "v" }, L2 = "", T2 = "";
    String(s || "").toLowerCase().replace(/u:/g, "v").split("").forEach(function(c) { var m = M[c]; m ? (L2 += m[0], m[1] && (T2 += m[1])) : /[a-z]/.test(c) ? L2 += c : /[1-4]/.test(c) && (T2 += c) });
    return L2 + "|" + T2
  }
  var RT = {};
  function FZCLICK(ev) {
    var g = ev.target, b;
    if (b = g.closest("[data-fill]")) {
      var id = b.getAttribute("data-fill"), ok = 0, all = n('select[data-fg="' + id + '"]');
      all.forEach(function(z) { var r = z.value === z.getAttribute("data-a"); z.classList.toggle("right", r), z.classList.toggle("wrong", !r), r && ok++ });
      s("#fs-" + id).textContent = ok + "/" + all.length; return
    }
    if (b = g.closest("[data-fillshow]")) { n('select[data-fg="' + b.getAttribute("data-fillshow") + '"]').forEach(function(z) { z.value = z.getAttribute("data-a"), z.classList.add("right"), z.classList.remove("wrong") }); return }
    if (b = g.closest("[data-fzchk]")) {
      var it = b.closest(".it"), ins = n("input[data-chk]", it), k = 0;
      ins.forEach(function(z) { var r = z.getAttribute("data-chk").split("/").some(function(c) { return W(z.value) === W(c) }); z.classList.toggle("right", r), z.classList.toggle("wrong", !r), r && k++ });
      s(".res", it).innerHTML = k === ins.length ? '<span class="ok">✓ Đúng hết!</span>' : '<span class="no">Đúng ' + k + "/" + ins.length + "</span>"; return
    }
    if (b = g.closest("[data-fzpy]")) {
      var it2 = b.closest(".it"), ps = n("input[data-py]", it2), k2 = 0;
      ps.forEach(function(z) { var r = PYN(z.value) === PYN(z.getAttribute("data-py")); z.classList.toggle("right", r), z.classList.toggle("wrong", !r), r && k2++ });
      s(".res", it2).innerHTML = k2 === ps.length ? '<span class="ok">✓ Chính xác!</span>' : '<span class="no">Đúng ' + k2 + "/" + ps.length + " — chú ý thanh điệu.</span>"; return
    }
    if (b = g.closest("[data-rchk]")) {
      var gid = b.getAttribute("data-rchk"), sl = n('select[data-grp="' + gid + '"]'), k3 = 0;
      sl.forEach(function(z) { var r = z.value === z.getAttribute("data-a"); z.classList.toggle("right", r), z.classList.toggle("wrong", !r), r && k3++ });
      s("#rr-" + gid).innerHTML = k3 + "/" + sl.length + " · Đáp án: " + sl.map(function(z, q) { return (q + 1) + LT[+z.getAttribute("data-a")] }).join(" "); return
    }
    if (b = g.closest("[data-mopt]")) { b.classList.toggle("on"); return }
    if (b = g.closest("[data-mchk]")) {
      var it3 = b.closest("[data-mans]"), A = it3.getAttribute("data-mans").split(","), right = 0;
      n("[data-mopt]", it3).forEach(function(z) { var want = A.indexOf(z.getAttribute("data-mopt")) >= 0, on = z.classList.contains("on"); z.classList.remove("right", "wrong"), want ? z.classList.add("right") : on && z.classList.add("wrong"), want === on && right++ });
      var all3 = n("[data-mopt]", it3).length;
      s(".res", it3).innerHTML = right === all3 ? '<span class="ok">✓ Chính xác!</span>' : '<span class="no">Đáp án: ' + A.map(function(z) { return LT[+z] }).join("、") + "</span>", s(".ans", it3).classList.add("on"); return
    }
    if (b = g.closest("[data-tf]")) {
      var row = b.closest("[data-tfa]");
      if (row.getAttribute("data-done")) return;
      var ok4 = b.getAttribute("data-tf") === row.getAttribute("data-tfa");
      b.classList.add(ok4 ? "right" : "wrong"), ok4 || n("[data-tf]", row).forEach(function(z) { z.getAttribute("data-tf") === row.getAttribute("data-tfa") && z.classList.add("right") }), row.setAttribute("data-done", 1), s(".why", row).classList.add("on"); return
    }
    if (b = g.closest(".mtc")) { b.classList.toggle("on"); return }
    if (b = g.closest("[data-mtchk]")) {
      var tb = s('[data-mtid="' + b.getAttribute("data-mtchk") + '"]'), ok5 = 0, rows = n("tr[data-nd]", tb);
      rows.forEach(function(r) {
        var good = 1;
        [["f", "data-fa"], ["p", "data-pa"]].forEach(function(pr) {
          var want = (r.getAttribute(pr[1]) || "").split(",").filter(Boolean);
          n('.mtc[data-mtk="' + pr[0] + '"]', r).forEach(function(z) { var w2 = want.indexOf(z.getAttribute("data-v")) >= 0, on = z.classList.contains("on"); z.classList.remove("right", "wrong"), w2 ? z.classList.add("right") : on && z.classList.add("wrong"), w2 !== on && (good = 0) })
        });
        good && ok5++
      });
      s(".res", b.parentNode).innerHTML = ok5 + "/" + rows.length + " loại mì đúng hoàn toàn · ô xanh = đáp án"; return
    }
    if (b = g.closest("[data-rvn]")) { s("#rv-" + b.getAttribute("data-rvn")).classList.toggle("on"); return }
    if (b = g.closest("[data-rtimer]")) {
      var ti = b.getAttribute("data-rtimer"), mn = +b.getAttribute("data-min"), el = s("#rt-" + ti);
      if (RT[ti]) { clearInterval(RT[ti].h), b.textContent = "⏱ Bắt đầu lại", el.classList.add("done"), RT[ti] = null; return }
      var st = Date.now(); el.classList.remove("done", "over"), b.textContent = "⏹ Đọc xong";
      RT[ti] = { h: setInterval(function() { var sec = (Date.now() - st) / 1e3 | 0; el.textContent = (sec / 60 | 0) + ":" + ("0" + sec % 60).slice(-2) + (mn ? " / " + mn + ":00" : ""), mn && sec > 60 * mn && el.classList.add("over") }, 500) }; return
    }
  }
  function FZINPUT(ev) {
    var z = ev.target;
    if (!z.hasAttribute || !z.hasAttribute("data-fzw")) return;
    c("fzw_" + z.getAttribute("data-fzw"), z.value);
    var box = z.closest(".fzw"), tg = +z.getAttribute("data-target"), nn = H(z.value), used = 0, chips = n(".wck", box);
    chips.forEach(function(ch) { var on = z.value.indexOf(ch.getAttribute("data-w")) >= 0; ch.classList.toggle("on", on), on && used++ });
    s(".fzcnt", box).innerHTML = "Đã viết <b>" + nn + "</b> chữ Hán" + (tg ? " / mục tiêu ≈" + tg : "") + (chips.length ? " · dùng <b>" + used + "/" + chips.length + "</b> từ" : "")
  }
  document.addEventListener("click", FZCLICK), document.addEventListener("input", FZINPUT);
  setTimeout(function() { n("[data-fzw]").forEach(function(z) { FZINPUT({ target: z }) }) }, 0);
