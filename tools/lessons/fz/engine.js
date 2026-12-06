! function() {
  "use strict";
  var t = window.LESSON,
    a = "hg6_" + t.id + "_",
    s = function(t, a) {
      return (a || document).querySelector(t)
    },
    n = function(t, a) {
      return Array.prototype.slice.call((a || document).querySelectorAll(t))
    },
    i = function(t) {
      return String(null == t ? "" : t).replace(/[&<>"]/g, function(t) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;"
        } [t]
      })
    },
    e = function(t, s) {
      try {
        var n = localStorage.getItem(a + t);
        return null == n ? s : JSON.parse(n)
      } catch (t) {
        return s
      }
    },
    c = function(t, s) {
      try {
        localStorage.setItem(a + t, JSON.stringify(s))
      } catch (t) {}
    },
    l = "ABCDE",
    d = null;

  function o() {
    try {
      var t = speechSynthesis.getVoices();
      d = t.find(function(t) {
        return /zh[-_]CN/i.test(t.lang)
      }) || t.find(function(t) {
        return /^zh/i.test(t.lang)
      }) || null
    } catch (t) {}
  }

  function r(t, a, s) {
    if (window.__rec && window.__rec(t, s)) return;
    try {
      if (!("speechSynthesis" in window)) return;
      speechSynthesis.cancel();
      var n = String(t).replace(/<[^>]+>/g, "").split(/\n+/).filter(Boolean);
      n.forEach(function(t, i) {
        var e = new SpeechSynthesisUtterance(t.replace(/^(男|女)：/, ""));
        e.lang = "zh-CN", e.rate = a || .9, d && (e.voice = d), i === n.length - 1 && s && (e.onend = s), speechSynthesis.speak(e)
      })
    } catch (t) {}
  }
  "speechSynthesis" in window && (o(), speechSynthesis.onvoiceschanged = o);
  var p = function(t, a) {
      return '<button class="say" data-say="' + i(t) + '" aria-label="' + i(a || "Nghe") + '">🔊</button>'
    },
    v = {};
  t.V.forEach(function(t, a) {
    v[t[1]] = a
  });
  var u = {};
  t.G.forEach(function(t) {
    t.word && (u[t.word] = t.id)
  }), t.BX && t.BX.word && (u[t.BX.word] = "bianxi");
  var h = e("stars", []);

  function b(a) {
    return h.indexOf(t.V[a][1]) >= 0
  }
  var m = function(t) {
      return '<button class="star' + (b(t) ? " on" : "") + '" data-i="' + t + '" aria-pressed="' + b(t) + '" title="Đánh dấu từ cần ôn">★</button>'
    },
    g = e("notes", {});

  function f(t, a) {
    var s = g[t] || "";
    return '<details class="note-box"' + (s ? " open" : "") + "><summary>📝 Ghi chú của tôi · " + i(a) + '</summary><textarea data-note="' + t + '" placeholder="Ghi lại điều cần nhớ, câu ví dụ của riêng bạn…">' + i(s) + "</textarea></details>"
  }
  var y = [{
    id: "s-warm",
    zh: "热身",
    vn: "Khởi động",
    t: "5 phút",
    b: 1
  }, {
    id: "s-vocab",
    zh: "生词·注释",
    vn: "Từ vựng & ngữ pháp",
    t: "50 phút",
    b: 1
  }, {
    id: "s-text",
    zh: "课文",
    vn: "Bài khóa",
    t: "35 phút",
    b: 1
  }, {
    id: "s-prac",
    zh: "练习",
    vn: "Bài tập",
    t: "25 phút",
    b: 2
  }, {
    id: "s-ext",
    zh: "扩展",
    vn: t.extVn || "Mở rộng: câu sai & kết hợp từ",
    t: "20 phút",
    b: 2
  }, {
    id: "s-hsk",
    zh: "模拟",
    vn: "Luyện đề HSK6",
    t: "40 phút",
    b: 2
  }, {
    id: "s-write",
    zh: t.W.zh || "缩写",
    vn: t.W.vn || "Viết tóm tắt",
    t: t.W.t || "30 phút",
    b: 2
  }, {
    id: "s-sum",
    zh: "总结",
    vn: "Tổng kết & bài về nhà",
    t: "5 phút",
    b: 2
  }];

  function x(t) {
    var a = y[t];
    return '<div class="sh"><span class="no">' + (t + 1) + '</span><div><h2><span class="zh">' + a.zh + "</span> · " + a.vn + '</h2></div><span class="time">⏱ ' + a.t + " · Buổi " + a.b + "</span></div>"
  }

  function w() {
    var a, s, n = '<header class="hero" id="top"><div class="num">' + t.num + '</div><div class="unit">' + i(t.book) + " · Chủ đề " + t.unit.n + ' · <span class="zh">' + t.unit.zh + "</span> — " + t.unit.vn + '</div><h1 class="zh">' + t.title + '</h1><div class="vn">Bài ' + t.num + " · " + t.vn + '</div><div class="meta"><span class="chip">📖 ' + t.chars + ' chữ</span><span class="chip">🧩 ' + t.V.length + ' từ mới</span><span class="chip">✍️ Ngữ pháp ' + t.G.length + ' điểm</span><span class="chip">📝 ' + (a = t.HSK, s = 0, a.listen.forEach(function(t) {
      s += t.qs.length
    }), s += a.read1.qs.length + a.read2.qs.length + Object.keys(a.read3.ans).length, a.read4.forEach(function(t) {
      s += t.qs.length
    }), s + ' câu luyện đề</span><span class="chip">🗓 2 buổi</span></div></header>');
    return n += '<div class="grid2"><div class="card"><h3 style="margin-top:0">🎯 Mục tiêu bài học</h3><ul class="goal">' + t.goals.map(function(t) {
      return "<li>" + t + "</li>"
    }).join("") + '</ul></div><div class="card"><h3 style="margin-top:0">🗓 Kế hoạch 2 buổi</h3>' + t.plan.map(function(t) {
      return '<p style="margin:6px 0"><b>' + t[0] + ":</b> " + t[1] + "</p>"
    }).join("") + '<p class="small muted" style="margin-top:10px">Mẹo: bấm ★ ở mỗi từ để đưa vào <b>Sổ tay</b>; mỗi phần có ô <b>📝 Ghi chú</b>; nút <b>🖨 In phiếu</b> tạo phiếu ghi chép A4.</p></div></div>', n += '<h3>🧭 Bố cục bài khóa</h3><div class="grid3">' + t.outline.map(function(t) {
      return '<div class="tagbox"><div class="row"><span class="t zh">' + t.tag + '</span><span><span class="n">' + t.name + '</span><br><span class="small muted">' + t.paras + '</span></span></div><div class="zh" style="margin-top:8px">' + t.zh + '</div><div class="small muted">' + t.vn + "</div></div>"
    }).join("") + "</div>"
  }
  var z = {
    "书": "văn viết",
    "口": "khẩu ngữ",
    "成": "thành ngữ"
  };

  function k(a) {
    var s = t.V[a];
    return '<div class="vw" data-i="' + a + '" data-tag="' + (s[7] || "") + '" data-key="' + s[6] + '" id="v-' + a + '"><div class="top" data-open="' + a + '"><span class="idx">' + s[0] + '</span><span><span class="hz zh">' + s[1] + '</span></span><span><span class="py">' + s[2] + '</span> <span class="hv">' + (s[4] && "—" !== s[4] ? "· " + s[4] : "") + '</span><br><span class="pos">' + s[3] + '</span><span class="mn">' + s[5] + "</span>" + (s[7] ? '<span class="badge b-' + s[7] + '">' + z[s[7]] + "</span>" : "") + (u[s[1]] ? '<span class="badge b-gram">ngữ pháp</span>' : "") + (s[6] ? "" : '<span class="badge" style="background:#eee;color:#666">nhận biết</span>') + '</span><span class="acts">' + p(s[1]) + m(a) + '</span></div><div class="det"><div class="lb">释义</div><div class="zh">' + s[8] + '</div><div class="lb">Trong bài</div><div class="zh">' + j(s[9], s[1]) + " " + p(s[9]) + '</div><div class="lb">Ví dụ</div><div class="zh">' + j(s[10], s[1]) + " " + p(s[10]) + '</div><div class="small muted">' + s[11] + "</div>" + (s[12] && s[12].length ? '<div class="lb">Kết hợp thường gặp</div><div class="coll zh">' + s[12].map(function(t) {
      return "<span>" + t + "</span>"
    }).join("") + "</div>" : "") + (s[13] ? '<div class="note">💡 ' + s[13].replace(/Xem <b>Ngữ pháp 1<\/b>\. ?|Xem <b>辨析 人家—别人<\/b>\. ?/, "") + "</div>" : "") + (u[s[1]] ? '<div style="margin-top:8px"><a class="btn sm pri" href="#' + u[s[1]] + '">📘 Xem ngữ pháp / phân biệt của ' + s[1] + " ↓</a></div>" : "") + "</div></div>"
  }

  function j(t, a) {
    return i(t).split(a).join("<b style='color:var(--main)'>" + a + "</b>")
  }

  function L() {
    var a = '<section class="sec" id="s-vocab">' + x(1);
    return a += '<p class="lead">Bấm vào từng từ để mở thẻ chi tiết. <b>★ vàng</b> = từ bạn đánh dấu cần ôn (lưu trong Sổ tay). Nhãn <span class="badge b-书">văn viết</span> <span class="badge b-口">khẩu ngữ</span> <span class="badge b-成">thành ngữ</span> giúp chọn từ đúng phong cách.</p>', a += '<div class="filters" role="toolbar" aria-label="Lọc từ"><button class="on" data-f="all">Tất cả (' + t.V.length + ')</button><button data-f="key">Trọng tâm</button><button data-f="书">Văn viết</button><button data-f="口">Khẩu ngữ</button><button data-f="成">Thành ngữ</button><button data-f="star">★ Đã đánh dấu</button><span style="flex:1"></span><button data-act="vquiz">🙈 Tự kiểm tra</button><button data-act="vopen">Mở tất cả</button></div>', a += '<div id="vlist">' + t.vgroups.map(function(a, s) {
      for (var n = "", i = a.from - 1; i < a.to; i++) n += k(i);
      return '<div class="vg"><h3>' + a.name + " <small>" + a.sub + "</small></h3>" + n + "</div>" + function(a) {
        var s = t.G.filter(function(t) {
          return t.grp === a
        }).map(q);
        t.BX && t.BX.grp === a && s.push(function() {
          var a = t.BX,
            s = '<div class="gp" id="bianxi"><div class="gh"><span class="zh">' + a.pair + '</span><span class="tag">词语辨析</span></div>';
          s += '<table class="bx" style="margin-top:10px"><tr><th></th><th class="zh">' + (a.cols || ["人家", "别人"])[0] + '</th><th class="zh">' + (a.cols || ["人家", "别人"])[1] + '</th></tr><tr><td class="l">Giống</td><td colspan="2">' + a.same[0] + '<div class="zh" style="margin-top:4px">' + a.same[1] + "</div></td></tr>" + a.diff.map(function(t, a) {
            return '<tr><td class="l">Khác ' + (a + 1) + "</td><td>" + t[0] + '<div class="zh" style="margin-top:4px">' + t[1] + "</div></td><td>" + t[2] + "</td></tr>"
          }).join("") + "</table>";
          var n = !1 !== a.task.sample;
          return s += '<div class="ex"><div class="eh"><span class="n">做一做</span><span class="q zh">' + a.task.q + '</span><span class="score" id="bx-score"></span></div><div style="overflow-x:auto"><table class="tick"><tr><th>#</th><th>句子</th>' + a.task.cols.map(function(t) {
            return '<th class="zh">' + t + "</th>"
          }).join("") + "</tr>" + a.task.items.map(function(t, s) {
            return '<tr data-r="' + s + '"' + (n && 0 === s ? ' data-sample="1"' : "") + "><td>" + (s + 1) + '</td><td class="s zh">' + t[0] + '<div class="why small">' + t[2] + "</div></td>" + a.task.cols.map(function(a, i) {
              return '<td><button data-tick="' + i + '" data-a="' + t[1] + '"' + (n && 0 === s ? i === t[1] ? ' class="right" disabled' : " disabled" : "") + ">" + (n && 0 === s && i === t[1] ? "✓" : "") + "</button></td>"
            }).join("") + "</tr>"
          }).join("") + "</table></div></div></div>", s
        }());
        return s.length ? '<div class="gram-in"><div class="gram-title">📘 Ngữ pháp & phân biệt từ · ' + t.vgroups[a].name.split("·")[0].trim() + "</div>" + s.join("") + "</div>" : ""
      }(s)
    }).join("") + "</div>", (a += '<h3>Cụm từ đáng chú ý trong bài</h3><div class="extra">' + t.extra.map(function(t) {
      return '<div><span class="h zh">' + t[0] + "</span> " + p(t[0]) + '<br><span class="small" style="color:var(--main)">' + t[1] + '</span> · <span class="small">' + t[2] + "</span></div>"
    }).join("") + "</div>") + f("vocab", "Từ vựng & ngữ pháp") + "</section>"
  }
  var A = new RegExp(t.V.map(function(t) {
    return t[1]
  }).sort(function(t, a) {
    return a.length - t.length
  }).map(function(t) {
    return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  }).join("|"), "g");

  function E() {
    var a = '<section class="sec" id="s-text">' + x(2);
    return a += '<div class="ttools"><button class="btn sm" data-act="py">拼 Pinyin từ mới</button><button class="btn sm" data-act="vnall">🇻🇳 Bản dịch</button><button class="btn sm" data-act="readall">🔊 Đọc cả bài</button><button class="btn sm" data-act="stop">⏹ Dừng</button><span class="small muted" style="align-self:center">Từ gạch chân = từ mới, bấm để xem nghĩa.</span></div>', a += '<h3 class="zh" style="text-align:center;font-size:28px;margin-top:18px">' + t.title + "</h3>", a += t.T.map(function(a, s) {
      var n, e = s < 3 ? "起" : s < 5 ? "转" : "合";
      return '<div class="para" data-p="' + s + '"><div class="pn" title="' + e + '">' + (s + 1) + '</div><div><div class="ptext zh">' + (n = a.zh, i(n).replace(A, function(a) {
        var s = v[a];
        return '<span class="w" data-w="' + s + '"><ruby>' + a + "<rt>" + t.V[s][2] + "</rt></ruby></span>"
      }) + '</div><div class="pside"><button class="btn sm" data-psay="') + s + '">🔊 Đọc</button><button class="btn sm" data-pvn="' + s + '">🇻🇳 Dịch</button><button class="btn sm" data-pmore="' + s + '">💡 Phân tích</button><button class="btn sm' + (g["p" + s] ? " hasnote" : "") + '" data-pnote="' + s + '">✎ Ghi chú</button><span class="pidea"><b class="zh">' + e + "</b> · " + a.idea + '</span></div><div class="pvn">' + a.vn + '</div><div class="hidebox">' + a.note.map(function(t) {
        return '<div class="cq"><div class="s zh">' + t[0] + '</div><div class="small">' + t[1] + "</div></div>"
      }).join("") + '<div class="cq"><b>❓ Câu hỏi đọc hiểu:</b> ' + a.q.map(function(t) {
        return '<span class="zh">' + t + "</span>"
      }).join(" · ") + '</div></div><div class="pnote"><textarea data-note="p' + s + '" placeholder="Ghi chú cho đoạn ' + (s + 1) + '…">' + i(g["p" + s] || "") + "</textarea></div></div></div>"
    }).join(""), (a += '<div class="src zh">' + t.source + "</div>") + f("text", "Bài khóa") + "</section>"
  }

  function C(t, a) {
    return t.map(function(t, s) {
      return '<div class="it"><div class="zh">' + (s + 1) + ". " + t[0] + (t[2] ? ' <b style="color:var(--accent)">（' + t[2] + "）</b>" : "") + '</div><textarea rows="1" placeholder="' + (a || "Hoàn thành câu…") + '"></textarea><div class="row" style="margin-top:4px"><button class="btn sm" data-show>Câu mẫu</button></div><div class="ans zh">' + t[1] + "</div></div>"
    }).join("")
  }

  function q(t) {
    var a = "";
    return function() {
      if (a += '<div class="gp" id="' + t.id + '"><div class="gh"><span class="zh">' + t.zh + "</span>" + (t.py ? '<span class="py" style="color:var(--main);font-weight:700">' + t.py + "</span>" : "") + '<span class="tag">' + t.tag + "</span></div>", a += "<p>" + t.mean + "</p>", t.forms && (a += "<div>" + t.forms.map(function(t) {
          return '<span class="form zh">' + t + "</span>"
        }).join("") + "</div>"), t.table && (a += '<div class="pairs"><span class="small muted">书面语 → 口语</span>' + t.table.map(function(t) {
          return '<span class="pr"><b class="zh">' + t[0] + '</b><span class="ar">→</span><span class="zh">' + t[1] + "</span></span>"
        }).join("") + "</div>"), a += '<ul class="exl">' + t.ex.map(function(t) {
          return '<li class="' + (t[2] ? "fromtext" : "") + '"><span class="zh">' + t[0] + "</span> " + p(t[0].replace(/<[^>]+>/g, "")) + (t[1] ? '<div class="small muted">' + t[1] + "</div>" : "") + (t[2] ? '<div class="small" style="color:var(--accent);font-weight:700">📖 Câu trong bài khóa</div>' : "") + "</li>"
        }).join("") + "</ul>", t.tips && (a += '<ul class="tips">' + t.tips.map(function(t) {
          return "<li>" + t + "</li>"
        }).join("") + "</ul>"), t.practice) {
        var s = t.practice;
        a += '<div class="ex"><div class="eh"><span class="n">练一练</span><span class="q zh">' + s.q + "</span></div>", "dot" === s.type ? a += s.items.map(function(t, a) {
          return '<div class="it"><div class="zh">' + (a + 1) + ". " + t[0] + '</div><div class="row"><input class="txt" style="width:160px" data-chk="' + i(t[1]) + '" placeholder="口语词"><button class="btn sm" data-check>Kiểm tra</button><button class="btn sm" data-show>Đáp án</button><span class="res small"></span></div><div class="ans zh">' + t[1] + "</div></div>"
        }).join("") : "pos" === s.type ? a += s.items.map(function(t, a) {
          return '<div class="it" data-posa="' + t[1] + '"><div class="zh">' + (a + 1) + ". " + t[0] + '</div><div class="row" style="margin-top:4px">' + ["A", "B", "C", "D"].map(function(t) {
            return '<button class="btn sm" data-pos="' + t + '">' + t + "</button>"
          }).join("") + '<span class="res small"></span></div><div class="ans zh">' + t[1] + " · " + t[2] + "</div></div>"
        }).join("") : "complete" === s.type ? a += C(s.items) : a += s.items.map(function(t, a) {
          return '<div class="it"><div class="zh">' + (a + 1) + ". " + t[0] + '</div><textarea rows="1" data-chk="' + i(t[1]) + '" placeholder="Viết lại câu…"></textarea><div class="row" style="margin-top:4px"><button class="btn sm" data-check>Kiểm tra</button><button class="btn sm" data-show>Đáp án gợi ý</button><span class="res small"></span></div><div class="ans zh">' + t[1] + "</div></div>"
        }).join(""), a += "</div>"
      }
      a += "</div>"
    }(), a
  }

  function T(t, a, s, n) {
    return '<div class="eh"><span class="n">练习 ' + t + '</span><span class="q zh">' + a + "</span>" + (n ? '<span class="score" id="' + n + '"></span>' : "") + "</div>" + (s ? '<div class="small muted">' + s + "</div>" : "")
  }
  var S = "undefined" != typeof Intl && Intl.Segmenter ? new Intl.Segmenter("zh-CN", {
    granularity: "word"
  }) : null;

  function B() {
    var a = t.BJ,
      s = '<section class="sec" id="s-ext">' + x(4),
      n = 1;
    return a && (s += "<h3>" + n++ + ' · <span class="zh">' + a.title + "</span></h3><p>" + a.intro + "</p>", s += '<div style="overflow-x:auto"><table class="bj"><tr><th>Loại lỗi</th><th>病句</th><th>Sửa</th></tr>' + a.types.map(function(t) {
      return '<tr><td><b class="zh">' + t[0] + '</b><br><span class="small">' + t[1] + '</span></td><td class="zh">*' + t[2] + '</td><td><b class="zh ok">' + t[3] + '</b><div class="small">' + t[4] + "</div></td></tr>"
    }).join("") + "</table></div>", a.opts ? s += '<div class="ex"><div class="eh"><span class="n">练一练</span><span class="q zh">指出下列句子的错误，并提出修改建议</span><span class="score" id="bj-score"></span></div><div class="small muted">Chọn loại lỗi cho mỗi câu, rồi xem câu đã sửa.</div>' + a.practice.map(function(t, s) {
      return '<div class="it" data-bj="' + s + '"><div class="zh" style="font-size:1.15em">' + (s + 1) + ". " + t[0] + '</div><div class="row" style="margin-top:6px">' + a.opts.map(function(t) {
        return '<button class="btn sm" data-bjt="' + i(t) + '"><span class="zh">' + t + "</span></button>"
      }).join("") + '<span class="res small"></span></div><div class="ans"><b class="zh">' + t[1] + '</b> → <span class="zh">' + t[2] + '</span><div class="small">' + t[3] + "</div></div></div>"
    }).join("") + "</div>" : s += '<div class="ex"><div class="eh"><span class="n">练一练</span><span class="q zh">指出下列句子的错误，并提出修改建议</span><span class="score" id="bj-score"></span></div><div class="small muted">Bấm vào từ bạn cho là dùng sai.</div>' + a.practice.map(function(t, a) {
      return '<div class="it" data-bj="' + a + '"><div class="zh" style="font-size:1.15em">' + (a + 1) + ". " + t[0].split(t[1]).reduce(function(a, s, n) {
        return a.concat(n ? [t[1]] : [], (i = s, S ? Array.from(S.segment(i)).map(function(t) {
          return t.segment
        }) : i.split("")));
        var i
      }, []).map(function(t) {
        return /[\u4e00-\u9fff]/.test(t) ? '<span class="bjw">' + t + "</span>" : t
      }).join("") + '</div><div class="row" style="margin-top:4px"><button class="btn sm" data-show>Đáp án</button><span class="res small"></span></div><div class="ans"><span class="zh"><s>' + t[1] + "</s> → <b>" + t[2] + "</b></span> · " + t[3] + "</div></div>"
    }).join("") + "</div>"), (Array.isArray(t.DP) ? t.DP : [t.DP]).forEach(function(t) {
      var a = t.items.some(function(t) {
        return t[3]
      });
      s += "<h3>" + n++ + ' · <span class="zh">' + t.title + "</span></h3>" + (t.vn ? "<p>" + t.vn + "</p>" : "") + '<div style="overflow-x:auto"><table class="bj"><tr><th>词汇</th><th>Nghĩa</th>' + (a ? "<th>搭配</th>" : "") + "<th>例句</th></tr>" + t.items.map(function(t) {
        return '<tr><td><b class="zh" style="font-size:1.2em">' + t[0] + '</b><br><span class="small" style="color:var(--main)">' + t[1] + '</span></td><td class="small">' + t[2] + "</td>" + (a ? '<td class="zh">' + t[3] + "</td>" : "") + '<td class="zh">' + t[4] + " " + p(t[4]) + "</td></tr>"
      }).join("") + "</table></div>"
    }), s + f("ext", "Mở rộng") + "</section>"
  }

  function X(t, a, s) {
    return '<div class="mcq" data-g="' + a + '" data-a="' + t.a + '"><div class="qq">' + t.n + ". " + (t.q ? '<span class="zh">' + t.q + "</span>" : "") + (t.say ? ' <button class="btn sm" data-say="' + i(t.say) + '">🔊 Nghe câu ' + t.n + '</button> <button class="btn sm" data-script>📄 Lời băng</button><div class="script zh">' + i(t.say) + "</div>" : "") + (t.text ? '<div class="passage zh" style="margin-top:6px">' + i(t.text) + "</div>" : "") + '</div><div class="opts' + (s ? " one" : "") + '">' + t.o.map(function(t, a) {
      return '<button class="opt" data-o="' + a + '"><b>' + l[a] + '</b><span class="zh">' + i(t) + "</span></button>"
    }).join("") + '</div><div class="why">' + t.why + "</div></div>"
  }

  function H(t) {
    var a = String(t || "").match(/[\u4e00-\u9fff]/g);
    return a ? a.length : 0
  }
  var _ = e("fs", 0);

  function M() {
    document.documentElement.style.setProperty("--fs", 19 + 2 * _ + "px")
  }

  function V() {
    var t = s("#fab-cnt");
    t && (t.textContent = h.length + Object.keys(g).length)
  }
  var N = {
    warm: "Khởi động",
    vocab: "Từ vựng & ngữ pháp",
    text: "Bài khóa",
    gram: "Ngữ pháp",
    prac: "Bài tập",
    ext: "Mở rộng",
    hsk: "Luyện đề",
    write: "Viết",
    sum: "Tổng kết"
  };

  function K(t) {
    return /^p\d+$/.test(t) ? "Bài khóa · đoạn " + (+t.slice(1) + 1) : N[t] || t
  }

  function G() {
    var a = "<h3>★ Từ cần ôn (" + h.length + ")</h3>";
    a += h.length ? h.map(function(a) {
      var s = t.V[v[a]];
      return '<div class="sw"><span class="h zh">' + a + '</span><span><b style="color:var(--main)">' + s[2] + "</b> · " + s[5] + '</span><span style="flex:1"></span>' + p(a) + '<button class="star on" data-i="' + v[a] + '">★</button></div>'
    }).join("") : '<p class="small muted">Chưa có. Bấm ★ ở thẻ từ để thêm.</p>';
    var n = Object.keys(g);
    a += "<h3>📝 Ghi chú (" + n.length + ")</h3>", a += n.length ? n.map(function(t) {
      return '<div class="card" style="padding:10px 12px"><div class="small" style="font-weight:800;color:var(--accent)">' + K(t) + '</div><div style="white-space:pre-wrap">' + i(g[t]) + "</div></div>"
    }).join("") : '<p class="small muted">Chưa có ghi chú. Mỗi phần đều có ô “📝 Ghi chú của tôi”.</p>', s("#book").innerHTML = a
  }

  function O() {
    s("#pop").classList.remove("on")
  }
  var I, D, W = function(t) {
      return String(t || "").replace(/<[^>]+>/g, "").replace(/[\s，。！？、；：“”‘’"',.!?…（）()]/g, "")
    },
    P = {
      l: {},
      r: {}
    };

  function U() {
    var t = 0,
      a = 0;
    for (var n in P.l) t += P.l[n];
    for (var i in P.r) a += P.r[i];
    s("#hsk-tot").textContent = "Nghe " + t + "/17 · Đọc " + a + "/19"
  }

  function J() {
    var a = s("#draft");
    if (a) {
      var n = H(a.value),
        i = t.W.target;
      s("#draft-cnt").innerHTML = "Đã viết <b>" + n + "</b> chữ Hán / mục tiêu " + (t.W.min ? "≥" : "≈") + i + ((t.W.min ? n >= i : n >= i - 30 && n <= i + 40) ? ' <span class="ok">✓ độ dài phù hợp</span>' : "")
    }
  }

  function $(a, e) {
    switch (a) {
      case "chips-all":
        n("#s-warm .wchip").forEach(function(t) {
          t.classList.add("open")
        });
        break;
      case "vquiz":
        document.body.classList.toggle("vquiz"), s("#vlist").classList.toggle("quiz"), n(".vw").forEach(function(t) {
          t.classList.remove("peek")
        }), e.classList.toggle("on");
        break;
      case "vopen":
        var d = n(".vw").some(function(t) {
          return !t.classList.contains("open")
        });
        n(".vw").forEach(function(t) {
          t.classList.toggle("open", d)
        }), e.textContent = d ? "Thu gọn" : "Mở tất cả";
        break;
      case "py":
        document.body.classList.toggle("nopy"), e.classList.toggle("on", !document.body.classList.contains("nopy"));
        break;
      case "vnall":
        s("#s-text").classList.toggle("showvn"), e.classList.toggle("on");
        break;
      case "readall":
        r(t.T.map(function(t) {
          return t.zh
        }).join("\n"), .85);
        break;
      case "stop":
        window.__recStop && window.__recStop(),
          function() {
            try {
              speechSynthesis.cancel()
            } catch (t) {}
          }();
        break;
      case "ex3":
        var o = 0,
          p = n("#s-prac select[data-a]");
        p.forEach(function(t) {
          var a = t.value === t.getAttribute("data-a");
          t.classList.toggle("right", a), t.classList.toggle("wrong", !a), a && o++
        }), s("#ex3-score").textContent = o + "/" + p.length;
        break;
      case "ex3-show":
        n("#s-prac select[data-a]").forEach(function(t) {
          t.value = t.getAttribute("data-a"), t.classList.add("right"), t.classList.remove("wrong")
        });
        break;
      case "r3":
        var u = 0,
          m = n("select[data-r3]");
        m.forEach(function(t) {
          var a = t.value === t.getAttribute("data-a");
          t.classList.toggle("right", a), t.classList.toggle("wrong", !a), a && u++, P.r["r3-" + t.getAttribute("data-r3")] = a ? 1 : 0
        }), s("#r3-res").innerHTML = u + "/5 · Đáp án: " + m.map(function(t) {
          return t.getAttribute("data-r3") + l[+t.getAttribute("data-a")]
        }).join(" "), U();
        break;
      case "copy-draft":
        R(s("#draft").value);
        break;
      case "aplus":
        _ = Math.min(4, _ + 1), c("fs", _), M();
        break;
      case "aminus":
        _ = Math.max(-2, _ - 1), c("fs", _), M();
        break;
      case "proj":
        document.body.classList.toggle("proj"), e.classList.toggle("on");
        break;
      case "print":
        ! function() {
          var a = t.SUM,
            n = '<h1 class="zh">HSK 6 · 第' + t.num + "课 " + t.title + "</h1><div>Bài " + t.num + " · " + t.vn + " &nbsp;&nbsp; Họ tên: ____________________ &nbsp; Ngày: ____________</div>";
          n += '<h2>1. Từ vựng (★ = từ em đánh dấu)</h2><table><tr><th>#</th><th>Từ</th><th>Pinyin</th><th>Nghĩa</th><th style="width:32%">Câu của em</th></tr>' + t.V.map(function(t, a) {
            return "<tr><td>" + t[0] + (b(a) ? " ★" : "") + '</td><td class="zh">' + t[1] + "</td><td>" + t[2] + "</td><td>" + t[5] + "</td><td></td></tr>"
          }).join("") + "</table>", n += '<h2 class="pb">2. Cấu trúc trọng điểm — đặt 1 câu cho mỗi cấu trúc</h2>' + a.patterns.map(function(t) {
            return '<div><b class="zh">' + t[0] + '</b> — VD: <span class="zh">' + t[1] + '</span></div><div class="lines"><div></div></div>'
          }).join(""), n += "<h2>3. Phân biệt</h2>" + (a.diff || []).map(function(t) {
            return '<div class="zh">' + t + "</div>"
          }).join(""), n += "<h2>4. Câu nên thuộc lòng</h2>" + a.sentences.map(function(t) {
            return '<div class="zh">• ' + t + "</div>"
          }).join(""), n += "<h2>5. " + (t.W.zh || "缩写") + "（≈" + t.W.target + '字）</h2><div class="zh" style="font-size:10pt">' + t.W.task + '</div><div class="lines">' + new Array(15).join("<div></div>") + "</div>";
          var e = Object.keys(g);
          n += "<h2>6. Ghi chú của em</h2>" + (e.length ? e.map(function(t) {
            return "<div><b>" + K(t) + ':</b> <span style="white-space:pre-wrap">' + i(g[t]) + "</span></div>"
          }).join("") : '<div class="lines"><div></div><div></div><div></div><div></div></div>'), s("#sheet").innerHTML = n, setTimeout(function() {
            window.print()
          }, 50)
        }();
        break;
      case "book":
        G(), s("#drawer").classList.add("on"), s("#dim").classList.add("on");
        break;
      case "book-close":
        s("#drawer").classList.remove("on"), s("#dim").classList.remove("on");
        break;
      case "book-copy":
        R("HSK6 · Bài " + t.num + " · " + t.title + "\n\n★ Từ cần ôn:\n" + h.map(function(a) {
          var s = t.V[v[a]];
          return "- " + a + " (" + s[2] + ") " + s[5]
        }).join("\n") + "\n\n📝 Ghi chú:\n" + Object.keys(g).map(function(t) {
          return "[" + K(t) + "]\n" + g[t]
        }).join("\n\n"));
        break;
      case "pop-close":
        O()
    }
  }

  function R(t) {
    try {
      navigator.clipboard.writeText(t).then(function() {
        F("Đã chép vào bộ nhớ tạm")
      })
    } catch (t) {
      F("Không chép được — hãy chọn và sao chép thủ công")
    }
  }

  function F(t) {
    var a = document.createElement("div");
    a.textContent = t, a.style.cssText = "position:fixed;left:50%;bottom:80px;transform:translateX(-50%);background:#2b1a27;color:#fff;padding:8px 16px;border-radius:12px;z-index:500;font-size:14px;font-weight:700", document.body.appendChild(a), setTimeout(function() {
      a.remove()
    }, 1800)
  }
  document.body.classList.add("nopy"), document.getElementById("app").innerHTML = '<div class="wrap"><nav class="toc" aria-label="Mục lục">' + (I = '<div class="lt">HSK 6 · Bài ' + t.num + '</div><h2 class="zh">' + t.title + '</h2><div class="tvn">' + t.vn + '</div><a href="#top"><i>⌂</i>Tổng quan</a>', D = 0, y.forEach(function(t, a) {
      t.b !== D && (I += '<div class="buoi">Buổi ' + t.b + "</div>", D = t.b), I += '<a href="#' + t.id + '" data-toc="' + t.id + '"><i>' + (a + 1) + "</i>" + t.vn + "</a>"
    }), I + '</nav><main><nav class="mnav" aria-label="Mục lục">') + y.map(function(t) {
      return '<a href="#' + t.id + '" data-toc="' + t.id + '">' + t.vn + "</a>"
    }).join("") + "</nav>" + w() + function() {
      var a = t.warm1,
        s = t.warm2,
        n = e("warm", {}),
        i = '<section class="sec" id="s-warm">' + x(0);
      return i += '<h3>1 · Tình huống</h3><p class="zh bigq">' + a.q + '</p><p class="lead">' + a.vn + '</p><div class="sit">' + a.items.map(function(t, a) {
        return '<div class="s"><div class="e">' + t[0] + '</div><div class="zh">' + t[1] + '</div><div class="small muted">' + t[2] + '</div><div class="yn" data-warm="' + a + '"><button class="' + (1 === n[a] ? "on" : "") + '" data-v="1">有</button><button class="' + (0 === n[a] ? "on" : "") + '" data-v="0">无</button></div></div>'
      }).join("") + '</div><div class="card"><b>💬 Thảo luận:</b> ' + a.talk.map(function(t) {
        return '<span class="zh">' + t + "</span>"
      }).join(" · ") + '<div class="small" style="margin-top:6px">🔗 ' + a.link + "</div></div>", i += '<h3>2 · <span class="zh">' + s.q + '</span></h3><p class="lead">' + s.vn + ' Bấm vào từ để xem pinyin và nghĩa. <button class="btn sm" data-act="chips-all">Hiện tất cả</button></p>', (i += s.groups.map(function(t) {
        return '<div class="fam"><div class="k zh">' + t.k + '</div><div class="b"><div>' + t.w.map(function(t) {
          return '<span class="wchip" data-say="' + t[0] + '"><span class="h zh">' + t[0] + '</span><span class="p">' + t[1] + '</span><span class="m">' + t[2] + "</span></span>"
        }).join("") + '</div><div class="small muted" style="margin-top:6px">💡 ' + t.rule + "</div>" + (t.trap ? '<div class="trap">' + t.trap + "</div>" : "") + "</div></div>"
      }).join("")) + f("warm", "Khởi động") + "</section>"
    }() + L() + E() + function() {
      var a = '<section class="sec" id="s-prac">' + x(3),
        s = t.EX1;
      return a += '<div class="ex">' + T(1, s.q, s.vn) + '<div class="it zh">例：' + s.ex[0] + "：" + s.ex[1] + "</div>" + s.items.map(function(t) {
        return '<div class="it"><div class="row"><span class="zh" style="font-size:1.2em;min-width:70px">' + t[0] + '：</span><input class="txt" style="flex:1;min-width:180px" placeholder="Viết 4 từ có chữ ' + t[1] + '"><button class="btn sm" data-show>Gợi ý</button></div><div class="ans zh">' + t[2] + "</div></div>"
      }).join("") + "</div>", "complete" === t.EX2.type ? a += '<div class="ex">' + T(2, t.EX2.q, t.EX2.vn) + C(t.EX2.items.map(function(t) {
        return [t[0], t[2], t[1]]
      })) + "</div>" : a += '<div class="ex">' + T(2, t.EX2.q) + t.EX2.items.map(function(t, a) {
        return '<div class="it"><div class="zh">' + (a + 1) + ". " + t[0] + ' <b style="color:var(--accent)">（' + t[1] + '）</b></div><textarea rows="1" data-chk="' + i(t[2]) + '" placeholder="Viết lại câu với “' + t[1] + '”…"></textarea><div class="row" style="margin-top:4px"><button class="btn sm" data-check>Kiểm tra</button><button class="btn sm" data-show>Đáp án</button><span class="res small"></span></div><div class="ans zh">' + t[2] + "</div></div>"
      }).join("") + "</div>", a += '<div class="ex">' + T(3, t.EX3.q, "Chọn từ trong khung cho mỗi chỗ trống, rồi bấm Chấm điểm.", "ex3-score") + t.EX3.parts.map(function(t, a) {
        var s = 0,
          n = i(t.text).replace(/\{([^}]+)\}/g, function(a, n) {
            return '<select data-a="' + n + '" aria-label="Chỗ trống ' + ++s + '"><option value="">（' + s + "）</option>" + t.bank.map(function(t) {
              return "<option>" + t + "</option>"
            }).join("") + "</select>"
          });
        return '<div class="it"><div class="bank zh">' + t.bank.map(function(t) {
          return "<span>" + t + "</span>"
        }).join("") + '</div><div class="fill zh">' + (a + 1) + ". " + n + "</div></div>"
      }).join("") + '<div class="row"><button class="btn pri" data-act="ex3">Chấm điểm</button><button class="btn" data-act="ex3-show">Hiện đáp án</button></div></div>', "pos" === t.EX4.type ? a += '<div class="ex">' + T(4, t.EX4.q, t.EX4.vn) + t.EX4.items.map(function(t, a) {
        return '<div class="it" data-posa="' + t[1] + '"><div class="zh">' + (a + 1) + ". " + t[0] + (t[3] ? ' <span class="muted">（' + t[3] + "）</span>" : "") + '</div><div class="row" style="margin-top:4px">' + ["A", "B", "C", "D"].map(function(t) {
          return '<button class="btn sm" data-pos="' + t + '">' + t + "</button>"
        }).join("") + '<span class="res small"></span></div><div class="ans zh">' + t[1] + " · " + t[2] + "</div></div>"
      }).join("") + "</div>" : "order" === t.EX4.type ? a += '<div class="ex">' + T(4, t.EX4.q, t.EX4.vn) + (t.EX4.sets || [t.EX4]).map(function(t, a, s) {
        return '<div class="it"><div class="zh">' + (s.length > 1 ? "<b>" + (a + 1) + ".</b>" : "") + t.items.map(function(t) {
          return "<div><b>" + t[0] + ".</b> " + t[1] + "</div>"
        }).join("") + '</div><div class="row" style="margin-top:6px"><input class="txt" style="width:200px;text-transform:uppercase" data-chk="' + t.ans + '" placeholder="VD: ' + (t.ph || "ABCDEFG".slice(0, t.items.length)) + '"><button class="btn sm" data-check>Kiểm tra</button><button class="btn sm" data-show>Đáp án</button><span class="res small"></span></div><div class="ans zh"><b>' + t.ans.split("").join(" → ") + "</b><div>" + t.full + "</div></div></div>"
      }).join("") + "</div>" : a += '<div class="ex">' + T(4, t.EX4.q) + t.EX4.items.map(function(t, a) {
        return '<div class="it"><div class="small muted zh">' + t.src + '</div><div class="zh" style="margin:6px 0">' + (a + 1) + ". " + t.task + '</div><textarea rows="2" placeholder="Viết câu của bạn…"></textarea><div class="row" style="margin-top:4px"><button class="btn sm" data-show>Câu mẫu</button></div><div class="ans zh">' + t.model + "</div></div>"
      }).join("") + "</div>", t.EX5 && (a += '<div class="ex">' + T(5, t.EX5.q, t.EX5.vn || "Trả lời từng câu theo gợi ý — ghép lại chính là dàn ý cho bài 缩写 ở mục 7.") + t.EX5.rows.map(function(t, a) {
        return '<div class="it"><div class="zh"><b>' + (a + 1) + ". " + t[0] + '</b></div><div class="small zh muted">' + t[1] + '</div><textarea rows="2"></textarea><div class="row" style="margin-top:4px"><button class="btn sm" data-show>Gợi ý trả lời</button></div><div class="ans zh">' + t[2] + "</div></div>"
      }).join("") + "</div>"), a + f("prac", "Bài tập") + "</section>"
    }() + B() + function() {
      var a = t.HSK,
        s = '<section class="sec" id="s-hsk">' + x(5);
      s += '<p class="lead">Đề luyện theo đúng dạng HSK6, lấy từ <b>Sách bài tập bài ' + t.num + "</b>. Phần nghe dùng <b>audio gốc của Sách bài tập</b> (bài nào chưa có audio thì dùng giọng đọc của máy). Chọn đáp án là chấm ngay, kèm giải thích.</p>", s += '<div class="hsktabs" role="tablist"><button class="on" data-htab="l">一、听力 (17)</button><button data-htab="r">二、阅读 (19)</button></div>', s += '<div id="h-l">', a.listen.forEach(function(t, a) {
        s += '<h3 class="zh">' + t.part + '</h3><p class="zh small">' + t.ins + "</p>", t.say && (s += '<div class="listen-bar"><button class="btn pri" data-say="' + i(t.say) + '" data-rate="1">▶ Nghe đoạn</button><button class="btn" data-act="stop">⏹</button><button class="btn sm" data-script>📄 Lời băng</button><span class="small muted">Nghe 2 lần rồi chọn đáp án.</span></div><div class="script zh">' + i(t.say) + "</div>"), s += t.qs.map(function(t) {
          return X(t, "l")
        }).join("")
      }), s += '</div><div id="h-r" hidden>', s += '<h3 class="zh">第一部分</h3><p class="zh small">' + a.read1.ins + "</p>" + a.read1.qs.map(function(t) {
        return X(t, "r", !0)
      }).join(""), s += '<h3 class="zh">第二部分</h3><p class="zh small">' + a.read2.ins + "</p>" + a.read2.qs.map(function(t) {
        return X(t, "r", !0)
      }).join("");
      var n = a.read3;
      return s += '<h3 class="zh">第三部分</h3><p class="zh small">' + n.ins + '</p><div class="passage zh fill">' + i(n.text).replace(/\((\d+)\)/g, function(t, a) {
        return '<select data-r3="' + a + '" data-a="' + n.ans[a] + '" aria-label="Câu ' + a + '"><option value="">（' + a + "）</option>" + n.opts.map(function(t, a) {
          return '<option value="' + a + '">' + l[a] + "</option>"
        }).join("") + "</select>"
      }) + '</div><div class="card zh">' + n.opts.map(function(t, a) {
        return "<div><b>" + l[a] + "</b> " + t + "</div>"
      }).join("") + '</div><div class="row"><button class="btn pri" data-act="r3">Chấm phần 3</button><span class="res small" id="r3-res"></span></div>', s += '<h3 class="zh">第四部分</h3>', a.read4.forEach(function(t) {
        s += '<p class="zh small">' + t.ins + '</p><div class="passage zh">' + i(t.text) + "</div>" + t.qs.map(function(t) {
          return X(t, "r")
        }).join("")
      }), (s += '</div><div class="tot"><div id="hsk-tot">Nghe 0/17 · Đọc 0/19</div></div>') + f("hsk", "Luyện đề") + "</section>"
    }() + function() {
      var a = t.W,
        s = e("draft", ""),
        n = e("wchk", {}),
        c = '<section class="sec" id="s-write">' + x(6);
      c += '<div class="card"><b>Đề bài:</b> <span class="zh">' + a.task + "</span></div>", c += '<h3>Các bước viết</h3><div class="grid2">' + a.steps.map(function(t, a) {
        return '<div class="card" style="margin:0"><b>' + (a + 1) + ". " + t[0] + '</b><div class="small">' + t[1] + "</div></div>"
      }).join("") + "</div>", a.outline ? c += '<h3>Dàn ý gợi ý</h3><div class="card small zh">' + a.outline.map(function(t) {
        return "<div><b>" + t[0] + "</b> · " + t[1] + "</div>"
      }).join("") + "</div>" : c += '<h3>Dàn ý gợi ý (từ Bài tập 5)</h3><div class="card small zh">' + t.EX5.rows.map(function(t, a) {
        return "<div>" + (a < 3 ? "起" : a < 5 ? "转" : "合") + " · " + t[2] + "</div>"
      }).join("") + "</div>", c += '<h3>Bài viết của bạn</h3><div class="wbox"><textarea id="draft" class="grid-paper" placeholder="标题……&#10;正文……">' + i(s) + '</textarea><div class="row" style="margin-top:6px"><span class="cnt" id="draft-cnt"></span><span style="flex:1"></span><button class="btn sm" data-act="copy-draft">📋 Chép bài</button><button class="btn sm" data-show>Xem bài mẫu</button></div><div class="ans"><div class="model zh">' + i(a.model) + '</div><div class="small" style="margin-top:6px">Bài mẫu: ' + H(a.model) + " chữ Hán.</div></div></div>";
      var l = a.exam;
      return l && (c += '<h3>Luyện đề 缩写 HSK6 (Sách bài tập)</h3><div class="card"><div class="zh small">' + l.ins.map(function(t, a) {
        return "<div>(" + (a + 1) + ") " + t + "</div>"
      }).join("") + "</div></div>", c += '<div class="it"><div class="row"><button class="btn pri" data-show>📖 Hiện / ẩn bài đọc</button><span class="small muted">Đọc trong 10 phút, không ghi chép — sau đó ẩn bài và viết lại.</span></div><div class="ans"><div class="passage zh">' + i(l.text) + '</div><div class="small muted" style="margin-top:4px">' + H(l.text) + " chữ Hán</div></div></div>", c += '<div class="wbox"><textarea id="draft2" class="grid-paper" placeholder="标题……&#10;正文……">' + i(e("draft2", "")) + '</textarea><div class="row" style="margin-top:6px"><span class="cnt" id="draft2-cnt"></span><span style="flex:1"></span><button class="btn sm" data-show>Xem bài mẫu</button></div><div class="ans"><div class="model zh">' + i(l.model) + '</div><div class="small" style="margin-top:6px">Bài mẫu: ' + H(l.model) + " chữ Hán.</div></div></div>"), (c += '<h3>Tự kiểm tra</h3><div class="card checks">' + a.check.map(function(t, a) {
        return '<label><input type="checkbox" data-wchk="' + a + '"' + (n[a] ? " checked" : "") + "> " + t + "</label>"
      }).join("") + "</div>") + f("write", "Viết") + "</section>"
    }() + function() {
      var a = t.SUM,
        s = e("hw", {}),
        n = '<section class="sec" id="s-sum">' + x(7);
      return n += "<h3>" + a.words.length + ' từ trọng tâm</h3><div class="row">' + a.words.map(function(a) {
        var s = v[a];
        return '<span class="wchip open" data-say="' + a + '"><span class="h zh">' + a + '</span><span class="p">' + t.V[s][2] + '</span><span class="m">' + t.V[s][5] + "</span></span>"
      }).join("") + "</div>", n += '<h3>Cấu trúc cần nhớ</h3><div class="card">' + a.patterns.map(function(t) {
        return '<div class="it"><span class="form zh">' + t[0] + '</span> <span class="zh">' + t[1] + "</span></div>"
      }).join("") + "</div>", n += '<h3>Câu nên thuộc lòng</h3><div class="card">' + a.sentences.map(function(t) {
        return '<div class="it zh" style="font-size:1.15em">' + t + " " + p(t) + "</div>"
      }).join("") + "</div>", (n += '<h3>Bài về nhà</h3><div class="card checks">' + a.hw.map(function(t, a) {
        return '<label><input type="checkbox" data-hw="' + a + '"' + (s[a] ? " checked" : "") + "> " + t + "</label>"
      }).join("") + "</div>") + f("sum", "Tổng kết") + "</section>"
    }() + '<p class="small muted" style="text-align:center;margin-top:40px">HSK Garden · ' + i(t.book) + " · Bài " + t.num + '</p></main></div><div class="pop" id="pop" role="dialog" aria-label="Thẻ từ"></div><div class="fab"><button class="dk" data-act="aminus" aria-label="Giảm cỡ chữ">A−</button><button class="dk" data-act="aplus" aria-label="Tăng cỡ chữ">A+</button><button class="dk" data-act="proj">📽 Chiếu</button><button data-act="print" aria-label="In phiếu ghi chép">🖨<span class="lbl"> In phiếu</span></button><button data-act="book" aria-label="Sổ tay">📒<span class="lbl"> Sổ tay</span><span class="cnt" id="fab-cnt">0</span></button></div><div class="dim" id="dim"></div><aside class="drawer" id="drawer" aria-label="Sổ tay"><div class="dh"><h3>📒 Sổ tay bài ' + t.num + '</h3><span style="flex:1"></span><button class="btn sm" data-act="book-copy">📋 Chép</button><button class="btn sm" data-act="print">🖨 In</button><button class="btn sm" data-act="book-close" aria-label="Đóng">✕</button></div><div class="db" id="book"></div></aside>', document.getElementById("sheet").innerHTML = "", M(), V(), J(), document.addEventListener("click", function(a) {
      var i, l = a.target;
      if (!(i = l.closest("[data-say]")) || l.closest(".opt") || (i.classList.contains("wchip") && i.closest("#s-warm") && i.classList.add("open"), r(i.getAttribute("data-say"), i.getAttribute("data-rate") ? +i.getAttribute("data-rate") : .9), "BUTTON" !== i.tagName)) {
        if (i = l.closest(".star")) return function(a) {
          var s = t.V[a][1],
            i = h.indexOf(s);
          i >= 0 ? h.splice(i, 1) : h.push(s), c("stars", h), n('.star[data-i="' + a + '"]').forEach(function(t) {
            t.classList.toggle("on", b(a)), t.setAttribute("aria-pressed", b(a))
          }), V()
        }(+i.getAttribute("data-i")), void(s("#drawer").classList.contains("on") && G());
        if (i = l.closest("[data-open]")) return i.parentNode.classList.toggle("open"), void(document.body.classList.contains("vquiz") && i.parentNode.classList.add("peek"));
        if (i = l.closest(".ptext .w")) return a.stopPropagation(), void
        function(a, n) {
          var i = t.V[a],
            e = s("#pop");
          e.innerHTML = '<button class="x" data-act="pop-close" aria-label="Đóng">×</button><div class="row"><span class="hz zh">' + i[1] + "</span>" + p(i[1]) + m(a) + '</div><div><b style="color:var(--main)">' + i[2] + "</b> · <i>" + ("—" !== i[4] ? i[4] : "") + "</i> · " + i[3] + '</div><div style="margin:4px 0;font-weight:700">' + i[5] + '</div><div class="zh small">' + i[8] + '</div><div class="zh small" style="margin-top:6px">例：' + i[10] + " " + p(i[10]) + '</div><div class="small muted">' + i[11] + '</div><div class="row" style="margin-top:8px"><button class="btn sm" data-goto="' + a + '">Mở thẻ đầy đủ →</button>' + (u[i[1]] ? '<a class="btn sm pri" href="#' + u[i[1]] + '">📘 Ngữ pháp</a>' : "") + "</div>", e.classList.add("on");
          var c = n.getBoundingClientRect(),
            l = e.offsetWidth,
            d = e.offsetHeight,
            o = Math.min(window.innerWidth - l - 10, Math.max(10, c.left + c.width / 2 - l / 2)),
            r = c.bottom + 8;
          r + d > window.innerHeight - 10 && (r = Math.max(10, c.top - d - 8)), e.style.left = o + "px", e.style.top = r + "px"
        }(+i.getAttribute("data-w"), i);
        if (i = l.closest("[data-goto]")) {
          O();
          var d = s("#v-" + i.getAttribute("data-goto"));
          return d.classList.add("open"), void d.scrollIntoView({
            behavior: "smooth",
            block: "center"
          })
        }
        if (l.closest("#pop") || O(), (i = l.closest("[data-warm]")) && l.closest("button")) {
          var o = e("warm", {}),
            v = l.closest("button");
          return n("button", i).forEach(function(t) {
            t.classList.toggle("on", t === v)
          }), o[i.getAttribute("data-warm")] = +v.getAttribute("data-v"), void c("warm", o)
        }
        if (i = l.closest("[data-f]")) {
          var g = i.getAttribute("data-f");
          return n("[data-f]").forEach(function(t) {
            t.classList.toggle("on", t === i)
          }), n(".vw").forEach(function(t) {
            var a = +t.getAttribute("data-i"),
              s = "all" === g || "key" === g && "1" === t.getAttribute("data-key") || "star" === g && b(a) || t.getAttribute("data-tag") === g;
            t.style.display = s ? "" : "none"
          }), void n(".vg").forEach(function(t) {
            t.style.display = n(".vw", t).some(function(t) {
              return "none" !== t.style.display
            }) ? "" : "none"
          })
        }
        if (i = l.closest("[data-psay]")) r(t.T[+i.getAttribute("data-psay")].zh, .85);
        else if (i = l.closest("[data-pvn]")) i.closest(".para").classList.toggle("vnopen");
        else if (i = l.closest("[data-pmore]")) i.closest(".para").classList.toggle("more");
        else {
          if (i = l.closest("[data-pnote]")) {
            var f = i.closest(".para");
            return f.classList.toggle("noting"), void(f.classList.contains("noting") && s("textarea", f).focus())
          }
          if (i = l.closest("[data-check]")) {
            var y = i.closest(".it"),
              x = s("textarea,input", y),
              w = s(".res", y),
              z = W(x.value).toUpperCase() === W(x.getAttribute("data-chk")).toUpperCase();
            return w.innerHTML = x.value.trim() ? z ? '<span class="ok">✓ Chính xác!</span>' : '<span class="no">Chưa khớp đáp án — so sánh với đáp án gợi ý.</span>' : "Hãy viết câu trả lời.", void(!z && x.value.trim() && s(".ans", y).classList.add("on"))
          }
          if (i = l.closest("[data-show]")) s(".ans", i.closest(".it,.wbox")).classList.toggle("on");
          else if (i = l.closest("[data-script]"))(i.closest(".qq") ? s(".script", i.closest(".qq")) : i.parentNode.nextElementSibling).classList.toggle("on");
          else if (i = l.closest("[data-tick]")) {
            var k = i.closest("tr");
            if (k.getAttribute("data-done")) return;
            var j = String(i.getAttribute("data-a")).split(",").indexOf(i.getAttribute("data-tick")) >= 0;
            if (i.classList.add(j ? "right" : "wrong"), i.textContent = j ? "✓" : "✗", !j) {
              var L = n("[data-tick]", k)[+String(i.getAttribute("data-a")).split(",")[0]];
              L.classList.add("right"), L.textContent = "✓"
            }
            k.setAttribute("data-done", j ? 1 : 0), s(".why", k).classList.add("on");
            var A = n("#bianxi tr[data-done]");
            s("#bx-score").textContent = A.filter(function(t) {
              return "1" === t.getAttribute("data-done")
            }).length + "/" + A.length
          } else {
            if (i = l.closest(".opt")) {
              var E = i.closest(".mcq");
              if (E.getAttribute("data-done")) return;
              var C = +E.getAttribute("data-a"),
                q = +i.getAttribute("data-o");
              n(".opt", E)[C].classList.add("right"), q !== C && i.classList.add("wrong"), E.setAttribute("data-done", 1), s(".why", E).classList.add("on");
              var T = E.getAttribute("data-g");
              return P[T][n(".mcq[data-g='" + T + "']").indexOf(E)] = q === C ? 1 : 0, void U()
            }
            if (i = l.closest("[data-pos]")) {
              var S = i.closest("[data-posa]");
              if (S.getAttribute("data-done")) return;
              var B = S.getAttribute("data-posa").split("/").indexOf(i.getAttribute("data-pos")) >= 0;
              return i.classList.add(B ? "right" : "wrong"), s(".res", S).innerHTML = B ? '<span class="ok">✓ Đúng!</span>' : '<span class="no">Chưa đúng — vị trí đúng là ' + S.getAttribute("data-posa") + ".</span>", S.setAttribute("data-done", 1), void s(".ans", S).classList.add("on")
            }
            if (i = l.closest("[data-bjt]")) {
              var X = i.closest("[data-bj]");
              if (X.getAttribute("data-done")) return;
              var H = t.BJ.practice[+X.getAttribute("data-bj")],
                _ = i.getAttribute("data-bjt") === H[1];
              i.classList.add(_ ? "right" : "wrong"), s(".res", X).innerHTML = _ ? '<span class="ok">✓ Đúng!</span>' : '<span class="no">Chưa đúng — đây là lỗi “' + H[1] + "”.</span>", X.setAttribute("data-done", _ ? 1 : 0), s(".ans", X).classList.add("on");
              var M = n("[data-bj][data-done]");
              s("#bj-score").textContent = M.filter(function(t) {
                return "1" === t.getAttribute("data-done")
              }).length + "/" + M.length
            } else if (i = l.closest(".bjw")) {
              var N = i.closest("[data-bj]"),
                K = t.BJ.practice[+N.getAttribute("data-bj")],
                I = i.textContent;
              if (N.getAttribute("data-done")) return;
              var D = I === K[1];
              i.classList.add("hit"), s(".res", N).innerHTML = D ? '<span class="ok">✓ Đúng chỗ sai!</span>' : '<span class="no">Chưa đúng — từ dùng sai là “' + K[1] + "”.</span>", N.setAttribute("data-done", D ? 1 : 0), s(".ans", N).classList.add("on");
              var J = n("[data-bj][data-done]");
              s("#bj-score").textContent = J.filter(function(t) {
                return "1" === t.getAttribute("data-done")
              }).length + "/" + J.length
            } else {
              if (i = l.closest("[data-htab]")) {
                var R = i.getAttribute("data-htab");
                return n("[data-htab]").forEach(function(t) {
                  t.classList.toggle("on", t === i)
                }), s("#h-l").hidden = "l" !== R, void(s("#h-r").hidden = "r" !== R)
              }(i = l.closest("[data-act]")) && $(i.getAttribute("data-act"), i)
            }
          }
        }
      }
    }), document.addEventListener("input", function(a) {
      var n, i, e = a.target;
      if (e.hasAttribute("data-note")) {
        n = e.getAttribute("data-note"), (i = e.value).trim() ? g[n] = i : delete g[n], c("notes", g), V();
        var l = e.getAttribute("data-note");
        if (/^p\d+$/.test(l)) {
          var d = s('[data-pnote="' + l.slice(1) + '"]');
          d && d.classList.toggle("hasnote", !!e.value.trim())
        }
      }
      "draft" === e.id && (c("draft", e.value), J()), "draft2" === e.id && (c("draft2", e.value), s("#draft2-cnt").innerHTML = "Đã viết <b>" + H(e.value) + "</b> chữ Hán / mục tiêu ≈" + t.W.exam.target), "TEXTAREA" !== e.tagName || e.hasAttribute("data-note") || "draft" === e.id || "draft2" === e.id || (e.style.height = "auto", e.style.height = e.scrollHeight + "px")
    }), document.addEventListener("change", function(t) {
      var a = t.target;
      if (a.hasAttribute("data-wchk")) {
        var s = e("wchk", {});
        s[a.getAttribute("data-wchk")] = a.checked, c("wchk", s)
      }
      if (a.hasAttribute("data-hw")) {
        var n = e("hw", {});
        n[a.getAttribute("data-hw")] = a.checked, c("hw", n)
      }
    }), document.addEventListener("keydown", function(t) {
      "Escape" === t.key && (O(), $("book-close"))
    }),
    function() {
      if ("IntersectionObserver" in window) {
        var t = new IntersectionObserver(function(t) {
          t.forEach(function(t) {
            t.isIntersecting && n("[data-toc]").forEach(function(a) {
              a.classList.toggle("on", a.getAttribute("data-toc") === t.target.id)
            })
          })
        }, {
          rootMargin: "-30% 0px -60% 0px"
        });
        n("section.sec").forEach(function(a) {
          t.observe(a)
        }), document.addEventListener("click", function(t) {
          t.target.closest("#dim") && $("book-close")
        })
      }
    }()
}();