/*
 * Scamboo Club v3 — text for the game played on the 3D table, the three-step
 * intro, Print & Play, and the reading-voice picker. English and 简体中文.
 */
(function (root) {
  'use strict';
  var D = root.SB.i18n.dict;

  Object.assign(D.en, {
    // the regulars think out loud
    'th.collect': '{victim} falls for {needs}.', 'th.still': 'After this I still need {missing}.', 'th.next': 'Then {victim} is mine next turn.',
    'th.collectAny': 'Nobody is close yet. I’ll stock up on {list}.', 'th.attempt': '{victim} is ready to fall for it. Here goes…',
    'th.pass': 'Nothing useful left for me. I’ll pass.', 'th.return': 'Too many chips. I’ll put back {list}.',
    'th.defYes': 'Wait… my Defense Card stops this!', 'th.defNo': 'Let me check my card… not this time.', 'th.defMiss': 'Hmm… I’m not sure. I’ll let it go.',
    'say.take': 'I’ll take {list}.',
    'fl.officer-whang.1': 'Let me check the file.', 'fl.officer-whang.2': 'By the book, then.',
    'fl.perfect-lover-alex.1': 'Who needs a little love today?', 'fl.perfect-lover-alex.2': 'Someone lonely, maybe…',
    'fl.scamboo.1': 'Quick, quick, limited time!', 'fl.scamboo.2': 'Ooh, what’s trending?',
    'fl.yahooze.1': 'Let’s see what pays best.', 'fl.yahooze.2': 'Money talks.',
    'fl.confidence-man.1': 'Trust me, I have a plan.', 'fl.confidence-man.2': 'Patience pays.',
    'fl.sagi-sushi.1': 'Shh… let me think.', 'fl.sagi-sushi.2': 'Quietly now.',
    'set.talk': 'Regulars speak out loud', 'set.talkHelp': 'The regulars and the scam caller say their lines in their own voices.',
    'club.call.voice': 'Caller’s voice', 'club.call.replay': 'Hear this line again',

    // seat panel (solo: you and the regulars)
    'club.play.lead': 'Pick who sits with you. They play as themselves. You get a secret Scammer Card and a Defense Card.',
    'club.play.who': 'Who plays with you (1–4)', 'club.play.more': 'More options', 'club.play.min': 'Invite at least one regular.',
    'club.play.count': 'You and {n} regulars',

    // intro: three steps
    'g3.introKicker': 'How to play', 'g3.introTitle': 'Three steps. That’s it.',
    'g3.s1t': 'Collect chips', 'g3.s1b': 'On your turn, tap 3 different chips, or tap one chip twice to take 2 of the same.',
    'g3.s2t': 'Scam a victim', 'g3.s2b': 'When a victim card glows, you have the tricks they fall for. Tap it and read your pitch out loud.',
    'g3.s3t': 'Block a scam', 'g3.s3b': 'Your Defense Card stops one trick. When someone uses that trick, block them, just like in real life.',
    'g3.goal': 'First to {n} points wins.', 'g3.go': 'Let’s play', 'g3.rules': 'Full rules',

    // the table
    'g3.table': 'The table', 'g3.supply': 'Chip supply', 'g3.victims': 'Victims', 'g3.yourCards': 'Your cards', 'g3.scores': 'Scores',
    'g3.you': 'You', 'g3.pts': '{n} pts', 'g3.pts1': '1 pt', 'g3.chipsN': '{n}/10 chips', 'g3.thinking': 'thinking…', 'g3.round': 'Round {n}',
    'g3.yourTurn': 'Your turn',
    'g3.turnHelp': 'Tap 3 different chips, or one chip twice for 2 of the same. Or tap a glowing victim to scam them.',
    'g3.take': 'Take chips', 'g3.clear': 'Clear', 'g3.picked': 'Picked:', 'g3.none': 'nothing yet',
    'g3.waitTurn': 'It’s not your turn yet.', 'g3.maxThree': 'You can take 3 different chips at most.',
    'g3.notTwo': 'There aren’t two {name} chips left to take.', 'g3.left': '{n} left',
    'g3.ready': 'Ready to scam', 'g3.need': 'You still need: {list}', 'g3.tapScam': 'Tap to scam {name}.', 'g3.free': 'Free every time: {list}',
    'g3.blocks': 'Blocks: {name}', 'g3.deck': 'Victim deck: {n} cards', 'g3.planTitle': 'Scam {name}?', 'g3.say': 'Say it out loud:',
    'g3.pitch': 'Pitch it!', 'g3.back': 'Back', 'g3.listView': 'List view', 'g3.tableView': '3D table', 'g3.talk': 'Table talk',
    'g3.showAll': 'Show all', 'g3.hide': 'Hide', 'g3.leave': 'Leave', 'g3.menu': 'Game menu', 'g3.chipTip': 'Tap to pick. Tap again to take two.',
    'g3.yourMat': 'Your mat', 'g3.botTurn': '{name}’s turn', 'g3.waitingDef': 'Waiting to see if anyone blocks…',

    // print & play
    'club.nav.print': 'Print & Play', 'club.obj.print': 'Print & Play · Take the game home',
    'club.print.eyebrow': 'Take it home', 'club.print.title': 'Print & Play Scamboo!',
    'club.print.lead': 'Scamboo! is a real board game. Download the free print-at-home kit and play it at the kitchen table with family and friends. It’s the easiest way to start a conversation about scams.',
    'club.print.download': 'Download the kit', 'club.print.meta': 'PDF · 21 pages · 16 MB · English',
    'club.print.inside': 'What’s inside', 'club.print.how': 'How to print', 'club.print.players': '2–5 players',
    'club.print.i.rules': 'Official rules', 'club.print.i.box': 'What’s in the box', 'club.print.i.center': 'Center mat (2 pages)',
    'club.print.i.player': 'Player mat', 'club.print.i.chips': '10 kinds of tactic chips', 'club.print.i.victims': '18 Victim Cards',
    'club.print.i.defense': '10 Defense Cards', 'club.print.i.scammers': '6 Scammer Cards',
    'club.print.h1': 'Print on A4 or US Letter paper at 100% (actual size).',
    'club.print.h2': 'Thicker paper or card stock works best for the cards and chips.',
    'club.print.h3': 'Cut along the lines. The center mat is on two pages: tape them together.',
    'club.print.h4': 'Print one player mat for each player.',
    'club.print.share': 'Play it with someone you care about, especially an older relative or a teenager who has just got a phone.',
    'club.print.cta': 'Liked it? Play the real board game at home.', 'club.print.ctaShort': 'Print & Play',
    'club.print.tryFirst': 'Try a game here first',

    // reading voice
    'set.voicePick': 'Reading voice', 'set.voiceAuto': 'Most natural voice on this device', 'set.voiceTry': 'Try this voice',
    'set.voiceSample': 'Hello! I can read the cards and the scam pitches to you.',
    'set.voiceTip': 'For the most natural voices, use Microsoft Edge (“Natural” voices) or Chrome (Google voices). On iPhone, iPad and Mac, download a “Premium” or “Enhanced” voice in Settings → Accessibility → Spoken Content.',
    'set.recommended': 'recommended'
  });

  Object.assign(D.zh, {
    'th.collect': '{victim}会被{needs}骗到。', 'th.still': '拿完还差{missing}。', 'th.next': '下一轮{victim}就是我的了。',
    'th.collectAny': '还没有快到手的。我先囤点{list}。', 'th.attempt': '{victim}快上钩了。开始！',
    'th.pass': '没什么能用的了，我这轮跳过。', 'th.return': '筹码太多了，我放回{list}。',
    'th.defYes': '等等……我的防御牌能挡住这个！', 'th.defNo': '我看看我的牌……这次不行。', 'th.defMiss': '嗯……我拿不准，算了吧。',
    'say.take': '我拿{list}。',
    'fl.officer-whang.1': '我查一下档案。', 'fl.officer-whang.2': '那就按规矩来。',
    'fl.perfect-lover-alex.1': '今天谁需要一点爱呢？', 'fl.perfect-lover-alex.2': '也许找个寂寞的人……',
    'fl.scamboo.1': '快快快，限时优惠！', 'fl.scamboo.2': '哦，现在流行什么？',
    'fl.yahooze.1': '看看什么最赚钱。', 'fl.yahooze.2': '有钱好办事。',
    'fl.confidence-man.1': '相信我，我有计划。', 'fl.confidence-man.2': '耐心才有回报。',
    'fl.sagi-sushi.1': '嘘……让我想想。', 'fl.sagi-sushi.2': '悄悄地来。',
    'set.talk': '常客们大声说话', 'set.talkHelp': '常客和诈骗来电会用各自的声音说出台词。',
    'club.call.voice': '来电者的声音', 'club.call.replay': '再听一遍这句',

    'club.play.lead': '选几位常客和你同桌。他们扮演自己。你会拿到一张秘密骗子牌和一张防御牌。',
    'club.play.who': '和你一起玩的人（1到4位）', 'club.play.more': '更多选项', 'club.play.min': '请至少邀请一位常客。',
    'club.play.count': '你和{n}位常客',

    'g3.introKicker': '怎么玩', 'g3.introTitle': '只有三步。',
    'g3.s1t': '收集筹码', 'g3.s1b': '轮到你时，点 3 枚不同的筹码；或者把同一种筹码点两次，拿 2 枚相同的。',
    'g3.s2t': '诈骗受害者', 'g3.s2b': '受害者卡片发光，说明你已经有他们会上当的骗术。点它，大声念出你的台词。',
    'g3.s3t': '挡住骗局', 'g3.s3b': '你的防御牌能挡住一种骗术。别人用这种骗术时就挡住他们，就像在现实生活里一样。',
    'g3.goal': '先拿到 {n} 分的人获胜。', 'g3.go': '开始玩', 'g3.rules': '完整规则',

    'g3.table': '牌桌', 'g3.supply': '筹码区', 'g3.victims': '受害者', 'g3.yourCards': '你的牌', 'g3.scores': '比分',
    'g3.you': '你', 'g3.pts': '{n} 分', 'g3.pts1': '1 分', 'g3.chipsN': '{n}/10 枚筹码', 'g3.thinking': '思考中…', 'g3.round': '第 {n} 轮',
    'g3.yourTurn': '轮到你了',
    'g3.turnHelp': '点 3 枚不同的筹码，或者把一种筹码点两次拿 2 枚。也可以点发光的受害者去诈骗。',
    'g3.take': '拿走筹码', 'g3.clear': '清空', 'g3.picked': '已选：', 'g3.none': '还没有',
    'g3.waitTurn': '还没轮到你。', 'g3.maxThree': '最多只能拿 3 枚不同的筹码。',
    'g3.notTwo': '{name}筹码不够两枚了。', 'g3.left': '还剩 {n} 枚',
    'g3.ready': '可以诈骗', 'g3.need': '还差：{list}', 'g3.tapScam': '点击去诈骗{name}。', 'g3.free': '每次免费：{list}',
    'g3.blocks': '能挡住：{name}', 'g3.deck': '受害者牌堆：{n} 张', 'g3.planTitle': '要诈骗{name}吗？', 'g3.say': '大声说出来：',
    'g3.pitch': '开骗！', 'g3.back': '返回', 'g3.listView': '列表视图', 'g3.tableView': '3D 牌桌', 'g3.talk': '牌桌聊天',
    'g3.showAll': '显示全部', 'g3.hide': '收起', 'g3.leave': '离开', 'g3.menu': '游戏菜单', 'g3.chipTip': '点一下选择，再点一下拿两枚。',
    'g3.yourMat': '你的垫子', 'g3.botTurn': '轮到{name}', 'g3.waitingDef': '看看有没有人挡住……',

    'club.nav.print': '打印版', 'club.obj.print': '打印版 · 把游戏带回家',
    'club.print.eyebrow': '带回家玩', 'club.print.title': '打印 Scamboo!，回家玩',
    'club.print.lead': 'Scamboo! 是一款真正的桌游。下载免费的打印版，和家人朋友围坐在餐桌旁一起玩。这是聊起诈骗话题最轻松的方式。',
    'club.print.download': '下载打印版', 'club.print.meta': 'PDF · 21 页 · 16 MB · 英文版',
    'club.print.inside': '里面有什么', 'club.print.how': '怎么打印', 'club.print.players': '2–5 人',
    'club.print.i.rules': '官方规则', 'club.print.i.box': '配件一览', 'club.print.i.center': '中央桌垫（2 页）',
    'club.print.i.player': '玩家垫', 'club.print.i.chips': '10 种骗术筹码', 'club.print.i.victims': '18 张受害者牌',
    'club.print.i.defense': '10 张防御牌', 'club.print.i.scammers': '6 张骗子牌',
    'club.print.h1': '用 A4 或美国 Letter 纸，按 100%（实际大小）打印。',
    'club.print.h2': '卡牌和筹码用厚一点的纸或卡纸效果最好。',
    'club.print.h3': '沿线剪开。中央桌垫分在两页上，用胶带拼起来。',
    'club.print.h4': '每位玩家打印一张玩家垫。',
    'club.print.share': '和你关心的人一起玩，尤其是家里的长辈，或者刚拿到手机的孩子。',
    'club.print.cta': '喜欢吗？在家玩真正的桌游吧。', 'club.print.ctaShort': '打印版',
    'club.print.tryFirst': '先在这里玩一局',

    'set.voicePick': '朗读声音', 'set.voiceAuto': '本设备上最自然的声音', 'set.voiceTry': '试听',
    'set.voiceSample': '你好！我可以为你朗读卡牌和骗子的台词。',
    'set.voiceTip': '想要最自然的声音，请用 Microsoft Edge（“Natural”声音）或 Chrome（Google 声音）。在 iPhone、iPad 和 Mac 上，可以在 设置 → 辅助功能 → 朗读内容 里下载“高级”或“增强”声音。',
    'set.recommended': '推荐'
  });
})(window);
