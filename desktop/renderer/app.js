/* ============================================================
   导演分镜 × TapNow 网页工作台
   Author: 滑板大叔（lincer&麟柯）
   Skill: tapnow-director-storyboard v1.3.1
   ============================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'director_os_web_v1';
  const AUTHOR = '滑板大叔（lincer&麟柯）';
  const PLATFORM_OPTIONS = ['抖音短剧', '快手短剧', '红果短剧', '番茄短剧', '腾讯视频短剧', '爱奇艺短剧', '优酷短剧', '芒果TV短剧', '哔哩哔哩', '微信小程序短剧'];
  const AUDIENCE_OPTIONS = ['女频 · 18–24', '女频 · 25–35', '女频 · 31–40（真人短剧主力）', '男频 · 18–24', '男频 · 25–34（AI 漫剧主力）', '大众 · 18–35', '家庭人群 · 30–55', '学生 · 16–24'];
  const MODEL_LABELS = {
    seedream55: 'Seedream 5.5',
    chatgpt63: 'ChatGPT 6.3 Astra',
    seedance20: 'Seedance 2.0'
  };
  const PACKET_FILES = [
    { key: 'analysis', label: '00 场景导演分析', file: '00_scene_analysis.md', hint: '本场戏剧目的、节奏拍点、关键帧、情绪曲线、结尾钩子' },
    { key: 'blocking', label: '01 空间调度', file: '01_space_blocking.md', hint: '平面示意、站位、距离、轴线、路径、道具、光源' },
    { key: 'shotlist', label: '02 导演分镜表', file: '02_shotlist.md', hint: '镜号、时长、动作、表演、运镜、声音、衔接、首尾帧' },
    { key: 'imagePrompts', label: '03 图片提示词', file: '03_image_prompts.md', hint: '每镜 A–D 4 条，复杂镜 A–H 8 条' },
    { key: 'videoPrompts', label: '04 视频提示词', file: '04_video_prompts.md', hint: '按所选视频模型：Seedance 六段 / ChatGPT 对话式结构' },
    { key: 'keyframes', label: '05 首尾帧', file: '05_keyframes.md', hint: '首帧、尾帧、参考分工、上一尾帧=下一首帧' },
    { key: 'continuity', label: '06 连续性', file: '06_continuity.md', hint: '人物/道具/服装/位置/光线的逐镜状态台账' },
    { key: 'qa', label: '07 场景 QA', file: '07_scene_qa.md', hint: '导演逻辑、摄影剪辑、AI 可执行性三轮审核' }
  ];
  const SCENE_FIELD_MAP = {
    sceneTitle: 'title', sceneLocation: 'location', sceneTime: 'time', sceneStatus: 'status',
    sceneEmotion: 'emotion', sceneCast: 'cast', sceneProps: 'props', scenePurpose: 'purpose',
    sceneBeats: 'beats', sceneSpace: 'space', sceneFurniture: 'furniture', sceneLight: 'light',
    sceneColor: 'color', sceneMaterial: 'material', sceneStandArea: 'standArea', sceneSound: 'sound'
  };
  const BRIEF_FIELD_MAP = {
    projectName: 'projectName', source: 'source', scope: 'scope', genre: 'genre', platform: 'platform',
    episodes: 'episodes', duration: 'duration', shotBudget: 'shotBudget', aspect: 'aspect',
    resolution: 'resolution', language: 'language', style: 'style', styleOverride: 'styleOverride', author: 'author'
  };
  const UPSTREAM_FILES = [
    { key: 'brief', stage: 'brief', label: '00 立项 Brief', file: '00_brief.md', hint: '项目 / 集数 / 单集时长 / 画幅 / 风格 / 规划方式' },
    { key: 'storyBible', stage: 'storyBible', label: '01 故事设定', file: '01_story_bible.md', hint: '类型/受众/核心梗/一句话故事/人物小传/故事树/钩子台账' },
    { key: 'outline', stage: 'outline', label: '02 分集大纲', file: '02_episode_outline.md', hint: '每集目标/开场钩子/主要事件/反转/结尾钩子/涉及资产' },
    { key: 'script', stage: 'script', label: '03 剧本正文', file: '03_scripts/EP01_script.md', hint: '场号/日夜/内外/地点/本场目的/动作/台词/音效' },
    { key: 'characters', stage: 'assets', label: '04a 角色资产卡', file: '04_assets/characters.md', hint: 'C 编号/不变锚点/服装状态/禁止漂移/参考图需求' },
    { key: 'scenesProps', stage: 'assets', label: '04b 场景与道具', file: '04_assets/scenes_props.md', hint: 'L/P 编号/空间/主光/材质/道具流转' },
    { key: 'assetPrompts', stage: 'assets', label: '04c 资产生图提示', file: '04_assets/asset_prompts.md', hint: 'AP 卡：用途/画面提示词/负面约束/验收重点' },
    { key: 'initialStoryboard', stage: 'storyboard', label: '05a 初版分镜', file: '05_storyboards/EP01_storyboard.md', hint: '15s/30s 规划 + 镜号/时长/动作/运镜/参考资产' },
    { key: 'initialPrompts', stage: 'storyboard', label: '05b 逐镜提示词', file: '05_storyboards/EP01_prompts.md', hint: 'PT 卡：参考分配/首帧/视频提示/保持与禁止' },
    { key: 'previz', stage: 'storyboard', label: '05c 白模预演', file: '05_storyboards/EP01_previz.md', hint: '是否建议白模/验证什么/验收点/费用提醒' },
    { key: 'qa', stage: 'qa', label: '06 QA 报告', file: '06_qa/qa_report.md', hint: '三轮质检 + 平台门禁 + 放行结论' }
  ];

  /* 即梦上游工作流：镜像 jimeng-shortdrama-studio/workflow/workflow.json 的 8 个节点 */
  const JIMENG_STAGES = [
    { key: 'brief', badge: 'S0', title: 'S0 立项 Brief', desc: '把项目名、集数、单集时长、画幅、风格写成 00_brief.md（yaml 块 + 默认假设）。', files: ['brief'], gate: null },
    { key: 'storyBible', badge: 'G1', title: 'G1 故事设定', desc: '类型与受众、核心梗、一句话故事、故事梗概、人物小传、故事树、钩子台账、合规自检。', files: ['storyBible'], gate: 'G1', gateTitle: '确认故事设定' },
    { key: 'outline', badge: 'G2', title: 'G2 分集大纲', desc: '每集一行：目标 / 开场钩子 / 主要事件 / 冲突升级 / 反转爽点 / 结尾钩子 / 估算时长 / 涉及资产。', files: ['outline'], gate: 'G2', gateTitle: '确认分集大纲' },
    { key: 'script', badge: 'G3', title: 'G3 剧本正文', desc: '每集一个 EPxx_script.md：场号、日夜内外、地点、本场目的、动作、台词、OS、音效、道具。', files: ['script'], gate: 'G3', gateTitle: '确认剧本正文' },
    { key: 'assets', badge: 'G4', title: 'G4 全剧资产定版', desc: '角色卡 C、场景 L、道具 P 与 AP 生图提示卡三件套。', files: ['characters', 'scenesProps', 'assetPrompts'], gate: 'G4', gateTitle: '确认全剧资产锚点' },
    { key: 'planningGate', badge: 'G5', title: 'G5 锁定规划方式（15s / 30s）', desc: '这是人工决策门：选定后写入 00_brief.md，页面选定后不可修改。', files: [], decision: true, gate: 'G5', gateTitle: '选择并确认 15s 或 30s 规划方式' },
    { key: 'storyboard', badge: 'G5B', title: 'G5B 分镜与逐镜提示词', desc: '初版分镜表（13 列，镜号→PT 一一对应）、逐镜提示词、白模预演计划。', files: ['initialStoryboard', 'initialPrompts', 'previz'], gate: 'G5B', gateTitle: '确认分镜表、逐镜提示词与预演建议' },
    { key: 'qa', badge: 'G6', title: 'G6 三轮质检与放行', desc: '剧本与导演逻辑 / 资产与连续性 / 分镜与 AI 可执行性 / 平台配置与门禁 / 放行结论。', files: ['qa'], gate: 'G6', gateTitle: '最终验收/放行' }
  ];
  const UPSTREAM_FILE_KEYS = UPSTREAM_FILES.map((f) => f.key);

  const SAMPLE_SCRIPT = `【EP01 · 原著第1—3章 · 剧本片段】
喜房红烛。林燕儿被逼与公鸡拜堂，送入洞房。肖嬷嬷抱着公鸡进来：“王爷正忙着明日迎娶侧妃。今晚，就让这只公鸡同你洞房吧。”门被锁死。林燕儿发现原主中了乌头毒，进空间医疗站解毒，又把公鸡烤了吃：“洞房花烛夜丧偶，因为我把丈夫吃了。”
次日，萧青青进门，命正妃林燕儿敬茶。林燕儿拒绝：“按礼制，应是侧妃向我敬茶。”萧青青假摔碰瓷，周明武下令杖毙。林燕儿两巴掌一脚把萧青青打倒：“刚才她摔倒同我没关系，现在才是我把她弄倒的。”周明武暴怒，林燕儿近身抽他两巴掌、一拳打吐黑血，手术刀抵住脖子，要求单独谈。`;

  const SAMPLE_ANALYSIS = `# 01 导演分析（EP01）

## 一、故事信息
- 类型：古装穿越 / 大女主 / 爽文 / 轻喜
- 背景：大武朝，镇王府与将军府
- 核心事件：林燕儿穿成被赐婚羞辱镇王的“笑话王妃”，洞房夜反杀、烤鸡、次日敬茶局打脸萧青青，并挟持周明武谈判。
- 核心冲突：林燕儿要活命、要和离；周明武要发泄被羞辱的怒火；萧青青要借刀杀人。
- 转折：所有人以为林燕儿必死，她却用医术、空间、武力和一把手术刀反转局面。
- 结尾悬念：她坐上周明武面前的主位，银色手枪上膛——“王爷，我们谈笔生意。”

## 二、人物信息
- 林燕儿：现代顶级医疗专家/科学家，古武冠军；表面冷静毒舌，内心算账；目标是一个月和离。
- 周明武：镇王，大武战神；外表冷厉，内里伤痕累累；先看不起林燕儿，被救三次后开始失控。
- 萧青青：侧妃，白莲花；表面柔弱，内里狠毒，擅演碰瓷。
- 肖嬷嬷、燕环：王府下人，前期欺压者。
- 双儿、林婆：林燕儿陪嫁，一个忠心一个欺主。

## 三、场景信息
- 婚房：红烛暖光，门从外落锁，床/桌/窗构成封闭空间。
- 战魂楼：主位、轮椅、茶几、茶盘；门外护卫；次日晨光。

## 四、戏剧节奏
荒诞屈辱 → 烤鸡喜剧 → 敬茶压抑 → 毒舌反击 → 打脸爆爽 → 挟持谈判悬念。

## 五、导演结论
- 本集表达：一个被当成笑话的女人，用最不按常理的方式把“羞辱局”打回去。
- 观众关注：林燕儿的眼神、公鸡、烤鸡、银色手枪、手术刀。
- 观众情绪：荒诞→爆笑→解气→想看下一集。
- 最重要的一帧：林燕儿坐在主位，银色手枪凭空出现，手指搭上扳机。
- 最值得设计的一瞬：她边啃鸡腿边平静宣布“洞房花烛夜丧偶，因为我把丈夫吃了”。`;

  const ANALYSIS_TEMPLATE = `# 01 导演分析

## 一、故事信息
- 类型：
- 背景：
- 时间：
- 地点：
- 核心事件：
- 核心冲突：
- 情节转折：
- 结尾悬念：

## 二、人物信息
- 主角：
- 对手：
- 关系变化：
- 本集行动目的：

## 三、场景信息
- 主场景：
- 空间结构：
- 时间/天气：
- 主光方向：
- 关键道具：

## 四、戏剧节奏
- 铺垫：
- 积累：
- 爆发：
- 释放：
- 反转：
- 悬念：

## 五、导演结论
- 本集表达什么：
- 观众应关注什么：
- 观众应产生什么情绪：
- 最重要的一帧：
- 最值得设计的一瞬：
- 视觉母题：
- 声音母题：`;

  const DEFAULT_IMAGE_MODEL = 'seedream55';
  const DEFAULT_VIDEO_MODEL = 'seedance20';

  function blankBrief() {
    return {
      projectName: '', source: '', scope: '', genre: '', platform: '', episodes: 1,
      duration: 120, shotBudget: 30, aspect: '9:16',
      resolution: '2K 图片 / 720p 视频草稿 / 1080p 视频定稿',
      language: '简体中文', style: '东方古风，半写实3D国漫、电影级游戏角色建模风格',
      styleOverride: '', author: AUTHOR, imageModel: DEFAULT_IMAGE_MODEL, videoModel: DEFAULT_VIDEO_MODEL,
      platforms: [], audiences: [], genreAuto: null
    };
  }

  function defaultScene() {
    return {
      id: '', title: '', location: '', time: '', status: 'draft', emotion: 5, cast: '', props: '',
      purpose: '', beats: '', space: '', furniture: '', light: '', color: '', material: '',
      standArea: '', sound: ''
    };
  }

  function makeScene(overrides) {
    return Object.assign(defaultScene(), overrides || {});
  }

  function blankUpstream() {
    const u = {};
    UPSTREAM_FILES.forEach((f) => { u[f.key] = ''; });
    return u;
  }

  function blankAgent() {
    return { messages: [], api: { baseUrl: '', apiKey: '', model: '', enabled: false } };
  }

  function blankJimeng() {
    return { stage: 'brief', gates: {}, mode: 'full', planningCap: null, planningLocked: false, validation: null };
  }

  function blankWizard() {
    return { step: 1, confirmed: false, route: 'J2T' };
  }

  function createBlankState() {
    return {
      version: 1, brief: blankBrief(), scriptText: '', directorAnalysis: '',
      scenes: [], packets: {}, activeSceneId: null, packetSceneId: null, packetTab: 'analysis',
      activeView: 'upload', importMeta: null,
      upstreamTab: 'brief', upstream: blankUpstream(),
      jimeng: blankJimeng(), wizard: blankWizard(),
      agent: blankAgent()
    };
  }

  function createSampleState() {
    const s = createBlankState();
    s.brief = Object.assign(blankBrief(), {
      projectName: '狂妃靠近，王爷在颤抖',
      source: '番茄小说 · 爱吃兰花蟹 · 全本 1410 章',
      scope: 'EP01—EP05（原著第1—15章）；首轮先做 EP01 样板',
      genre: '古装 / 穿越 / 大女主 / 爽文 / 轻喜',
      platform: '抖音 / 番茄短剧',
      episodes: 5, duration: 120, shotBudget: 30,
      style: '东方古风，半写实3D国漫、电影级游戏角色建模风格',
      author: AUTHOR,
      imageModel: 'seedream55',
      videoModel: 'seedance20'
    });
    s.scriptText = SAMPLE_SCRIPT;
    s.directorAnalysis = SAMPLE_ANALYSIS;
    s.scenes = [
      makeScene({
        id: 'EP01-S01', title: '洞房花烛夜，我把夫君烤了', location: '镇王府·婚房',
        time: '夜 / 室内，红烛', status: 'ready', emotion: 8,
        cast: 'C001 林燕儿；C002 肖嬷嬷；C003 燕环（门外）',
        props: 'P001 红盖头；P002 公鸡；P003 空间手环；P004 烤鸡；P005 手术刀',
        purpose: '建立穿越/空间/医术/毒舌人设；用“把丈夫烤了”的荒诞反转完成第一波记忆点。',
        beats: `1. 喜房红烛，门被落锁；肖嬷嬷抱公鸡进来，宣布王爷让公鸡与王妃洞房。\n2. 林燕儿扯下盖头，消化原主记忆；头晕进空间，自检发现乌头毒，解毒。\n3. 饥饿，盯上公鸡：“挺肥。”抓进空间小厨房，二十分钟后端出烤鸡。\n4. 边啃鸡腿边OS：“洞房花烛夜丧偶，因为我把丈夫吃了。”`,
        space: '婚房：床靠右，桌居中，门在左侧，窗在后墙；空间紧凑，人物围绕床/桌/门调度。',
        furniture: '木门在左，门闩从外落锁；雕花木床在右；圆桌在中间；后墙窗棂；红烛在床左前。',
        light: '红烛左前方暖光；窗外冷月光作辅光；门缝透进走廊微光。',
        color: '红金主调，暗红阴影，肤色保留暖调；烤鸡金黄为喜剧强调色。',
        material: '木地板、雕花木床、红帐、喜字、红烛、陶瓷盘。',
        standArea: '床沿、桌旁、门口三处可站人；空间小，动作线路短。',
        sound: '远处锣鼓渐弱；落锁声；门外燕环哄笑；烛火轻响；烤鸡出炉的滋滋声。'
      }),
      makeScene({
        id: 'EP01-S02', title: '正妃给侧妃敬茶？本妃不伺候', location: '镇王府·战魂楼大厅',
        time: '次日晨 / 室内', status: 'ready', emotion: 9,
        cast: 'C001 林燕儿；C002 周明武；C003 萧青青；C004 秀云；C005 青明',
        props: 'P006 茶盘；P007 热茶；P008 银手枪；P009 手术刀；P010 力量增强剂',
        purpose: '白莲花碰瓷 → 反手打脸 → 挟持王爷 → 开启和离谈判；完成本集最大爽点与结尾钩子。',
        beats: `1. 萧青青命人端茶，要正妃给侧妃敬茶；周明武冷声施压。\n2. 林燕儿拒绝：“按礼制，应是侧妃向我敬茶。”\n3. 萧青青假意拉手劝和，背对王爷使狠眼色，随后自己摔倒碰瓷。\n4. 林燕儿两巴掌一脚把萧青青打倒：“刚才她摔倒同我没关系，现在才是我把她弄倒的。”\n5. 周明武下令杖毙；林燕儿瞬间近身，两巴掌一拳，把他打吐黑血，手术刀抵颈。\n6. 林燕儿要求单独谈；周明武喝退众人；门合拢，林燕儿坐上主位，银手枪上膛：“王爷，我们谈笔生意。”`,
        space: '大厅：主位在正北，周明武轮椅在主位左侧，萧青青在右侧，门在南；茶盘在萧青青手边，护卫在门外。',
        furniture: '深木主位座椅、轮椅、茶几、茶盘、屏风、南侧大门、柱子。',
        light: '晨光从南门斜入；厅内烛火与深木阴影形成冷暖对照；人物面部侧光。',
        color: '冷青 + 暗红；萧青青红妆为强调色，林燕儿月白/素色为主。',
        material: '青石地面、深木梁柱、暗红地毯、金属茶具、瓷茶盏。',
        standArea: '厅心、主位前、轮椅侧、门口；对峙轴线为主位—厅心。',
        sound: '茶盏轻响、轮椅滚动、巴掌、拳击、枪上膛、门外护卫脚步。'
      })
    ];
    s.activeSceneId = 'EP01-S01';
    s.packetSceneId = 'EP01-S01';
    s.activeView = 'brief';
    s.importMeta = { fileName: '狂妃靠近，王爷在颤抖.docx', title: '狂妃靠近，王爷在颤抖', chars: SAMPLE_SCRIPT.length, chapters: 1410, at: new Date().toLocaleString('zh-CN'), demo: true };
    return s;
  }

  /* ---------- utilities ---------- */
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const orDash = (v) => (v === undefined || v === null || String(v).trim() === '' ? '—' : String(v));
  let toastTimer = null;

  function toast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) { return null; }
  }

  function normalizeState(raw) {
    const blank = createBlankState();
    if (!raw || typeof raw !== 'object') return blank;
    const s = Object.assign(blank, raw);
    s.brief = Object.assign(blankBrief(), raw.brief || {});
    s.brief.platforms = Array.isArray(s.brief.platforms) ? s.brief.platforms : [];
    s.brief.audiences = Array.isArray(s.brief.audiences) ? s.brief.audiences : [];
    s.brief.genreAuto = (s.brief.genreAuto && typeof s.brief.genreAuto === 'object') ? s.brief.genreAuto : null;
    s.scenes = Array.isArray(raw.scenes) ? raw.scenes.map((sc) => Object.assign(defaultScene(), sc)) : [];
    s.packets = raw.packets && typeof raw.packets === 'object' ? raw.packets : {};
    s.activeSceneId = raw.activeSceneId || (s.scenes[0] && s.scenes[0].id) || null;
    s.packetSceneId = raw.packetSceneId || s.activeSceneId;
    s.packetTab = raw.packetTab || 'analysis';
    s.scriptText = raw.scriptText || '';
    s.directorAnalysis = raw.directorAnalysis || '';
    s.upstreamTab = raw.upstreamTab || 'brief';
    if (UPSTREAM_FILE_KEYS.indexOf(s.upstreamTab) < 0) s.upstreamTab = 'brief';
    s.upstream = Object.assign(blankUpstream(), raw.upstream || {});
    s.jimeng = Object.assign(blankJimeng(), raw.jimeng || {});
    s.jimeng.gates = Object.assign({}, (raw.jimeng && raw.jimeng.gates) || {});
    if (!s.jimeng.mode) s.jimeng.mode = 'full';
    if (s.jimeng.planningLocked && !s.jimeng.planningCap) s.jimeng.planningCap = 15;
    s.wizard = Object.assign(blankWizard(), raw.wizard || {});
    if (['J2T', 'T', 'J'].indexOf(s.wizard.route) < 0) s.wizard.route = 'J2T';
    if (s.wizard.step < 1 || s.wizard.step > 3) s.wizard.step = 1;
    const rawAgent = raw.agent || {};
    s.agent = Object.assign(blankAgent(), rawAgent);
    s.agent.messages = Array.isArray(rawAgent.messages) ? rawAgent.messages : [];
    s.agent.api = Object.assign(blankAgent().api, rawAgent.api || {});
    s.activeView = raw.activeView || 'brief';
    s.importMeta = raw.importMeta || null;
    if (!s.scenes.some((x) => x.id === s.activeSceneId)) s.activeSceneId = s.scenes[0] ? s.scenes[0].id : null;
    if (!s.scenes.some((x) => x.id === s.packetSceneId)) s.packetSceneId = s.activeSceneId;
    if (!s.brief.projectName && !s.scriptText && !s.scenes.length) s.activeView = 'upload';
    return s;
  }

  function getActiveScene() {
    return state.scenes.find((s) => s.id === state.activeSceneId) || null;
  }

  function getPacketScene() {
    return state.scenes.find((s) => s.id === state.packetSceneId) || getActiveScene();
  }

  function safeStyle() {
    const b = state.brief;
    return b.style === '自定义' ? (b.styleOverride || '自定义画风') : b.style;
  }

  function imageModelText() {
    return state.brief.imageModel === 'chatgpt63'
      ? 'ChatGPT 6.3 Astra（图片层：对话式生图 / 改图 / 参考一致性）'
      : 'Seedream 5.5（图片层：分镜图 / 人物 / 场景）';
  }

  function videoModelText() {
    return state.brief.videoModel === 'chatgpt63'
      ? 'ChatGPT 6.3 Astra（视频层：对话式视频生成 / 编辑；按平台实际能力）'
      : 'Seedance 2.0（视频层：图生视频）';
  }

  function imageModelInstruction() {
    if (state.brief.imageModel === 'chatgpt63') {
      return 'ChatGPT 6.3 Astra：对话式结构化图片提示词，使用【任务】【参考分工】【主体与构图】【动作与表演】【光线与色彩】【风格】【保持与限制】；高细节、质量取最高可用、不锁 2K、不设每镜固定张数；仍每镜输出 A–D 4 条（复杂镜 A–H 8 条）。';
    }
    return 'Seedream 5.5：中文长句，句尾“不要出现…”；9:16、2K、每镜 A–D 4 条（复杂镜 A–H 8 条）；无场景空镜图/角色图/道具图时写文字锚点并标 @待生成，不虚构参考图。';
  }

  function videoModelInstruction() {
    if (state.brief.videoModel === 'chatgpt63') {
      return 'ChatGPT 6.3 Astra：对话式视频提示词，使用【任务】【参考分工】【镜头】【动作与表演】【运镜】【口型】【风格】【保持与限制】；按平台实际能力，不假设固定时长/分辨率/音频能力。';
    }
    return 'Seedance 2.0：TapNow 六段结构，顺序不可改：【禁令】→【参考分工】→【镜头】→【运镜】→【口型】→【风格】；每镜一个主要运动，写清起幅/落幅；视频不挂音频参考，声音后期 TTS 处理。';
  }

  /* ---------- markdown builders ---------- */
  function buildBriefMarkdown() {
    const b = state.brief;
    const style = safeStyle() + (b.styleOverride && b.style !== '自定义' ? `（项目覆盖：${b.styleOverride}）` : '');
    return `# 00_brief.md｜项目立项表

> 技能：tapnow-director-storyboard v1.3.1  
> 作者署名：${b.author || AUTHOR}  
> 导出时间：${new Date().toLocaleString('zh-CN')}

## STEP 0 模型选择（分开提问）

- 图片层模型（单选）：${imageModelText()}
- 视频层模型（单选）：${videoModelText()}
- 选择规则：图片层 A. Seedream 5.5 / B. ChatGPT 6.3 Astra；视频层 A. Seedance 2.0 / B. ChatGPT 6.3 Astra；未选层默认补 Seedream 5.5 + Seedance 2.0。
- 选择状态：图片层已选 / 视频层已选

## 项目档案

| 项目 | 内容 |
|---|---|
| 项目名 | ${orDash(b.projectName)} |
| 改编来源 | ${orDash(b.source)} |
| 改编范围 | ${orDash(b.scope)} |
| 类型 | ${orDash(b.genre)} |
| 目标平台 / 受众 | ${orDash(b.platform)} |
| 总集数 | ${orDash(b.episodes)} |
| 单集时长 | ${orDash(b.duration)} 秒 |
| 单集镜头预算 | ${orDash(b.shotBudget)} 镜 |
| 画幅 | ${orDash(b.aspect)} |
| 分辨率 | ${orDash(b.resolution)} |
| 图片模型 / 参数 | ${state.brief.imageModel === 'chatgpt63' ? 'ChatGPT 6.3 Astra：对话式、高细节、质量最高可用、不锁 2K、不设每镜固定张数' : 'Seedream 5.5：9:16、2K、每镜4张（复杂镜8张）、中文长句'} |
| 视频模型 / 参数 | ${state.brief.videoModel === 'chatgpt63' ? 'ChatGPT 6.3 Astra：对话式视频生成/编辑，按平台实际能力' : 'Seedance 2.0：草稿 720p/3–4s/静音；定稿 1080p/4–5s/静音'} |
| 画风 | ${style || '—'} |
| 声音方案 | 视频静音 + TTS / 音效 / BGM 后期 |
| 语言 | ${orDash(b.language)} |
| 作者署名 | ${b.author || AUTHOR} |

## 全剧视觉锚点

- 主色 / 辅色 / 强调色：待导演在 STEP 1 锁定
- 光影风格：待导演在 STEP 1 锁定
- 摄影性格：待导演在 STEP 1 锁定
- 剪辑节奏：待导演在 STEP 1 锁定
- 表演风格：待导演在 STEP 1 锁定
- 视觉母题：待导演在 STEP 1 锁定
- 声音母题：待导演在 STEP 1 锁定

## 假设台账

| 未指定项 | 采用值 | 依据 | 是否影响核心结果 |
|---|---|---|---|
| 单镜时长 | 3–5s | 生成默认；长台词拆镜 | 否 |
| 图片层默认 | Seedream 5.5 | 用户未选图片层时默认补 | 否 |
| 视频层默认 | Seedance 2.0 | 用户未选视频层时默认补 | 否 |
| 场景空镜图 | 可选后补 | 场景文字卡定稿即触发分镜；空镜图不阻塞 | 否 |
| 角色 / 道具参考图 | 可选后补 | 无图标 @待生成，写文字锚点 | 否 |
`;
  }

  function buildAnalysisPrompt() {
    const b = state.brief;
    return `你是资深影视导演、摄影指导、分镜师、动作指导与 AI 视频提示词架构师。请严格执行《TapNow × 导演分镜融合技能 v1.3.1》的 STEP 1：读全剧本 + 导演分析。

【项目】
- 项目名：${orDash(b.projectName)}
- 改编范围：${orDash(b.scope)}
- 类型：${orDash(b.genre)}
- 画幅：${orDash(b.aspect)}
- 画风：${safeStyle()}
- 总集数：${orDash(b.episodes)}；单集时长：${orDash(b.duration)}秒；单集镜头预算：${orDash(b.shotBudget)}镜
- 图片层模型：${imageModelText()}
- 视频层模型：${videoModelText()}
- 作者署名：${b.author || AUTHOR}

【剧本 / 小说片段】
${state.scriptText || '（请先粘贴剧本、原著片段或故事大纲）'}

【任务】
输出 01_director_analysis.md 的完整正文。必须包含：
1. 故事信息：类型、背景、时间、地点、核心事件、核心冲突、情节转折、结尾悬念。
2. 人物信息：身份、视觉年龄、外貌、服装、性格、人物关系、当前情绪（表层/潜台词）、行动目的、说话方式。
3. 场景信息：空间结构、室内外、时间天气、主光方向、环境光、主要道具、人物活动区域。
4. 戏剧节奏：信息铺垫 → 情绪积累 → 冲突爆发 → 情绪释放 → 反转 → 悬念；标出情绪值。
5. 导演结论：这场/集表达什么、观众该关注什么、该产生什么情绪、哪一个画面最重要、哪一个瞬间最值得重点设计、视觉母题、声音母题。

【硬性规则】
- 原剧本是故事依据，不改主线、人物关系、关键台词与结局；导演优化只落在镜头语言、动作、表演、节奏、视觉细节，并标注“导演设计”。
- 角色认知只能基于截至本场已知道的信息，不得提前泄露后文设定。
- 不写小说正文，不写分镜表，不写提示词；输出导演分析。
- 直接输出 Markdown，不要解释你如何工作。`;
  }

  function sceneSummaryBlock(scene) {
    return `- 场号：${orDash(scene.id)}
- 场景名称：${orDash(scene.title)}
- 地点：${orDash(scene.location)}
- 时间 / 天气：${orDash(scene.time)}
- 状态：${scene.status === 'ready' ? '定稿（已解锁分镜包）' : '草稿'}
- 情绪值：${orDash(scene.emotion)} / 10
- 出场人物：${orDash(scene.cast)}
- 关键道具：${orDash(scene.props)}
- 戏剧目的：${orDash(scene.purpose)}

## 场景文字卡
- 空间结构：${orDash(scene.space)}
- 门窗 / 家具：${orDash(scene.furniture)}
- 主光方向：${orDash(scene.light)}
- 色温 / 色彩：${orDash(scene.color)}
- 材质 / 地面：${orDash(scene.material)}
- 可站人区域：${orDash(scene.standArea)}
- 声音环境：${orDash(scene.sound)}

## 本场节拍 / 剧情文字
${scene.beats || '（待补）'}`;
  }

  function buildSceneCardMarkdown(scene) {
    if (!scene) return '';
    return `# 场景文字卡｜${scene.id} ${scene.title || ''}

> ${scene.status === 'ready' ? '状态：定稿（已解锁场景分镜包）' : '状态：草稿（修改后可标记定稿）'}
> 场景文字卡是分镜的直接触发物；空镜图可选后补。

${sceneSummaryBlock(scene)}
`;
  }

  function shotId(scene, n) {
    const suffix = String(n).padStart(3, '0');
    const base = /^EP\d{2}-S\d{2}$/.test(scene.id) ? scene.id : (scene.id || 'EP01-S01');
    return `${base}-C${suffix}`;
  }

  /* ---------- packet prompt ---------- */
  function buildPacketPrompt(scene) {
    if (!scene) return '';
    const b = state.brief;
    return `你是资深影视导演、摄影指导、分镜师、动作指导与 AI 视频提示词架构师。请严格执行《TapNow × 导演分镜融合技能 v1.3.1》的 STEP 4：场景文字卡定稿后，直接生成该场景的完整分镜包。

【项目】
- 项目名：${orDash(b.projectName)}
- 改编范围：${orDash(b.scope)}
- 类型：${orDash(b.genre)}
- 画幅：${orDash(b.aspect)}
- 画风：${safeStyle()}
- 单集时长：${orDash(b.duration)}秒；单集镜头预算：${orDash(b.shotBudget)}镜
- 人物/场景/道具参考图：可选后补；未生成时标 @待生成，不虚构参考图
- 作者署名：${b.author || AUTHOR}

【模型选择（分层记录）】
- 图片层：${imageModelText()}
  - 写法：${imageModelInstruction()}
- 视频层：${videoModelText()}
  - 写法：${videoModelInstruction()}

【当前场景文字卡】
${sceneSummaryBlock(scene)}

【本次范围】
- 只处理当前场景：${scene.id}；不要生成其他场景，不要改写前场剧情。
- 镜头编号：${scene.id}-C001、${scene.id}-C002……（删镜保留空号，不重排）。
- 先读场景文字卡，再拆节拍、排空间、出分镜、写提示词；场景文字卡定稿即可拆镜，不等场景空镜图。
- 上一场尾态：${getPreviousScene(scene) ? `${getPreviousScene(scene).id} 的场尾状态（见其连续性台账；若未填则按本场起始状态建立）` : '无（本场为第一场；按场景文字卡建立起始状态）'}

【必须输出的 8 个文件（按顺序）】
1. 00_scene_analysis.md：本场导演分析（戏剧目的、三问、节奏拍点、最重要一帧、结尾钩子）。
2. 01_space_blocking.md：空间调度（平面示意、站位、距离、180°轴线、移动路径、道具、光源、摄影机侧）。
3. 02_shotlist.md：导演分镜表。每镜必须包含：镜号｜时长｜叙事目的｜景别｜机位/角度｜构图｜人物与空间位置｜动作（起始→过程→结束）｜表演/微表情｜摄影机运动（起幅→过程→落幅）｜光影/色彩｜道具与连续性｜图片描述（首帧/尾帧）｜声音｜衔接/转场｜首尾帧｜提示词ID。默认 3–5 秒/镜；一镜一个主要视觉动作；重要节拍给足镜头。
4. 03_image_prompts.md：逐镜图片提示词。每镜 A–D 4 条（首帧/动作中段/尾帧反应/备用角度），复杂镜 A–H 8 条。按上面所选图片层模型的写法输出。无场景空镜/角色/道具图时，把文字锚点写进提示词并标 @待生成。
5. 04_video_prompts.md：逐镜视频提示词。按上面所选视频层模型的写法输出。每镜写清动作起止、表演、运镜起幅/落幅、口型/OS、光影；不要把多个镜头塞进一个提示词。
6. 05_keyframes.md：关键镜首帧/尾帧、参考图或文字锚点分工、上一镜尾帧=下一镜首帧。
7. 06_continuity.md：连续性状态台账（人物位置/姿态、手部/持物、视线、道具位置、场景状态、时间/天气、服装/伤病）。
8. 07_scene_qa.md：导演逻辑 / 摄影剪辑 / AI 可执行性三轮审核；逐项标记 通过 / 需要优化 / 不通过；不通过项必须修改后再放行。

【硬性规则】
- 原剧本优先：不改剧情方向、人物关系、关键台词与结局；导演优化标注为“导演设计”。
- 不输出抽象情绪：写成眉毛、眼神、呼吸、嘴角、手指、重心、视线。
- 空间/轴线/视线/动作连续：人物不瞬移、不穿墙穿桌、左右手不互换。
- 一镜一个主要视觉动作；复杂动作拆成“准备→发力→接触→结果→反应”。
- 每镜必须有叙事目的；写不出目的就删。
- 场景空镜图如未生成，不挂场景图、不写 @L001 图片参考；只在【镜头】/【画面提示词】写场景文字锚点。
- 有台词才写【口型】；内心独白写“无口型：画外音，人物全程闭嘴”。
- 不要解释你的工作过程，直接输出 8 个文件的 Markdown 正文；每个文件用二级标题「## 文件名」分隔。`;
  }

  function getPreviousScene(scene) {
    const idx = state.scenes.findIndex((s) => s.id === scene.id);
    return idx > 0 ? state.scenes[idx - 1] : null;
  }

  /* ---------- packet templates ---------- */
  function sceneFieldLines(scene) {
    return `- 场号：${orDash(scene.id)}
- 场景：${orDash(scene.title)}
- 地点：${orDash(scene.location)}
- 时间 / 天气：${orDash(scene.time)}
- 出场人物：${orDash(scene.cast)}
- 关键道具：${orDash(scene.props)}
- 戏剧目的：${orDash(scene.purpose)}
- 情绪值：${orDash(scene.emotion)} / 10
- 空间结构：${orDash(scene.space)}
- 门窗 / 家具：${orDash(scene.furniture)}
- 主光方向：${orDash(scene.light)}
- 色温 / 色彩：${orDash(scene.color)}
- 材质 / 地面：${orDash(scene.material)}
- 可站人区域：${orDash(scene.standArea)}
- 声音环境：${orDash(scene.sound)}`;
  }

  function tplAnalysis(scene) {
    return `# 00 场景导演分析｜${scene.id}

## 场景信息
${sceneFieldLines(scene)}

## 三问
1. 本场在讲什么气氛：待补
2. 每一拍在推动什么：待补
3. 观众应产生什么情绪：待补

## 节奏拍点
| 节拍 | 内容 | 功能 | 情绪值 | 对应镜号 |
|---|---|---|---|---|
| 1 | 待补 | 铺垫 | ${orDash(scene.emotion)} | ${shotId(scene, 1)} |
| 2 | 待补 | 积累/爆发/释放 |  |  |
| 3 | 待补 | 悬念 |  |  |

## 导演结论
- 观众先看谁/看什么：待补
- 最重要的一帧：待补
- 最值得设计的一瞬：待补
- 视觉母题：待补
- 声音母题：待补
- 结尾钩子：待补`;
  }

  function tplBlocking(scene) {
    return `# 01 场景空间调度｜${scene.id}

| 项目 | 内容 |
|---|---|
| 时间/天气 | ${orDash(scene.time)} |
| 空间结构 | ${orDash(scene.space)} |
| 门窗/家具 | ${orDash(scene.furniture)} |
| 人物初始位置 | 待补（画面左/中/右，近/中/远） |
| 人物 B 初始位置 | 待补 |
| 初始距离 | 待补 |
| 活动区域 | ${orDash(scene.standArea)} |
| 主要道具位置 | 待补（${orDash(scene.props)}） |
| 摄影机主机位 | 待补 |
| 180°轴线 | 待补 |
| 主光方向 | ${orDash(scene.light)} |
| 出入口 | 待补 |

## 平面示意

\`\`\`
（窗/主光）
      ↓
 [家具/道具]        A（左）────── B（右）      → 门
                摄影机（轴线一侧）
\`\`\`

## 走位与调度

| 节拍 | 人物 | 起始站位 | 移动路径 | 结束站位 | 动作/视线 | 轴线是否变化 |
|---|---|---|---|---|---|---|
| 1 | 待补 |  |  |  |  |  |

## 跨轴/换位

- 是否跨轴：待补
- 过渡方式：待补
- 理由：待补`;
  }

  function tplShotlist(scene) {
    const s1 = shotId(scene, 1);
    return `# 02 场景导演分镜表｜${scene.id}

## 场景：${orDash(scene.title)}｜地点：${orDash(scene.location)}｜时间：${orDash(scene.time)}

| 镜号 | 时长 | 叙事目的 | 景别 | 机位/角度 | 构图 | 人物与空间位置 | 动作（起始→过程→结束） | 表演/微表情 | 摄影机运动（起幅→过程→落幅） | 光影/色彩 | 道具/连续性 | 图片描述（首帧/尾帧） | 声音 | 衔接/转场 | 首尾帧 | 提示词ID |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ${s1} | 4s | 待补 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |

## 逐镜细目（关键镜）
### ${s1}
- 叙事目的：
- 戏剧节拍：
- 景别/角度/构图：
- 焦段参考：
- 人物位置/动作起止：
- 表演/微表情：
- 摄影机运动：
- 光影/色彩：
- 道具/连续性：
- 声音/口型：
- 衔接/转场：
- 首帧/尾帧：
- 提示词ID：`;
  }

  function imagePromptHeader(scene) {
    return `# 03 图片提示词｜${scene.id}｜${MODEL_LABELS[state.brief.imageModel]}

> 每镜 A–D 4条（复杂镜 A–H 8条）。无场景空镜图/角色图/道具图时，写文字锚点并标 @待生成；不要虚构参考图。
> 图片层模型：${imageModelInstruction()}`;
  }

  function tplImagePrompts(scene) {
    const s1 = shotId(scene, 1);
    const isChat = state.brief.imageModel === 'chatgpt63';
    const variants = [
      ['A', '首帧主图'], ['B', '动作中段'], ['C', '尾帧/反应'], ['D', '备用角度/构图']
    ];
    const blocks = variants.map(([letter, label]) => {
      if (isChat) {
        return `### ${s1}-${letter}｜${label}
【任务】[本变体的画面/动作帧]
【参考分工】[角色主图/资产图/场景空镜/道具图（如有）；无图写“无参考图，按文字锚点”]
【主体与构图】[景别/机位/人物位置/构图/动作起止]
【动作与表演】[眼神/微表情/手部/重心/呼吸]
【光线与色彩】[主光/色温/阴影/质感]
【风格】${safeStyle()}
【保持与限制】[角色/服装/道具/场景文字锚点连续；不要出现：畸形手、多余手指、脸崩、文字、水印]`;
      }
      return `### ${s1}-${letter}｜${label}
【参考图】
1. @C001 角色主图（如有）：身份、脸、发型、服装主色与层次，以此为准；无图写“@待生成，按角色文字锚点”。
2. @C001 资产图（如有）：背面发型/发饰/鞋底/服装细节；只借形态，不复制排版/白底。
3. @L001 场景空镜（如有）：空间/门窗/家具/光源，以此为准；未生成空镜不挂此图，按场景文字锚点：${orDash(scene.space)}
【画面提示词】
[景别，机位，人物位置/动作/姿态，表情/视线，服装/道具状态，场景/背景，光影/色彩/质感，${safeStyle()}，高细节，9:16。]
【不要出现】畸形手、多余手指、手指粘连、肢体扭曲、脸崩、五官模糊、多人重复、人物出框、文字、水印、logo、低清、模糊。`;
    }).join('\n\n');
    return `${imagePromptHeader(scene)}

## ${s1}

${blocks}`;
  }

  function tplVideoPrompts(scene) {
    const s1 = shotId(scene, 1);
    if (state.brief.videoModel === 'chatgpt63') {
      return `# 04 视频提示词｜${scene.id}｜ChatGPT 6.3 Astra

> 视频层模型：ChatGPT 6.3 Astra（对话式视频生成/编辑，按平台实际能力）。
> 每镜一条；无场景图时不挂场景图，写场景文字锚点；无角色图写角色固定锚点。

## ${s1}
【任务】[本镜要生成的视频片段与叙事目的]
【参考分工】[角色/场景/道具参考图或文字锚点；各自职责与不复制项]
【镜头】[4s｜景别｜画面内容：动作起→止]
【动作与表演】[角色动作、微表情、呼吸、视线变化]
【运镜】[机位/角度｜运动方式与方向｜起幅→落幅｜速度/稳定度]
【口型】[台词逐字 + 时间轴 + 开口角色；无台词写“无口型：画外音/沉默，人物全程闭嘴”]
【风格】${safeStyle()}｜[该镜具体光线]
【保持与限制】[角色/场景/道具连续；不要出现：畸形手、脸崩、文字、水印]`;
    }
    return `# 04 视频提示词｜${scene.id}｜Seedance 2.0

> 视频层模型：Seedance 2.0（TapNow 标准六段结构；草稿 720p/3–4s/静音，定稿 1080p/4–5s/静音）。
> 视频只负责表演/口型；不挂音频参考；TTS/音效/BGM 后期。

## ${s1}

### 【禁令】
不要出现：畸形手、多余手指、手指粘连、肢体扭曲、脸崩、五官模糊、多人重复、人物出框、文字、水印、logo、低清、模糊。

### 【参考分工】
图片1（@角色-主图，如有）：身份与正面形态——脸、发型、发带、服装配色与层次，以此为准。
图片2（@角色-资产图，如有）：三视图背面发型与裙摆走向、动作栏姿态、鞋底形态；只借形态与细节，不复制排版与浅灰背景。
图片3（@场景空镜，如有）：场景——具体物件与光线，以此为准；无空镜时不挂此图，在【镜头】开头写场景文字锚点：${orDash(scene.space)}

### 【镜头】
[4s｜景别｜画面内容：动作起→止，人物位置，手部/视线/表情变化。场景文字锚点：${orDash(scene.space)}]

### 【运镜】
[平视机位｜固定/极慢前推｜中近景起幅→近景落幅｜匀速/稳定。]

### 【口型】
[台词逐字]：「……」｜时间轴 00:00.0–00:0X.X｜{角色}开口说这句，口型与台词逐字同步，说完闭嘴；其他人物闭嘴不动。
[无台词则改为：无口型：画外音/沉默，人物全程闭嘴不动。]

### 【风格】
${safeStyle()}｜[该镜具体光线]`;
  }

  function tplKeyframes(scene) {
    const s1 = shotId(scene, 1);
    return `# 05 首尾帧与参考分工｜${scene.id}

## 关键帧策略
| 项目 | 内容 |
|---|---|
| 目标模型是否支持首尾帧 | 待补 |
| 角色参考图 | 可选后补（无图写文字锚点，标 @待生成） |
| 场景参考图 | 可选后补（无图用场景文字卡） |
| 道具参考图 | 可选后补（无图写文字锚点） |
| 参考图使用顺序 | 角色主图 > 角色资产图 > 场景空镜（如有）> 道具/构图 |

## 关键镜头表
| 镜号 | 首帧参考 | 尾帧参考 | 人物参考 | 场景参考 | 道具参考 | 连续性说明 |
|---|---|---|---|---|---|---|
| ${s1} |  |  |  |  |  |  |

## ${s1}
**首帧**
- 景别/角度：
- 人物位置/姿态/手部/视线：
- 道具：
- 光影：

**尾帧**
- 景别/角度：
- 人物位置/姿态/手部/视线：
- 道具：
- 光影：

**首→尾动作**
- 中间发生了什么：
- 下一镜如何承接：

**参考分工**
- 图1：
- 图2：
- 图3：`;
  }

  function tplContinuity(scene) {
    const s1 = shotId(scene, 1);
    return `# 06 连续性状态记录｜${scene.id}

## 资产锁定摘要
| 类型 | 编号 | 名称 | 固定锚点 | 当前状态版本 |
|---|---|---|---|---|
| 人物 | C001 | 待补 | 待补 | 待补 |
| 场景 | L001 | ${orDash(scene.title)} | ${orDash(scene.space)} | 文字卡 / 空镜可选 |
| 道具 | P001 | 待补 | 待补 | 待补 |

## 场首继承
- 上一场/上一集结尾镜号：
- 场尾状态：
- 本场首镜如何承接：

## 镜头状态台账
| 镜号 | 人物位置/姿态 | 手部/持物 | 视线 | 道具位置 | 场景状态 | 时间/天气 | 服装/伤病 | 音轨/口型状态 |
|---|---|---|---|---|---|---|---|---|
| ${s1} |  |  |  |  |  |  |  |  |

## 本场结尾状态（交给下一场）
- 人物位置/姿态/手部/持物/视线：
- 场景状态（门/窗/灯/雨/时间）：
- 服装/伤痕/血迹/湿身：
- 关键道具位置：
- 下一场首镜承接：`;
  }

  function tplQA(scene) {
    return `# 07 场景质量审核｜${scene.id}

## 第一轮：导演逻辑
| 检查项 | 结果（通过/需要优化/不通过） | 问题 | 修改 |
|---|---|---|---|
| 忠于原剧本 |  |  |  |
| 无剧情遗漏 |  |  |  |
| 未擅自增加人物/事件 |  |  |  |
| 未改变人物关系/动机 |  |  |  |
| 关键台词保留 |  |  |  |
| 人物认知未超前 |  |  |  |
| 人物性格/语感符合 |  |  |  |
| 镜头服务剧情 |  |  |  |
| 情绪递进合理 |  |  |  |
| 结尾钩子成立 |  |  |  |

## 第二轮：摄影与剪辑
| 检查项 | 结果 | 问题 | 修改 |
|---|---|---|---|
| 景别合理 |  |  |  |
| 构图合理 |  |  |  |
| 运镜有目的且起落明确 |  |  |  |
| 机位符合空间 |  |  |  |
| 轴线正确 |  |  |  |
| 视线匹配 |  |  |  |
| 动作无跳变 |  |  |  |
| 前后镜衔接 |  |  |  |
| 镜头时长合理 |  |  |  |

## 第三轮：AI 可执行性
| 检查项 | 结果 | 问题 | 修改 |
|---|---|---|---|
| 人物/场景明确 |  |  |  |
| 动作可视化 |  |  |  |
| 运镜清晰 |  |  |  |
| 首尾帧合理 |  |  |  |
| 无矛盾指令 |  |  |  |
| 单镜不过载 |  |  |  |
| 外观漂移可控 |  |  |  |
| 道具/空间无错 |  |  |  |
| 场景文字卡/文字锚点齐全 |  |  |  |
| 参考图（如有）或 @待生成 占位标注清楚 |  |  |  |
| 不需要再拆镜 |  |  |  |

## 放行结论
- 导演逻辑：通过 / 需要优化 / 不通过
- 摄影剪辑：通过 / 需要优化 / 不通过
- AI 可执行性：通过 / 需要优化 / 不通过
- 未解决风险：
- 是否进入下一场：`;
  }

  function buildPacketTemplates(scene) {
    return {
      analysis: tplAnalysis(scene),
      blocking: tplBlocking(scene),
      shotlist: tplShotlist(scene),
      imagePrompts: tplImagePrompts(scene),
      videoPrompts: tplVideoPrompts(scene),
      keyframes: tplKeyframes(scene),
      continuity: tplContinuity(scene),
      qa: tplQA(scene)
    };
  }

  function ensurePackets() {
    state.scenes.forEach((scene) => {
      const tpl = buildPacketTemplates(scene);
      const existing = state.packets[scene.id] || {};
      state.packets[scene.id] = Object.assign({}, tpl, existing);
      PACKET_FILES.forEach((f) => {
        if (typeof state.packets[scene.id][f.key] !== 'string') state.packets[scene.id][f.key] = tpl[f.key] || '';
      });
    });
  }

  function buildPacketForSceneMarkdown(scene) {
    if (!scene) return '';
    const packet = state.packets[scene.id] || {};
    const body = PACKET_FILES.map((f) => `## ${f.file}\n\n${packet[f.key] || '（未填写）'}`).join('\n\n---\n\n');
    return `# 场景分镜包｜${scene.id} ${scene.title || ''}

> 项目：${orDash(state.brief.projectName)}  
> 作者署名：${state.brief.author || AUTHOR}  
> 图片层模型：${imageModelText()}  
> 视频层模型：${videoModelText()}

${body}
`;
  }

  function buildFullMarkdown() {
    const b = state.brief;
    const scenes = state.scenes.map((sc) => `### ${sc.id} ${sc.title || ''}\n\n${buildSceneCardMarkdown(sc)}`).join('\n\n---\n\n');
    const packets = state.scenes.map((sc) => buildPacketForSceneMarkdown(sc)).join('\n\n---\n\n');
    const upstream = UPSTREAM_FILES.filter((f) => (state.upstream[f.key] || '').trim()).map((f) => `## ${f.file}\n\n${state.upstream[f.key]}`).join('\n\n---\n\n');
    return `# ${orDash(b.projectName)} · 项目工作台导出

> 技能：director-os v1.0.0 / jimeng-shortdrama-studio / tapnow-director-storyboard  
> 作者署名：${b.author || AUTHOR}  
> 导出时间：${new Date().toLocaleString('zh-CN')}

---

${buildBriefMarkdown()}

---

# 01_director_analysis.md

${state.directorAnalysis || '（未填写）'}

---

# 02 即梦上游文件

${upstream || '（未填写）'}

---

# 03 场景文字卡

${scenes || '（暂无场景）'}

---

# 04 场景分镜包

${packets || '（暂无场景分镜包）'}
`;
  }

  /* ---------- upload / import ---------- */
  function titleFromFilename(name) {
    const base = String(name || '').replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
    return base.replace(/\s*[\(（]\d+[\)）]\s*$/, '').trim() || '未命名剧本';
  }

  function titleFromText(text, fallback) {
    const lines = String(text || '').split(/\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length) {
      let first = lines[0].replace(/^#+\s*/, '').replace(/^《|》$/g, '').trim();
      if (first && first.length <= 40 && !/^第\s*[0-9零一二三四五六七八九十百千万]+\s*[章节回]/.test(first) && !/^【/.test(first)) return first;
    }
    return fallback || '未命名剧本';
  }

  function countChapters(text) {
    const matches = String(text || '').match(/(?:^|\n)\s*第\s*[0-9零一二三四五六七八九十百千万]+\s*[章回节]/g);
    return matches ? matches.length : 0;
  }

  function decodeTextBuffer(buffer) {
    let text = new TextDecoder('utf-8').decode(buffer);
    const bad = (text.match(/\uFFFD/g) || []).length;
    if (bad > Math.max(3, text.length * 0.01)) {
      try {
        const gb = new TextDecoder('gb18030').decode(buffer);
        if (gb && !gb.includes('\uFFFD')) text = gb;
      } catch (e) { /* ignore */ }
    }
    return text;
  }

  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') throw new Error('当前浏览器不支持 DOCX 解压，请另存为 TXT 后上传');
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return await new Response(stream).text();
  }

  async function extractDocxText(buffer) {
    const bytes = new Uint8Array(buffer);
    const dv = new DataView(buffer);
    let eocd = -1;
    const min = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= min; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('不是有效的 DOCX/ZIP 文件');
    const totalEntries = dv.getUint16(eocd + 10, true);
    let off = dv.getUint32(eocd + 16, true);
    let docEntry = null;
    for (let i = 0; i < totalEntries; i++) {
      if (dv.getUint32(off, true) !== 0x02014b50) break;
      const method = dv.getUint16(off + 10, true);
      const compSize = dv.getUint32(off + 20, true);
      const fnLen = dv.getUint16(off + 28, true);
      const exLen = dv.getUint16(off + 30, true);
      const cmLen = dv.getUint16(off + 32, true);
      const localOff = dv.getUint32(off + 42, true);
      const name = new TextDecoder().decode(bytes.slice(off + 46, off + 46 + fnLen));
      if (name === 'word/document.xml') docEntry = { method, compSize, localOff };
      off += 46 + fnLen + exLen + cmLen;
    }
    if (!docEntry) throw new Error('DOCX 内未找到 word/document.xml');
    const lh = docEntry.localOff;
    if (dv.getUint32(lh, true) !== 0x04034b50) throw new Error('DOCX 本地文件头损坏');
    const lfn = dv.getUint16(lh + 26, true);
    const lex = dv.getUint16(lh + 28, true);
    const dataStart = lh + 30 + lfn + lex;
    const data = bytes.slice(dataStart, dataStart + docEntry.compSize);
    let xmlText;
    if (docEntry.method === 0) xmlText = new TextDecoder('utf-8').decode(data);
    else if (docEntry.method === 8) xmlText = await inflateRaw(data);
    else throw new Error('DOCX 使用了不支持的压缩方式');
    const xml = new DOMParser().parseFromString(xmlText, 'application/xml');
    if (xml.querySelector('parsererror')) throw new Error('DOCX 正文 XML 解析失败');
    let out = '';
    const nodes = xml.getElementsByTagName('*');
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (node.localName === 't') out += node.textContent || '';
      else if (node.localName === 'tab') out += '\t';
      else if (node.localName === 'br') out += '\n';
      else if (node.localName === 'p') out += '\n';
    }
    return out.replace(/\n{3,}/g, '\n\n').trim();
  }

  function applyImportedScript(text, title, fileName) {
    text = String(text || '').replace(/\r\n?/g, '\n').trim();
    if (!text) { toast('没有读到正文'); return false; }
    if (state.scenes.length || state.scriptText || state.directorAnalysis) {
      if (!window.confirm('当前项目内容将被新剧本覆盖，继续？')) return false;
    }
    const imageModel = state.brief.imageModel || DEFAULT_IMAGE_MODEL;
    const videoModel = state.brief.videoModel || DEFAULT_VIDEO_MODEL;
    const chapters = countChapters(text);
    const meta = {
      fileName: fileName || '粘贴文本',
      title: title || '未命名剧本',
      chars: text.length,
      chapters,
      at: new Date().toLocaleString('zh-CN')
    };
    state = createBlankState();
    state.brief.imageModel = imageModel;
    state.brief.videoModel = videoModel;
    state.brief.projectName = meta.title;
    state.brief.source = fileName ? `上传文件：${fileName}` : '粘贴文本 / 大纲';
    state.brief.scope = chapters > 1 ? `全本识别到 ${chapters} 章（待确认改编范围）` : '待立项';
    state.brief.author = AUTHOR;
    state.scriptText = text;
    state.importMeta = meta;
    state.activeView = 'brief';
    ensurePackets();
    analyzeGenre(true);
    saveState();
    renderAll();
    showView('brief');
    toast(`已读取《${meta.title}》`);
    return true;
  }

  function setUploadStatus(message, type) {
    const el = $('uploadStatus');
    if (!el) return;
    el.className = 'upload-status' + (type ? ' ' + type : '');
    el.innerHTML = `<span>${esc(message)}</span>` + (state.brief && state.brief.projectName ? '<button class="btn mini danger upload-del-inline" id="btnDeleteNovelInline" type="button">删除当前小说</button>' : '');
    const b = $('btnDeleteNovelInline');
    if (b) b.addEventListener('click', deleteCurrentNovel);
  }

  function deleteCurrentNovel() {
    const name = (state.brief && state.brief.projectName) || (state.importMeta && state.importMeta.title) || '';
    if (!name && !(state.scriptText || '').trim()) { toast('当前没有已上传的小说'); return; }
    if (!window.confirm(`删除《${name || '未命名'}》并清空本项目全部内容？\n\n上传的原文、立项、即梦上游、场景文字卡、分镜包都会一起清空，且不可恢复。`)) return;
    state = createBlankState();
    saveState();
    renderAll();
    const nameEl = $('uploadProjectName'); if (nameEl) nameEl.value = '';
    const pasteEl = $('uploadPasteText'); if (pasteEl) pasteEl.value = '';
    const fileEl = $('scriptFileInput'); if (fileEl) fileEl.value = '';
    setUploadStatus('等待上传剧本文件…', '');
    showView('upload');
    toast(`已删除《${name || '当前小说'}》，回到上传起点`);
  }

  async function handleScriptFile(file) {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!/\.(docx|txt|md|markdown)$/.test(lower)) {
      setUploadStatus('只支持 .docx / .txt / .md 文件，请重新选择。', 'error');
      return;
    }
    setUploadStatus(`正在读取 ${file.name} …`, '');
    try {
      let text;
      if (lower.endsWith('.docx')) {
        text = await extractDocxText(await file.arrayBuffer());
      } else {
        text = decodeTextBuffer(await file.arrayBuffer());
      }
      text = text.replace(/\r\n?/g, '\n').trim();
      if (!text) throw new Error('正文为空');
      let title = titleFromFilename(file.name);
      if (/^(未命名|新建|正文|全文|小说|剧本|document|untitled|\d+)$/i.test(String(title).trim())) {
        title = titleFromText(text, '') || title;
      }
      const chapters = countChapters(text);
      const ok = applyImportedScript(text, title, file.name);
      if (ok) setUploadStatus(`已读取《${title}》 · ${text.length.toLocaleString()} 字${chapters ? ' · 识别到 ' + chapters + ' 章' : ''}`, 'ok');
    } catch (err) {
      console.error(err);
      setUploadStatus('解析失败：' + err.message + '。可将文件另存为 TXT 后上传。', 'error');
    }
  }

  function renderUploadView() {
    const result = $('uploadResult');
    if (!result) return;
    const nameEl = $('uploadProjectName');
    if (nameEl && !nameEl.value && state.brief.projectName) nameEl.value = state.brief.projectName;
    if (state.brief.projectName && state.importMeta) {
      const m = state.importMeta;
      result.hidden = false;
      result.innerHTML = `<b>当前项目：</b>${esc(state.brief.projectName)}<br>来源：${esc(m.fileName || '—')} · ${Number(m.chars || 0).toLocaleString()} 字${m.chapters ? ' · ' + m.chapters + ' 章' : ''}<br><div class="upload-result-actions"><button class="btn mini" id="btnBackToProject" type="button">回到项目立项 →</button><button class="btn mini danger" id="btnDeleteNovel" type="button">删除当前小说</button></div>`;
      const btn = $('btnBackToProject');
      if (btn) btn.addEventListener('click', () => showView('brief'));
      const delBtn = $('btnDeleteNovel');
      if (delBtn) delBtn.addEventListener('click', deleteCurrentNovel);
    } else {
      result.hidden = true;
      result.innerHTML = '';
    }
  }

  /* ---------- Director OS agent ---------- */
  function upstreamFileByKey(key) {
    return UPSTREAM_FILES.find((f) => f.key === key) || UPSTREAM_FILES[0];
  }

  function buildUpstreamPrompt(key) {
    const f = upstreamFileByKey(key);
    const b = state.brief;
    const jm = state.jimeng || {};
    const cap = jm.planningCap || 15;
    const status = jm.planningLocked ? '已确认' : '待确认（草案）';
    const stageHints = {
      brief: '请使用 jimeng-shortdrama-studio 的 S0 立项要求，输出 00_brief.md：yaml 块必须含 project/slug/mode/source_mode/episode_count/episode_target_seconds/planning_cap_seconds/planning_status/aspect_ratio/style/localization 等字段，再加“用户已明确的信息 / 默认假设 / 核心卖点与创作边界 / 提交前确认”四节。',
      storyBible: '请使用 jimeng-shortdrama-studio 的 G1 故事设定要求，输出 01_story_bible.md：故事类型与受众、核心梗、一句话故事、200–400 字故事梗概、人物小传（C 编号）、故事树、钩子与反转台账（H 编号）、节奏与合规自检。',
      outline: '请使用 jimeng-shortdrama-studio 的 G2 分集大纲要求，输出 02_episode_outline.md 的 Markdown 表格：集号｜标题｜本集目标｜开场钩子｜主要事件｜冲突升级｜反转/爽点｜结尾钩子｜估算时长｜涉及角色/场景/道具；每集一行，集数与 brief 一致；给出连续性备忘。',
      script: '请使用 jimeng-shortdrama-studio 的 G3 剧本正文要求，输出 03_scripts/EP01_script.md：集标题/目标/主钩子/出场人物/主要场景；每场用 `## 场N｜日/夜/晨/昏｜内/外｜地点`，写清本场目的、动作、对白、OS、音效、道具。台词可朗读，动作可拍摄。',
      characters: '请使用 jimeng-shortdrama-studio 的 G4 角色资产要求，输出 04_assets/characters.md：每个角色以 `## C001｜姓名` 开头，含定位、基本信息、不变锚点（3–5 条）、服装与状态版本、表演基线、禁止漂移、关联资产、参考图需求；没有参考图标 @待生成。',
      scenesProps: '请使用 jimeng-shortdrama-studio 的 G4 场景/道具资产要求，输出 04_assets/scenes_props.md：`## L001｜场景名` 场景卡（时间天气、内外景、空间结构、固定陈设、可站人区、主光、材质、轴线、视角版本、参考状态）和 `## P001｜道具名` 道具卡（外观、尺寸、初始位置、流转记录、状态版本、禁止漂移）。',
      assetPrompts: '请使用 jimeng-shortdrama-studio 的 G4 生图提示卡要求，输出 04_assets/asset_prompts.md：每张以 `### AP-资产ID-用途` 开头，包含用途、关联资产、页面参数（提交前核对）、参考图、画面提示词、负面约束、验收重点。比例/分辨率/模型写成待核对。',
      initialStoryboard: '请使用 jimeng-shortdrama-studio 的 G5 初版分镜要求，输出 05_storyboards/EP01_storyboard.md：13 列主分镜表（镜号｜场次/场景ID｜时长(s)｜叙事目的｜景别/机位/构图｜人物与动作｜表演/情绪｜运镜｜台词/旁白｜声音/转场｜参考资产｜首/尾帧与连续｜提示词ID），镜号 EP01-C001…，提示词ID PT-镜号；每镜一个主行动，时长 ≤ 规划上限；写明规划方式与本集合计。',
      initialPrompts: '请使用 jimeng-shortdrama-studio 的 G5 逐镜提示词要求，输出 05_storyboards/EP01_prompts.md：每镜 `### PT-EP01-Cxxx`，含对应镜号、页面参数（提交前核对）、参考分配、首帧/关键帧提示词、视频提示词、保持与禁止、白模/预演。参考只写本镜实际出场资产；无图标 @待生成。',
      previz: '请使用 jimeng-shortdrama-studio 的 G5 白模/预演要求，输出 05_storyboards/EP01_previz.md：表格列镜号/是否建议白模/验证什么/对应提示词ID/验收点/费用或限制确认；只对高难动作、复杂走位、长镜头/特殊运镜或高成本镜头建议预演；附提交前提醒。',
      qa: '请使用 jimeng-shortdrama-studio 的 G6 质检要求，输出 06_qa/qa_report.md：含 A. 剧本与导演逻辑 / B. 资产与连续性 / C. 分镜与 AI 可执行性 / D. 平台配置与门禁 / E. 放行结论与下一步；每项标 通过 / 未验证；写清总体结论。'
    };
    return `你是即梦短剧工作室（jimeng-shortdrama-studio v1.1.0）的创作/审核助手。请严格执行该技能与本项目规则。

【项目】
- 项目名：${orDash(b.projectName)}
- 类型：${orDash(b.genre)}
- 来源：${orDash(b.source)}
- 集数：${orDash(b.episodes)}；单集目标时长：${orDash(b.duration)} 秒
- 画幅：${orDash(b.aspect)}；风格：${safeStyle()}
- 即梦规划方式：${cap}s 上限 / 片段（${status}）
- 即梦页面模型 / 价格：按页面当前列表实时确认，不硬编码

【用户上传的原文 / 素材节选】
${(state.scriptText || '（用户尚未上传剧本；可基于项目简介生成草案，但必须标注假设）').slice(0, 6000)}

【本次要产出的文件】
${f.file}
${stageHints[key] || stageHints.storyBible}

【硬性规则】
- 原剧本/用户素材优先；不改主线、人物关系、关键台词、结局；任何改编优化标注为“建议改动”。
- 不写“待填 / 待补 / TODO / TBD”占位符；信息不足写“待用户确认”，但不要把整篇写成空模板。
- 角色/场景/道具用 C/L/P ID；没有参考图写 @待生成；不虚构已有图。
- 15s/30s 只在 G5 由用户确认并锁定，不得静默切换。
- 不声称已登录、已生成、已上传、已发布或已扣积分。
- 直接输出 Markdown 文件正文，不要先解释你的工作过程。`;
  }

  function detectAgentRoute(text) {
    const t = String(text || '').trim();
    const hasJ = /即梦|jimeng|\/ai-tool\/novel|短剧工作室/i.test(t);
    const hasT = /tapnow|场景文字卡|场景分镜包|Element|九宫格/i.test(t);
    const both = /(两个都要|都要|先.*即梦.*tapnow|即梦.*转.*tapnow|上游.*下游)/i.test(t);
    const legacy = /旧版|九宫格|角色原型|音色匹配|字幕稿/i.test(t) && hasT;
    const review = /审核|审一下|找\s*bug|检查|质检|审查/i.test(t);
    if (both) return { route: 'J→T', task: '全链：即梦上游 → TapNow 风格包', stage: state.scenes.length ? '已有场景包' : (state.upstream && Object.values(state.upstream).some((v) => String(v).trim()) ? '已有即梦上游' : '未开始'), load: 'jimeng-shortdrama-studio → tapnow-director-storyboard', next: '先做即梦上游，保留 C/L/P ID，再交 TapNow 场景分镜包', mode: 'full' };
    if (legacy) return { route: 'LEGACY', task: '旧版 TapNow 流程', stage: '旧版 fallback', load: 'tapnow-storyboard', next: '按旧版 Element / 九宫格 / 角色原型流程执行', mode: 'legacy' };
    if (hasT) return { route: 'T', task: 'TapNow 场景分镜包', stage: state.scenes.length ? `已有 ${state.scenes.length} 个场景` : '未开始', load: 'tapnow-director-storyboard', next: '先分两次确认图片层/视频层模型，再做场景文字卡与 8 件套', mode: 'tapnow' };
    if (hasJ) {
      if (/剧本医生|诊断|改剧本|审剧本/i.test(t)) return { route: 'J', task: '剧本医生', stage: '审稿', load: 'jimeng-shortdrama-studio', next: '大结构→分集钩子→人物动机→台词可拍性→最小改法；先不改原文', mode: 'script' };
      if (/只做资产|资产卡|人物卡|场景道具|生图提示/i.test(t)) return { route: 'J', task: '资产', stage: '资产设计', load: 'jimeng-shortdrama-studio', next: '产出 C/L/P 资产卡与 AP 生图提示卡', mode: 'assets' };
      if (/初版分镜|分镜规划|15s|30s|白模/i.test(t)) return { route: 'J', task: '初版分镜', stage: '15s/30s 门', load: 'jimeng-shortdrama-studio', next: '先确认 15s/30s，再出 EPxx_storyboard / prompts / previz', mode: 'storyboard' };
      if (/全链|从零|故事.*大纲|故事.*剧本.*资产/i.test(t)) return { route: 'J', task: '即梦全链', stage: '未开始', load: 'jimeng-shortdrama-studio', next: 'brief → story bible → outline → script → assets → 初版分镜 → QA', mode: 'full' };
      return { route: 'J', task: '即梦上游', stage: state.brief.projectName ? '可进入上游' : '未上传剧本', load: 'jimeng-shortdrama-studio', next: '先补 brief / 故事设定 / 大纲 / 剧本 / 资产', mode: 'full' };
    }
    if (/通用|镜头语言|不绑定平台|导演分析/i.test(t)) return { route: 'D', task: '通用导演分镜', stage: '方法模式', load: 'director-storyboard', next: '导演分析 + 镜头语言 + 提示词框架；不套平台参数', mode: 'director' };
    if (review) {
      const platform = state.scenes.length ? 'T' : 'J';
      return { route: 'REVIEW', task: '审核 / QA', stage: platform === 'T' ? 'TapNow 场景包' : '即梦上游', load: platform === 'T' ? 'tapnow-director-storyboard QA' : 'jimeng-shortdrama-studio review', next: '先跑结构校验，再给问题清单与最小改法；不擅自改原文件', mode: 'review', platform };
    }
    if (!hasJ && !hasT) {
      if (/短剧|漫剧|剧本|故事|大纲|分镜|资产/.test(t)) return { route: 'NEED_PLATFORM', task: '待确认平台', stage: '路由前', load: '—', next: '先确认目标平台：即梦 / TapNow / 两者都要', mode: 'ask' };
      return { route: 'NEED_PLATFORM', task: '待确认任务', stage: '路由前', load: '—', next: '请说明目标平台与要产出的内容', mode: 'ask' };
    }
    return { route: 'NEED_PLATFORM', task: '待确认平台', stage: '路由前', load: '—', next: '先确认目标平台：即梦 / TapNow / 两者都要', mode: 'ask' };
  }

  function plannerLines(plan) {
    if (plan.route === 'J→T') return ['1. 即梦上游：brief → story bible → outline → script → assets → 初版分镜/QA。', '2. 保留 C/L/P ID 与初版镜号，做 1→N 映射。', '3. TapNow 下游：分两次选模型 → 场景文字卡 → 8 件套场景包。'];
    if (plan.route === 'T') return ['1. STEP 0：图片层选 Seedream 5.5 / ChatGPT 6.3 Astra；视频层选 Seedance 2.0 / ChatGPT 6.3 Astra（分两次问）。', '2. 场景文字卡 → 导演分析/空间调度/分镜表。', '3. 每镜图片提示词（A–D 或 A–H）+ 视频提示词 + 首尾帧 + 连续性 + 三轮 QA。'];
    if (plan.route === 'J') return ['1. 以 jimeng-shortdrama-studio 为主技能。', '2. 遵循 G0–G6；分镜前确认 15s/30s。', '3. 不硬编码即梦页面模型/价格。'];
    if (plan.route === 'D') return ['1. 使用 director-storyboard 方法。', '2. 导演分析 → 空间 → 分镜 → 表演 → 提示词 → 首尾帧/连续性。', '3. 不套 TapNow/即梦平台参数。'];
    if (plan.route === 'LEGACY') return ['1. 仅按旧版 TapNow 流程。', '2. 角色原型/Element/九宫格/Seedream/Seedance/音色字幕。', '3. 不覆盖新流程。'];
    if (plan.route === 'REVIEW') return ['1. 跑对应结构校验器。', '2. 查逐镜参考、状态连续、时长、口型/OS、模型门、剧透边界。', '3. 输出严重度/位置/证据/最小修法；不擅自改原文件。'];
    return ['目标平台未确认：即梦 / TapNow / 两者都要。', '回复平台后我再加载对应子技能。'];
  }

  function buildAgentPrompt(text, plan) {
    const b = state.brief;
    const project = [
      `项目：${orDash(b.projectName)}`,
      `题材：${orDash(b.genre)}；画幅：${orDash(b.aspect)}；集数：${orDash(b.episodes)}；单集时长：${orDash(b.duration)}秒`,
      `剧本：${state.scriptText ? state.scriptText.length + ' 字' : '未上传'}`,
      `即梦上游文件：${UPSTREAM_FILES.filter((f) => (state.upstream[f.key] || '').trim()).map((f) => f.label).join('、') || '暂无'}`,
      `场景文字卡：${state.scenes.length} 个；TapNow 模型：图片 ${MODEL_LABELS[b.imageModel]} / 视频 ${MODEL_LABELS[b.videoModel]}`
    ].join('\n');
    const steps = plannerLines(plan).map((x) => '- ' + x).join('\n');
    return `你是「妙笔生花」（短剧/AI漫剧全链创作 Agent 总控）。请先输出路由卡，再执行用户任务。

ROUTE: ${plan.route}
TASK: ${plan.task}
STAGE: ${plan.stage}
LOAD: ${plan.load}
NEXT: ${plan.next}

【项目上下文】
${project}

【用户原话】
${text}

【执行计划】
${steps}

【硬性规则】
- 原剧本/素材优先；不改主线、人物关系、关键台词、结局；导演/剧本优化标注为建议。
- 即梦负责故事/大纲/剧本/资产/初版分镜；TapNow 只做 TapNow 风格分镜包；C/L/P ID 不改号。
- TapNow STEP 0 分两次问图片层/视频层；即梦 15s/30s 只在 jimeng 使用；即梦页面模型/价格实时确认。
- 不假装已登录、已生成、已上传、已发布或已扣积分。
- 不要解释你的工作过程；直接给路由卡、当前阶段产物和下一步待确认项。`;
  }

  function renderAgentChat() {
    const el = $('agentChat');
    if (!el) return;
    const msgs = (state.agent && state.agent.messages) || [];
    if (!msgs.length) {
      el.innerHTML = `<div class="agent-empty"><b>妙笔生花 待命中。</b><br>点下方快捷芯片，或直接说要做什么。<br>我会给出：ROUTE / 任务 / 阶段 / 加载技能 / 下一步，并生成可复制的任务指令。</div>`;
      return;
    }
    el.innerHTML = msgs.map((m, idx) => {
      if (m.role === 'user') return `<div class="agent-msg user">${esc(m.content)}</div>`;
      const route = m.route ? `<span class="msg-route">${esc(m.route)}</span>` : '';
      const task = m.task ? `<span class="msg-tag">${esc(m.task)}</span>` : '';
      const apiTag = m.api ? '<span class="msg-tag">API 回答</span>' : '';
      const meta = (route || task || apiTag) ? `<div class="msg-meta">${route}${task}${apiTag}</div>` : '';
      const copy = m.prompt ? `<div class="msg-actions"><button class="btn agent-copy-prompt" type="button" data-msg-index="${idx}">复制任务指令</button></div>` : '';
      return `<div class="agent-msg assistant">${meta}${esc(m.content)}${copy}</div>`;
    }).join('');
    el.scrollTop = el.scrollHeight;
  }

  function renderAgentRouteCard() {
    const el = $('agentRouteCard');
    if (!el) return;
    const msgs = state.agent.messages || [];
    const last = [...msgs].reverse().find((m) => m.role === 'assistant' && m.plan);
    if (!last) { el.textContent = '尚未选择任务。可以点左侧快捷指令，或在下方输入你的需求。'; return; }
    const p = last.plan;
    el.innerHTML = `<div class="route-kv"><span>ROUTE</span><span>${esc(p.route)}</span></div>
      <div class="route-kv"><span>TASK</span><span>${esc(p.task)}</span></div>
      <div class="route-kv"><span>STAGE</span><span>${esc(p.stage)}</span></div>
      <div class="route-kv"><span>LOAD</span><span>${esc(p.load)}</span></div>
      <div class="route-kv"><span>NEXT</span><span>${esc(p.next)}</span></div>`;
  }

  function renderAgentView() {
    const api = (state.agent && state.agent.api) || {};
    setVal('apiBase', api.baseUrl || '');
    setVal('apiKey', api.apiKey || '');
    setVal('apiModel', api.model || '');
    const en = $('apiEnabled'); if (en) en.checked = !!api.enabled;
    const status = $('apiStatus');
    if (status) status.textContent = api.enabled && api.baseUrl && api.model ? '已启用（本地保存）' : '未连接';
    const line = $('agentStatusLine');
    if (line) line.textContent = api.enabled && api.baseUrl && api.model ? '本地路由 + API 问答已启用' : '本地路由模式 · 可复制任务指令给任意模型';
    renderAgentChat();
    renderAgentRouteCard();
  }

  /* ---------- 即梦上游工作流（jimeng-shortdrama-studio 镜像） ---------- */
  let jmAssetCache = { len: -1, key: '', names: [], places: [], props: [] };

  function jmCurrentStage() {
    const key = state.jimeng && state.jimeng.stage;
    return JIMENG_STAGES.find((x) => x.key === key) || JIMENG_STAGES[0];
  }

  function jmStageIndex(key) {
    return JIMENG_STAGES.findIndex((x) => x.key === key);
  }

  function jmGatePassed(gate) {
    return !!(gate && state.jimeng.gates && state.jimeng.gates[gate] === 'passed');
  }

  function jmStageStatus(st) {
    if (st.gate && jmGatePassed(st.gate)) return 'done';
    if (st.decision) return state.jimeng.planningLocked ? 'done' : 'todo';
    const filled = st.files.map((k) => (state.upstream[k] || '').trim().length);
    const allFull = filled.every((n) => n > 80);
    const any = filled.some((n) => n > 0);
    if (allFull) return 'draft';
    return any ? 'partial' : 'todo';
  }

  function jmSourceMode() {
    if (state.importMeta && state.importMeta.chapters > 0) return 'novel';
    if (state.scriptText && state.scriptText.trim()) return 'script';
    return 'idea';
  }

  function jmAssets() {
    const text = state.scriptText || '';
    const key = String(text.length) + ':' + (state.brief.projectName || '');
    if (jmAssetCache.len !== text.length || jmAssetCache.key !== key) {
      const E = window.JimengEngine;
      jmAssetCache = {
        len: text.length, key: key,
        names: E.extractNames(text), places: E.extractPlaces(text), props: E.extractProps(text)
      };
    }
    return jmAssetCache;
  }

  function jmCtx() {
    const a = jmAssets();
    return {
      brief: state.brief, text: state.scriptText || '', jimeng: state.jimeng,
      mode: state.jimeng.mode || 'full', sourceMode: jmSourceMode(),
      names: a.names, places: a.places, props: a.props
    };
  }

  function jmBoard() {
    const E = window.JimengEngine;
    const ctx = jmCtx();
    if (!(state.upstream.script || '').trim()) jmGenerateFile('script');
    return E.buildStoryboard(Object.assign({}, ctx, { script: state.upstream.script }));
  }

  function jmGenerateFile(key) {
    const E = window.JimengEngine;
    const ctx = jmCtx();
    const files = state.upstream;
    switch (key) {
      case 'brief': files.brief = E.buildBrief(ctx); break;
      case 'storyBible': files.storyBible = E.buildStoryBible(ctx); break;
      case 'outline': files.outline = E.buildOutline(ctx); break;
      case 'script': files.script = E.buildScript(ctx); break;
      case 'characters': files.characters = E.buildCharacters(ctx); break;
      case 'scenesProps': files.scenesProps = E.buildScenesProps(ctx); break;
      case 'assetPrompts': files.assetPrompts = E.buildAssetPrompts(ctx); break;
      case 'initialStoryboard': files.initialStoryboard = jmBoard().storyboard; break;
      case 'initialPrompts': files.initialPrompts = E.buildPrompts(ctx, jmBoard()); break;
      case 'previz': files.previz = E.buildPreviz(ctx, jmBoard()); break;
      case 'qa': files.qa = E.buildQA(ctx, files); break;
      default: break;
    }
  }

  const JM_DEPS = {
    brief: [], storyBible: ['brief'], outline: ['brief', 'storyBible'], script: ['brief', 'storyBible', 'outline'],
    characters: ['brief', 'script'], scenesProps: ['brief', 'script', 'characters'], assetPrompts: ['brief', 'characters', 'scenesProps'],
    initialStoryboard: ['brief', 'script'], initialPrompts: ['brief', 'script', 'initialStoryboard'], previz: ['brief', 'script', 'initialStoryboard'],
    qa: ['brief', 'storyBible', 'outline', 'script', 'characters', 'scenesProps', 'assetPrompts', 'initialStoryboard', 'initialPrompts', 'previz']
  };

  function jmEnsureDeps(key) {
    (JM_DEPS[key] || []).forEach((d) => {
      if (!(state.upstream[d] || '').trim()) { jmEnsureDeps(d); jmGenerateFile(d); }
    });
  }

  function jmGenerateStageLocal(stageKey) {
    const st = JIMENG_STAGES.find((x) => x.key === stageKey);
    if (!st) return;
    if (st.decision) { toast('这是人工决策门：请直接选择 15s 或 30s'); return; }
    st.files.forEach((k) => { jmEnsureDeps(k); jmGenerateFile(k); });
    state.jimeng.stage = stageKey;
    state.upstreamTab = st.files[0];
    state.jimeng.validation = null;
    saveState();
    jmRunValidation(stageKey, true);
    renderJimeng();
    renderHeader(); updateBriefPreview(); renderStats();
    const v = state.jimeng.validation;
    toast('已生成 ' + st.badge + ' 草稿' + (v && v.errors.length ? '：校验发现 ' + v.errors.length + ' 个问题' : ' · 校验通过'));
  }

  function jmBuildAllLocal() {
    ['brief', 'storyBible', 'outline', 'script', 'characters', 'scenesProps', 'assetPrompts'].forEach((k) => { jmEnsureDeps(k); jmGenerateFile(k); });
    state.jimeng.stage = 'planningGate';
    state.jimeng.validation = null;
    saveState();
    renderJimeng(); renderHeader(); updateBriefPreview(); renderStats();
    toast('已生成 S0—G4 草稿；请在 G5 选择 15s / 30s 后继续');
  }

  function jmRunValidation(stageKey, silent) {
    const st = JIMENG_STAGES.find((x) => x.key === stageKey) || jmCurrentStage();
    if (st.decision || !window.JimengEngine) return { errors: [], warnings: [], notes: [] };
    const r = window.JimengEngine.validateStage(st.key, state.upstream, { mode: state.jimeng.mode || 'full', draft: true });
    state.jimeng.validation = { at: Date.now(), stage: st.key, errors: r.errors, warnings: r.warnings, notes: r.notes };
    saveState();
    renderJimengValidation();
    if (!silent) {
      const ok = !r.errors.length;
      toast(ok ? ('校验通过（' + r.warnings.length + ' 个提醒）') : ('校验未通过：' + r.errors.length + ' 个错误'));
    }
    return r;
  }

  function jmConfirmStage() {
    const st = jmCurrentStage();
    if (st.decision) { toast('请先在上方选择 15s 或 30s'); return; }
    const r = jmRunValidation(st.key, true);
    if (r.errors.length) {
      renderJimengValidation();
      toast('校验未通过：' + r.errors.length + ' 个错误，修好后再确认');
      return;
    }
    if (st.gate) state.jimeng.gates[st.gate] = 'passed';
    else state.jimeng.gates[st.key] = 'passed';
    const idx = jmStageIndex(st.key);
    const next = JIMENG_STAGES[idx + 1];
    saveState();
    if (next) {
      state.jimeng.stage = next.key;
      state.jimeng.validation = null;
      if (next.files.length) state.upstreamTab = next.files[0];
      saveState();
      renderJimeng();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      toast('已确认 ' + (st.gate || st.badge) + '，进入 ' + next.title);
    } else {
      saveState();
      renderJimeng();
      toast('即梦上游 G6 已确认，全链完成');
      if ((state.wizard && state.wizard.route) === 'J2T') {
        setTimeout(() => { showView('analysis'); toast('已进入 TapNow 导演分析'); }, 600);
      }
    }
  }

  function jmChoosePlanning(cap) {
    cap = Number(cap) === 30 ? 30 : 15;
    if (state.jimeng.planningLocked) { toast('规划方式已锁定为 ' + state.jimeng.planningCap + 's，不可修改'); return; }
    const oldCap = state.jimeng.planningCap;
    state.jimeng.planningCap = cap;
    state.jimeng.planningLocked = true;
    state.jimeng.gates.G5 = 'passed';
    if (oldCap && oldCap !== cap) {
      state.upstream.initialStoryboard = ''; state.upstream.initialPrompts = ''; state.upstream.previz = ''; state.upstream.qa = '';
      state.jimeng.gates.G5B = ''; state.jimeng.gates.G6 = '';
    }
    state.upstream.brief = window.JimengEngine.buildBrief(jmCtx());
    state.jimeng.stage = 'storyboard';
    state.upstreamTab = 'initialStoryboard';
    state.jimeng.validation = null;
    saveState();
    renderJimeng(); renderHeader(); updateBriefPreview(); renderStats();
    toast('已锁定 ' + cap + 's 规划方式，进入 G5B 分镜');
  }

  function jmResetUpstream() {
    if (!window.confirm('清空即梦上游全部 11 个文件与门禁记录？')) return;
    state.upstream = blankUpstream();
    state.jimeng = blankJimeng();
    state.upstreamTab = 'brief';
    saveState();
    renderJimeng();
    toast('即梦上游已重置');
  }

  async function jmGenerateStageAi(stageKey) {
    const st = JIMENG_STAGES.find((x) => x.key === stageKey);
    if (!st || st.decision) return;
    const api = state.agent.api || {};
    if (!(api.enabled && api.baseUrl && api.model)) { toast('先在 Agent 控制台保存并启用 AI 接口'); return; }
    toast('AI 正在生成 ' + st.badge + ' …（' + st.files.length + ' 个文件）');
    try {
      for (const k of st.files) {
        jmEnsureDeps(k);
        const prompt = buildUpstreamPrompt(k);
        const answer = await callAgentModel(prompt);
        state.upstream[k] = String(answer || '').trim();
      }
      state.jimeng.stage = stageKey;
      state.upstreamTab = st.files[0];
      state.jimeng.validation = null;
      saveState();
      jmRunValidation(stageKey, true);
      renderJimeng();
      toast('AI 生成完成');
    } catch (err) {
      toast('AI 生成失败：' + err.message);
    }
  }

  function renderJimengRail() {
    const el = $('jmStages');
    if (!el) return;
    el.innerHTML = JIMENG_STAGES.map((st) => {
      const status = jmStageStatus(st);
      const active = st.key === state.jimeng.stage;
      const sym = status === 'done' ? '✓' : status === 'draft' ? '●' : status === 'partial' ? '◐' : '○';
      const label = status === 'done' ? '已确认' : status === 'draft' ? '草稿已生成' : status === 'partial' ? '未完成' : (st.decision ? '待选择' : '未开始');
      return `<button type="button" class="jm-stage ${active ? 'active' : ''} ${status}" data-jm-stage="${st.key}">
        <span class="jm-stage-badge">${esc(st.badge)}</span>
        <span class="jm-stage-text"><b>${esc(st.title.replace(/^[A-Z0-9]+\s+/, ''))}</b><small>${label}</small></span>
        <i class="jm-stage-dot">${sym}</i>
      </button>`;
    }).join('');
  }

  function renderJimengValidation() {
    const box = $('jmValidateResult');
    const badge = $('jmValidateBadge');
    if (!box) return;
    const st = jmCurrentStage();
    const v = state.jimeng.validation;
    if (!v || v.stage !== st.key) {
      box.innerHTML = '<span class="muted">尚未校验。生成后点“校验本阶段”。</span>';
      if (badge) { badge.textContent = '未校验'; badge.className = 'muted'; }
      return;
    }
    const ok = !v.errors.length;
    if (badge) { badge.textContent = ok ? ('PASS · 0 错误 / ' + v.warnings.length + ' 提醒') : ('FAIL · ' + v.errors.length + ' 错误'); badge.className = ok ? 'v-pass-tag' : 'v-fail-tag'; }
    let html = `<div class="jm-v-summary ${ok ? 'pass' : 'fail'}">errors=${v.errors.length} warnings=${v.warnings.length} notes=${v.notes.length} | ${ok ? 'PASS（草案模式）' : 'FAIL'}</div>`;
    if (v.errors.length) html += '<ul class="jm-v-list">' + v.errors.map((e) => `<li class="v-error">✕ ${esc(e)}</li>`).join('') + '</ul>';
    if (v.warnings.length) html += '<ul class="jm-v-list">' + v.warnings.map((e) => `<li class="v-warn">! ${esc(e)}</li>`).join('') + '</ul>';
    if (v.notes.length) html += '<ul class="jm-v-list">' + v.notes.map((e) => `<li class="v-note">· ${esc(e)}</li>`).join('') + '</ul>';
    box.innerHTML = html;
  }

  function renderJimeng() {
    if (!$('jmStages')) return;
    const st = jmCurrentStage();
    const modeSel = $('jmMode');
    if (modeSel && modeSel.value !== (state.jimeng.mode || 'full')) modeSel.value = state.jimeng.mode || 'full';
    renderJimengRail();
    $('jmStageKicker').textContent = 'JIMENG UPSTREAM · ' + st.badge;
    $('jmStageTitle').textContent = st.title;
    $('jmStageDesc').textContent = st.desc;
    const done = st.gate && jmGatePassed(st.gate);
    const gb = $('jmGateBadge');
    if (gb) {
      let text;
      if (st.decision) text = state.jimeng.planningLocked ? ('已锁定 ' + state.jimeng.planningCap + 's') : '人工决策门';
      else if (!st.gate) text = done ? '已完成' : '进行中';
      else text = done ? ('已确认 · ' + st.gate) : ('待确认 · ' + st.gate);
      gb.textContent = text;
      gb.className = 'jm-gate-badge' + (done || (st.decision && state.jimeng.planningLocked) ? ' done' : '');
    }
    const decisionCard = $('jmDecisionCard'), filesCard = $('jmFilesCard'), nextCard = $('jmNextCard');
    if (decisionCard) decisionCard.hidden = !st.decision;
    if (filesCard) filesCard.hidden = !!st.decision;
    if (nextCard) nextCard.hidden = !!st.decision;
    ['btnJmGenerate', 'btnJmAiGenerate', 'btnJmValidate'].forEach((id) => {
      const el = $(id); if (el) el.hidden = !!st.decision;
    });
    if (st.decision) {
      const b15 = $('jmPick15'), b30 = $('jmPick30');
      if (b15 && b30) {
        b15.classList.toggle('selected', state.jimeng.planningCap === 15);
        b30.classList.toggle('selected', state.jimeng.planningCap === 30);
        b15.disabled = b30.disabled = !!state.jimeng.planningLocked;
      }
      renderJimengValidation();
      return;
    }
    if (st.files.indexOf(state.upstreamTab) < 0) state.upstreamTab = st.files[0];
    const tabs = $('jmFileTabs');
    if (tabs) {
      tabs.innerHTML = st.files.map((k) => {
        const f = upstreamFileByKey(k);
        const has = (state.upstream[k] || '').trim().length > 80;
        return `<button class="packet-tab ${state.upstreamTab === k ? 'active' : ''}" type="button" data-upstream-key="${k}"><i class="dot ${has ? 'ready' : 'draft'}"></i><span>${esc(f.label)}</span></button>`;
      }).join('');
    }
    const f = upstreamFileByKey(state.upstreamTab);
    const title = $('jmFileTitle'), hint = $('jmFileHint'), ta = $('upstreamEditor');
    if (title) title.textContent = f.file;
    if (hint) hint.textContent = f.hint + ' · 当前项目：' + orDash(state.brief.projectName);
    if (ta) ta.value = state.upstream[state.upstreamTab] || '';
    renderJimengValidation();
    const next = JIMENG_STAGES[jmStageIndex(st.key) + 1];
    const nh = $('jmNextHint');
    if (nh) nh.textContent = next ? ('下一步：' + next.title + '（' + (next.decision ? '人工决策门' : '通过校验后自动进入') + '）') : '这是最后一步：确认后上游交付完成' + ((state.wizard && state.wizard.route === 'J2T') ? '，并自动进入 TapNow 导演分析' : '');
    const finish = $('btnJmFinish');
    if (finish) finish.textContent = next ? ('确认 ' + (st.gate || st.badge) + ' 完成 → 下一步：' + next.badge) : '确认 G6 完成 → 交付上游';
  }

  async function callAgentModel(prompt) {
    const api = state.agent.api;
    let base = String(api.baseUrl || '').trim().replace(/\/+$/, '');
    if (!base) throw new Error('未填写 API Base URL');
    const url = base.endsWith('/chat/completions') ? base : base + '/chat/completions';
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + api.apiKey },
      body: JSON.stringify({
        model: api.model,
        temperature: 0.4,
        messages: [
          { role: 'system', content: '你是「妙笔生花」（短剧/AI漫剧全链创作 Agent 总控）。严格按用户提供的技能规则与任务单执行。' },
          { role: 'user', content: prompt }
        ]
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error?.message || ('HTTP ' + res.status));
    return data.choices?.[0]?.message?.content || '（模型未返回内容）';
  }

  async function sendAgentMessage(text) {
    const t = String(text || '').trim();
    if (!t) { toast('先说一句要做什么'); return; }
    state.agent.messages = state.agent.messages || [];
    state.agent.messages.push({ role: 'user', content: t, ts: Date.now() });
    const plan = detectAgentRoute(t);
    const prompt = buildAgentPrompt(t, plan);
    let reply;
    if (plan.route === 'NEED_PLATFORM') {
      reply = `ROUTE: NEED_PLATFORM
TASK: ${plan.task}
STAGE: ${plan.stage}
LOAD: —
NEXT: ${plan.next}

目标平台还没确认。请回复：即梦 / TapNow / 两者都要。`;
    } else {
      reply = `ROUTE: ${plan.route}
TASK: ${plan.task}
STAGE: ${plan.stage}
LOAD: ${plan.load}
NEXT: ${plan.next}

执行计划：
${plannerLines(plan).map((x) => '- ' + x).join('\n')}`;
    }
    state.agent.messages.push({ role: 'assistant', content: reply, route: plan.route, task: plan.task, prompt, plan, ts: Date.now() });
    saveState();
    renderAgentView();
    $('agentInput').value = '';

    if (plan.route !== 'NEED_PLATFORM' && state.agent.api && state.agent.api.enabled && state.agent.api.baseUrl && state.agent.api.model) {
      state.agent.messages.push({ role: 'assistant', content: '正在调用模型生成…', route: plan.route, task: plan.task, thinking: true, ts: Date.now() });
      renderAgentChat();
      try {
        const answer = await callAgentModel(prompt);
        state.agent.messages = state.agent.messages.filter((m) => !m.thinking);
        state.agent.messages.push({ role: 'assistant', content: answer, route: plan.route, task: plan.task, api: true, ts: Date.now() });
        saveState();
        renderAgentView();
      } catch (err) {
        state.agent.messages = state.agent.messages.filter((m) => !m.thinking);
        state.agent.messages.push({ role: 'assistant', content: 'API 调用失败：' + err.message + '\n仍然可以复制上面的任务指令给任意模型。', route: plan.route, task: plan.task, ts: Date.now() });
        saveState();
        renderAgentView();
      }
    }
  }

  /* ---------- render ---------- */
  function renderHeader() {
    const b = state.brief;
    $('projectTitle').textContent = b.projectName || '等待上传剧本';
    document.title = b.projectName ? `${b.projectName} · 妙笔生花` : '妙笔生花 · AI 短剧创作 Agent';
    if (!b.projectName) {
      $('modelPills').innerHTML = `
        <span class="pill gold">SYSTEM <b>READY</b></span>
        <span class="pill">等待上传剧本</span>
      `;
      return;
    }
    const styleShort = b.style === '自定义' ? (b.styleOverride || '自定义画风') : b.style;
    $('modelPills').innerHTML = `
      <span class="pill gold">图片层 <b>${esc(MODEL_LABELS[b.imageModel] || '—')}</b></span>
      <span class="pill teal">视频层 <b>${esc(MODEL_LABELS[b.videoModel] || '—')}</b></span>
      <span class="pill">画风 <b>${esc(styleShort.split('，')[0] || '—')}</b></span>
    `;
  }

  function setVal(id, value) {
    const el = $(id);
    if (el) el.value = value == null ? '' : value;
  }

  /* ---------- 小说类型自动审阅 + 平台/受众选择 ---------- */
  function syncPlatformString() {
    const b = state.brief;
    const p = (b.platforms || []).join('、');
    const a = (b.audiences || []).join('、');
    b.platform = [p, a ? ('受众：' + a) : ''].filter(Boolean).join(' · ');
    const el = $('platform');
    if (el && el.value !== b.platform) el.value = b.platform;
  }

  function analyzeGenre(auto) {
    const E = window.JimengEngine;
    if (!E || !E.analyzeNovel) return null;
    const res = E.analyzeNovel(state.scriptText || '');
    if (!res) { if (!auto) toast('原文太短或为空，无法自动审阅类型'); return null; }
    state.brief.genreAuto = res;
    const g = String(state.brief.genre || '').trim();
    if (auto || !g || /^\d+$/.test(g) || g === '待确认') state.brief.genre = res.tags.join(' / ');
    saveState();
    return res;
  }

  function renderGenreAuto() {
    const box = $('genreAutoBox');
    if (!box) return;
    const res = state.brief.genreAuto;
    if (!res) { box.innerHTML = '<span class="muted">上传原文后自动审阅类型</span>'; return; }
    box.innerHTML = `<div class="ga-tags">${res.tags.map((t) => `<span class="ga-tag">${esc(t)}</span>`).join('')}</div>
      <div class="ga-line">主类型 <b>${esc(res.main)}</b> · 置信度 ${Math.round((res.confidence || 0) * 100)}%</div>
      <div class="ga-line">推断受众：${res.audience.map(esc).join(' / ') || '—'}</div>
      <div class="ga-line">推荐平台：${res.platforms.map(esc).join(' / ') || '—'}</div>
      <div class="ga-actions"><button class="btn mini" id="btnApplyGenre" type="button">采用全部建议（可再改）</button></div>`;
    const btn = $('btnApplyGenre');
    if (btn) btn.addEventListener('click', applyGenreSuggestion);
  }

  function applyGenreSuggestion() {
    const res = state.brief.genreAuto;
    if (!res) { toast('先上传剧本并自动审阅类型'); return; }
    state.brief.genre = res.tags.join(' / ');
    state.brief.audiences = res.audience.slice();
    state.brief.platforms = res.platforms.slice();
    syncPlatformString();
    saveState();
    renderBriefForm();
    toast('已采用审阅建议：类型 / 受众 / 平台，可在下方继续增减');
  }

  function renderChipPickers() {
    const b = state.brief;
    const reco = b.genreAuto || {};
    const recoPf = reco.platforms || [];
    const recoAud = reco.audience || [];
    const pf = $('platformChips');
    if (pf) {
      pf.innerHTML = PLATFORM_OPTIONS.map((name) => {
        const sel = (b.platforms || []).indexOf(name) >= 0;
        const rec = recoPf.indexOf(name) >= 0;
        return `<button type="button" class="chip ${sel ? 'selected' : ''} ${rec ? 'reco' : ''}" data-platform="${esc(name)}">${esc(name)}</button>`;
      }).join('');
    }
    const au = $('audienceChips');
    if (au) {
      au.innerHTML = AUDIENCE_OPTIONS.map((name) => {
        const sel = (b.audiences || []).indexOf(name) >= 0;
        const rec = recoAud.indexOf(name) >= 0;
        return `<button type="button" class="chip ${sel ? 'selected' : ''} ${rec ? 'reco' : ''}" data-audience="${esc(name)}">${esc(name)}</button>`;
      }).join('');
    }
  }

  function toggleBriefChip(kind, name) {
    const b = state.brief;
    const key = kind === 'platform' ? 'platforms' : 'audiences';
    const arr = Array.isArray(b[key]) ? b[key].slice() : [];
    const i = arr.indexOf(name);
    if (i >= 0) arr.splice(i, 1); else arr.push(name);
    b[key] = arr;
    syncPlatformString();
    saveState();
    renderChipPickers();
    updateBriefPreview();
  }

  function fillRecommendedPlatformsIfEmpty() {
    const b = state.brief;
    if (!b.genreAuto) return false;
    let changed = false;
    if (!(b.platforms || []).length) { b.platforms = b.genreAuto.platforms.slice(0, 3); changed = true; }
    if (!(b.audiences || []).length) { b.audiences = b.genreAuto.audience.slice(0, 2); changed = true; }
    if (changed) { syncPlatformString(); }
    return changed;
  }

  /* ---------- STEP 0 两步模型选择向导 ---------- */
  function wzStep() {
    const w = state.wizard || blankWizard();
    return Math.min(3, Math.max(1, Number(w.step) || 1));
  }

  function setWizardStep(n) {
    state.wizard = state.wizard || blankWizard();
    state.wizard.step = n;
    saveState();
    renderBriefWizard();
  }

  function renderBriefWizard() {
    const wrap = $('modelWizard');
    if (!wrap) return;
    const w = state.wizard || blankWizard();
    const step = wzStep();
    const confirmed = !!w.confirmed;
    wrap.classList.toggle('confirmed', confirmed);
    ['wzStep1', 'wzStep2', 'wzStep3'].forEach((id, i) => {
      const el = $(id);
      if (el) el.classList.toggle('active', (i + 1) === step);
    });
    document.querySelectorAll('#wzProgress .wz-node').forEach((n) => {
      const idx = Number(n.dataset.wzNode);
      n.classList.toggle('active', idx === step);
      n.classList.toggle('done', idx < step || confirmed);
    });
    const seal = $('wzSeal');
    if (seal) seal.textContent = confirmed ? '已确认' : (step + ' / 3');
    const b = state.brief;
    document.querySelectorAll('[data-image-model]').forEach((btn) => {
      btn.classList.toggle('selected', b.imageModel === btn.dataset.imageModel && (step > 1 || confirmed));
    });
    document.querySelectorAll('[data-video-model]').forEach((btn) => {
      btn.classList.toggle('selected', b.videoModel === btn.dataset.videoModel && (step > 2 || confirmed));
    });
    document.querySelectorAll('[data-route]').forEach((btn) => {
      btn.classList.toggle('selected', (w.route || 'J2T') === btn.dataset.route);
    });
    const sum = $('wzSummary');
    if (sum) {
      sum.innerHTML = `<div class="wz-sum-row"><span>图片层</span><b>${esc(MODEL_LABELS[b.imageModel] || '—')}</b></div>
        <div class="wz-sum-row"><span>视频层</span><b>${esc(MODEL_LABELS[b.videoModel] || '—')}</b></div>
        <div class="wz-sum-row"><span>任务路线</span><b>${(w.route || 'J2T') === 'J2T' ? '即梦上游 → TapNow 分镜包' : '只用 TapNow 做分镜包'}</b></div>`;
    }
    const btn = $('wzConfirm');
    if (btn) btn.textContent = confirmed ? '已确认 · 重新确认' : '确认模型与路线 →';
    const hint = $('wzConfirmedHint');
    if (hint) hint.hidden = !confirmed;
  }

  function wizardConfirm() {
    if (!state.brief.projectName) { toast('先上传剧本或填写项目名'); }
    state.wizard.confirmed = true;
    state.wizard.step = 3;
    saveState();
    renderBriefWizard();
    toast('模型与任务路线已确认 · 填好项目参数后点“确认立项，进入下一步”');
    const form = $('briefForm');
    if (form && form.scrollIntoView) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function wizardPickRoute(route) {
    state.wizard.route = route === 'T' ? 'T' : 'J2T';
    saveState();
    renderBriefWizard();
  }

  function briefNextStep() {
    const b = state.brief;
    if (!b.projectName || !String(b.projectName).trim()) { toast('先上传剧本或填写项目名'); const el = $('projectName'); if (el) el.focus(); return; }
    if (!state.wizard || !state.wizard.confirmed) { toast('先完成 STEP 0：两步模型选择 + 任务路线确认'); setWizardStep(state.wizard && state.wizard.step ? state.wizard.step : 1); return; }
    const eps = parseInt(b.episodes, 10);
    if (!(eps >= 1 && eps <= 100)) { toast('集数需在 1–100 之间'); return; }
    const dur = parseFloat(b.duration);
    if (!(dur > 0)) { toast('单集时长需为正数'); return; }
    if (fillRecommendedPlatformsIfEmpty()) toast('未手动选择平台/受众，已按审阅建议补全（可在立项里改）');
    state.wizard.briefDone = true;
    saveState();
    if (state.wizard.route === 'J2T') { showView('upstream'); toast('立项完成 → 即梦上游'); }
    else { showView('analysis'); toast('立项完成 → 导演分析'); }
  }

  function renderBriefForm() {
    const b = state.brief;
    Object.keys(BRIEF_FIELD_MAP).forEach((id) => setVal(id, b[BRIEF_FIELD_MAP[id]]));
    document.querySelectorAll('input[name="imageModel"]').forEach((r) => { r.checked = r.value === b.imageModel; });
    document.querySelectorAll('input[name="videoModel"]').forEach((r) => { r.checked = r.value === b.videoModel; });
    const styleSel = $('style');
    if (styleSel) {
      const values = Array.from(styleSel.options).map((o) => o.value);
      if (values.includes(b.style)) styleSel.value = b.style;
      else { styleSel.value = '自定义'; if (!b.styleOverride) b.styleOverride = b.style; }
      setVal('styleOverride', b.styleOverride);
    }
    renderGenreAuto();
    renderChipPickers();
    syncPlatformString();
  }

  function updateBriefPreview() {
    const el = $('briefPreview');
    if (el) el.textContent = buildBriefMarkdown();
  }

  function renderAnalysisForm() {
    setVal('scriptText', state.scriptText);
    setVal('directorAnalysis', state.directorAnalysis);
  }

  function renderSceneList() {
    const el = $('sceneList');
    if (!el) return;
    if (!state.scenes.length) {
      el.innerHTML = `<div class="muted">还没有场景。点击“+ 新增场景”，先把场景文字卡建起来。</div>`;
      return;
    }
    el.innerHTML = state.scenes.map((sc) => `
      <button class="scene-item ${sc.id === state.activeSceneId ? 'active' : ''}" data-scene-id="${esc(sc.id)}" type="button">
        <div class="scene-item-top">
          <span class="scene-item-id">${esc(sc.id)}</span>
          <span class="status-badge ${sc.status === 'ready' ? 'ready' : 'draft'}">${sc.status === 'ready' ? '定稿' : '草稿'}</span>
        </div>
        <div class="scene-item-title">${esc(sc.title || '未命名场景')}</div>
        <div class="scene-item-meta">${esc(sc.location || '未填地点')} · ${esc(sc.time || '未填时间')}</div>
      </button>
    `).join('');
  }

  function renderSceneEditor() {
    const sc = getActiveScene();
    const title = $('sceneEditorTitle');
    const meta = $('sceneEditorMeta');
    if (!sc) {
      if (title) title.textContent = '选择或新建一个场景';
      if (meta) meta.textContent = '场景文字卡编辑器';
      Object.keys(SCENE_FIELD_MAP).forEach((id) => setVal(id, ''));
      setVal('sceneId', '');
      setVal('sceneStatus', 'draft');
      return;
    }
    if (title) title.textContent = `${sc.id} · ${sc.title || '未命名场景'}`;
    if (meta) meta.textContent = `${sc.status === 'ready' ? '已定稿：点击“生成分镜包”可直接出指令' : '草稿：先补全文字卡，再标记定稿'} · 空镜图可选后补`;
    Object.keys(SCENE_FIELD_MAP).forEach((id) => setVal(id, sc[SCENE_FIELD_MAP[id]]));
    setVal('sceneId', sc.id);
    setVal('sceneStatus', sc.status);
  }

  function renderPacketSelect() {
    const sel = $('packetSceneSelect');
    if (!sel) return;
    if (!state.scenes.length) {
      sel.innerHTML = `<option value="">暂无场景</option>`;
      sel.disabled = true;
      return;
    }
    sel.disabled = false;
    sel.innerHTML = state.scenes.map((sc) => `<option value="${esc(sc.id)}" ${sc.id === state.packetSceneId ? 'selected' : ''}>${esc(sc.id)} · ${esc(sc.title || '未命名场景')}</option>`).join('');
  }

  function renderPacketTabs() {
    const el = $('packetTabs');
    if (!el) return;
    const sc = getPacketScene();
    if (!sc) { el.innerHTML = `<div class="muted">先在“场景文字卡”新增场景。</div>`; return; }
    const packet = state.packets[sc.id] || {};
    el.innerHTML = PACKET_FILES.map((f) => {
      const has = (packet[f.key] || '').trim().length > 80;
      return `<button class="packet-tab ${state.packetTab === f.key ? 'active' : ''}" data-packet-key="${f.key}" type="button">
        <i class="dot ${has ? 'ready' : 'draft'}"></i><span>${esc(f.label)}</span>
      </button>`;
    }).join('');
  }

  function renderPacketEditor() {
    const sc = getPacketScene();
    const ta = $('packetEditor');
    const title = $('packetFileTitle');
    const hint = $('packetFileHint');
    const file = PACKET_FILES.find((f) => f.key === state.packetTab) || PACKET_FILES[0];
    if (!sc) {
      if (title) title.textContent = file.file;
      if (hint) hint.textContent = '暂无场景';
      if (ta) { ta.value = ''; ta.disabled = true; }
      return;
    }
    if (ta) ta.disabled = false;
    const packet = state.packets[sc.id] || {};
    if (title) title.textContent = `${file.file}`;
    if (hint) hint.textContent = `${sc.id} · ${file.hint}`;
    if (ta) ta.value = packet[file.key] || '';
  }

  function renderStats() {
    const el = $('statsGrid');
    if (!el) return;
    const totalScenes = state.scenes.length;
    const ready = state.scenes.filter((s) => s.status === 'ready').length;
    let filledFiles = 0;
    let totalFiles = state.scenes.length * PACKET_FILES.length;
    state.scenes.forEach((sc) => {
      const p = state.packets[sc.id] || {};
      PACKET_FILES.forEach((f) => { if ((p[f.key] || '').trim().length > 80) filledFiles += 1; });
    });
    el.innerHTML = `
      <div class="stat-card"><div class="stat-label">场景文字卡</div><div class="stat-value">${totalScenes}</div><div class="stat-note">定稿 ${ready} · 草稿 ${totalScenes - ready}</div></div>
      <div class="stat-card"><div class="stat-label">分镜包文件</div><div class="stat-value">${filledFiles}<span style="font-size:14px;color:var(--muted)"> / ${totalFiles || 0}</span></div><div class="stat-note">8 件套 × 场景数</div></div>
      <div class="stat-card"><div class="stat-label">图片层模型</div><div class="stat-value" style="font-size:18px">${esc(MODEL_LABELS[state.brief.imageModel] || '—')}</div><div class="stat-note">STEP 0 已选</div></div>
      <div class="stat-card"><div class="stat-label">视频层模型</div><div class="stat-value" style="font-size:18px">${esc(MODEL_LABELS[state.brief.videoModel] || '—')}</div><div class="stat-note">STEP 0 已选</div></div>
    `;
  }

  function renderExportPreview() {
    const el = $('exportPreview');
    if (el && el.dataset.loaded !== '1') el.textContent = '点击“导出完整 Markdown”生成预览。';
  }

  function shortNumber(n, fallback) { return n || fallback; }

  function renderAll() {
    const ep = $('exportPreview');
    if (ep) ep.dataset.loaded = '0';
    renderHeader();
    renderBriefForm();
    updateBriefPreview();
    renderAnalysisForm();
    renderSceneList();
    renderSceneEditor();
    renderPacketSelect();
    renderPacketTabs();
    renderPacketEditor();
    renderStats();
    renderUploadView();
    renderAgentView();
    renderJimeng();
    renderBriefWizard();
    renderExportPreview();
  }

  /* ---------- scenes actions ---------- */
  function nextSceneId() {
    let max = 0;
    state.scenes.forEach((s) => {
      const m = /^EP(\d+)-S(\d+)$/.exec(s.id);
      if (m) max = Math.max(max, parseInt(m[2], 10));
    });
    const firstEp = state.scenes.map((s) => /^EP(\d+)/.exec(s.id)).filter(Boolean).map((m) => m[1])[0] || '01';
    return `EP${firstEp}-S${String(max + 1).padStart(2, '0')}`;
  }

  function addScene() {
    const id = nextSceneId();
    const sc = makeScene({ id, title: '未命名场景', status: 'draft' });
    state.scenes.push(sc);
    state.activeSceneId = id;
    state.packetSceneId = id;
    ensurePackets();
    saveState();
    renderSceneList();
    renderSceneEditor();
    renderPacketSelect();
    renderPacketTabs();
    renderPacketEditor();
    renderStats();
    toast(`已新增 ${id}`);
  }

  function renameScene(oldId, newId) {
    newId = String(newId || '').trim();
    if (!newId) { toast('场号不能为空'); renderSceneEditor(); return; }
    if (newId !== oldId && state.scenes.some((s) => s.id === newId)) { toast('场号已存在'); renderSceneEditor(); return; }
    const sc = state.scenes.find((s) => s.id === oldId);
    if (!sc) return;
    if (newId === oldId) return;
    sc.id = newId;
    if (state.packets[oldId]) { state.packets[newId] = state.packets[oldId]; delete state.packets[oldId]; }
    if (state.activeSceneId === oldId) state.activeSceneId = newId;
    if (state.packetSceneId === oldId) state.packetSceneId = newId;
    ensurePackets();
    saveState();
    renderSceneList();
    renderSceneEditor();
    renderPacketSelect();
    renderPacketTabs();
    renderPacketEditor();
    renderStats();
    toast('场号已更新');
  }

  function handleSceneInput(e) {
    const id = e.target && e.target.id;
    if (!id) return;
    const sc = getActiveScene();
    if (!sc) return;
    if (id === 'sceneId') return;
    const key = SCENE_FIELD_MAP[id];
    if (!key) return;
    sc[key] = e.target.value;
    if (key === 'status') syncSceneStatusToUISelect(sc);
    saveState();
    if (key === 'title' || key === 'status') renderSceneList();
    updateSceneHeaderOnly(sc);
  }

  function updateSceneHeaderOnly(sc) {
    const title = $('sceneEditorTitle');
    const meta = $('sceneEditorMeta');
    if (title) title.textContent = `${sc.id} · ${sc.title || '未命名场景'}`;
    if (meta) meta.textContent = `${sc.status === 'ready' ? '已定稿：点击“生成分镜包”可直接出指令' : '草稿：先补全文字卡，再标记定稿'} · 空镜图可选后补`;
  }

  function syncSceneStatusToUISelect(sc) {
    const sel = $('sceneStatus');
    if (sel) sel.value = sc.status === 'ready' ? 'ready' : 'draft';
  }

  function generatePacketForActive() {
    const sc = getActiveScene();
    if (!sc) { toast('请先选择或新增场景'); return; }
    if (sc.status !== 'ready') {
      sc.status = 'ready';
      syncSceneStatusToUISelect(sc);
      renderSceneList();
      toast('场景文字卡已定稿，分镜包指令已生成');
    }
    ensurePackets();
    state.packetSceneId = sc.id;
    state.packetTab = 'analysis';
    state.activeView = 'packet';
    saveState();
    renderPacketSelect();
    renderPacketTabs();
    renderPacketEditor();
    showView('packet');
    const prompt = buildPacketPrompt(sc);
    $('packetPromptPreview').textContent = prompt;
    const details = document.querySelector('.prompt-details');
    if (details) details.open = true;
    toast('已生成当前场景分镜包 AI 指令');
  }

  function fillPacketTemplatesForScene(scene, force) {
    if (!scene) return;
    const existing = state.packets[scene.id] || {};
    const hasContent = PACKET_FILES.some((f) => (existing[f.key] || '').trim().length > 80);
    if (hasContent && !force && !window.confirm('当前场景分镜包已有内容，将用模板覆盖 8 个文件。继续？')) return;
    state.packets[scene.id] = buildPacketTemplates(scene);
    saveState();
    renderPacketTabs();
    renderPacketEditor();
    renderStats();
    toast('已填入 8 件套模板');
  }

  /* ---------- packet actions ---------- */
  function ensurePromptForPacketScene() {
    const sc = getPacketScene();
    if (!sc) { toast('暂无场景'); return ''; }
    let prompt = buildPacketPrompt(sc);
    $('packetPromptPreview').textContent = prompt;
    return prompt;
  }

  /* ---------- navigation ---------- */
  function showView(name) {
    state.activeView = name;
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + name));
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === name));
    if (name === 'export') { renderStats(); }
    if (name === 'packet') { renderPacketSelect(); renderPacketTabs(); renderPacketEditor(); }
    if (name === 'upload') { renderUploadView(); }
    if (name === 'agent') { renderAgentView(); }
    if (name === 'brief') { renderBriefWizard(); }
    if (name === 'upstream') { renderJimeng(); }
    saveState();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- clipboard / download ---------- */
  async function copyText(text, label) {
    if (!text || !String(text).trim()) { toast('没有可复制内容'); return; }
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); document.body.removeChild(ta);
      }
      toast(label || '已复制');
    } catch (e) {
      toast('复制失败，请手动选中复制');
    }
  }

  function downloadFile(name, content, type) {
    const blob = new Blob([content], { type: type || 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('已下载 ' + name);
  }

  function sanitizeFilename(s) {
    return String(s || 'project').replace(/[\\/:*?"<>|]/g, '_').slice(0, 80);
  }

  /* ---------- events ---------- */
  function bindEvents() {
    document.querySelectorAll('.nav-item').forEach((btn) => btn.addEventListener('click', () => showView(btn.dataset.view)));
    $('btnSaveTip').addEventListener('click', () => { saveState(); toast('已保存到浏览器本地'); });
    const btnHeroUpload = $('btnHeroUpload');
    if (btnHeroUpload) btnHeroUpload.addEventListener('click', () => { const fi = $('scriptFileInput'); if (fi) fi.click(); });
    const btnHome = $('btnHome');
    if (btnHome) btnHome.addEventListener('click', () => {
      renderUploadView();
      showView('upload');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // AI Agent console
    $('btnAgentSend').addEventListener('click', () => sendAgentMessage($('agentInput').value));
    $('agentInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendAgentMessage($('agentInput').value); }
    });
    $('agentQuick').addEventListener('click', (e) => {
      const btn = e.target.closest('.quick-chip');
      if (!btn) return;
      const text = btn.dataset.agentText || '';
      $('agentInput').value = text;
      sendAgentMessage(text);
    });
    $('btnClearAgent').addEventListener('click', () => {
      if (!window.confirm('清空 Agent 对话记录？')) return;
      state.agent.messages = [];
      saveState(); renderAgentView(); toast('Agent 对话已清空');
    });
    $('agentChat').addEventListener('click', (e) => {
      const btn = e.target.closest('.agent-copy-prompt');
      if (!btn) return;
      const m = state.agent.messages[Number(btn.dataset.msgIndex)];
      if (m && m.prompt) copyText(m.prompt, '任务指令已复制');
    });
    $('btnSaveApi').addEventListener('click', () => {
      state.agent.api = {
        baseUrl: $('apiBase').value.trim(),
        apiKey: $('apiKey').value.trim(),
        model: $('apiModel').value.trim(),
        enabled: $('apiEnabled').checked
      };
      saveState(); renderAgentView(); toast('AI 接口配置已保存（仅本机浏览器）');
    });
    document.querySelectorAll('[data-open-view]').forEach((btn) => {
      btn.addEventListener('click', () => showView(btn.dataset.openView));
    });

    // STEP 0 模型向导
    document.querySelectorAll('[data-image-model]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.brief.imageModel = btn.dataset.imageModel;
        saveState(); renderHeader(); updateBriefPreview(); renderStats();
        state.wizard.step = 2;
        saveState();
        renderBriefWizard();
        toast('图片层已选：' + (MODEL_LABELS[state.brief.imageModel] || '') + ' · 进入视频层');
      });
    });
    document.querySelectorAll('[data-video-model]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.brief.videoModel = btn.dataset.videoModel;
        state.wizard.step = 3;
        saveState(); renderHeader(); updateBriefPreview(); renderStats(); renderBriefWizard();
        toast('视频层已选：' + (MODEL_LABELS[state.brief.videoModel] || '') + ' · 确认任务路线');
      });
    });
    document.querySelectorAll('[data-route]').forEach((btn) => {
      btn.addEventListener('click', () => wizardPickRoute(btn.dataset.route));
    });
    const wzBack = $('wzBack1'); if (wzBack) wzBack.addEventListener('click', () => setWizardStep(1));
    const wzRestart = $('wzRestart'); if (wzRestart) wzRestart.addEventListener('click', () => { state.wizard.step = 1; state.wizard.confirmed = false; saveState(); renderBriefWizard(); });
    const wzConfirm = $('wzConfirm'); if (wzConfirm) wzConfirm.addEventListener('click', wizardConfirm);
    const btnBriefNext = $('btnBriefNext'); if (btnBriefNext) btnBriefNext.addEventListener('click', briefNextStep);
    const btnGenreAnalyze = $('btnGenreAnalyze');
    if (btnGenreAnalyze) btnGenreAnalyze.addEventListener('click', () => {
      const res = analyzeGenre(true);
      renderBriefForm();
      if (res) toast('已审阅：' + res.tags.join(' / ') + ' → ' + res.main);
    });
    const pfChips = $('platformChips');
    if (pfChips) pfChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip'); if (!chip) return;
      toggleBriefChip('platform', chip.dataset.platform);
    });
    const auChips = $('audienceChips');
    if (auChips) auChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip'); if (!chip) return;
      toggleBriefChip('audience', chip.dataset.audience);
    });
    const btnAnalysisNext = $('btnAnalysisNext');
    if (btnAnalysisNext) btnAnalysisNext.addEventListener('click', () => {
      if (!(state.directorAnalysis || '').trim()) { toast('先填写导演分析正文，再进入下一步'); return; }
      renderSceneList(); renderSceneEditor();
      showView('scenes'); toast('导演分析已确认 → 场景文字卡');
    });
    const btnScenesNext = $('btnScenesNext');
    if (btnScenesNext) btnScenesNext.addEventListener('click', () => {
      if (!state.scenes.length) { toast('还没有场景：先新增至少一张场景文字卡'); return; }
      if (!state.scenes.some((sc) => sc.status === 'ready')) { toast('至少把一张场景文字卡标为“定稿”再进入分镜包'); return; }
      renderPacketSelect(); renderPacketTabs(); renderPacketEditor();
      showView('packet'); toast('场景文字卡已确认 → 场景分镜包');
    });
    const btnPacketNext = $('btnPacketNext');
    if (btnPacketNext) btnPacketNext.addEventListener('click', () => {
      const any = state.scenes.some((sc) => {
        const p = state.packets[sc.id] || {};
        return PACKET_FILES.some((f) => (p[f.key] || '').trim().length > 80);
      });
      if (!any) { toast('还没有生成分镜包内容：先在当前场景生成指令或填入 8 件套'); return; }
      renderStats();
      showView('export'); toast('分镜包已确认 → 终检导出');
    });


    // JIMENG upstream workspace（工作流节点）
    $('jmStages').addEventListener('click', (e) => {
      const btn = e.target.closest('.jm-stage'); if (!btn) return;
      const key = btn.dataset.jmStage;
      const st = JIMENG_STAGES.find((x) => x.key === key); if (!st) return;
      state.jimeng.stage = key;
      state.jimeng.validation = null;
      if (st.files.length) state.upstreamTab = st.files[0];
      saveState(); renderJimeng();
    });
    $('jmFileTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.packet-tab'); if (!btn) return;
      state.upstreamTab = btn.dataset.upstreamKey;
      saveState(); renderJimeng();
    });
    $('upstreamEditor').addEventListener('input', (e) => {
      state.upstream[state.upstreamTab] = e.target.value;
      state.jimeng.validation = null;
      saveState(); renderJimengRail();
      const tabs = $('jmFileTabs');
      if (tabs) tabs.querySelectorAll('.packet-tab').forEach((t) => {
        const has = (state.upstream[t.dataset.upstreamKey] || '').trim().length > 80;
        const dot = t.querySelector('.dot'); if (dot) dot.className = 'dot ' + (has ? 'ready' : 'draft');
      });
    });
    $('btnJmGenerate').addEventListener('click', () => jmGenerateStageLocal(state.jimeng.stage));
    $('btnJmAiGenerate').addEventListener('click', () => jmGenerateStageAi(state.jimeng.stage));
    $('btnJmBuildAll').addEventListener('click', jmBuildAllLocal);
    $('btnJmReset').addEventListener('click', jmResetUpstream);
    $('btnJmValidate').addEventListener('click', () => jmRunValidation(state.jimeng.stage, false));
    $('btnJmFinish').addEventListener('click', jmConfirmStage);
    $('btnJmPrompt').addEventListener('click', () => {
      const prompt = buildUpstreamPrompt(state.upstreamTab);
      $('upstreamPromptPreview').textContent = prompt;
      const d = $('upstreamPromptDetails'); if (d) d.open = true;
      toast('本阶段 AI 指令已生成');
    });
    $('btnJmCopyPrompt').addEventListener('click', () => {
      let prompt = $('upstreamPromptPreview').textContent;
      if (!prompt || prompt.startsWith('点击')) {
        prompt = buildUpstreamPrompt(state.upstreamTab);
        $('upstreamPromptPreview').textContent = prompt;
      }
      copyText(prompt, '即梦上游 AI 指令已复制');
    });
    $('btnCopyUpstreamFile').addEventListener('click', () => {
      const f = upstreamFileByKey(state.upstreamTab);
      copyText(state.upstream[f.key] || '', '当前上游文件已复制');
    });
    $('btnDownloadUpstreamFile').addEventListener('click', () => {
      const f = upstreamFileByKey(state.upstreamTab);
      downloadFile(f.file.replace(/\//g, '_'), state.upstream[f.key] || '');
    });
    $('jmMode').addEventListener('change', (e) => {
      state.jimeng.mode = e.target.value;
      saveState();
      toast('模式：' + e.target.value + '（校验按该模式）');
    });
    $('jmPick15').addEventListener('click', () => jmChoosePlanning(15));
    $('jmPick30').addEventListener('click', () => jmChoosePlanning(30));

    // STEP 00 upload
    const fileInput = $('scriptFileInput');
    const uploadZone = $('uploadZone');
    $('btnUploadScript').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (file) await handleScriptFile(file);
    });
    ['dragenter', 'dragover'].forEach((ev) => uploadZone.addEventListener(ev, (e) => {
      e.preventDefault(); e.stopPropagation(); uploadZone.classList.add('dragover');
    }));
    ['dragleave', 'drop'].forEach((ev) => uploadZone.addEventListener(ev, (e) => {
      e.preventDefault(); e.stopPropagation(); uploadZone.classList.remove('dragover');
    }));
    uploadZone.addEventListener('drop', async (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) await handleScriptFile(file);
    });
    $('btnCreateFromPaste').addEventListener('click', () => {
      const text = $('uploadPasteText').value;
      if (!text.trim()) { toast('请先粘贴剧本正文'); return; }
      const title = $('uploadProjectName').value.trim() || titleFromText(text, '未命名剧本');
      applyImportedScript(text, title, '');
    });
    $('btnLoadDemoFromUpload').addEventListener('click', () => {
      if (state.scenes.length || state.scriptText || state.directorAnalysis) {
        if (!window.confirm('载入演示项目将覆盖当前项目，继续？')) return;
      }
      state = createSampleState();
      ensurePackets();
      saveState();
      renderAll();
      showView('brief');
      toast('已载入演示项目《狂妃》');
    });

    // STEP 0 radios
    document.querySelectorAll('input[name="imageModel"]').forEach((r) => {
      r.addEventListener('change', (e) => {
        if (!e.target.checked) return;
        state.brief.imageModel = e.target.value;
        saveState(); renderHeader(); updateBriefPreview(); renderStats();
      });
    });
    document.querySelectorAll('input[name="videoModel"]').forEach((r) => {
      r.addEventListener('change', (e) => {
        if (!e.target.checked) return;
        state.brief.videoModel = e.target.value;
        saveState(); renderHeader(); updateBriefPreview(); renderStats();
      });
    });

    // brief inputs
    Object.keys(BRIEF_FIELD_MAP).forEach((id) => {
      const el = $(id);
      if (!el) return;
      const handler = () => {
        state.brief[BRIEF_FIELD_MAP[id]] = el.value;
        saveState(); renderHeader(); updateBriefPreview();
      };
      el.addEventListener('input', handler);
      if (el.tagName === 'SELECT') el.addEventListener('change', handler);
    });

    $('btnBriefPreview').addEventListener('click', () => { updateBriefPreview(); toast('00_brief.md 已生成'); });
    $('btnCopyBrief').addEventListener('click', () => copyText(buildBriefMarkdown(), '00_brief.md 已复制'));
    $('btnDownloadBrief').addEventListener('click', () => downloadFile('00_brief.md', buildBriefMarkdown()));

    // analysis
    $('scriptText').addEventListener('input', (e) => { state.scriptText = e.target.value; saveState(); });
    $('directorAnalysis').addEventListener('input', (e) => { state.directorAnalysis = e.target.value; saveState(); });
    $('btnLoadScriptSample').addEventListener('click', () => {
      state.scriptText = SAMPLE_SCRIPT; $('scriptText').value = SAMPLE_SCRIPT; saveState(); toast('已载入《狂妃》片段');
    });
    $('btnTemplateAnalysis').addEventListener('click', () => {
      if (state.directorAnalysis.trim() && !window.confirm('将用模板覆盖当前导演分析正文，继续？')) return;
      state.directorAnalysis = ANALYSIS_TEMPLATE; $('directorAnalysis').value = ANALYSIS_TEMPLATE; saveState(); toast('已填入分析模板');
    });
    $('btnAnalysisPrompt').addEventListener('click', () => {
      if (!state.scriptText.trim()) { toast('请先粘贴剧本/小说片段'); }
      $('analysisPromptPreview').textContent = buildAnalysisPrompt();
      toast('分析指令已生成');
    });
    $('btnCopyAnalysisPrompt').addEventListener('click', () => {
      let prompt = $('analysisPromptPreview').textContent;
      if (!prompt || prompt.startsWith('点击')) prompt = buildAnalysisPrompt();
      $('analysisPromptPreview').textContent = prompt;
      copyText(prompt, '分析指令已复制');
    });
    $('btnCopyAnalysis').addEventListener('click', () => copyText(state.directorAnalysis, '导演分析已复制'));

    // scenes
    $('btnAddScene').addEventListener('click', addScene);
    $('sceneList').addEventListener('click', (e) => {
      const btn = e.target.closest('.scene-item');
      if (!btn) return;
      state.activeSceneId = btn.dataset.sceneId;
      state.packetSceneId = state.activeSceneId;
      saveState();
      renderSceneList(); renderSceneEditor(); renderPacketSelect(); renderPacketTabs(); renderPacketEditor();
    });
    $('sceneForm').addEventListener('input', handleSceneInput);
    $('sceneForm').addEventListener('change', (e) => {
      if (e.target && e.target.id === 'sceneId') renameScene(state.activeSceneId, e.target.value);
      if (e.target && e.target.id === 'sceneStatus') {
        const sc = getActiveScene();
        if (sc) { sc.status = e.target.value === 'ready' ? 'ready' : 'draft'; saveState(); renderSceneList(); updateSceneHeaderOnly(sc); }
      }
    });
    $('btnSaveScene').addEventListener('click', () => { saveState(); toast('场景文字卡已保存'); renderSceneList(); });
    $('btnGeneratePacket').addEventListener('click', generatePacketForActive);
    $('btnSceneCardMD').addEventListener('click', () => {
      const sc = getActiveScene();
      if (!sc) { toast('请先选择场景'); return; }
      $('sceneCardPreview').textContent = buildSceneCardMarkdown(sc);
      toast('场景卡 Markdown 已生成');
    });
    $('btnCopySceneCard').addEventListener('click', () => {
      const sc = getActiveScene(); if (!sc) { toast('请先选择场景'); return; }
      copyText(buildSceneCardMarkdown(sc), '场景卡已复制');
    });
    $('btnDeleteScene').addEventListener('click', () => {
      const sc = getActiveScene(); if (!sc) return;
      if (!window.confirm(`删除场景 ${sc.id}？该场景的分镜包也会删除。`)) return;
      state.scenes = state.scenes.filter((s) => s.id !== sc.id);
      delete state.packets[sc.id];
      state.activeSceneId = state.scenes[0] ? state.scenes[0].id : null;
      state.packetSceneId = state.activeSceneId;
      saveState(); renderAll(); toast('场景已删除');
    });

    // packet
    $('packetSceneSelect').addEventListener('change', (e) => {
      state.packetSceneId = e.target.value;
      state.activeSceneId = e.target.value;
      saveState();
      renderSceneList(); renderSceneEditor(); renderPacketTabs(); renderPacketEditor(); renderPacketSelect();
    });
    $('packetTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.packet-tab'); if (!btn) return;
      state.packetTab = btn.dataset.packetKey;
      saveState(); renderPacketTabs(); renderPacketEditor();
    });
    $('packetEditor').addEventListener('input', (e) => {
      const sc = getPacketScene(); if (!sc) return;
      if (!state.packets[sc.id]) state.packets[sc.id] = buildPacketTemplates(sc);
      state.packets[sc.id][state.packetTab] = e.target.value;
      saveState();
      renderPacketTabs();
      renderStats();
    });
    $('btnPacketPrompt').addEventListener('click', () => {
      ensurePromptForPacketScene();
      const details = document.querySelector('.prompt-details'); if (details) details.open = true;
      toast('分镜包 AI 指令已生成');
    });
    $('btnCopyPacketPrompt').addEventListener('click', () => {
      let prompt = $('packetPromptPreview').textContent;
      if (!prompt || prompt.startsWith('点击')) prompt = ensurePromptForPacketScene();
      copyText(prompt, '分镜包 AI 指令已复制');
    });
    $('btnFillPacketTemplate').addEventListener('click', () => fillPacketTemplatesForScene(getPacketScene(), false));
    $('btnDownloadPacket').addEventListener('click', () => {
      const sc = getPacketScene(); if (!sc) { toast('暂无场景'); return; }
      downloadFile(`${sanitizeFilename(sc.id)}_scenepacket.md`, buildPacketForSceneMarkdown(sc));
    });
    $('btnCopyPacketFile').addEventListener('click', () => {
      const sc = getPacketScene(); if (!sc) { toast('暂无场景'); return; }
      copyText(($('packetEditor').value || ''), '当前文件已复制');
    });
    $('btnDownloadPacketFile').addEventListener('click', () => {
      const sc = getPacketScene(); if (!sc) { toast('暂无场景'); return; }
      const f = PACKET_FILES.find((x) => x.key === state.packetTab) || PACKET_FILES[0];
      downloadFile(`${sanitizeFilename(sc.id)}_${f.file}`, $('packetEditor').value || '');
    });

    // export
    $('btnExportMarkdown').addEventListener('click', () => {
      const md = buildFullMarkdown();
      $('exportPreview').textContent = md;
      $('exportPreview').dataset.loaded = '1';
      downloadFile(`${sanitizeFilename(state.brief.projectName)}_项目工作台.md`, md);
    });
    $('btnCopyMarkdown').addEventListener('click', () => {
      const md = buildFullMarkdown();
      $('exportPreview').textContent = md;
      $('exportPreview').dataset.loaded = '1';
      copyText(md, '完整 Markdown 已复制');
    });
    $('btnExportJson').addEventListener('click', () => {
      downloadFile(`${sanitizeFilename(state.brief.projectName)}_project.json`, JSON.stringify(state, null, 2), 'application/json;charset=utf-8');
    });
    $('btnImportJson').addEventListener('click', () => $('importFile').click());
    $('importFile').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!parsed || !parsed.brief || !Array.isArray(parsed.scenes)) throw new Error('结构不正确');
          state = normalizeState(parsed);
          ensurePackets();
          saveState();
          renderAll();
          showView(state.activeView || 'brief');
          toast('项目 JSON 已导入');
        } catch (err) {
          alert('导入失败：' + err.message);
        }
        e.target.value = '';
      };
      reader.readAsText(file);
    });
    $('btnLoadSample').addEventListener('click', () => {
      if (!window.confirm('重新载入《狂妃》示例项目？当前项目会被覆盖。')) return;
      state = createSampleState();
      ensurePackets();
      saveState(); renderAll(); showView('brief'); toast('已重新载入示例项目');
    });
    $('btnResetAll').addEventListener('click', () => {
      if (!window.confirm('清空当前项目？所有场景与分镜包会被删除。')) return;
      state = createBlankState();
      ensurePackets();
      saveState(); renderAll(); showView('upload'); toast('已清空当前项目');
    });
  }

  /* ---------- init ---------- */
  let state = normalizeState(loadState() || createBlankState());

  function init() {
    ensurePackets();
    bindEvents();
    renderAll();
    const v = state.activeView || 'brief';
    document.querySelectorAll('.view').forEach((x) => x.classList.toggle('active', x.id === 'view-' + v));
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === v));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
