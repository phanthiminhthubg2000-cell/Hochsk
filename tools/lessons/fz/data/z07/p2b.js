L.G = [
  { id: "g1", grp: 2, word: "", zh: "假设复句", py: "jiǎshè fùjù", tag: "综合注释 1 · Câu phức giả thiết",
    mean: "Vế trước nêu <b>điều kiện giả thiết</b>, vế sau nói <b>kết quả</b> sẽ xuất hiện trong điều kiện đó. Vế sau có thể là câu trần thuật, câu hỏi hoặc câu phản vấn. Từ nối thường đi thành cặp, cũng có thể chỉ dùng một.<br><span class='zh'>如果 / 要是 / 倘若 / 假如</span> nghĩa cơ bản như nhau: <span class='zh'>要是</span> khẩu ngữ, <span class='zh'>倘若</span> văn viết, <span class='zh'>如果</span> phổ biến nhất. Đơn âm <span class='zh'>如 / 倘 / 若</span> thường dùng trong văn viết.",
    forms: ["如果 / 要是 / 假如 / 倘若……（的话），(S) 就 / 那 / 那么……", "S + 要是 / 假如……，就……", "Kết quả，如果……（的话）。 (bổ sung ở vế sau)", "若……，(请)…… (văn viết)"],
    ex: [["<u>如果</u>你们谈得高兴<u>的话</u>，他<u>就</u>可能留你吃饭。", ""], ["他们<u>假如</u>谈到“外地人”，<u>就</u>可能掩饰不住自己的轻视。", "", 1], ["<u>假若</u>把所有的事务和关系都实用化，<u>那么</u>，这种务实精神也会变味儿。", "", 1], ["<u>要是</u>天气太热，你<u>就</u>可以不参加了吗？", ""], ["他<u>要是</u>这么自私，我们怎么能跟他合作呢？", ""], ["可你<u>若</u>真要留下来，<u>那</u>就麻烦了。", "", 1], ["<u>倘若</u>他们找到了证据，<u>那</u>后果将不堪设想。", ""], ["我们也可以下一次再谈，<u>如果</u>时间太紧（<u>的话</u>）。", ""]],
    tips: ["<span class='zh'>如果……的话</span> — 的话 có thể bỏ.", "<span class='zh'>就</span> đứng sau chủ ngữ vế sau; <span class='zh'>那 / 那么</span> đứng đầu vế sau.", "Văn viết trang trọng: <span class='zh'>若有问题，请即告知。</span>"],
    practice: { q: "在括号里加上表示假设关系的关联词", type: "complete", items: [
      ["（　）没有你的消息，你家人会很着急的。", "如果没有你的消息，你家人会很着急的。"],
      ["（　）发生特殊情况，（　）马上向上级报告。", "如果发生特殊情况，就马上向上级报告。"],
      ["你（　）有诚意，我们可约时间面谈。", "你若有诚意，我们可约时间面谈。"],
      ["这事儿我们也可以在酒吧里谈，（　）在公司里谈不方便的话。", "这事儿我们也可以在酒吧里谈，如果在公司里谈不方便的话。"],
      ["（　）有可能，我必争取。", "若有可能，我必争取。"]] } },
  { id: "g2", grp: 1, word: "唯独", zh: "唯独", py: "wéidú", tag: "综合注释 2 · Phó từ",
    mean: "<span class='zh'>唯独</span> (phó từ) = “chỉ, riêng”: so sánh cá biệt với số đông, <b>nhấn mạnh tính đặc biệt</b> của người / vật sau nó; sau thường là danh từ / cụm danh từ.",
    forms: ["(Mọi người / mọi thứ đều……)，唯独 + N + ……"],
    ex: [["可能他们会轻视外地人，可<u>唯独</u>不敢轻视北京人。", "", 1], ["这些人都不可靠，<u>唯独</u>他是可靠的。", ""], ["别的事我都可以不计较，<u>唯独</u>这件事，他非得给我说清楚不可。", ""], ["大家都愿意去，<u>唯独</u>她不愿意。", ""], ["这种东西哪儿都没有，<u>唯独</u>在前门能买到。", ""]],
    tips: ["Vế trước thường có <span class='zh'>都</span> (tất cả), vế sau dùng 唯独 nêu ngoại lệ."],
    practice: { q: "用“唯独”改写句子", items: [
      ["她觉得别人的意见都不对，只有自己的看法是正确的。", "她觉得别人的意见都不对，唯独自己的看法是正确的。"],
      ["别的事情都可以暂时不做，只有这件事是非做不可的。", "别的事情都可以暂时不做，唯独这件事是非做不可的。"],
      ["其他方面问题都不大，只有这个难题他需要花费大量时间去解决。", "其他方面问题都不大，唯独这个难题他需要花费大量时间去解决。"],
      ["别的事情他都可以听父母的，只是工作的问题，他希望由自己选择。", "别的事情他都可以听父母的，唯独工作的问题，他希望由自己选择。"]] } },
  { id: "g3", grp: 2, word: "前者", zh: "前者 / 后者", py: "qiánzhě / hòuzhě", tag: "综合注释 3 · Đại từ",
    mean: "<span class='zh'>前者</span> / <span class='zh'>后者</span> (đại từ, văn viết): lần lượt chỉ <b>cái trước / cái sau</b> trong hai sự vật đã nêu ở trên, để <b>tránh lặp lại</b>.",
    forms: ["A 和 B……，前者……，后者……"],
    ex: [["北京的做法靠道德教育，上海的做法靠管理。<u>前者</u>基于理论，<u>后者</u>基于实际。", "", 1], ["学汉语和学英语都不容易，<u>前者</u>难在发音和汉字，<u>后者</u>难在语法。", ""], ["高山值得去参观，大海值得去欣赏，<u>前者</u>与<u>后者</u>相比，我更希望去看看大海。", ""], ["咖啡和茶对我来说，都是一天也不能少的“朋友”，相比之下，我更喜欢<u>后者</u>。", ""], ["大伟和小张在体育上各有长处，<u>前者</u>擅长跳高，<u>后者</u>擅长短跑。", ""]],
    tips: ["Chỉ dùng khi phía trước đã nêu <b>hai</b> sự vật."],
    practice: { q: "用“前者”或“后者”替换句子中画线的词", items: [
      ["手机和电脑都是现代人离不开的工具，对许多人来说，<u>手机</u>更是日夜随身的“伴侣”。", "……对许多人来说，前者更是日夜随身的“伴侣”。"],
      ["水和空气都是最宝贵的，<u>水</u>被污染了，我们的健康受到威胁，<u>空气</u>被污染了，我们的生命也没有安全保障。", "……前者被污染了，我们的健康受到威胁，后者被污染了，我们的生命也没有安全保障。"],
      ["老人和小孩都应该得到社会的保护，<u>老人</u>为社会做过极大贡献，我们应该照顾好他们；<u>孩子</u>是我们将来的希望，我们也应该照顾好他们。", "……前者为社会做过极大贡献，……后者是我们将来的希望，……"],
      ["继续上学还是开始工作？考虑到家庭的经济情况，我选择了<u>开始工作</u>，放弃了继续上学的打算。", "……我选择了后者，放弃了前者。"]] } },
  { id: "g4", grp: 2, word: "何等", zh: "何等", py: "héděng", tag: "综合注释 4 · Đại từ nghi vấn",
    mean: "<span class='zh'>何等</span> (đại từ nghi vấn, văn viết) = “<b>khác thường, biết bao, xiết bao</b>” (= 多么), dùng trong <b>câu cảm thán</b>.",
    forms: ["S + 何等 + Adj ！"],
    ex: [["这种精神<u>何等</u>可贵！", "", 1], ["有这样的孩子，父母该<u>何等</u>欣喜！", ""], ["大好河山，<u>何等</u>壮丽！", ""], ["在那个饥荒的年代，人们的生活<u>何等</u>艰难。", ""]],
    tips: ["Trang trọng hơn <span class='zh'>多么</span>; hay gặp trong văn nghị luận, diễn văn."],
    practice: { q: "用“何等”完成句子", type: "complete", items: [
      ["他们有纯净的空气，绿色的田野，身边有美丽的小动物，生活（　）！", "生活何等美好！"],
      ["我们可以想象，失去了家园，他们会（　）！", "他们会何等痛苦！"],
      ["穿着美丽的结婚礼服，手挽着心爱的人走上红色的地毯，这样的婚礼（　）！", "这样的婚礼何等浪漫！"]] } },
  { id: "g5", grp: 2, word: "", zh: "一……百……", py: "yī … bǎi …", tag: "综合注释 5 · Cấu trúc bốn chữ",
    mean: "<span class='zh'>一……百……</span>: sau 一 và 百 thêm tính từ hoặc động từ <b>đơn âm tiết</b> (cùng một từ hoặc hai từ liên quan) — nếu tình huống đầu xảy ra thì <b>hàng loạt tình huống sau cũng có hiệu quả tương tự</b>.",
    forms: ["一 + A + 百 + A / B"],
    ex: [["任何做法和作风都不是<u>一好百好</u>的。", "", 1], ["一呼百应 · 一糟百糟 · 一顺百顺 · 一了百了 · 一荣百荣 · 一错百错 · 一解百解", ""]],
    tips: ["一呼百应: một người hô trăm người hưởng ứng · 一了百了: một việc xong thì mọi việc đều xong."],
    practice: { q: "说明下面句子里“一……百……”构成的四字词语的意思", items: [
      ["扫清这个障碍，这项工程就一顺百顺了。", "一顺百顺：这个障碍解决了，后面所有的事情都会顺利。"],
      ["搞清楚这个问题，这笔账就一清百清了。", "一清百清：这个问题清楚了，整笔账就全都清楚了。"],
      ["一定要小心，一旦这个数字错了，就一错百错了。", "一错百错：这一个数字错了，后面所有的都会跟着错。"]] } }
];
L.BX = {
  grp: 2, word: "", cols: ["如果 / 假如……就……", "只要……就……"], pair: "如果 — 只要",
  same: ["Đều có thể đi với <span class='zh'>就</span> ở vế sau, nêu “điều kiện → kết quả”.", "如果明天下雨，我们就不去了。/ 只要明天不下雨，我们就去。"],
  diff: [
    ["<b>Giả thiết</b>: điều có thể xảy ra hoặc không, thậm chí trái thực tế; vế sau có thể là câu hỏi.", "如果我是你，我就不去了。", "<b>Điều kiện đủ</b>: chỉ cần có điều kiện này là đạt kết quả (nhấn mạnh tính dễ, đủ): <span class='zh'>只要努力，就能学好。</span>"],
    ["Có thể thêm <span class='zh'>的话</span>, có thể đặt ở vế sau.", "", "Không dùng <span class='zh'>的话</span>; không đặt ở vế sau."]
  ],
  task: { q: "判断正误", cols: ["√ 对", "× 错"], sample: false, items: [
    ["如果我是你，我就接受这份工作。", 0, "Giả thiết trái thực tế → 如果."], ["只要我是你，我就接受这份工作。", 1, "Không phải điều kiện đủ → dùng 如果."], ["你可以先走，如果有急事的话。", 0, "Đúng: 如果 ở vế sau bổ sung."], ["只要努力学习，就一定能通过考试。", 0, "Đúng."]] }
};
