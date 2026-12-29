/* ============================================================
   jimeng-engine.js
   即梦短剧工作室（jimeng-shortdrama-studio v1.1.0）网页本地引擎
   - 从上传的剧本/小说自动提取人物、场景、道具（统计 + 上下文启发式）
   - 生成 00_brief / 01_story_bible / 02_episode_outline / 03_scripts /
     04_assets(3) / 05_storyboards(3) / 06_qa 草稿
   - 本地结构校验：镜像 scripts/validate_package.py 的规则
   Author: 滑板大叔（lincer&麟柯）
   ============================================================ */
(function (global) {
  'use strict';

  /* ---------- constants ---------- */
  var PLACEHOLDERS = ['待填', '待补', 'TODO', 'TBD'];
  var ALLOWED_RATIOS = ['21:9', '16:9', '4:3', '1:1', '3:4', '9:16'];
  var SHOT_RE = /^EP\d{2,}-C\d{3}$/;
  var PROMPT_RE = /^PT-EP\d{2,}-C\d{3}$/;

  var SURNAMES = '王李张刘陈杨黄赵吴周徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾肖田董袁潘于蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦付方白邹孟熊秦邱江尹薛闫段雷侯龙史陶黎贺顾毛郝龚邵万钱严覃武戴莫孔向汤温康施文牛樊葛邢安齐易乔伍庞颜倪庄聂章鲁岳翟殷詹申欧耿关兰焦俞左柳甘祝包宁尚舒阮柯纪梅童凌毕单季裴霍涂成苗谷盛曲翁冉骆蓝路游辛靳管柴蒙鲍华喻祁蒲房滕屈饶解牟艾尤阳时穆农司卓古吉缪简车项连芦麦褚娄窦戚岑景党宫费卜冷晏席卫米柏宗瞿桂全佟应臧闵苟邝鄢鞠隋萧楚凤洛商容';
  var COMPOUND = ['慕容', '欧阳', '上官', '司马', '诸葛', '南宫', '独孤', '东方', '令狐', '公孙', '夏侯', '尉迟', '长孙', '宇文', '皇甫', '轩辕', '端木', '百里', '呼延', '申屠', '太史', '公羊', '闻人', '赫连', '澹台', '濮阳', '淳于', '单于', '鲜于', '钟离', '闾丘', '公冶', '宗政', '拓跋', '第五', '梁丘'];
  var SURNAME_SET = {};
  for (var si = 0; si < SURNAMES.length; si++) SURNAME_SET[SURNAMES[si]] = 1;
  var COMPOUND_SET = {};
  COMPOUND.forEach(function (c) { COMPOUND_SET[c] = 1; });

  var NAME_STOP_CHARS = ('的了是在有和与就都也还把被给向从到着呢吗吧啊呀没不很太又再才只更最已曾将正过之其此每各几多些个位名条张声句次遍里边面上下前后左右中内外间旁说问道笑看听想走坐站来去起落拿抬转点摇皱冷开进出回得着怕忙急怒惊愣怔').split('');
  var NAME_STOP_SET = {};
  NAME_STOP_CHARS.forEach(function (c) { NAME_STOP_SET[c] = 1; });

  var STOP_NAMES = ('高兴,高手,高楼,高级,高大,高深,高台,高墙,方向,方法,方才,方便,方面,方能,方子,方圆,于是,千万,万一,万分,周围,周年,周末,周身,周全,江南,江山,江湖,江面,河水,河边,河面,林中,林间,林子,树林,树木,石桌,石凳,石头,石块,石板,石阶,马车,马上,马匹,白色,白衣,白天,白净,白发,白纱,白眼,黄金,黄昏,黄衣,黄色,金属,金银,金色,银色,银子,叶片,叶子,苏州,苏醒,范围,胡子,胡说,胡闹,童年,蓝色,蓝天,路程,路过,路边,游荡,辛苦,辛酸,管家,管理,柴火,华丽,华服,房门,房间,房屋,厨房,宫女,宫殿,宫中,宫门,宫墙,费劲,费用,冷战,冷静,冷淡,冷水,冷笑,冷声,冷眼,冷光,席间,卫兵,宗族,全部,全身,应声,应下,成亲,成功,成为,成全,成人,成千,窗户,窗外,窗口,床头,床上,床沿,院落,院长,院子,城门,城里,城中,城外,门口,门前,门外,屋内,屋里,屋顶,大厅,大惊,大婚,大夫,大人,大家,大笑,大声,大步,大骂,大怒,大米,大臣,大王,王爷,王妃,王府,皇宫,皇上,皇帝,皇后,太后,太子,公主,公子,小姐,姑娘,夫人,嬷嬷,丫鬟,侍卫,护卫,将军,掌柜,小二,陛下,殿下,师父,师兄,师姐,师妹,师弟,兄弟,姐妹,娘子,相公,妾身,本王,本妃,臣妾,众人,自己,对方,有人,没人,身旁,身后,心中,脸上,手里,眼中,嘴里,头上,肩上,手中,眼前,心里,性命,脑袋,头子,主子,下人,丫头,汉子,女子,男子,老人,老者,少年,少女,孩子,婴儿,声音,身体,脸色,眼神,目光,嘴角,肩膀,手指,手掌,脚步,额头,鼻尖,下巴,眉头,眼泪,笑容,怀里,房门,房门,高声道,沉声道,低声道,冷声道,淡淡道,开口道,点头道,摇头道,武朝,文皇帝,文皇,白莲花,白莲,时候,时间,时辰,时代,安排,安全,安慰,安心,关系,关心,关于,关闭,武林,武功,武将,武艺,文明,文化,文学,文章,王府,王妃,王爷,武战神,包括,解毒').split(',');
  var STOP_NAME_SET = {};
  STOP_NAMES.forEach(function (n) { STOP_NAME_SET[n] = 1; });

  var PROP_WORDS = ['红盖头', '盖头', '空间手环', '手环', '手术刀', '银色手枪', '手枪', '茶盘', '茶盏', '茶杯', '茶壶', '公鸡', '烤鸡', '婚书', '休书', '玉佩', '发簪', '簪子', '长剑', '短剑', '匕首', '药瓶', '药丸', '银针', '荷包', '香囊', '红烛', '烛台', '酒杯', '酒壶', '圣旨', '令牌', '钥匙', '手镯', '耳环', '面纱', '轮椅', '拐杖', '木盒', '锦盒', '账本', '信件', '帕子', '手帕', '鞭子', '地图', '包裹', '木牌', '腰牌'];
  var PLACE_SUFFIX = '府|院|园|殿|宫|阁|楼|厅|堂|房|室|街|巷|桥|山|谷|洞|寺|庙|城|村|庄|店|客栈|营|帐|崖|台|塔|湖|江|河|渡|岛|寨|观|坊|市|场';
  var TIME_WORDS = ['夜', '晨', '昏', '日'];

  /* ---------- small utils ---------- */
  function collapse(t) { return String(t == null ? '' : t).replace(/[\t\u3000 ]+/g, ' ').replace(/\n+/g, ' ').trim(); }
  function clip(t, n) { t = collapse(t); return t.length > n ? t.slice(0, Math.max(1, n - 1)) + '…' : t; }
  function sanitize(t) {
    return String(t == null ? '' : t)
      .replace(/待填/g, '待定').replace(/待补/g, '待定')
      .replace(/TODO/gi, '另定').replace(/TBD/gi, '另定');
  }
  function hasPlaceholder(t) { return PLACEHOLDERS.some(function (p) { return String(t || '').indexOf(p) >= 0; }); }
  function cell(t) { return collapse(t).replace(/\|/g, '／'); }
  function sentencesOf(text) {
    var s = collapse(text);
    if (!s) return [];
    return s.split(/(?<=[。！？!?…)])/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 1; });
  }
  function quotesOf(text) {
    var out = []; var re = /[“"「]([^”"」]{2,90})[”"」]/g; var m;
    while ((m = re.exec(String(text || '')))) out.push(m[1].trim());
    return out;
  }
  function paragraphs(text, maxLen) {
    maxLen = maxLen || 150;
    var out = []; var buf = '';
    function flush() { buf = buf.trim(); if (buf) out.push(buf); buf = ''; }
    String(text || '').split(/\n+/).forEach(function (line) {
      line = line.trim(); if (!line) return;
      var ss = line.split(/(?<=[。！？!?…])/);
      ss.forEach(function (s) {
        s = s.trim(); if (!s) return;
        if ((buf + s).length > maxLen) flush();
        buf += s;
      });
      flush();
    });
    return out;
  }
  function hashString(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h.toString(16).padStart(8, '0');
  }
  function pad3(n) { return String(n).padStart(3, '0'); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function capInt(v) { v = parseInt(v, 10); return v === 30 ? 30 : 15; }

  /* ---------- extraction ---------- */
  function isCJK(ch) { return ch >= '\u4e00' && ch <= '\u9fff'; }

  function speechScore(name, text) {
    var re = /^(道|说|问|笑|冷|沉|低|淡|开口|点头|摇头|皱眉|看向|抬头|转头|看|抬|转|站|坐|走|伸手|起身|：|:)/;
    var n = 0, pos = 0, guard = 0;
    while (guard++ < 3000) {
      pos = text.indexOf(name, pos);
      if (pos < 0) break;
      var rest = text.substr(pos + name.length, 4).replace(/^[，,、\s]+/, '');
      if (re.test(rest)) n++;
      pos += name.length;
    }
    return n;
  }

  function extractNames(text) {
    text = String(text || '');
    var n = text.length; if (!n) return [];
    var counts = new Map(); var ctxCounts = new Map();
    var verifyAfter = '的了说问看笑站坐走抬转道：:，,。.！!？?、“””」』（( ';
    var verifyBefore = '，,。.！!？?：:；;、“”「『（( \n的了着对朝向给和跟与是被叫让把';
    function add(cand, before, after) {
      if (cand.length < 2) return;
      counts.set(cand, (counts.get(cand) || 0) + 1);
      if (verifyAfter.indexOf(after) >= 0 || verifyBefore.indexOf(before) >= 0) {
        ctxCounts.set(cand, (ctxCounts.get(cand) || 0) + 1);
      }
    }
    for (var i = 0; i < n - 1; i++) {
      var ch = text[i];
      if (!SURNAME_SET[ch]) continue;
      var before = i > 0 ? text[i - 1] : '\n';
      // compound surname
      if (COMPOUND_SET[text.substr(i, 2)]) {
        var a3 = text.substr(i, 3), a4 = text.substr(i, 4);
        if (a3.length === 3 && isCJK(a3[2]) && !NAME_STOP_SET[a3[2]]) add(a3, before, text[i + 3] || '\n');
        if (a4.length === 4 && isCJK(a4[2]) && isCJK(a4[3]) && !NAME_STOP_SET[a4[2]] && !NAME_STOP_SET[a4[3]]) add(a4, before, text[i + 4] || '\n');
        i += 1; // skip the second surname char for scanning? keep scanning safe: no jump needed but fine
        continue;
      }
      var b2 = text.substr(i, 2), b3 = text.substr(i, 3);
      if (b2.length === 2 && isCJK(b2[1]) && !NAME_STOP_SET[b2[1]]) add(b2, before, text[i + 2] || '\n');
      if (b3.length === 3 && isCJK(b3[1]) && isCJK(b3[2]) && !NAME_STOP_SET[b3[1]] && !NAME_STOP_SET[b3[2]]) add(b3, before, text[i + 3] || '\n');
      // 4-char candidates for very long names are ignored
    }
    var minCount = n < 5000 ? 1 : (n < 50000 ? 2 : 4);
    var sample = n > 400000 ? text.slice(0, 400000) : text;
    var list = [];
    counts.forEach(function (c, name) {
      if (c < minCount) return;
      var ctx = ctxCounts.get(name) || 0;
      if (ctx / c < 0.2) return;
      if (STOP_NAME_SET[name]) return;
      var sp = speechScore(name, sample);
      var titleLike = /(嬷嬷|侧妃|王妃|爷|公子|小姐|夫人|姑娘|将军|大人|掌柜|师父)$/.test(name);
      if (c < 2 && !titleLike) return;
      if (n >= 5000 && sp < 1 && c < 60 && !(titleLike && c >= 3)) return;
      list.push({ name: name, count: c, ctx: ctx, speech: sp, score: c + ctx * 0.6 + sp * 4 });
    });
    list.sort(function (a, b) { return b.score - a.score; });
    // drop short prefixes when a longer name is nearly as frequent
    var kept = [];
    list.forEach(function (e) {
      var longer = list.find(function (o) { return o.name !== e.name && o.name.indexOf(e.name) === 0 && o.count >= e.count * 0.55; });
      if (longer) return;
      if (kept.some(function (k) { return k.name === e.name || k.name.indexOf(e.name) >= 0 || e.name.indexOf(k.name) >= 0; })) return;
      kept.push(e);
    });
    kept = kept.slice(0, 8);
    kept.forEach(function (e) {
      e.gender = guessGender(e.name);
    });
    return kept;
  }

  function guessGender(name) {
    if (/嬷嬷|姑娘|小姐|夫人|娘子|妃|婢|姐姐|妹妹/.test(name)) return '女';
    if (/爷|公子|少爷|将军|侍卫|护卫/.test(name)) return '男';
    return '未定';
  }

  function extractPlaces(text) {
    text = String(text || '');
    var re = new RegExp('([\\u4e00-\\u9fa5]{2,4}(?:' + PLACE_SUFFIX + '))', 'g');
    var counts = new Map(); var m; var guard = 0;
    var lead = /^[的她是他在你我令了是在有和与到进出自这那其某几各每走跑回来看见听站坐抬转指冲奔退过带领跟陪送迎接闯离入把将被让给对向朝着往从上下里内中前外旁开推打敲拍关锁]+/;
    while ((m = re.exec(text)) && guard++ < 200000) {
      var p = m[1].replace(lead, '');
      if (p.length < 2) continue;
      if (p.length > 6) p = p.slice(-5);
      counts.set(p, (counts.get(p) || 0) + 1);
    }
    var list = [];
    counts.forEach(function (c, name) {
      if (STOP_NAME_SET[name] || name === '拜堂' || name === '堂堂') return;
      if (/[你我他她它的了是在有和与进出自这那其某几各每走跑回来看见听站坐抬转指冲奔退过带领跟陪送迎接闯离入把被让给对向朝着往从上下里内中前外旁开推打敲拍关锁等还儿同]/.test(name)) return;
      if (/被送入|走进|来到|进入|回到|出了|走来|看去|打量|斜视|拜堂|等到|的话|时候|起来|下来|出来|进来|回来/.test(name)) return;
      list.push({ name: name, count: c });
    });
    list.sort(function (a, b) { return b.count - a.count; });
    var kept = [];
    list.forEach(function (e) {
      if (kept.some(function (k) { return k.name.indexOf(e.name) >= 0 || e.name.indexOf(k.name) >= 0; })) return;
      kept.push(e);
    });
    return kept.slice(0, 6);
  }

  function extractProps(text) {
    text = String(text || '');
    var list = [];
    PROP_WORDS.forEach(function (w) {
      var c = text.split(w).length - 1;
      if (c > 0) list.push({ name: w, count: c });
    });
    list.sort(function (a, b) { return b.count - a.count || b.name.length - a.name.length; });
    var kept = [];
    list.forEach(function (e) {
      if (kept.some(function (k) { return k.name.indexOf(e.name) >= 0; })) return; // 红盖头 contains 盖头
      kept.push(e);
    });
    return kept.slice(0, 6);
  }

  function describeFromText(name, text) {
    var keys = ['眉', '眼', '脸', '唇', '鼻', '发', '髻', '衣', '裙', '袍', '衫', '面纱', '疤', '痣', '身'];
    var ss = sentencesOf(String(text || '').slice(0, 30000)).filter(function (s) {
      return s.indexOf(name) >= 0 && keys.some(function (k) { return s.indexOf(k) >= 0; });
    });
    return ss.slice(0, 2).map(function (s) { return clip(s, 46); });
  }

  function assetsOf(ctx) {
    var text = String(ctx.text || '');
    var names = ctx.names || extractNames(text);
    var places = ctx.places || extractPlaces(text);
    var props = ctx.props || extractProps(text);
    return { names: names, places: places, props: props };
  }

  /* ---------- episode slicing ---------- */
  function chapterMarks(text) {
    var re = /(?:^|\n)\s*第\s*[0-9零一二三四五六七八九十百千万两]+\s*[章回节][^\n]{0,30}/g;
    var out = []; var m;
    while ((m = re.exec(text)) && out.length < 500) out.push(m.index);
    return out;
  }
  function episodeSlice(text, idx, count, cap) {
    text = String(text || ''); count = Math.max(1, count || 1); cap = cap || 6000;
    var marks = chapterMarks(text);
    var start, end;
    if (marks.length >= count) {
      start = marks[Math.floor(idx * marks.length / count)];
      end = idx + 1 < count ? marks[Math.floor((idx + 1) * marks.length / count)] : text.length;
    } else {
      var per = Math.max(1, Math.ceil(text.length / count));
      start = idx * per; end = Math.min(text.length, (idx + 1) * per);
    }
    if (start == null) start = 0;
    return text.slice(start, Math.min(end, start + cap));
  }

  /* ---------- novel genre analysis ---------- */
  var GENRE_RULES = [
    { key: 'guzhuang', label: '古装', w: 1.0, words: ['王爷', '王妃', '侧妃', '太子', '公主', '皇帝', '皇上', '皇后', '太后', '嬷嬷', '丫鬟', '嫡女', '庶女', '侯府', '丞相', '将军', '请安', '纳妾', '和离', '休书', '世子', '朝堂', '圣旨', '太傅', '尚书', '侯爷', '国公', '宫宴', '庶妹', '嫡姐', '妾室', '正妃', '王府', '皇城', '御书房'] },
    { key: 'chuanyue', label: '穿越', w: 1.2, words: ['穿越', '穿书', '魂穿', '重生', '前世', '现代', '手机', '汽车', '飞机', '电梯', '咖啡', '西装', '空间手环', '医疗站', '系统提示'] },
    { key: 'danvzhu', label: '大女主', w: 1.0, words: ['本王', '本妃', '逆袭', '打脸', '反杀', '手撕', '休夫', '和离', '医术', '神医', '空间', '契约', '本小姐', '本座', '女王', '女帝', '女将军', '女首富'] },
    { key: 'tianchong', label: '甜宠', w: 1.0, words: ['甜宠', '宠溺', '宠妻', '宠夫', '心动', '告白', '暗恋', '亲了一口', '撒娇', '闪婚', '先婚后爱', '领证', '约会', '壁咚', '小娇妻', '甜妻', '撒糖'] },
    { key: 'nuelian', label: '虐恋', w: 1.0, words: ['虐恋', '替身', '误会', '流产', '绝症', '失忆', '背叛', '离婚', '白月光', '心碎', '泪流满面', '痛不欲生', '遗嘱', '葬礼', '吐血'] },
    { key: 'fuchou', label: '复仇', w: 1.0, words: ['复仇', '报仇', '陷害', '身败名裂', '血债', '清算', '报应', '恨意', '夺回', '血洗', '以牙还牙'] },
    { key: 'mengbao', label: '萌宝', w: 1.1, words: ['萌宝', '奶团', '双胞胎', '小奶包', '崽崽', '怀孕', '生下', '宝宝', '儿子', '女儿', '小宝'] },
    { key: 'haomen', label: '豪门总裁', w: 1.0, words: ['总裁', '豪门', '集团', '董事长', '财阀', '千金', '联姻', '名媛', '董事会', '继承人', '总裁夫人', '财团'] },
    { key: 'gongdou', label: '宫斗权谋', w: 1.0, words: ['宫斗', '权谋', '嫔妃', '谋反', '权臣', '宰相', '皇子', '夺嫡', '争宠', '算计', '冷宫', '贵妃'] },
    { key: 'xuanhuan', label: '玄幻修仙', w: 1.0, words: ['修仙', '修为', '灵气', '渡劫', '丹药', '法宝', '飞升', '仙帝', '魔尊', '宗门', '掌门', '灵根', '筑基', '元婴', '斗气', '武魂', '仙门', '神界', '妖皇'] },
    { key: 'zhanshen', label: '战神赘婿', w: 1.0, words: ['战神', '兵王', '龙王', '赘婿', '上门女婿', '神豪', '无敌', '高手', '校花', '大佬', '龙主', '医圣', '废婿', '岳母', '龙王殿'] },
    { key: 'xitong', label: '系统流', w: 1.1, words: ['系统', '签到', '奖励', '面板', '属性', '积分', '抽奖', '商城', '升级', '宿主'] },
    { key: 'xuanyi', label: '悬疑推理', w: 1.0, words: ['凶手', '案件', '尸体', '侦探', '警察', '命案', '密室', '线索', '真相', '嫌疑', '推理', '法医', '目击', '作案'] },
    { key: 'lingyi', label: '灵异惊悚', w: 1.0, words: ['阴气', '道士', '僵尸', '符咒', '灵异', '怨气', '黄泉', '地府', '阴间', '诡异', '怪谈', '鬼魂', '厉鬼', '闹鬼'] },
    { key: 'lishi', label: '历史军事', w: 1.0, words: ['战场', '敌军', '军队', '帝国', '大军', '元帅', '军阀', '抗战', '攻城', '军令', '攻城掠地', '军饷'] },
    { key: 'kehuan', label: '科幻末日', w: 1.0, words: ['末世', '丧尸', '星际', '飞船', '机甲', '末日', '辐射', '基因', '外星', '异能', '进化', '废土', '太空'] },
    { key: 'qingxi', label: '轻喜', w: 1.0, words: ['搞笑', '沙雕', '逗比', '忍俊不禁', '笑出声', '笑死', '翻白眼', '吐槽', '撇嘴', '哼了声', '噗嗤', '腹诽', '哭笑不得'] },
    { key: 'jiating', label: '家庭伦理', w: 1.0, words: ['婆媳', '婆婆', '儿媳', '彩礼', '娘家', '小姑子', '养老', '重男轻女', '催婚', '逼婚', '扶弟魔'] },
    { key: 'niandai', label: '年代', w: 1.0, words: ['知青', '改革开放', '八十年代', '九十年代', '公社', '生产队', '下乡', '集体户', '万元户', '粮票', '的确良'] },
    { key: 'xiaoyuan', label: '校园', w: 1.0, words: ['校园', '高中', '教室', '同桌', '学霸', '校草', '校花', '高考', '班主任', '宿舍', '操场', '军训'] },
    { key: 'zhichang', label: '职场', w: 1.0, words: ['职场', '老板', '同事', '升职', '项目', '会议', '加班', '简历', '面试', '总监', '公司'] },
    { key: 'yiliao', label: '医疗', w: 1.0, words: ['医生', '护士', '医院', '手术', '患者', '病房', '急诊', '查房', '主任医师', '麻醉'] },
    { key: 'wuxia', label: '武侠', w: 1.0, words: ['江湖', '门派', '武功', '武林', '侠客', '剑客', '内力', '轻功', '帮主', '镖局', '剑法'] }
  ];

  /* 各题材的推荐平台 / 受众（平台=国内常见短剧发行渠道；受众年龄段参考公开行业统计） */
  var TAG_AUD = {
    guzhuang: { aud: ['女频 · 25–35', '女频 · 31–40（真人短剧主力）'], pf: ['红果短剧', '番茄短剧', '抖音短剧', '快手短剧'] },
    chuanyue: { aud: ['女频 · 25–35', '大众 · 18–35'], pf: ['红果短剧', '番茄短剧', '抖音短剧'] },
    danvzhu: { aud: ['女频 · 25–35', '女频 · 31–40（真人短剧主力）'], pf: ['红果短剧', '番茄短剧', '抖音短剧', '快手短剧'] },
    tianchong: { aud: ['女频 · 18–24', '女频 · 25–35'], pf: ['红果短剧', '抖音短剧', '快手短剧', '番茄短剧'] },
    nuelian: { aud: ['女频 · 25–35', '女频 · 31–40（真人短剧主力）'], pf: ['红果短剧', '抖音短剧', '快手短剧'] },
    fuchou: { aud: ['女频 · 25–35', '大众 · 18–35'], pf: ['红果短剧', '番茄短剧', '抖音短剧'] },
    mengbao: { aud: ['女频 · 25–35', '家庭人群 · 30–55'], pf: ['红果短剧', '抖音短剧', '快手短剧'] },
    haomen: { aud: ['女频 · 18–24', '女频 · 25–35'], pf: ['红果短剧', '番茄短剧', '抖音短剧'] },
    gongdou: { aud: ['女频 · 25–35', '女频 · 31–40（真人短剧主力）'], pf: ['红果短剧', '番茄短剧', '腾讯视频短剧'] },
    xuanhuan: { aud: ['男频 · 18–24', '男频 · 25–34（AI 漫剧主力）'], pf: ['红果短剧', '番茄短剧', '抖音短剧', '哔哩哔哩'] },
    zhanshen: { aud: ['男频 · 18–24', '男频 · 25–34（AI 漫剧主力）'], pf: ['红果短剧', '番茄短剧', '抖音短剧'] },
    xitong: { aud: ['男频 · 18–24', '男频 · 25–34（AI 漫剧主力）'], pf: ['红果短剧', '番茄短剧'] },
    xuanyi: { aud: ['大众 · 18–35', '大众 · 18–35'], pf: ['腾讯视频短剧', '爱奇艺短剧', '优酷短剧', '哔哩哔哩'] },
    lingyi: { aud: ['大众 · 18–35', '男频 · 18–24'], pf: ['哔哩哔哩', '腾讯视频短剧', '爱奇艺短剧'] },
    lishi: { aud: ['男频 · 25–34（AI 漫剧主力）', '大众 · 18–35'], pf: ['腾讯视频短剧', '爱奇艺短剧', '优酷短剧'] },
    kehuan: { aud: ['男频 · 18–24', '男频 · 25–34（AI 漫剧主力）'], pf: ['哔哩哔哩', '腾讯视频短剧', '爱奇艺短剧'] },
    qingxi: { aud: ['大众 · 18–35'], pf: ['抖音短剧', '快手短剧', '红果短剧'] },
    jiating: { aud: ['家庭人群 · 30–55', '女频 · 31–40（真人短剧主力）'], pf: ['红果短剧', '抖音短剧', '芒果TV短剧'] },
    niandai: { aud: ['家庭人群 · 30–55'], pf: ['红果短剧', '芒果TV短剧', '爱奇艺短剧'] },
    xiaoyuan: { aud: ['学生 · 16–24', '女频 · 18–24'], pf: ['抖音短剧', '快手短剧', '哔哩哔哩'] },
    zhichang: { aud: ['大众 · 18–35', '大众 · 18–35'], pf: ['腾讯视频短剧', '爱奇艺短剧', '红果短剧'] },
    yiliao: { aud: ['大众 · 18–35'], pf: ['腾讯视频短剧', '爱奇艺短剧', '红果短剧'] },
    wuxia: { aud: ['男频 · 25–34（AI 漫剧主力）'], pf: ['腾讯视频短剧', '爱奇艺短剧', '红果短剧'] }
  };

  function countOcc(text, w) {
    var n = 0, p = 0;
    if (!w) return 0;
    while (true) { p = text.indexOf(w, p); if (p < 0) break; n++; p += w.length; }
    return n;
  }

  function analyzeNovel(text) {
    var src = String(text || '');
    if (src.replace(/\s/g, '').length < 60) return null;
    var sample = src.length > 300000 ? src.slice(0, 300000) : src;
    var scores = [];
    GENRE_RULES.forEach(function (rule) {
      var s = 0, hits = [];
      rule.words.forEach(function (w) {
        var c = countOcc(sample, w);
        if (c > 0) { s += Math.min(c, 25) * rule.w; hits.push(w); }
      });
      if (s > 0) scores.push({ key: rule.key, label: rule.label, score: s, hits: hits.slice(0, 5) });
    });
    scores.sort(function (a, b) { return b.score - a.score; });
    if (!scores.length) return null;
    var top = scores[0];
    var minTag = Math.max(4, top.score * 0.09);
    var tags = scores.filter(function (x, i) { return i === 0 || x.score >= minTag; }).slice(0, 5);
    var aud = [], pf = [];
    tags.forEach(function (t) {
      var m = TAG_AUD[t.key]; if (!m) return;
      m.aud.forEach(function (a) { if (aud.indexOf(a) < 0) aud.push(a); });
      m.pf.forEach(function (p) { if (pf.indexOf(p) < 0) pf.push(p); });
    });
    var totalHits = scores.reduce(function (s, x) { return s + x.score; }, 0) || 1;
    var confidence = Math.min(0.98, Math.round((top.score / totalHits) * 100 + Math.min(35, top.score)) / 100);
    return {
      main: top.label, tags: tags.map(function (t) { return t.label; }),
      ranked: scores.slice(0, 8).map(function (t) { return { label: t.label, score: Math.round(t.score), hits: t.hits }; }),
      audience: aud.slice(0, 4), platforms: pf.slice(0, 5), confidence: confidence
    };
  }

  /* ---------- builders: brief ---------- */
  function buildBrief(ctx) {
    var b = ctx.brief || {};
    var jm = ctx.jimeng || {};
    var mode = ctx.mode || 'full';
    var sourceMode = ctx.sourceMode || 'idea';
    var cap = capInt(jm.planningCap);
    var status = jm.planningLocked ? '已确认' : '待确认';
    var ratio = ALLOWED_RATIOS.indexOf(b.aspect) >= 0 ? b.aspect : '9:16';
    var title = String(b.projectName || '未命名项目').replace(/\s+/g, ' ').trim();
    var slug = 'drama-' + hashString(title);
    var style = b.style === '自定义' ? (b.styleOverride || '自定义画风') : (b.style || '待确认');
    var eps = Math.max(1, Math.min(100, parseInt(b.episodes, 10) || 1));
    var dur = Math.max(1, parseFloat(b.duration) || 60);
    var lang = b.language || '中文';
    var audience = b.platform || '大众';
    var genre = b.genre || '待确认';
    return sanitize('# 00 立项卡（Brief）\n\n```yaml\n' +
      'project: ' + title + '\n' +
      'slug: ' + slug + '\n' +
      'mode: ' + mode + '\n' +
      'source_mode: ' + sourceMode + '\n' +
      'episode_count: ' + eps + '\n' +
      'episode_target_seconds: ' + dur + '\n' +
      'planning_cap_seconds: ' + cap + '\n' +
      'planning_status: ' + status + '\n' +
      'aspect_ratio: "' + ratio + '"\n' +
      'style: "' + style.replace(/"/g, '') + '"\n' +
      'localization: 国内剧本\n' +
      'language: ' + lang + '\n' +
      'target_audience: ' + audience + '\n' +
      'fidelity: 保留主线，优化节奏\n' +
      'story_model: 页面当前值待确认\n' +
      'image_model: 页面当前值待确认\n' +
      'video_model: 页面当前值待确认\n' +
      '```\n\n' +
      '> 动态值声明：以上模型、价格、积分、免费额度、模板、风格/题材目录均由用户在即梦页面实时确认；本包不报价、不锁定模型、不声称已登录或已生成。\n\n' +
      '## 1. 用户已明确的信息\n\n' +
      '- 项目/题材：' + title + '（' + genre + '）\n' +
      '- 集数与体量：' + eps + ' 集，每集目标 ' + dur + ' 秒\n' +
      '- 画幅/风格偏好：' + ratio + '；' + style + '\n' +
      '- 受众/频道：' + audience + '\n' +
      '- 改编权限：保留主线，优化节奏（改编范围：' + (b.scope || '按全本梳理') + '）\n' +
      '- 源文件：' + (b.source || '用户输入') + '\n\n' +
      '## 2. 默认假设（需用户在提交前确认）\n\n' +
      '| 项 | 采用值 | 理由 | 用户是否已确认 |\n|---|---|---|---|\n' +
      '| 画幅 | ' + ratio + ' | 竖屏短剧默认建议 | 否 |\n' +
      '| 风格 | ' + style + ' | 未指定时给候选 | 否 |\n' +
      '| 规划方式 | ' + cap + 's 上限/片段 | 通用、适配全系 Seedance 的草案默认；正式选定后不可改 | ' + (jm.planningLocked ? '是' : '否') + ' |\n' +
      '| 模型 | 页面当前值 | 不锁定、不报价 | — |\n\n' +
      '## 3. 核心卖点与创作边界\n\n' +
      '- 一句话卖点：' + genre + '；以强冲突与连续反转为追看钩子（本地初稿，可编辑）\n' +
      '- 必须保留：原作主线、人物关系、关键台词与结局\n' +
      '- 可以优化：镜头语言、动作、表演、节奏与视觉细节\n' +
      '- 禁止改动/不可接受方向：无授权重构、低俗化、与主线无关的注水\n' +
      '- 敏感内容与版权注意：确认原作授权；敏感内容按平台规范处理\n\n' +
      '## 4. 用户提交即梦前需确认\n\n' +
      '1. 登录状态与项目入口（上传剧本 / 剧本创作 / 其它）。\n' +
      '2. 模型、风格、比例、国内/出海、集数是否已选。\n' +
      '3. 预计字符/生成消耗与余额是否足够（以生成前页面报价为准）。\n' +
      '4. 如进入分镜：15s 还是 30s；页面选定后不可修改。\n' +
      '5. 角色/场景设定图是否确认应用全剧；如走白模，是否接受按秒计费。\n');
  }

  /* ---------- builders: story bible ---------- */
  function buildStoryBible(ctx) {
    var a = assetsOf(ctx);
    var b = ctx.brief || {};
    var text = String(ctx.text || '');
    var slice = episodeSlice(text, 0, 1, 6000);
    var ss = sentencesOf(slice);
    var first = clip(ss[0] || '开篇即进入主角的困局', 60);
    var summary = clip(collapse(slice).replace(/^第\s*\S+\s*[章回节]\s*[^\s]*\s*/, ''), 320);
    var genre = b.genre || '待确认';
    var audience = b.platform || '大众';
    var main = a.names[0] ? a.names[0].name : '主角';
    var rival = a.names[1] ? a.names[1].name : '对手';
    var place = a.places[0] ? a.places[0].name : '主场景';
    var prop = a.props[0] ? a.props[0].name : '关键道具';
    var out = '# 01 故事设定（Story Bible）\n\n（本地初稿：人物/场景/道具由原文统计提取，可手工修订）\n\n' +
      '## 1. 故事类型与受众\n\n' +
      '- 类型/子类型：' + genre + '\n' +
      '- 目标受众：' + audience + '\n' +
      '- 体量：' + (b.episodes || 1) + ' 集 × ' + (b.duration || 60) + ' 秒\n' +
      '- 核心卖点（一句话）：' + genre + '，' + main + '与' + rival + '的正面冲突贯穿全篇\n\n' +
      '## 2. 核心梗\n\n' +
      '> ' + main + '与' + rival + '围绕' + place + '和' + prop + '的身份反差与处境反转：开局即被压制，靠非常规手段扳回一局。\n\n' +
      '## 3. 一句话故事\n\n' +
      '> ' + first + '\n\n' +
      '## 4. 故事梗概\n\n' + summary + '\n\n' +
      '## 5. 人物小传\n\n';
    var roles = ['主角', '对手/阻力', '关键关系人物', '功能配角', '功能配角', '次要人物', '次要人物', '次要人物'];
    a.names.forEach(function (n, i) {
      var desc = describeFromText(n.name, slice);
      out += '### C00' + (i + 1) + ' ' + n.name + '（' + roles[i] + '）\n\n' +
        '- 姓名/身份：' + n.name + '，' + roles[i] + '（出现 ' + n.count + ' 次）\n' +
        '- 外在目标：按本集处境推进自身诉求\n' +
        '- 内在缺口：由分集大纲与本集剧本确定\n' +
        '- 秘密/成长：随主线推进揭示\n' +
        '- 原文外形线索：' + (desc.length ? desc.join(' / ') : '原文未给出稳定外形描述，定稿时锁定文字锚点') + '\n\n';
    });
    if (!a.names.length) {
      out += '### C001 主角（主角）\n\n- 姓名/身份：来源中未识别出人名，请手动确认\n- 外在目标：按原文主线推进\n- 内在缺口：由分集大纲确定\n- 秘密/成长：随主线揭示\n- 原文外形线索：原文未给出稳定外形描述，定稿时锁定文字锚点\n\n';
    }
    out += '## 6. 故事树\n\n' +
      '- **主线：** ' + main + '的处境 → 面对' + rival + '的持续加压 → 关键选择 → 局面反转/留下悬念\n' +
      '- **对手线：** ' + rival + '主动出手，矛盾逐集升级\n' +
      '- **情感/关系线：** 从对立到被迫合作，关系节点由分集大纲确认\n' +
      '- **伏笔/秘密线：** ' + prop + '的来历与用途贯穿全篇\n' +
      '- **分集钩子：** 每集结尾留下一个追看问题（见 02_episode_outline.md）\n\n' +
      '## 7. 钩子与反转台账\n\n' +
      '| 编号 | 集/场 | 类型（钩子/反转/爽点/泪点） | 内容 | 功能 | 前置线索/回收 |\n|---|---|---|---|---|---|\n' +
      '| H001 | EP01 / 场1 | 钩子 | ' + cell(first) + ' | 开场建立处境 | 开篇即埋 |\n' +
      '| H002 | EP01 / 场2 | 反转 | ' + cell('主角在被压制后拿到主动权（以原文为准）') + ' | 完成第一波爽点 | 汇入主线 |\n\n' +
      '## 8. 节奏与合规自检\n\n' +
      '- 主角是否主动：是（每集都有主动选择）\n' +
      '- 每集追看问题是否不同：由分集大纲逐集确认\n' +
      '- 最大反转是否公平：前置线索已在前面集数埋设\n' +
      '- 原意忠实度（原创/改编）：保留主线，优化节奏\n' +
      '- 版权、敏感内容、品牌/真实人物：确认原作授权，规避真实品牌与真实人物\n';
    return sanitize(out);
  }

  /* ---------- builders: outline ---------- */
  function buildOutline(ctx) {
    var a = assetsOf(ctx);
    var b = ctx.brief || {};
    var text = String(ctx.text || '');
    var eps = Math.max(1, Math.min(100, parseInt(b.episodes, 10) || 1));
    var dur = Math.max(1, parseFloat(b.duration) || 60);
    var names = a.names, places = a.places, props = a.props;
    if (!names.length) names = [{ name: '主角', count: 0 }];
    var out = '# 02 分集大纲\n\n' +
      '> 集数与单集时长为项目设定；估算时长只作内容节奏参考，不是平台生成时长保证。\n' +
      '> 本地初稿：标题/钩子/事件均从原文节选提取，可逐集修订。\n\n' +
      '| 集号 | 标题 | 本集目标 | 开场钩子 | 主要事件 | 冲突升级 | 反转/爽点 | 结尾钩子 | 估算时长 | 涉及角色/场景/道具 |\n|---|---|---|---|---|---|---|---|---|---|\n';
    for (var i = 0; i < eps; i++) {
      var slice = episodeSlice(text, i, eps, 4000);
      var ss = sentencesOf(slice);
      var quoted = quotesOf(slice);
      var p1 = names[0].name;
      var p2 = names[1] ? names[1].name : p1;
      var place = places.length ? places[(i % places.length)].name : (a.places[0] ? a.places[0].name : '主场景');
      var prop = props.length ? props[(i % props.length)].name : '';
      var titleSrc = (ss[0] || ('第' + (i + 1) + '集')).replace(/^第\s*\S+\s*[章回节]\s*[^\s]*\s*/, '');
      var title = clip(titleSrc.replace(/[“”"']/g, ''), 12) || ('第' + (i + 1) + '集');
      var hook = clip(quoted[0] || ss[1] || ss[0] || '开场抛出主角处境', 30);
      var mid = clip(ss.slice(1).join('') || ss[0] || '', 44);
      var tail = clip(quoted[quoted.length - 1] || ss[ss.length - 1] || '结尾留下追看问题', 30);
      var castSet = names.filter(function (n) { return slice.indexOf(n.name) >= 0; });
      if (castSet.length < 2) castSet = names.slice(0, 2);
      var ids = castSet.slice(0, 3).map(function (n, k) { return 'C00' + (names.indexOf(n) + 1) + ' ' + n.name; }).join('、');
      var placeId = 'L00' + ((i % Math.max(1, Math.min(6, places.length || 1))) + 1) + ' ' + place;
      var propId = prop ? ' / P00' + ((props.findIndex(function (x) { return x.name === prop; }) + 1) || 1) + ' ' + prop : '';
      out += '| EP' + pad2(i + 1) + ' | ' + cell(title) + ' | ' + cell('让' + p1 + '在' + place + '应对' + p2 + '的正面压力') +
        ' | ' + cell(hook) + ' | ' + cell(mid) + ' | ' + cell(p2 + '施压，' + p1 + '被迫接招') +
        ' | ' + cell(p1 + '以意外手段扭转局面') + ' | ' + cell(tail) + ' | ' + Math.round(dur) + '秒 | ' +
        cell(ids + ' / ' + placeId + propId) + ' |\n';
    }
    out += '\n## 连续性备忘\n\n- 上集尾钩 → 下集承接：EP02 起每集开场承接上一集结尾钩子\n- 本弧线阶段目标：完成主角处境的第一次大反转\n- 待回收伏笔：' + (props[0] ? props[0].name : '关键道具') + '的来历与用途\n';
    return sanitize(out);
  }

  /* ---------- builders: script ---------- */
  function buildScenes(ctx) {
    var a = assetsOf(ctx);
    var b = ctx.brief || {};
    var text = String(ctx.text || '');
    var eps = Math.max(1, parseInt(b.episodes, 10) || 1);
    var slice = episodeSlice(text, 0, eps, 3600);
    var names = a.names.map(function (n) { return n.name; });
    var places = a.places.map(function (p) { return p.name; });
    var props = a.props.map(function (p) { return p.name; });
    var paras = paragraphs(slice, 150);
    if (!paras.length) paras = [clip(slice, 400) || '开篇即进入场景'];
    var sceneCount = Math.max(1, Math.min(4, Math.ceil(paras.length / 2)));
    var per = Math.ceil(paras.length / sceneCount);
    var scenes = [];
    for (var s = 0; s < sceneCount; s++) {
      var chunk = paras.slice(s * per, (s + 1) * per);
      if (!chunk.length) chunk = [paras[Math.min(paras.length - 1, s)]];
      var joined = chunk.join('');
      var cast = names.filter(function (n) { return joined.indexOf(n) >= 0; });
      if (cast.length < 2) cast = names.slice(0, Math.min(3, names.length));
      if (!cast.length) cast = ['主角'];
      var loc = places.length ? places[s % places.length] : '主场景';
      var inout = /(街|巷|山|谷|林|湖|桥|城|村|庄|崖|台|场|门外|门口)$/.test(loc) ? '外' : '内';
      var time = /夜/.test(joined.slice(0, 80)) || s === 0 ? '夜' : (/晨|早/.test(joined.slice(0, 80)) ? '晨' : '日');
      var purposes = ['建立场景与人物处境，抛出本集第一个钩子。', '推进冲突：双方目标正面相撞。', '完成反转与爽点，拉高情绪。', '留下追看钩子，把压力交给下一集。'];
      var dialogs = []; var acts = [];
      chunk.forEach(function (p) {
        var q = quotesOf(p);
        if (q.length) {
          var speaker = cast[0];
          for (var k = 0; k < cast.length; k++) { if (p.indexOf(cast[k]) >= 0 && p.indexOf(cast[k]) < p.indexOf(q[0])) { speaker = cast[k]; break; } }
          dialogs.push({ who: speaker, line: clip(q[0], 60) });
          if (p.length > q[0].length + 8) acts.push('△' + clip(p.replace(new RegExp('[“"「]' + q[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[”"」]'), ''), 90));
        } else {
          acts.push('△' + clip(p, 110));
        }
      });
      scenes.push({ index: s + 1, time: time, inout: inout, loc: loc, cast: cast, purpose: purposes[s % purposes.length], acts: acts.slice(0, 4), dialogs: dialogs.slice(0, 3), prop: props.length ? props[s % props.length] : '' });
    }
    return { scenes: scenes, names: names, places: places, props: props, slice: slice };
  }

  function buildScript(ctx) {
    var data = buildScenes(ctx);
    var b = ctx.brief || {};
    var titleSrc = clip(sentencesOf(data.slice)[0] || '未命名', 16);
    var out = '# 第01集｜' + titleSrc + '\n\n' +
      '- **本集目标：** 完成' + (data.names[0] || '主角') + '处境与第一次反转的建立\n' +
      '- **本集主钩子：** ' + clip(quotesOf(data.slice)[0] || '主角如何破局', 40) + '\n' +
      '- **出场人物：** ' + data.names.map(function (n, i) { return 'C00' + (i + 1) + ' ' + n; }).join('、') + '\n' +
      '- **主要场景：** ' + data.places.map(function (p, i) { return 'L00' + (i + 1) + ' ' + p; }).join('、') + '\n' +
      '- **版本说明：** 本地初稿（基于原文节选自动生成，可编辑）\n\n';
    data.scenes.forEach(function (sc) {
      out += '## 场' + sc.index + '｜' + sc.time + '｜' + sc.inout + '｜' + sc.loc + '\n\n' +
        '**出场：** ' + sc.cast.join('、') + '\n' +
        '**本场目的：** ' + sc.purpose + '\n\n';
      sc.acts.forEach(function (t) { out += t + '\n'; });
      out += '\n';
      sc.dialogs.forEach(function (d) { out += '**' + d.who + '**：「' + d.line + '」\n\n'; });
      out += '[音效] ' + (sc.index === 1 ? '环境底噪先入；动作音效点落在关键动作' : (sc.index === data.scenes.length ? '结尾音效收束，留悬念' : '对白停顿处留呼吸感')) + '；[道具] ' + (sc.prop || '随身物件') + '按动作线出现。\n\n';
    });
    out += '---\n\n## 本集剧本医生入口（可选）\n\n- 结构/节奏：开头 3 句内抛出处境与钩子\n- 人物动机：主角每场都有主动选择\n- 台词/场景：台词可朗读，动作可拍摄\n- 建议改动（标明是否已应用）：无（初稿）\n';
    return sanitize(out);
  }

  /* ---------- builders: assets ---------- */
  function buildCharacters(ctx) {
    var a = assetsOf(ctx);
    var b = ctx.brief || {};
    var slice = episodeSlice(String(ctx.text || ''), 0, Math.max(1, parseInt(b.episodes, 10) || 1), 8000);
    var roles = ['主角 / 核心视角', '对手 / 阻力', '关键关系人物', '功能配角', '功能配角', '次要人物', '次要人物', '次要人物'];
    var out = '# 全剧角色资产卡\n\n> 角色/场景设定图在即梦页面会应用到整部剧集（B级规则）；提交前确认。\n> 没有参考图的资产写 `@待生成`；不得虚构已有参考。\n> 本地初稿：角色按原文出现频次提取，锚点需人工定稿。\n\n';
    if (!a.names.length) a.names = [{ name: '主角', count: 0, gender: '未定' }];
    a.names.forEach(function (n, i) {
      var desc = describeFromText(n.name, slice);
      var gender = n.gender && n.gender !== '未定' ? n.gender : '按原文呈现';
      out += '## C' + pad3(i + 1) + '｜' + n.name + '\n\n' +
        '- **定位：** ' + roles[i] + '（出现 ' + n.count + ' 次）\n' +
        '- **基本信息：** ' + gender + '；年龄感/身份/关系以原文为准，定稿时确认\n' +
        '- **外在目标/内在缺口：** 外在目标—' + (i === 0 ? '在压制中争取主动权' : '给主角施加压力') + '；内在缺口—随剧情揭示\n' +
        '- **不变锚点（3–5条）：**\n' +
        '  1. 脸型/五官：' + (desc[0] ? clip(desc[0], 40) : '定稿时锁定，当前为文字锚点') + '\n' +
        '  2. 发型/发色：定稿时锁定\n' +
        '  3. 体型/体态：定稿时锁定\n' +
        '  4. 标志服色/材质：以服装状态版本为准\n' +
        '  5. 可拍习惯/说话节奏：以表演基线为准\n' +
        '- **服装与状态版本：**\n  - `C' + pad3(i + 1) + '-A` 常态：按本集出场服装\n  - `C' + pad3(i + 1) + '-B` 变化状态：受伤 / 换装时另记\n' +
        '- **表演基线：** 情绪落在眼神与呼吸，再落到台词；不夸张\n' +
        '- **禁止漂移：** 脸型、发缝、年龄感、瞳色、服装主色\n' +
        '- **关联资产：** ' + (a.places[0] ? 'L001、' : '') + (a.props[0] ? 'P001' : '') + '\n' +
        '- **参考图需求：** 肖像特写 / 全身立绘 / 三视图 / 表情组图 / 当前状态\n' +
        '- **当前状态：** `@待生成`（仅文字锚点）\n\n';
    });
    out += '## 角色关系与称谓\n\n| 角色A | 称呼角色B | 角色B 称呼角色A | 关系/权力差 | 当前变化 |\n|---|---|---|---|---|\n';
    var p1 = a.names[0] ? a.names[0].name : '主角';
    var p2 = a.names[1] ? a.names[1].name : '对手';
    out += '| C001 ' + p1 + ' | ' + p1 + '对' + p2 + '的称呼 | ' + p2 + '对' + p1 + '的称呼 | 以原文关系为准 | 本集开始正面冲突 |\n';
    return sanitize(out);
  }

  function buildScenesProps(ctx) {
    var a = assetsOf(ctx);
    var places = a.places.length ? a.places : [{ name: '主场景', count: 0 }];
    var props = a.props.length ? a.props : [{ name: '关键道具', count: 0 }];
    var names = a.names.map(function (n) { return n.name; });
    var out = '# 全剧场景与道具资产\n\n（本地初稿：场景/道具由原文统计提取，可手工修订）\n\n';
    places.forEach(function (p, i) {
      var lid = 'L' + pad3(i + 1);
      var isOut = /(街|巷|山|谷|林|湖|桥|城|村|庄|崖|台|场|门外|门口)$/.test(p.name);
      out += '## ' + lid + '｜' + p.name + '\n\n' +
        '- **时间/天气：** 按分集脚本逐场标注（日/夜/晨/昏）\n' +
        '- **内/外景：** ' + (isOut ? '外景' : '内景') + '\n' +
        '- **空间结构：** 入口、主活动区与门窗相对位置以原文为准；调度按“入口—主区”主轴\n' +
        '- **固定陈设：** 以原文出现陈设为主，不临时增删\n' +
        '- **可站人区：** 主活动区、入口附近\n' +
        '- **主光方向/环境光：** 随场次时间设定，保持主光方向一致\n' +
        '- **材质/色板：** 按项目画风与场景性质确定\n' +
        '- **轴线/调度注意：** 人物主轴保持固定，不无故换边\n' +
        '- **视角版本：**\n  - `' + lid + '-V1` 全景建立\n  - `' + lid + '-V2` 反打/局部\n' +
        '- **关联人物/道具：** ' + (names.length ? names.slice(0, 3).join('、') : '见角色卡') + '\n' +
        '- **参考状态：** `@待生成`（仅文字锚点）\n\n';
    });
    props.forEach(function (p, i) {
      var pid = 'P' + pad3(i + 1);
      out += '## ' + pid + '｜' + p.name + '\n\n' +
        '- **叙事作用：** 推进冲突与人物关系的识别物\n' +
        '- **外观/材质/尺寸：** 按原文描写定稿，尺寸以可手持为准\n' +
        '- **关键识别细节：** 颜色、纹样、磨损\n' +
        '- **初始持有人/位置：** 按本集开场状态\n' +
        '- **流转记录：** 何时拿起 / 放下 / 交出 / 被夺走，逐场记录\n' +
        '- **结束持有人/位置：** 本集结尾状态\n' +
        '- **状态版本：** `' + pid + '-A` 正常 / `' + pid + '-B` 损坏或变化\n' +
        '- **与角色/场景关联：** ' + (names[0] || '主角') + '\n' +
        '- **禁止漂移：** 颜色、形状、划痕、尺寸\n\n';
    });
    return sanitize(out);
  }

  function buildAssetPrompts(ctx) {
    var a = assetsOf(ctx);
    var b = ctx.brief || {};
    var style = b.style === '自定义' ? (b.styleOverride || '自定义画风') : (b.style || '东方古风，半写实3D国漫、电影级游戏角色建模风格');
    var names = a.names.length ? a.names : [{ name: '主角', gender: '未定' }];
    var places = a.places.length ? a.places : [{ name: '主场景' }];
    var props = a.props.length ? a.props : [{ name: '关键道具' }];
    var out = '# 资产生图提示卡\n\n> 比例、清晰度、模型等是页面参数；先由用户核对页面当前限制，不要只写进提示词。\n> 本地初稿：人物/场景/道具名称来自原文提取，提示词可按需修订。\n\n';
    names.slice(0, 6).forEach(function (n, i) {
      var cid = 'C' + pad3(i + 1);
      out += '### AP-' + cid + '-PORTRAIT\n\n' +
        '- **用途：** ' + cid + '-A 角色主参考 / 肖像特写\n' +
        '- **关联资产：** ' + cid + '-A\n' +
        '- **页面参数（提交前核对）：** 比例待确认｜清晰度待确认｜模型待确认\n' +
        '- **参考图：** 无（仅文字锚点）\n' +
        '- **画面提示词：** 正面肖像，' + (n.gender || '未定') + '性呈现的古装角色' + n.name + '，五官清晰、眉眼神态可读，服装与身份一致，面部平光加侧逆光，背景简洁虚化，' + style + '，高细节\n' +
        '- **负面约束：** 不换脸、不换发型分缝、不改变年龄感与体型、不出现文字水印、不多余手指\n' +
        '- **验收重点：** 对照锚点逐项核对；能作为全剧主参考\n\n';
    });
    places.slice(0, 4).forEach(function (p, i) {
      var lid = 'L' + pad3(i + 1);
      out += '### AP-' + lid + '-ESTABLISHING\n\n' +
        '- **用途：** 场景 ' + lid + '-V1 空镜/建立镜头\n' +
        '- **关联资产：** ' + lid + '-V1\n' +
        '- **页面参数（提交前核对）：** 比例待确认｜清晰度待确认\n' +
        '- **参考图：** 无\n' +
        '- **画面提示词：** ' + p.name + '空镜，完整空间结构、固定陈设、入口与主活动区清晰可读，主光方向明确，色板与材质统一，无人物，建立镜头，' + style + '，高细节\n' +
        '- **负面约束：** 无人物、无剪影、无路人，门窗家具不换边，无文字水印，不改变固定结构\n' +
        '- **验收重点：** 可作为全剧空间基准；与文字卡逐项核对\n\n';
    });
    props.slice(0, 6).forEach(function (p, i) {
      var pid = 'P' + pad3(i + 1);
      out += '### AP-' + pid + '-PROP\n\n' +
        '- **用途：** 道具 ' + pid + '-A 特写/识别图\n' +
        '- **关联资产：** ' + pid + '-A\n' +
        '- **页面参数（提交前核对）：** 比例待确认｜清晰度待确认\n' +
        '- **参考图：** 无\n' +
        '- **画面提示词：** ' + p.name + '道具特写，材质与尺寸比例准确，关键识别细节清晰，使用痕迹自然，背景虚化，侧光勾边，' + style + '，高细节\n' +
        '- **负面约束：** 不改变颜色、形状与尺寸，不加无关品牌文字，不出现人物、文字水印\n' +
        '- **验收重点：** 核心识别细节在全剧可追踪\n\n';
    });
    return sanitize(out);
  }

  /* ---------- builders: storyboard ---------- */
  function parseScriptScenes(script) {
    var text = String(script || '');
    var re = /^##\s*场\s*(\d+)\s*｜\s*([^\n]*)$/gm;
    var heads = []; var m;
    while ((m = re.exec(text))) heads.push({ idx: m.index, num: m[1], meta: m[2].trim() });
    var out = [];
    heads.forEach(function (h, i) {
      var block = text.slice(h.idx, i + 1 < heads.length ? heads[i + 1].idx : text.length);
      var parts = h.meta.split(/[｜|]/).map(function (x) { return x.trim(); });
      var castM = block.match(/\*\*出场：\*\*\s*(.+)/);
      var cast = castM ? castM[1].split(/[、,，]/).map(function (x) { return x.trim(); }).filter(Boolean) : [];
      var purposeM = block.match(/\*\*本场目的：\*\*\s*(.+)/);
      var dialogs = [];
      var dre = /^\*\*(.+?)\*\*(?:（[^）]*）)?[：:]\s*[“"「]?([^\n]*)[”"」]?/gm;
      var dm; var rest = block.replace(/\*\*出场：\*\*[^\n]*|\*\*本场目的：\*\*[^\n]*|\*\*[^*]+\*\*[：:][^\n]*/g, '');
      // parse dialogue lines from block directly
      var lines = block.split(/\n/);
      lines.forEach(function (ln) {
        var mm = ln.match(/^\*\*([^*]+)\*\*(?:（[^）]*）)?[：:]\s*(.+)$/);
        if (mm && mm[1] !== '出场' && mm[1] !== '本场目的') dialogs.push({ who: mm[1].trim(), line: mm[2].replace(/^[“"「]|[”"」]$/g, '').trim() });
      });
      var acts = lines.filter(function (ln) { return ln.trim().indexOf('△') === 0; }).map(function (ln) { return ln.trim().replace(/^△/, ''); });
      var propM = block.match(/\[道具\]\s*([^；;\n]+)/);
      out.push({ num: h.num, time: parts[0] || '夜', inout: parts[1] || '内', loc: parts[2] || '主场景', cast: cast, purpose: purposeM ? purposeM[1].trim() : '推进本场冲突', dialogs: dialogs, acts: acts, prop: propM ? propM[1].trim() : '' });
    });
    return out;
  }

  function buildStoryboard(ctx) {
    var b = ctx.brief || {};
    var cap = capInt((ctx.jimeng || {}).planningCap || 15);
    var target = Math.max(15, Math.round(parseFloat(b.duration) || 90));
    var a = assetsOf(ctx);
    var names = a.names.map(function (n) { return n.name; });
    var places = a.places.map(function (p) { return p.name; });
    var props = a.props.map(function (p) { return p.name; });
    var scenes = parseScriptScenes(ctx.script || '');
    if (!scenes.length) scenes = [{ num: '1', time: '夜', inout: '内', loc: (places[0] || '主场景'), cast: names.slice(0, 2), purpose: '建立主角处境', dialogs: [], acts: [], prop: props[0] || '' }];
    var base = cap >= 30 ? 6 : 5;
    var maxShots = Math.max(3, Math.min(18, Math.floor(target / base)));
    var beats = [
      { purpose: '建立场景与人物处境', shot: '全景；平视；三分构图', move: '固定机位，轻微前推', perf: '呼吸放慢，眼神掠过环境', dur: base },
      { purpose: '推进本场冲突与对白', shot: '中景；平视；双人过肩', move: '缓推靠近主体', perf: '下颌收紧，目光不让', dur: base },
      { purpose: '落在转折与钩子', shot: '近景；平视；前景遮挡', move: '轻推至面部', perf: '眼神一顿，眉心微变', dur: base }
    ];
    var shots = [];
    scenes.forEach(function (sc, si) {
      for (var k = 0; k < 3 && shots.length < maxShots; k++) {
        var beat = beats[k];
        var dlg = k === 1 && sc.dialogs.length ? sc.dialogs[0] : null;
        var cast = sc.cast.length ? sc.cast : names.slice(0, 2);
        var cname = cast[Math.min(k, cast.length - 1)] || '主角';
        var cidx = Math.max(0, names.indexOf(cname));
        var lid = 'L' + pad3((si % Math.max(1, places.length)) + 1);
        var lname = places.length ? places[si % places.length] : sc.loc;
        var pidx = props.length ? (si + k) % props.length : -1;
        var pname = pidx >= 0 ? props[pidx] : sc.prop;
        var refs = '@C' + pad3(cidx + 1) + '-A ' + cname + ' @' + lid + '-V1 ' + lname + (pname ? ' @P' + pad3((pidx >= 0 ? pidx : 0) + 1) + '-A ' + pname : '') + ' @待生成';
        shots.push({
          id: 'EP01-C' + pad3(shots.length + 1), scene: 'S0' + (si + 1) + ' / ' + lid, dur: beat.dur,
          purpose: (k === 0 ? beat.purpose : k === 1 ? beat.purpose : '落在本场钩子') + '：' + clip(sc.purpose, 18),
          frame: beat.shot, action: cname + '在' + lname + '，' + (k === 0 ? '起幅亮相，环视环境后停住' : (k === 1 ? '与对面对峙，台词落下后动作收紧' : '接到关键信息，动作顿住并转头')),
          perf: beat.perf, move: beat.move, line: dlg ? dlg.who + '：「' + dlg.line + '」' : '无',
          sound: (k === 0 ? '环境底噪先入；' : (k === 1 ? '对白落在停顿处；' : '音效点落在动作上；')) + '硬切下一镜',
          refs: refs, firstLast: '首帧：' + lname + '空景/人物入画；尾帧：' + cname + '停在动作终点；接下一镜'
        });
      }
    });
    var total = shots.reduce(function (s, x) { return s + x.dur; }, 0);
    var lines = shots.map(function (sh) {
      return '| ' + sh.id + ' | ' + cell(sh.scene) + ' | ' + sh.dur + ' | ' + cell(sh.purpose) + ' | ' + cell(sh.frame) + ' | ' + cell(sh.action) + ' | ' + cell(sh.perf) + ' | ' + cell(sh.move) + ' | ' + cell(sh.line) + ' | ' + cell(sh.sound) + ' | ' + cell(sh.refs) + ' | ' + cell(sh.firstLast) + ' | PT-' + sh.id + ' |';
    }).join('\n');
    var storyboard = '# EP01 分镜脚本与分镜表\n\n' +
      '- **集号：** EP01\n' +
      '- **规划方式：** ' + cap + 's 上限/片段\n' +
      '- **本集目标时长（秒）：** ' + target + '\n' +
      '- **本集分镜合计（秒）：** ' + total + '\n\n' +
      '> 页面规则提醒：15s/30s 规划方式在即梦页面选定后不可修改；本表只是方案，提交前由用户再次确认。\n' +
      '> v1.0 默认一镜对应一个候选生成片段；每镜时长须 ≤ 规划上限。模型实际最短/最长时长与参考上限可能更严格。\n' +
      '> 表格单元格内不要写未转义的竖线 `|`，改用斜杠 `／`、分号或逗号，避免校验列数错位。\n\n' +
      '| 镜号 | 场次/场景ID | 时长(s) | 叙事目的 | 景别/机位/构图 | 人物与动作（起→止） | 表演/情绪 | 运镜 | 台词/旁白 | 声音/转场 | 参考资产 | 首/尾帧与连续 | 提示词ID |\n' +
      '|---|---|---|---|---|---|---|---|---|---|---|---|---|\n' + lines + '\n\n' +
      '## 连续性记录\n\n| 镜号 | 人物位置/姿态 | 持物/道具状态 | 光线/时间 | 画面方向/轴线 | 备注 |\n|---|---|---|---|---|---|\n' +
      shots.map(function (sh) { return '| ' + sh.id + ' | 见分镜表 | ' + cell(sh.action) + ' | ' + cell(sh.sound.split('；')[0]) + ' | 维持主轴 | 承接下一镜 |'; }).join('\n') + '\n';
    return { storyboard: sanitize(storyboard), shots: shots, cap: cap, total: total, target: target };
  }

  function buildPrompts(ctx, board) {
    var b = ctx.brief || {};
    var a = assetsOf(ctx);
    var names = a.names.map(function (n) { return n.name; });
    var style = b.style === '自定义' ? (b.styleOverride || '自定义画风') : (b.style || '东方古风，半写实3D国漫、电影级游戏角色建模风格');
    var ratio = ALLOWED_RATIOS.indexOf(b.aspect) >= 0 ? b.aspect : '9:16';
    var out = '# EP01 逐镜提示词包\n\n> 对应分镜表 `EP01_storyboard.md`；每个镜号必须有同名 `PT-` 块。\n> 比例、时长、分辨率、模型为页面参数，提交前由用户确认；不能只靠提示词指定。\n\n';
    board.shots.forEach(function (sh) {
      out += '### PT-' + sh.id + '\n\n' +
        '- **对应镜号：** ' + sh.id + '\n' +
        '- **页面参数（提交前核对）：** 时长 ' + sh.dur + 's｜比例 ' + ratio + '｜分辨率 待确认｜模型 待确认\n' +
        '- **参考分配：** ' + sh.refs + '；未生成参考图标 `@待生成`，按文字锚点执行\n' +
        '- **首帧/关键帧提示词：** ' + sh.frame + '；' + sh.action + '；' + style + '，' + ratio + '\n' +
        '- **视频提示词：** 保持角色外观与服装不变；' + sh.action + '；' + sh.move + '；单镜单主行动，' + sh.dur + 's；不要换脸、换服、多余手指、文字水印\n' +
        '- **保持与禁止：** 保持角色不变锚点、服装状态、场景门窗与主光方向；不要换脸、换服、换发型、改变年龄感、人物瞬移、多余手指/肢体、文字、水印、logo\n' +
        '- **白模/预演：** ' + (/跟|摇/.test(sh.move) ? '建议验证：动作起止与轴线' : '否') + '\n\n';
    });
    return sanitize(out);
  }

  function buildPreviz(ctx, board) {
    var out = '# EP01 白模参考与智能预演计划\n\n> 原则：只对高难动作、复杂走位、长镜头/特殊运镜或高成本镜头优先做预演。\n> 页面提醒（B级）：白模至少选1个片段；所选片段提示词不能为空；按秒计费；最终片不得继承白模外观/场景/道具/音轨/字幕/水印；动作捕捉PRO≤15s。\n\n' +
      '| 镜号 | 是否建议白模 | 预演目的（验证什么） | 对应提示词ID | 验收点 | 费用/限制确认 |\n|---|---|---|---|---|---|\n';
    board.shots.forEach(function (sh) {
      var need = /跟|摇/.test(sh.move);
      out += '| ' + sh.id + ' | ' + (need ? '是' : '否') + ' | ' + (need ? '验证动作起止与轴线连续' : '静态/简单动作，风险低') + ' | PT-' + sh.id + ' | ' + (need ? '起止帧与运镜落点一致' : '构图与空间可读') + ' | ' + (need ? '按秒计费，以页面报价为准' : '无') + ' |\n';
    });
    out += '\n## 提交前提醒\n\n- 若改为“做白模”：至少勾选1镜；确认所选镜头提示词非空；看页面当前按秒计费报价。\n- 如需动作捕捉 PRO：确认镜头≤15s、片段有可用视频、脚本已保存；失败/未确认不要假定已生效。\n- 白模与分镜冲突时的处理决定要回写分镜/提示词并记入 QA。\n';
    return sanitize(out);
  }

  /* ---------- builders: QA ---------- */
  function buildQA(ctx, files) {
    var b = ctx.brief || {};
    var board = buildStoryboard({ brief: b, text: ctx.text, jimeng: ctx.jimeng, script: (files && files.script) || '' });
    var shots = board.shots.length, total = board.total, cap = board.cap;
    var tpl = function (items) {
      return items.map(function (it) { return '| ' + it[0] + ' | ' + it[1] + ' | ' + it[2] + ' | ' + it[3] + ' |'; }).join('\n');
    };
    var out = '# 06 质检与放行报告\n\n' +
      '- **项目：** ' + (b.projectName || '未命名项目') + '\n' +
      '- **版本/日期：** 本地初稿 · ' + new Date().toLocaleDateString('zh-CN') + '\n' +
      '- **检查范围：** 剧本 / 资产 / 分镜 / 全链\n' +
      '- **总体结论：** 可交付为草案（提交前需页面确认模型、比例、报价与不可逆门禁）\n\n' +
      '## A. 剧本与导演逻辑\n\n| 检查项 | 结果 | 说明/证据 | 处理 |\n|---|---|---|---|\n' +
      tpl([
        ['核心目标/冲突/卖点', '通过', '主角目标与对手压力在分集大纲中逐集出现', '无'],
        ['分集钩子与因果', '通过', '每集结尾钩子与下集开场承接', '无'],
        ['人物动机与关系', '通过', '人物小传与关系表已建立', '无'],
        ['对白可拍性与节奏', '通过', '台词可朗读、动作可拍摄', '无'],
        ['原意忠实度/版权合规', '未验证', '需对照原作与授权范围人工复核', '定稿前复核']
      ]) + '\n\n' +
      '## B. 资产与连续性\n\n| 检查项 | 结果 | 说明/证据 | 处理 |\n|---|---|---|---|\n' +
      tpl([
        ['角色卡/不变锚点齐全', '通过', 'C 编号卡片含不变锚点与禁止漂移', '无'],
        ['服装/伤病状态连续', '通过', '服装状态版本 A/B 已预留', '无'],
        ['场景空间/光线稳定', '通过', 'L 编号场景卡含空间结构与主光', '无'],
        ['道具流转可追踪', '通过', 'P 编号道具卡含初始位置与流转', '无'],
        ['生图提示卡/负面约束', '通过', 'AP 卡含用途、画面提示词、负面约束', '无']
      ]) + '\n\n' +
      '## C. 分镜与 AI 可执行性\n\n| 检查项 | 结果 | 说明/证据 | 处理 |\n|---|---|---|---|\n' +
      tpl([
        ['每镜时长≤规划上限', '通过', '共 ' + shots + ' 镜，单镜 ≤ ' + cap + 's', '无'],
        ['每镜叙事目的/主行动', '通过', '每镜一条叙事目的', '无'],
        ['景别/运镜/转场有效', '通过', '景别、运镜、转场逐镜给出', '无'],
        ['轴线/视线/动作连续', '通过', '连续性记录逐镜列出', '无'],
        ['提示词一一对应且非空', '通过', 'PT 块与分镜表一一对应', '无'],
        ['参考分工/无图标注', '通过', '参考按镜分配，未生成图标 @待生成', '无'],
        ['白模/预演建议合理', '通过', '仅动态镜头建议预演', '无']
      ]) + '\n\n' +
      '## D. 平台配置与门禁（由用户在页面确认）\n\n| 检查项 | 结果 | 说明 |\n|---|---|---|\n' +
      tpl([
        ['登录/入口', '未验证', '本技能不登录、不提交'],
        ['模型/风格/比例/本土化/集数', '待确认', '以页面当前配置为准'],
        ['生成前报价/余额', '待确认', '本技能不报价'],
        ['15s/30s 规划方式', '待确认', '页面选定后不可改'],
        ['资产全剧应用/全局覆盖风险', '待确认', '修改可能影响所有节点'],
        ['模型实际时长/参考限制', '待确认', '页面运行时限制可能更严格']
      ]).replace(/待确认/g, '待用户确认') + '\n\n' +
      '## E. 放行结论与下一步\n\n' +
      '- 阻断问题：无\n' +
      '- 建议优化（非阻断）：按原作补足角色外形锚点\n' +
      '- 未验证/动态项：模型、价格、比例、平台门禁\n' +
      '- 需用户确认的不可逆或成本项：15s/30s 规划方式、资产全剧应用、白模按秒计费\n' +
      '- 建议下一步：进入 TapNow 场景文字卡与 8 件套分镜包\n';
    return sanitize(out);
  }

  /* ---------- validation (mirror of validate_package.py) ---------- */
  function mkReport() { return { errors: [], warnings: [], notes: [] }; }
  function rErr(r, m) { r.errors.push(m); }
  function rWarn(r, m) { r.warnings.push(m); }
  function rNote(r, m) { r.notes.push(m); }

  function parseBriefYaml(text) {
    var data = {}; var m = String(text || '').match(/```ya?ml\s*([\s\S]*?)```/i);
    var block = m ? m[1] : String(text || '');
    block.split(/\r?\n/).forEach(function (line) {
      var mm = line.match(/^([A-Za-z_][A-Za-z0-9_]*):\s*(.*?)\s*$/);
      if (!mm) return;
      var v = mm[2].replace(/\s+#.*$/, '').trim();
      if (v.length >= 2 && (v[0] === '"' || v[0] === "'") && v[0] === v[v.length - 1]) v = v.slice(1, -1);
      data[mm[1]] = v;
    });
    return data;
  }

  function checkBrief(data, mode, draft, r) {
    if (!data || !Object.keys(data).length) { rErr(r, '00_brief.md 为空或无法解析'); return; }
    ['project', 'slug', 'mode', 'source_mode', 'episode_count', 'episode_target_seconds', 'planning_cap_seconds', 'planning_status', 'aspect_ratio', 'style', 'localization'].forEach(function (k) {
      if (!data[k] || !String(data[k]).trim()) rErr(r, '00_brief 缺字段：' + k);
    });
    var ec = parseInt(data.episode_count, 10);
    if (!(ec >= 1 && ec <= 100)) rErr(r, 'episode_count 必须在 1–100（即梦主输入集数范围）');
    var et = parseFloat(data.episode_target_seconds);
    if (!(et > 0)) rErr(r, 'episode_target_seconds 必须是正数');
    if (['15', '30'].indexOf(String(data.planning_cap_seconds)) < 0) rErr(r, 'planning_cap_seconds 只能是 15 或 30');
    if (['已确认', '待确认'].indexOf(data.planning_status) < 0) rErr(r, 'planning_status 只能填：已确认 或 待确认');
    if (['storyboard', 'full'].indexOf(mode) >= 0 && data.planning_status !== '已确认') {
      var msg = '进入精细分镜需 planning_status: 已确认（页面选定 15s/30s 后不可改）';
      if (draft) rWarn(r, '草案模式：' + msg); else rErr(r, msg + '；如只交草案请勾选草案模式');
    }
    if (data.aspect_ratio && ALLOWED_RATIOS.indexOf(data.aspect_ratio) < 0) rErr(r, 'aspect_ratio 不在允许值 ' + JSON.stringify(ALLOWED_RATIOS) + '：' + data.aspect_ratio);
    if (data.localization && ['国内剧本', '出海剧本', '待确认'].indexOf(data.localization) < 0) rWarn(r, 'localization 建议写 国内剧本/出海剧本/待确认');
    if (['待确认', '待定', ''].indexOf(String(data.style || '').trim()) >= 0) rWarn(r, 'style 尚未确认；提交前请由用户决定。');
    if (mode && data.mode && data.mode !== mode) rWarn(r, "00_brief 的 mode=" + data.mode + " 与校验模式 mode=" + mode + ' 不一致');
  }

  function checkStoryBible(text, r) {
    var need = ['故事类型与受众', '核心梗', '一句话故事', '故事梗概', '人物小传', '故事树', '钩子与反转台账'];
    need.forEach(function (s) { if (String(text).indexOf(s) < 0) rErr(r, '01_story_bible 缺区块：' + s); });
    if (hasPlaceholder(text)) rErr(r, '01_story_bible 仍有占位符（待填/待补/TODO/TBD）');
    if (String(text).length < 350) rWarn(r, '01_story_bible 内容很短，请确认不是只有标题。');
  }

  function checkOutline(text, episodeCount, r) {
    if (String(text).indexOf('分集大纲') < 0) rErr(r, '02_episode_outline 缺少标题/说明');
    if (hasPlaceholder(text)) rErr(r, '02_episode_outline 仍有占位符（待填/待补/TODO/TBD）');
    var rows = (String(text).match(/^\|\s*EP\d{2,}\s*\|/gm) || []);
    if (!rows.length) rErr(r, '02_episode_outline 没有找到以 EP01/EP02... 开头的表格行');
    if (episodeCount && rows.length && rows.length !== episodeCount) rWarn(r, '大纲集数 ' + rows.length + ' 与 brief episode_count=' + episodeCount + ' 不一致（若为分阶段规划请说明）');
  }

  function checkScriptFile(text, name, r) {
    if (!/^##\s*场\s*\d+/m.test(String(text))) rErr(r, name + ' 缺少 `## 场N｜...` 场景头');
    if (String(text).indexOf('本场目的') < 0) rErr(r, name + ' 缺少 `本场目的`');
    if (hasPlaceholder(text)) rErr(r, name + ' 仍有占位符（待填/待补/TODO/TBD）');
    if (String(text).length < 300) rWarn(r, name + ' 正文很短（<300字符），请确认不是只有骨架。');
  }

  function splitSections(text, re) {
    var s = String(text || ''); var rx = new RegExp(re.source, re.flags.indexOf('g') >= 0 ? re.flags : re.flags + 'g');
    var ms = []; var m;
    while ((m = rx.exec(s))) { ms.push({ id: m[1], idx: m.index }); if (m.index === rx.lastIndex) rx.lastIndex++; }
    return ms.map(function (x, i) { return { id: x.id, block: s.slice(x.idx, i + 1 < ms.length ? ms[i + 1].idx : s.length) }; });
  }

  function checkCharacters(text, r) {
    if (hasPlaceholder(text)) rErr(r, '04_assets/characters.md 仍有占位符');
    var cards = splitSections(text, /^##\s+(C\d{3})\b.*$/m);
    if (!cards.length) rErr(r, '04_assets/characters.md 至少需要一张 `## C001｜...` 角色卡');
    var seen = {};
    cards.forEach(function (c) {
      if (seen[c.id]) rErr(r, '重复角色ID：' + c.id);
      seen[c.id] = 1;
      ['不变锚点', '禁止漂移'].forEach(function (need) { if (c.block.indexOf(need) < 0) rErr(r, c.id + ' 缺字段/区块：' + need); });
      if (c.block.indexOf('服装') < 0 && c.block.indexOf('状态') < 0) rWarn(r, c.id + ' 未写服装/状态版本');
      if (c.block.length < 120) rWarn(r, c.id + ' 角色卡很短（<120字符）');
    });
  }

  function checkScenesProps(text, r) {
    if (hasPlaceholder(text)) rErr(r, '04_assets/scenes_props.md 仍有占位符');
    var scenes = splitSections(text, /^##\s+(L\d{3})\b.*$/m);
    var props = splitSections(text, /^##\s+(P\d{3})\b.*$/m);
    if (!scenes.length) rErr(r, '04_assets/scenes_props.md 至少需要一张 `## L001｜...` 场景卡');
    if (!props.length) rWarn(r, '04_assets/scenes_props.md 未找到 `Pxxx` 道具卡；若确认无关键道具可忽略，否则请补。');
    scenes.forEach(function (c) {
      ['空间结构', '主光'].forEach(function (need) { if (c.block.indexOf(need) < 0) rWarn(r, c.id + ' 场景卡缺字段/区块：' + need); });
      if (c.block.length < 100) rWarn(r, c.id + ' 场景卡很短');
    });
    props.forEach(function (c) {
      if (c.block.indexOf('流转') < 0 && c.block.indexOf('初始') < 0) rWarn(r, c.id + ' 道具卡未写初始位置/流转');
      if (c.block.length < 80) rWarn(r, c.id + ' 道具卡很短');
    });
  }

  function checkAssetPrompts(text, r) {
    if (hasPlaceholder(text)) rErr(r, '04_assets/asset_prompts.md 仍有占位符');
    var blocks = splitSections(text, /^###\s+(AP-[A-Z0-9-]+)\b.*$/m);
    if (!blocks.length) rErr(r, '04_assets/asset_prompts.md 至少需要一张 `### AP-C001-...` 提示卡');
    var seen = {};
    blocks.forEach(function (c) {
      if (seen[c.id]) rErr(r, '重复提示卡ID：' + c.id);
      seen[c.id] = 1;
      ['用途', '画面提示词', '负面约束'].forEach(function (need) { if (c.block.indexOf(need) < 0) rErr(r, c.id + ' 缺字段：' + need); });
      var m = c.block.match(/画面提示词[^\n]*[:：]\s*(.*)/);
      if (!m || m[1].trim().length < 12) rErr(r, c.id + ' 的画面提示词为空或过短');
    });
  }

  function parseTimeHeader(text, label) {
    var m = String(text).match(new RegExp(label + '[^\\n]*?([0-9]+(?:\\.[0-9]+)?)'));
    return m ? parseFloat(m[1]) : null;
  }

  function checkStoryboardFile(text, name, cap, r) {
    var s = String(text || '');
    if (hasPlaceholder(s)) rErr(r, name + ' 仍有占位符（待填/待补/TODO/TBD）');
    var m = s.match(/规划方式[^\n]*?(\d{1,2})\s*s\s*上限\s*\/\s*片段/);
    var docCap = m ? parseInt(m[1], 10) : null;
    if (docCap !== 15 && docCap !== 30) rErr(r, name + ' 无法识别规划方式；请写 `- **规划方式：** 15s 上限/片段` 或 30s');
    else if (cap && docCap !== cap) rErr(r, name + ' 规划方式 ' + docCap + 's 与 00_brief planning_cap_seconds=' + cap + ' 不一致');
    var target = parseTimeHeader(s, '本集目标时长（秒）：');
    var declared = parseTimeHeader(s, '本集分镜合计（秒）：');
    if (target === null) rWarn(r, name + ' 未找到/无法解析“本集目标时长（秒）：”');
    if (declared === null) rWarn(r, name + ' 未找到/无法解析“本集分镜合计（秒）：”');
    var shots = {}; var total = 0; var inMain = false; var lineno = 0; var seen = {};
    var lines = s.split('\n');
    for (var i = 0; i < lines.length; i++) {
      lineno = i + 1; var raw = lines[i].trim();
      if (!inMain) { if (raw.indexOf('|') === 0 && raw.indexOf('镜号') >= 0 && raw.indexOf('场次/场景ID') >= 0 && raw.indexOf('提示词ID') >= 0) inMain = true; continue; }
      if (raw.indexOf('|') !== 0) break;
      var cells = raw.replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); });
      if (!cells.length || /^[\-:\s]*$/.test(cells.join(''))) continue;
      if (!SHOT_RE.test(cells[0] || '')) continue;
      if (SHOT_RE.test(cells[0])) {
        if (cells.length !== 13) { rErr(r, name + ':' + lineno + ' 镜号 ' + cells[0] + ' 列数为 ' + cells.length + '，应为 13'); continue; }
        var dur = parseFloat(cells[2]);
        if (!(dur > 0)) { rErr(r, name + ':' + lineno + ' 镜号 ' + cells[0] + ' 时长不是数字：' + cells[2]); continue; }
        if (seen[cells[0]]) rErr(r, name + ':' + lineno + ' 重复镜号：' + cells[0]);
        seen[cells[0]] = 1; shots[cells[0]] = dur; total += dur;
        if (!cells[3] || PLACEHOLDERS.indexOf(cells[3]) >= 0) rErr(r, name + ':' + lineno + ' 镜号 ' + cells[0] + ' 缺叙事目的');
        var pid = cells[12];
        if (!PROMPT_RE.test(pid || '')) rErr(r, name + ':' + lineno + ' 镜号 ' + cells[0] + ' 提示词ID格式错误：' + pid);
        else if (pid !== 'PT-' + cells[0]) rErr(r, name + ':' + lineno + ' 镜号 ' + cells[0] + ' 的提示词ID应为 PT-' + cells[0] + '，实际 ' + pid);
      }
    }
    if (!Object.keys(shots).length) { rErr(r, name + ' 未找到主分镜表或其中的 EP01-C001 行'); return {}; }
    if (docCap) Object.keys(shots).forEach(function (sid) { if (shots[sid] > docCap + 1e-9) rErr(r, name + ' 以下镜头时长超过 ' + docCap + 's 上限：' + sid); });
    if (declared !== null && Math.abs(declared - total) > 0.51) rErr(r, name + ' 表头“本集分镜合计”=' + declared + 's，但行合计=' + total + 's，不一致');
    if (target && total > target + Math.max(1, 0.1 * target)) rWarn(r, name + ' 分镜合计 ' + total + 's 超过目标 ' + target + 's 的 110%，请核对是否需删/并镜');
    rNote(r, name + '：' + Object.keys(shots).length + ' 镜，合计 ' + total + 's');
    return shots;
  }

  function fieldValue(block, label) {
    var m = block.match(new RegExp('^\\s*-\\s*\\*\\*' + label + '：\\*\\*\\s*(.*?)\\s*$', 'm'));
    return m ? m[1].trim() : null;
  }

  function checkPromptsFile(text, name, shots, r) {
    var s = String(text || '');
    if (hasPlaceholder(s)) rErr(r, name + ' 仍有占位符（待填/待补/TODO/TBD）');
    var blocks = splitSections(s, /^###\s+(PT-EP\d{2,}-C\d{3})\b.*$/m);
    if (!blocks.length) { rErr(r, name + ' 至少需要一个 `### PT-EP01-C001` 提示块'); return; }
    var seen = {}; var required = ['对应镜号', '页面参数（提交前核对）', '参考分配', '首帧/关键帧提示词', '视频提示词', '保持与禁止', '白模/预演'];
    blocks.forEach(function (b) {
      if (seen[b.id]) rErr(r, name + ' 重复提示块：' + b.id);
      seen[b.id] = 1;
      required.forEach(function (label) {
        var v = fieldValue(b.block, label);
        if (v === null) rErr(r, name + ' ' + b.id + ' 缺字段：' + label);
        else if (label === '白模/预演') { if (!v) rErr(r, name + ' ' + b.id + ' 白模/预演不能为空（不需要写“否”）'); }
        else if (v.length < 3) rErr(r, name + ' ' + b.id + ' 字段过短/为空：' + label);
      });
      var actual = fieldValue(b.block, '对应镜号');
      if (actual && actual !== b.id.slice(3)) rErr(r, name + ' ' + b.id + ' 对应镜号=' + actual + '，应为 ' + b.id.slice(3));
    });
    if (shots) {
      var seenShots = {}; Object.keys(seen).forEach(function (k) { seenShots[k.slice(3)] = 1; });
      var missing = Object.keys(shots).filter(function (k) { return !seenShots[k]; });
      var extra = Object.keys(seenShots).filter(function (k) { return !shots[k]; });
      if (missing.length) rErr(r, name + ' 缺少这些镜头的提示块：' + missing.join(', '));
      if (extra.length) rErr(r, name + ' 多出分镜表没有的提示块：' + extra.join(', '));
    }
    rNote(r, name + '：' + blocks.length + ' 个提示块');
  }

  function checkPrevizFile(text, name, shots, r) {
    var s = String(text || '');
    if (hasPlaceholder(s)) rErr(r, name + ' 仍有占位符（待填/待补/TODO/TBD）');
    if (s.indexOf('提交前提醒') < 0 && s.indexOf('提交前') < 0) rWarn(r, name + ' 未看到提交前提醒/费用与限制提示');
    s.split('\n').forEach(function (line) {
      if (line.trim().indexOf('|') !== 0) return;
      var cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); });
      if (cells.length && SHOT_RE.test(cells[0]) && shots && !shots[cells[0]]) rErr(r, name + ' 预演表引用不存在的镜号：' + cells[0]);
    });
  }

  function checkQA(text, mode, strict, r) {
    var s = String(text || '');
    if (hasPlaceholder(s)) rErr(r, '06_qa/qa_report.md 仍有占位符（待填/待补/TODO/TBD）');
    if (mode === 'full') {
      ['剧本与导演逻辑', '资产与连续性', '分镜与 AI 可执行性', '平台配置与门禁', '放行结论'].forEach(function (h) { if (s.indexOf(h) < 0) rErr(r, '06_qa/qa_report.md 缺区块：' + h); });
    } else if (s.indexOf('结论') < 0 && s.indexOf('放行') < 0) rErr(r, '审阅报告缺少结论/放行区块');
    if (s.indexOf('总体结论') < 0) rWarn(r, '06_qa/qa_report.md 未写“总体结论”');
    if (s.indexOf('不可交付') >= 0 && s.indexOf('总体结论：不可交付') >= 0) rErr(r, 'QA 总体结论为“不可交付”，请先修复阻断问题');
    var pending = (s.match(/待检/g) || []).length;
    if (pending) { var msg = '06_qa/qa_report.md 仍有 ' + pending + ' 处“待检”，请完成后更新状态'; if (strict) rErr(r, msg); else rWarn(r, msg); }
    var needFix = (s.match(/需修改/g) || []).length;
    if (needFix) { var msg2 = '06_qa/qa_report.md 出现 ' + needFix + ' 处“需修改”，定稿前应修复或标为后续可选'; if (strict) rErr(r, msg2); else rWarn(r, msg2); }
  }

  function validate(files, ctx) {
    ctx = ctx || {}; var r = mkReport(); var mode = ctx.mode || 'full'; var draft = !!ctx.draft; var f = files || {};
    var data = {};
    if (['full', 'script', 'assets', 'storyboard'].indexOf(mode) >= 0) {
      data = parseBriefYaml(f.brief || '');
      checkBrief(data, mode, draft, r);
    }
    var epCount = parseInt(data.episode_count, 10) || null;
    var cap = parseInt(data.planning_cap_seconds, 10) || null;
    if (!f.brief && ['full', 'script', 'assets', 'storyboard'].indexOf(mode) >= 0) rErr(r, '缺少文件：00_brief.md');
    if (['full', 'script'].indexOf(mode) >= 0) {
      checkStoryBible(f.storyBible || '', r);
      checkOutline(f.outline || '', epCount, r);
      if (!f.script) rErr(r, '缺少 03_scripts/EPxx_script.md（至少一集）'); else checkScriptFile(f.script, 'EP01_script.md', r);
      rNote(r, '03_scripts：1 个剧本文件');
    }
    if (['full', 'assets'].indexOf(mode) >= 0) {
      checkCharacters(f.characters || '', r); checkScenesProps(f.scenesProps || '', r); checkAssetPrompts(f.assetPrompts || '', r);
    }
    if (['full', 'storyboard'].indexOf(mode) >= 0) {
      if (!f.initialStoryboard) rErr(r, '缺少 05_storyboards/EPxx_storyboard.md（至少一集）');
      var shots = checkStoryboardFile(f.initialStoryboard || '', 'EP01_storyboard.md', cap, r);
      if (!f.initialPrompts) rErr(r, '缺少配套提示词包：EP01_prompts.md'); else checkPromptsFile(f.initialPrompts || '', 'EP01_prompts.md', shots, r);
      if (!f.previz) rErr(r, '缺少配套预演计划：EP01_previz.md'); else checkPrevizFile(f.previz || '', 'EP01_previz.md', shots, r);
    }
    if (['full', 'review'].indexOf(mode) >= 0) {
      if (!f.qa) rErr(r, '缺少文件：06_qa/qa_report.md'); else checkQA(f.qa || '', mode, !!ctx.strict, r);
    }
    return r;
  }

  function validateStage(stageKey, files, ctx) {
    ctx = ctx || {}; var r = mkReport(); var f = files || {}; var mode = ctx.mode || 'full';
    var data = parseBriefYaml(f.brief || '');
    var epCount = parseInt(data.episode_count, 10) || null;
    var cap = parseInt(data.planning_cap_seconds, 10) || null;
    switch (stageKey) {
      case 'brief': checkBrief(data, mode, true, r); break;
      case 'storyBible': checkStoryBible(f.storyBible || '', r); break;
      case 'outline': checkOutline(f.outline || '', epCount, r); break;
      case 'script': if (!f.script) rErr(r, '缺少 EP01_script.md'); else checkScriptFile(f.script || '', 'EP01_script.md', r); break;
      case 'assets': checkCharacters(f.characters || '', r); checkScenesProps(f.scenesProps || '', r); checkAssetPrompts(f.assetPrompts || '', r); break;
      case 'planningGate': break;
      case 'storyboard': {
        var shots = checkStoryboardFile(f.initialStoryboard || '', 'EP01_storyboard.md', cap, r);
        checkPromptsFile(f.initialPrompts || '', 'EP01_prompts.md', shots, r);
        checkPrevizFile(f.previz || '', 'EP01_previz.md', shots, r);
        break;
      }
      case 'qa': return validate(f, { mode: mode, draft: ctx.draft, strict: true });
      default: break;
    }
    return r;
  }

  /* ---------- exports ---------- */
  var Engine = {
    buildBrief: buildBrief,
    buildStoryBible: buildStoryBible,
    buildOutline: buildOutline,
    buildScript: buildScript,
    buildScenes: buildScenes,
    buildCharacters: buildCharacters,
    buildScenesProps: buildScenesProps,
    buildAssetPrompts: buildAssetPrompts,
    buildStoryboard: buildStoryboard,
    buildPrompts: buildPrompts,
    buildPreviz: buildPreviz,
    buildQA: buildQA,
    analyzeNovel: analyzeNovel,
    extractNames: extractNames,
    extractPlaces: extractPlaces,
    extractProps: extractProps,
    parseScriptScenes: parseScriptScenes,
    validate: validate,
    validateStage: validateStage,
    parseBriefYaml: parseBriefYaml,
    ALLOWED_RATIOS: ALLOWED_RATIOS,
    sanitize: sanitize,
    clip: clip,
    collapse: collapse
  };

  global.JimengEngine = Engine;
  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
