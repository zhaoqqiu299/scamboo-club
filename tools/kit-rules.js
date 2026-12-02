// The Rules of Play for the Print & Play kit, following the working document (P4), in English and Chinese.
// Usage: node tools/kit-rules.js  → Scamboo_Print_Rules.pdf (both languages, each starting on a new page).
// Needs FONTSRC (the @fontsource/inter package, unpacked) and CARDS (cropped card PNGs); SITE defaults to the repo.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const SITE = process.env.SITE || path.join(__dirname, '..');
const FONT = process.env.FONTSRC;   // a folder holding the @fontsource/inter package (inter/package/files/…)
const CARDS = process.env.CARDS;    // the printed cards cropped from the card PDFs (see tools/video/README.md)
if (!FONT || !CARDS) { console.error('Set FONTSRC and CARDS (see the comment at the top).'); process.exit(1); }
const b64 = f => 'data:' + (f.endsWith('.woff2') ? 'font/woff2' : f.endsWith('.png') ? 'image/png' : f.endsWith('.svg') ? 'image/svg+xml' : 'image/webp') + ';base64,' + fs.readFileSync(f).toString('base64');
const css = `
@font-face { font-family: Bricolage; font-weight: 800; src: url(${b64(SITE + '/assets/fonts/bricolage-grotesque-latin-800-normal.woff2')}); }
@font-face { font-family: Inter; font-weight: 400; src: url(${b64(FONT + 'inter/package/files/inter-latin-400-normal.woff2')}); }
@font-face { font-family: Inter; font-weight: 700; src: url(${b64(FONT + 'inter/package/files/inter-latin-700-normal.woff2')}); }
@page { size: Letter; margin: .5in .55in .55in; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Inter, "WenQuanYi Zen Hei", sans-serif; color: #1d2230; -webkit-print-color-adjust: exact; print-color-adjust: exact; font-size: 10.1px; line-height: 1.38; }
.lang { break-before: page; } .lang:first-child { break-before: auto; }
.head { background: #263248; color: #f5efe6; border-radius: 14px; padding: 16px 22px; display: flex; align-items: center; gap: 18px; }
.head h1 { font-family: Bricolage, "WenQuanYi Zen Hei"; font-weight: 800; font-size: 38px; line-height: 1; }
.head p { font-size: 12.5px; opacity: .85; margin-top: 4px; }
.head .cast { margin-left: auto; display: flex; gap: 4px; } .head .cast img { width: 42px; height: 42px; border-radius: 50%; background: #33415c; }
.meta { display: flex; gap: 8px; margin: 10px 0 8px; } .meta span { background: #f5efe6; border-radius: 99px; padding: 3px 11px; font-size: 10.5px; font-weight: 700; }
.cols { column-count: 2; column-gap: 20px; }
h2 { font-family: Bricolage, "WenQuanYi Zen Hei"; font-weight: 800; font-size: 15px; color: #b8432f; margin: 10px 0 4px; break-after: avoid; letter-spacing: .02em; }
h3 { font-size: 10.6px; font-weight: 700; margin: 6px 0 2px; break-after: avoid; }
p { margin: 0 0 4px; } ol, ul { padding-left: 16px; margin: 0 0 4px; } li { margin: 1px 0; }
.new { background: #fbecc4; border-radius: 4px; padding: 0 4px; font-weight: 700; }
.box { background: #f4eee2; border-radius: 10px; padding: 7px 11px; margin: 4px 0 6px; break-inside: avoid; }
.dark { background: #263248; color: #f5efe6; border-radius: 10px; padding: 7px 11px; margin: 4px 0 6px; break-inside: avoid; } .dark b { color: #e0b341; }
.say { background: #f5efe6; border: 1px dashed #c7b99c; border-radius: 9px; padding: 5px 9px; margin: 3px 0 5px; break-inside: avoid; }
.card { display: block; width: 74%; border-radius: 8px; margin: 4px auto; break-inside: avoid; } .card.small { width: 40%; }
.faq dt { font-weight: 700; margin-top: 4px; break-after: avoid; } .faq dd { margin: 0 0 2px; }
table { width: 100%; border-collapse: collapse; break-inside: avoid; } td { padding: 2px 4px; border-bottom: 1px solid #e5dccb; } td:first-child { font-weight: 700; width: 38%; }
.foot { margin-top: 8px; font-size: 9px; color: #8a8272; display: flex; justify-content: space-between; }
`;
const cast = ['yahooze', 'scamboo', 'sagi-sushi', 'officer-whang', 'confidence-man', 'perfect-lover-alex'].map(id => `<img src="${b64(SITE + '/assets/img/scammers/' + id + '.webp')}" alt="">`).join('');
const card = (id, cls) => `<img class="card ${cls || ''}" src="${b64(CARDS + id + '.png')}" alt="">`;
const L = {
 en: { lang: 'en', sub: 'Rules of Play · Print & Play edition', tag: 'Think like a scammer. Learn to defend.', meta: ['2–5 players', 'Ages 13+', 'First to 10 points wins'],
  intro: ['You’re a scammer. You know the secrets that make people trust a stranger, panic over an urgent deadline, or click a button before they think.', 'But so do your rivals: every scammer at the table targets the same victims, and only one comes out on top. Along the way, you might just learn to recognize the tricks being played on you.'],
  H: { overview: 'Overview', goal: 'Goal', comp: 'Components', setup: 'Set up', rules: 'Rules', turn: 'Your turn', scam: 'Attempt a scam', def: 'Defending a scam', ctr: 'Counter-defense', draw: 'Draw two, keep one', res: 'Scam results', faq: 'FAQ', ref: 'Scam tactics: quick reference' },
  overview: 'In Scamboo!, you collect scam tactics, target the victims most likely to fall for them, and pitch your scams out loud, all while blocking rivals before they cash in. On your turn you can <b>collect</b> chips, <b>collect + reserve</b> (take fewer chips, but reserve a victim only you can scam) or <b>attempt a scam</b>. When a rival attempts a scam, you can block them with a Defense Card by spending one chip. But watch out: they can overcome your defense if they’ve saved an extra matching chip.',
  goal: 'Be the first scammer to reach <b>10 points</b> by successfully scamming victims. Your collected chips are visible to everyone, but your Scammer Card and Defense Card stay hidden. Watch your rivals, anticipate their moves, and plan your next scam carefully!',
  comp: ['<b>Scammer Card</b> (1 per player): two reusable, permanent scam tactics. These are abilities, not chips, and are never spent.', '<b>Victim Cards:</b> five face up in the center. Each shows a trait, the tactics needed and how many (×2 means two of that tactic), and a point value.', '<b>Scam Tactic Chips:</b> ten types to collect and spend on scams, defenses and counter-defenses. Collected chips stay visible on player mats.', '<b>Defense Cards</b> (1 per player): keep hidden. Each counters one scam tactic.', '<b>Main Board + Player Mats:</b> hold the public victims, the decks, the chip supply and each player’s pieces.', '<b>Reservation pins:</b> mark reserved victims and track their remaining turns.'],
  setupLead: 'Place the main board in the center of the table (1, 2) and deal the starting cards (3).',
  setup: ['<b>Set up targets.</b> Place five Victim Cards face up in the center. Put the rest in a face-down pile.', '<b>Set up supplies.</b> Arrange the ten chip types in labeled piles. Shuffle the Defense Cards and place the deck face down, with space for a discard pile.', '<b>Deal cards.</b> Deal each player one Scammer Card, one Defense Card and one Player Mat. These cards stay hidden.', '<b>Start playing!</b> The player who most recently received a scam message goes first. Turns move clockwise.'],
  rules: [['Visible chips, hidden cards', 'Keep collected chips visible on your mat. Scammer and Defense Cards stay hidden unless revealed to verify an action.'], ['Chip limit: 10', 'Hold at most <b>10 collected chips</b> at the end of your turn. If you have more, return the extra chips of your choice to the supply. Scammer Card tactics don’t count and are never spent.']],
  pinH: '<span class="new">NEW RULE</span> Pin / reserve a victim', pinLead: 'Want a victim, but not ready to scam them yet? On a collect turn, take only 2 different chips instead of 3, then reserve one face-up victim:', pinSteps: ['Place the Victim Card beside your mat with a pin.', 'Draw a new Victim Card so five victims stay face up on the board.'],
  pinRules: ['Only you may attempt to scam your reserved victim.', 'You may reserve only one victim at a time.', 'The reservation lasts for your next 2 turns. If you haven’t scammed the victim by the end of your 2nd turn, return it to the bottom of the Victim pile.', 'Rivals can still defend against your reserved victim. If your scam is blocked, the victim goes to the bottom of the Victim pile.', 'You only take fewer chips on the turn you reserve. On later turns, collect as usual.'],
  turnLead: 'On your turn, choose ONE action:', turn: ['<b>Collect 3 different</b> Scam Tactic Chips.', '<b>Collect 2 matching</b> chips of the same tactic, if at least two are available.', '<b>Collect + reserve a victim</b> for your next 2 turns (see Pin / reserve). Collecting and reserving count as ONE action: you can’t attempt a scam on the turn you reserve.', '<b>Attempt a scam</b> on one of the five public victims or your own reserved victim.'],
  endLead: 'At the end of your turn:', end: ['Return all spent chips to the supply.', 'Refill the five face-up Victim Cards if needed.', 'Defenders discard used Defense Cards, draw two and keep one.', 'If you have a reserved victim, its countdown moves on, even if you only collected chips or scammed a different victim.'],
  steps: [['1 · Choose a victim', 'One of the five face-up Victim Cards, or your reserved one.'], ['2 · Match the tactics', 'You need every tactic the victim is vulnerable to. Combine collected chips and your Scammer Card tactics. ×2 or ×3 means you need that many. E.g. Rancid Raccoon needs one Secrecy and <b>two</b> Fear.'], ['3 · Pitch it out loud', 'Use the Say line on the Victim Card. Just naming the tactics isn’t enough. Sell it!'], ['4 · Face the defense', 'Rivals may try to block you, and you may pay to push through (see below).'], ['5 · Resolve', 'Collect points and refill the board (see Scam results). Then your turn ends.']],
  say: '“I’m going to scam [victim] using [tactics] because this victim [reason].”',
  defLead: 'After a scam is pitched, rivals may try to stop it with a Defense Card that counters one of the tactics used.', def: ['Starting with the player on the attacker’s left and going clockwise, each rival defends or passes.', 'To defend, play a Defense Card and pay 1 collected chip of the tactic it protects against to the supply (e.g. Verify Identity: pay 1 False Identity chip).', 'Say how your defense protects the victim: “I am going to Verify Identity to protect against False Identity.”'],
  defNotes: ['Only <b>one</b> player may play a Defense Card per scam.', 'If every rival passes, the scam succeeds.', 'No chip that matches your Defense Card? You can’t play it.'],
  ctrLead: 'The attacker may push through a defense by paying 1 extra collected chip of the tactic on the played Defense Card.', ctr: ['<b>Pay it → the scam succeeds.</b>', '<b>Can’t or won’t pay → the scam is blocked.</b>', 'The extra chip is on top of the chips already used in the scam.', 'Scammer Card tactics can’t pay this cost.'],
  draw: ['Discard the used Defense Card.', 'Draw <b>two</b> new Defense Cards.', 'Keep <b>one</b>; shuffle the other back into the Defense deck.', 'Keep your card hidden. You hold only one Defense Card at a time.'],
  resOk: ['<b>Scam succeeds:</b> take the Victim Card and score its points. Return all chips used, including any counter-defense chip, to the supply.'], resNo: ['<b>Scam blocked:</b> no points. Put the Victim Card at the bottom of the Victim pile and return all chips used to the supply.'], resBoth: ['<b>Either way:</b> your Scammer Card tactics stay. If the victim came from the board, draw a new one so five stay face up.'],
  faq: [['Does pinning cost a chip?', 'Not directly. You take fewer chips that turn: two different chips instead of three.'], ['Does pinning take an extra action?', 'No. Collect + Reserve is one action; you can’t attempt a scam on that turn.'], ['What does “two turns” mean?', 'Your next two personal turns after the reservation turn. It expires at the end of the second unless already resolved.'], ['Can I reserve two victims, or take someone else’s?', 'No. One reservation per player; no one else may scam a reserved victim.'], ['Can I keep collecting instead?', 'Yes, but the countdown continues.'], ['Do I refill the row when a reservation ends?', 'No. You refilled it when you reserved. Refill only when a victim leaves the public row.'], ['Can I use a Scammer Card tactic to pay a cost?', 'No. Permanent tactics meet victim requirements but can’t pay defense or counter-defense costs.'], ['Can several players defend the same scam?', 'No. Once one player plays a Defense Card, no one else may defend that scam.'], ['What happens after I play a Defense Card?', 'Discard it, draw two, keep one. This happens whether your defense succeeds or fails.'], ['Someone reaches 10 while I hold a reservation?', 'The game ends immediately. Reservations don’t postpone victory.']],
  ref: [['Urgency', 'Pressure to act immediately'], ['Authority', 'Claimed expertise or official power'], ['Scarcity', 'Claim that something will run out'], ['Reciprocity', 'Pressure to return a favor'], ['Fear', 'Threat of a bad outcome'], ['False Identity', 'Pretending to be someone else'], ['Money Reward', 'Promise of money or a prize'], ['Flattery', 'Excess praise to gain trust'], ['Social Proof', 'Claim that others are doing it'], ['Secrecy', 'Insistence on keeping something hidden']],
  foot: ['SCAMBOO! · Rules of Play · print at 100%', 'Watch how to play: scamboo.rachelzhao.com'] },
 zh: { lang: 'zh', sub: '游戏规则 · 打印版', tag: '像骗子一样思考，学会保护自己。', meta: ['2–5 人', '13 岁以上', '先到 10 分获胜'],
  intro: ['你是一名骗子。你知道怎样让人轻信陌生人、在紧急的“最后期限”前慌了神，或者想都没想就点了按钮。', '但你的对手也知道：桌上每个骗子都在盯着同一批受害者，最后只有一个人能赢。在这个过程中，你也许就学会了识别别人对你用的那些骗术。'],
  H: { overview: '概览', goal: '目标', comp: '配件', setup: '准备', rules: '规则', turn: '你的回合', scam: '行骗', def: '防御', ctr: '反制', draw: '抽两张，留一张', res: '结算', faq: '常见问题', ref: '骗术速查' },
  overview: '在 Scamboo! 里，你要收集骗术，找最容易上当的受害者，大声说出你的骗局，同时在对手得手前挡住他们。轮到你时，你可以<b>收集</b>筹码、<b>收集 + 预约</b>（少拿筹码，但预约一位只有你能骗的受害者），或<b>尝试行骗</b>。对手行骗时，你可以花一枚筹码，用防御牌挡住他；但要小心：如果他留着一枚同种筹码，就能压过你的防御。',
  goal: '最先通过行骗拿到 <b>10 分</b>的骗子获胜。你收集的筹码大家都看得见，但骗子牌和防御牌不给别人看。观察对手，预判他们的动作，仔细计划你的下一次行骗！',
  comp: ['<b>骗子牌</b>（每人 1 张）：两种可重复使用的永久骗术。它们是能力，不是筹码，永远不会用掉。', '<b>受害者卡：</b>中间翻开五张。每张写着特点、需要哪些骗术和数量（×2 表示需要两枚），以及分值。', '<b>骗术筹码：</b>十种，收集后用来行骗、防御和反制。收集的筹码放在玩家垫上，大家都看得见。', '<b>防御牌</b>（每人 1 张）：不给别人看。每张能对付一种骗术。', '<b>主游戏板 + 玩家垫：</b>放翻开的受害者、牌堆、筹码供应区和每位玩家的东西。', '<b>预约图钉：</b>标记预约的受害者，并记录还剩几个回合。'],
  setupLead: '把主游戏板放在桌子中间（1、2），再发好开局的牌（3）。',
  setup: ['<b>摆好目标。</b>在中间翻开五张受害者卡，其余的背面朝上放成一堆。', '<b>摆好供应。</b>十种筹码按名字分堆。防御牌洗混后背面朝上放好，旁边留出弃牌的位置。', '<b>发牌。</b>每位玩家拿一张骗子牌、一张防御牌和一张玩家垫。这些牌不给别人看。', '<b>开始！</b>最近一次收到诈骗信息的玩家先开始，按顺时针轮流。'],
  rules: [['筹码公开，卡牌保密', '收集的筹码放在玩家垫上，大家都看得见。骗子牌和防御牌不给别人看，除非需要出示来核实。'], ['筹码上限：10', '回合结束时最多持有 <b>10 枚收集的筹码</b>。多出来的，自选退回供应区。骗子牌上的骗术不算在内，也永远不会用掉。']],
  pinH: '<span class="new">新规则</span> 图钉预约受害者', pinLead: '想要某位受害者，但还没准备好行骗？在收集的回合，只拿 2 枚不同的筹码（不是 3 枚），再预约一位翻开的受害者：', pinSteps: ['把这张受害者卡放到你的玩家垫旁边，插上图钉。', '补一张新的受害者卡，让游戏板上一直有五位翻开的受害者。'],
  pinRules: ['只有你能对你预约的受害者行骗。', '一次只能预约一位受害者。', '预约保留到你的下两个回合。到你的第 2 个回合结束还没骗到，就把它放回受害者牌堆底部。', '对手照样可以防御你对预约受害者的行骗。行骗被挡住，受害者放回受害者牌堆底部。', '只有预约的那个回合少拿筹码；之后的回合照常收集。'],
  turnLead: '轮到你时，四个动作选一个：', turn: ['<b>拿 3 枚不同的</b>骗术筹码。', '<b>拿 2 枚相同的</b>骗术筹码（这种至少还剩两枚时）。', '<b>收集 + 预约</b>一位受害者，保留到你的下两个回合（见“图钉预约”）。收集和预约算作一个动作：预约的那个回合不能行骗。', '<b>尝试行骗：</b>对五位翻开的受害者之一，或你自己预约的受害者。'],
  endLead: '回合结束时：', end: ['把用掉的筹码放回供应区。', '需要时补满五位翻开的受害者。', '防御者弃掉用过的防御牌，抽两张，留一张。', '如果你有预约的受害者，它的倒计时往前走，即使你只是收集了筹码或骗了别的受害者。'],
  steps: [['1 · 选受害者', '五位翻开的受害者之一，或你预约的那位。'], ['2 · 凑齐骗术', '受害者容易被骗的每一种骗术都要有。可以把收集的筹码和骗子牌上的骗术合在一起用。×2 或 ×3 表示需要那么多枚。例如莽撞浣熊需要一枚要求保密和<b>两枚</b>恐吓威胁。'], ['3 · 大声说出来', '用受害者卡上的“说”那句话。光念出骗术名字可不够，要把它卖出去！'], ['4 · 面对防御', '对手可能会挡你，你也可以付筹码压过去（见下文）。'], ['5 · 结算', '得分并补满游戏板（见“结算”），然后你的回合结束。']],
  say: '“我要用 [骗术] 骗 [受害者]，因为这位受害者 [原因]。”',
  defLead: '骗局说出来之后，对手可以用一张能对付其中一种骗术的防御牌来阻止。', def: ['从攻击方左边的玩家开始，按顺时针，每位对手选择防御或放过。', '防御时打出防御牌，并把 1 枚它所防住的那种骗术的收集筹码付到供应区（例如“核实身份”：付 1 枚冒充身份筹码）。', '说出你的防御怎样保护受害者：“我要核实身份，来防住冒充身份。”'],
  defNotes: ['每次行骗只能有<b>一位</b>玩家打出防御牌。', '所有对手都放过，骗局就成功。', '手里没有和防御牌对应的筹码？那就不能打出这张牌。'],
  ctrLead: '攻击方可以再付 1 枚防御牌上那种骗术的收集筹码，压过防御。', ctr: ['<b>付了 → 骗局成功。</b>', '<b>付不起或不想付 → 骗局被挡住。</b>', '这枚额外的筹码要在行骗已用的筹码之外。', '骗子牌上的骗术不能用来支付。'],
  draw: ['弃掉用过的防御牌。', '抽<b>两张</b>新的防御牌。', '留下<b>一张</b>，另一张洗回防御牌堆。', '留下的牌不给别人看。手里一次只有一张防御牌。'],
  resOk: ['<b>骗局成功：</b>拿走受害者卡并得分。用掉的所有筹码（包括反制的那枚）放回供应区。'], resNo: ['<b>骗局被挡住：</b>不得分。把受害者卡放到受害者牌堆底部，用掉的筹码放回供应区。'], resBoth: ['<b>无论哪种：</b>骗子牌上的骗术一直保留。受害者来自游戏板时，补一张新的，让五位一直翻开。'],
  faq: [['预约要花筹码吗？', '不直接花。那个回合少拿筹码：拿 2 枚不同的，而不是 3 枚。'], ['预约要多花一个动作吗？', '不用。收集 + 预约是一个动作；那个回合不能行骗。'], ['“两个回合”是什么意思？', '预约回合之后你自己的下两个回合。第二个回合结束时失效，除非已经结算。'], ['能预约两位，或抢别人预约的吗？', '不能。每人只能有一个预约；其他人不能骗已被预约的受害者。'], ['可以一直收集，先不去骗吗？', '可以，但倒计时照样往前走。'], ['预约结束时要补满中间一排吗？', '不用。预约时已经补过了。只有受害者离开中间一排时才补。'], ['骗子牌上的骗术能用来付费吗？', '不能。永久骗术可以满足受害者的要求，但不能支付防御或反制。'], ['几个人能同时防御同一次行骗吗？', '不能。一旦有人打出防御牌，其他人就不能再防这次行骗。'], ['打出防御牌之后呢？', '弃掉它，抽两张，留一张。不管防御成功还是失败都这样做。'], ['我有预约时别人到了 10 分？', '游戏立刻结束。预约不会推迟胜利。']],
  ref: [['制造紧迫', '逼你马上行动'], ['冒充权威', '自称专家或官方'], ['限量诱惑', '说东西快没了'], ['小恩小惠', '让你觉得要还人情'], ['恐吓威胁', '用坏结果吓唬你'], ['冒充身份', '假装成别人'], ['金钱利诱', '承诺奖金或奖品'], ['甜言蜜语', '用过度夸奖骗取信任'], ['从众心理', '说别人都在做'], ['要求保密', '坚持让你保密']],
  foot: ['SCAMBOO! · 游戏规则 · 按 100% 打印', '看看怎么玩：scamboo.rachelzhao.com'] }
};
function doc(t) {
  const li = a => a.map(x => `<li>${x}</li>`).join('');
  return `<section class="lang" lang="${t.lang}">
  <div class="head"><div><h1>Scamboo!</h1><p>${t.sub} · ${t.tag}</p></div><div class="cast">${cast}</div></div>
  <div class="meta">${t.meta.map(m => `<span>${m}</span>`).join('')}</div>
  <div class="cols">
    ${t.intro.map(p => `<p>${p}</p>`).join('')}
    <h2>${t.H.overview}</h2><p>${t.overview}</p>
    <h2>${t.H.goal}</h2><p>${t.goal}</p>
    <h2>${t.H.comp}</h2><ul>${li(t.comp)}</ul>
    <h2>${t.H.setup}</h2><p>${t.setupLead}</p><ol>${li(t.setup)}</ol>
    <h2>${t.H.rules}</h2>${t.rules.map(r => `<h3>${r[0]}</h3><p>${r[1]}</p>`).join('')}
    <div class="box"><h3>${t.pinH}</h3><p>${t.pinLead}</p><ol>${li(t.pinSteps)}</ol><ul>${li(t.pinRules)}</ul></div>
    <h2>${t.H.turn}</h2><div class="dark"><p><b>${t.turnLead}</b></p><ul>${li(t.turn)}</ul></div><p><b>${t.endLead}</b></p><ul>${li(t.end)}</ul>
    <h2>${t.H.scam}</h2>${t.steps.map((s, i) => `<h3>${s[0]}</h3><p>${s[1]}</p>${i === 1 ? card('rancid-raccoon') : ''}${i === 2 ? `<div class="say">${t.say}</div>` : ''}`).join('')}
    <h2>${t.H.def}</h2><p>${t.defLead}</p><ol>${li(t.def)}</ol>${card('verify-identity', 'small')}<ul>${li(t.defNotes)}</ul>
    <h2>${t.H.ctr}</h2><p>${t.ctrLead}</p><ul>${li(t.ctr)}</ul>
    <h2>${t.H.draw}</h2><ol>${li(t.draw)}</ol>
    <h2>${t.H.res}</h2><p>${t.resOk}</p><p>${t.resNo}</p><p>${t.resBoth}</p>
    <h2>${t.H.faq}</h2><dl class="faq">${t.faq.map(q => `<dt>${q[0]}</dt><dd>${q[1]}</dd>`).join('')}</dl>
    <h2>${t.H.ref}</h2><table>${t.ref.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>
    <div class="foot"><span>${t.foot[0]}</span><span>${t.foot[1]}</span></div>
  </div></section>`;
}
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${doc(L.en)}${doc(L.zh)}</body></html>`, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: path.join(process.env.OUT || '.', 'Scamboo_Print_Rules.pdf'), format: 'Letter', printBackground: true, preferCSSPageSize: true });
  await b.close(); console.log('ok');
})();
