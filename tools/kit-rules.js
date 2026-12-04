// The Rules of Play for the Print & Play kit, following the latest working document (P4, 4 December), in English and Chinese.
// The pictures from that document (the Player Mat, the point tracker, Sweet Seal, Yahooze! and Eager Elephant) are in tools/rules-art.
// Usage: node tools/kit-rules.js  → Scamboo_Print_Rules.pdf (both languages, each starting on a new page).
// Needs FONTSRC (the @fontsource/inter package, unpacked) and CARDS (cropped card PNGs); SITE defaults to the repo.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const SITE = process.env.SITE || path.join(__dirname, '..');
const FONT = process.env.FONTSRC;   // a folder holding the @fontsource/inter package (inter/package/files/…)
const CARDS = process.env.CARDS;    // the card faces in the new layout, with the 3D-printed chips (see tools/video/README.md)
if (!FONT || !CARDS) { console.error('Set FONTSRC and CARDS (see the comment at the top).'); process.exit(1); }
const ART = path.join(__dirname, 'rules-art') + '/';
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
.fig { background: #f7f7f7; border-radius: 9px; padding: 6px 8px; margin: 4px 0 6px; break-inside: avoid; display: flex; gap: 10px; align-items: flex-end; justify-content: center; }
.fig figure { text-align: center; font-size: 9px; font-weight: 700; } .fig figure img { display: block; margin: 0 auto 2px; }
.fig.col { flex-direction: column; align-items: center; gap: 4px; } .fig.col p { align-self: stretch; margin: 0; }
.pair { display: flex; gap: 8px; justify-content: center; align-items: center; margin: 4px 0 6px; break-inside: avoid; } .pair img, .pair .card { height: 128px; width: auto; margin: 0; border-radius: 7px; }
.story { margin: 3px 0 5px; break-inside: avoid; }
.bubble { position: relative; background: #f5efe6; border-radius: 12px; padding: 7px 10px; box-shadow: 0 1px 4px rgba(29,34,48,.18); font-size: 9.6px; line-height: 1.6; font-weight: 700; color: #1e2a33; margin: 3px 0 9px; }
.bubble:after { content: ''; position: absolute; left: 34px; bottom: -8px; border: 8px solid transparent; border-bottom: 0; border-top-color: #f5efe6; }
.hl { border-radius: 3px 3px 0 0; padding: 0 2px; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.hl.money-reward { background: #f3eac4; border-bottom: 2px solid #e9d83a; } .hl.social-proof { background: #d4e2e5; border-bottom: 2px solid #56b4e8; } .hl.urgency { background: #f2dfb8; border-bottom: 2px solid #e9b745; }
.ic { height: 1.45em; vertical-align: -.4em; margin-left: 2px; }
.who { display: flex; align-items: flex-end; justify-content: space-between; } .who > img { height: 62px; }
.used { display: flex; gap: 10px; align-items: flex-end; } .used figure { text-align: center; font-size: 8.6px; font-weight: 700; line-height: 1.2; } .used figure img { display: block; height: 28px; margin: 0 auto 2px; }
.faq dt { font-weight: 700; margin-top: 4px; break-after: avoid; } .faq dd { margin: 0 0 2px; }
table { width: 100%; border-collapse: collapse; break-inside: avoid; } td { padding: 2px 4px; border-bottom: 1px solid #e5dccb; } td:first-child { font-weight: 700; width: 38%; }
.foot { margin-top: 8px; font-size: 9px; color: #8a8272; display: flex; justify-content: space-between; }
`;
const cast = ['yahooze', 'scamboo', 'sagi-sushi', 'officer-whang', 'confidence-man', 'perfect-lover-alex'].map(id => `<img src="${b64(SITE + '/assets/img/scammers/' + id + '.webp')}" alt="">`).join('');
const chipImg = (id, cls) => `<img class="${cls || 'ic'}" src="${b64(SITE + '/assets/img/chips/' + id + '.svg')}" alt="">`;
const art = (f, st) => `<img src="${b64(ART + f)}" style="${st || ''}" alt="">`;
const card = (id, cls) => `<img class="card ${cls || ''}" src="${b64(CARDS + id + '.png')}" alt="">`;
const L = {
 en: { lang: 'en', sub: 'Rules of Play · Print & Play edition', tag: 'Think like a scammer. Learn to defend.', meta: ['3–4 players', 'Ages 13+', 'First to 10 points wins'],
  intro: ['You’re a scammer. You know the secrets that make people trust a stranger, panic over an urgent deadline, or click a button before they think.', 'But so do your rivals: every scammer at the table targets the same victims, and only one comes out on top. Along the way, you might just learn to recognize the tricks being played on you.'],
  H: { overview: 'Overview', goal: 'Goal', comp: 'Components', setup: 'Set up', turn: 'Your turn', chips: 'Chips and cards', reserve: 'Reserving a victim', scam: 'Attempt a scam', def: 'Defending a scam', ctr: 'Counter-defense', draw: 'Playing a Defense Card', res: 'Scam results', ok: 'Scam succeeds', no: 'Scam blocked', both: 'Either way', faq: 'FAQ', ref: 'Scam tactics: quick reference' },
  overview: 'In Scamboo!, you’ll collect scam tactics, target the victims most likely to fall for them, and pitch your scams out loud, all while blocking rivals before they cash in.', overviewLead: 'On your turn, choose one:',
  overviewList: ['<b>Collect:</b> take Scam Tactic Chips from the supply.', '<b>Collect + Reserve:</b> take fewer chips, but reserve a victim so no one else can scam them but you.', '<b>Swap Defense:</b> trade in a Defense Card for a newer one.', '<b>Attempt a Scam:</b> tell the story of your scam, using every tactic your victim is vulnerable to.'],
  overviewEnd: 'When a rival attempts a scam, you can block them with a Defense Card by paying a chip of the tactic you block. But watch out! They can overcome your defense if they’ve saved one more chip of that tactic.',
  goal: 'Be the first scammer to reach <b>10 points</b> by successfully scamming victims. The game ends the moment someone reaches 10 points. Your collected chips are visible to everyone, but your Defense Cards stay hidden. Watch your rivals, anticipate their moves, and plan your next scam carefully!',
  comp: ['<b>Main Board:</b> holds the face-up Victim Cards, the Victim pile, the decks, the shared chip supply and player resources.', '<b>Player Mats</b> (1 per player): hold your Scammer Card, reserved Victim Card, scammed Victim Cards, Scam Tactic Chips, Defense Cards (face down) and a point tracker.', '<b>Scammer Cards (6):</b> your scammer profile. Its Scam Tactics are permanent: use them in every scam. They are never spent.', '<b>Victim Cards (27):</b> each shows the victim’s trait, their points and the Scam Tactic Chips needed to scam them. Each chip icon is one chip: two Fear icons means you need 2 Fear chips.', '<b>Scam Tactic Chips (50: 5 of each of the 10 tactics):</b> collect them and spend them on scams, defenses and counter-defenses.', '<b>Defense Cards (15):</b> each lists 3 Scam Tactics it can block. Keep yours hidden.'],
  setup: ['Place the main board in the center of the table.', '<b>Set up supplies.</b> Shuffle the Victim Cards. Place 5 face up on the board and the rest face down as the Victim pile.', 'Sort the Scam Tactic Chips into their 10 piles on the board.', 'Shuffle the Defense Cards and place the deck face down on the board.', 'Give each player a Player Mat and 1 Scammer Card, placed face up on their mat. Return any unused Scammer Cards to the box.', 'Deal each player <b>2 Defense Cards</b>. Keep them hidden.', '<b>Start playing!</b> The player who most recently received a scam message goes first. Play goes clockwise.'],
  turnLead: 'On your turn, choose ONE action:',
  turn: ['<b>Collect 3 different chips:</b> take 3 different Scam Tactic Chips from the supply.', '<b>Collect 2 matching chips:</b> take 2 chips of the same tactic. You can only do this if at least 2 of that chip are in the supply.', '<b>Collect + reserve a victim:</b> take 2 chips of any kind and reserve 1 face-up victim (see Reserving a victim).', '<b>Swap defense:</b> swap out one of your Defense Cards. Draw 2, keep 1 and put the other back at the bottom of the Defense Card pile.', '<b>Scam a victim:</b> scam one of the 5 face-up victims or your reserved victim (see Attempt a scam).'],
  chips: [['Visible chips, hidden defense', 'Keep your chips where everyone can see them. Your Defense Cards stay hidden until you play them.'], ['Chip limit is 10', 'At the end of your turn, you may hold no more than 10 chips. If you have more, return the extras of your choice to the supply. Your Scammer Card tactics don’t count toward this limit.'], ['Empty supply', 'You can’t take a chip if its pile on the main board is empty.']],
  resLead: 'Want a victim, but not ready to scam them yet? Reserve them so no one else can take them. As your action:', resSteps: ['Take 2 Scam Tactic Chips of any kind.', 'Place one face-up Victim Card next to your Player Mat.', 'Draw a new Victim Card so 5 victims stay face up on the board.'],
  resRulesLead: 'Reservation rules:', resRules: ['Only you may attempt to scam your reserved victim.', 'You can’t scam on the same turn you reserve.', 'Your reservation lasts until you attempt to scam that victim, or change the reserved victim for another one.', 'You may have only one reserved victim at a time. If you reserve a new one, put your old one at the bottom of the Victim pile.', 'Rivals can still defend when you scam your reserved victim. If your scam is blocked, the victim goes to the bottom of the Victim pile.'],
  steps: [['Step 1 · Choose a victim', 'Choose one of the 5 face-up Victim Cards, or your reserved Victim Card.'], ['Step 2 · Match the tactics', 'You need every tactic shown on the Victim Card. Each chip icon is one chip. Combine your collected chips and your Scammer Card tactics. Collected chips are spent; Scammer Card tactics are never spent. E.g. Rancid Raccoon shows 1 Secrecy and 2 Fear icons, so you need 1 Secrecy chip and 2 Fear chips.'], ['Step 3 · Tell your scam', 'Tell the table a short story of your scam: who you pretend to be, what you say, and why this victim falls for it. Use every tactic you’re spending.'], ['Step 4 · Face the defense', 'Rivals may block you, and you may push through (see Defending a scam).'], ['Step 5 · Resolve', 'Depending on whether you succeed or fail, collect points and replenish the main board (see Scam results). Then your turn ends.']],
  storyLead: 'E.g. Yahooze! scamming Eager Elephant, using:', used: 'Tactics used', story: '“I text Eager Elephant about an investment where [money-reward|$100 turns into $5,000 in one week]. I send screenshots showing [social-proof|2,000 people in their city already joined], and I say [urgency|the offer closes in 10 minutes]. Elephant dreams big, so they’ll send the money before checking if it’s real!”', sell: 'Just naming the tactics isn’t enough. Sell it!',
  defLead: 'After a scam is pitched, rivals may try to stop it with a Defense Card that counters one of the Scam Tactics used in the scam (shown on the Victim Card). A Defense Card doesn’t automatically cancel a scam: it raises the price.',
  def: ['Each rival either defends or passes, starting with the player on the attacker’s left and going clockwise.', 'To defend, play 1 Defense Card and name one tactic that appears on both your Defense Card and the Victim Card.', 'Pay 1 chip of that tactic to the supply.', 'Tell the table in one sentence how you protect the victim.'],
  defEg: 'E.g. You play Verify Identity, which blocks False Identity, Authority or Flattery. The victim needs False Identity, so you name False Identity and pay 1 False Identity chip: “Lizard video-calls the new ‘friend’ and sees he isn’t who he says he is.”',
  ctrLead: 'The attacker may push through by paying 1 more chip of the tactic that was blocked.', ctr: ['<b>Pay it → scam succeeds!</b>', '<b>Can’t or won’t pay → scam blocked!</b>', 'This must be a collected chip, on top of the chips already used in the scam. Scammer Card tactics can’t pay for it.'],
  drawLead: 'After playing a Defense Card:', draw: ['Discard the used Defense Card.', 'Draw <b>two</b> new Defense Cards.', 'Choose <b>one</b> to keep; shuffle the other back into the Defense deck.', 'Keep the selected card hidden. You are back to 2 Defense Cards.'],
  resOk: ['Place the Victim Card in the scammed-victims spot on your Player Mat.', 'Move your point tracker up by the victim’s points.', 'Return all chips used in the scam, including any counter-defense chip, to the supply.', 'Reached 10 points? You win immediately!'],
  trackEg: 'E.g. You are at 0 points, and just successfully scammed Sweet Seal (3 points). Move your point tracker from 0 to 3.', mat: ['Player Mat', 'Point Tracker'],
  resNo: ['No points.', 'Put the Victim Card at the bottom of the Victim pile.', 'Return all chips used in the scam to the supply.'], resBoth: ['Your Scammer Card tactics stay available for future turns.', 'If the victim came from the board, draw a new one so 5 stay face up.'],
  faq: [['Does reserving cost anything?', 'Yes. On the turn you reserve, you take only 2 chips (of any kind) instead of 3.'], ['Is reserving an extra action?', 'No. Collect + Reserve is one action. You can’t attempt a scam on the same turn you reserve.'], ['How long does a reservation last?', 'Until you attempt to scam that victim (win or lose, it then ends), or until you reserve a different one instead.'], ['Can I keep collecting instead of scamming my reserved victim?', 'Yes. Your reservation stays until you scam that victim or reserve a different one.'], ['Can I reserve two victims?', 'No. You may have only one reserved victim. If you reserve a new one, put your old one at the bottom of the Victim pile.'], ['Can someone else scam my reserved victim?', 'No. Only you may attempt to scam it.'], ['Can opponents defend against my reserved victim?', 'Yes. Reserving stops others from taking that victim, but not from defending it.'], ['What if my scam on a reserved victim is blocked?', 'The victim goes to the bottom of the Victim pile, your chips are spent, and your reservation ends.'], ['Do I refill the board when my reservation ends?', 'No. You already refilled it when you reserved it. Only refill when a victim is taken from the board.'], ['My Defense Card lists 3 tactics. Can I block more than one?', 'No. Name one tactic that appears on both your Defense Card and the Victim Card. That’s the tactic you block.'], ['Can I play both of my Defense Cards on the same scam?', 'No. Only 1 Defense Card can be played per scam.'], ['Can I defend without the matching chip?', 'No. To block a tactic, you must pay 1 chip of that tactic.'], ['Can more than one player defend the same scam?', 'No. Players get the chance clockwise from the attacker. Once one player defends, no one else may.'], ['What happens if nobody defends?', 'The scam succeeds. The attacker takes the victim, scores its points, and returns the chips used to the supply.'], ['Can the attacker push through a defense?', 'Yes! The attacker may pay 1 more chip of the blocked tactic. If they pay, the scam succeeds. The defender still loses their Defense Card and chip.'], ['The blocked tactic came from my Scammer Card. Can I still push through?', 'Yes, but you must pay a collected chip of that tactic. Scammer Card tactics can’t pay defense or counter-defense costs.'], ['What happens after I play a Defense Card?', 'Discard it, draw 2 Defense Cards, keep 1 and shuffle the other back into the Defense deck, so you’re back to 2. This happens whether your defense worked or not.'], ['What if I don’t like my Defense Cards?', 'Use your turn to Swap Defense: swap out 1, draw 2, keep 1 and put the other at the bottom of the Defense Card pile.'], ['What if a chip’s pile is empty?', 'You can’t take that chip until some are returned to the supply.'], ['Someone reaches 10 points while I have a reserved victim?', 'The game ends immediately. Reservations don’t delay a win.']],
  ref: [['Urgency', 'Pressure to act immediately'], ['Authority', 'Claimed expertise or official power'], ['Scarcity', 'Claim that something will run out'], ['Reciprocity', 'Pressure to return a favor'], ['Fear', 'Threat of a bad outcome'], ['False Identity', 'Pretending to be someone else'], ['Money Reward', 'Promise of money or a prize'], ['Flattery', 'Excess praise to gain trust'], ['Social Proof', 'Claim that others are doing it'], ['Secrecy', 'Insistence on keeping something hidden']],
  foot: ['SCAMBOO! · Rules of Play · print at 100%', 'Watch how to play: scamboo.rachelzhao.com'] },
 zh: { lang: 'zh', sub: '游戏规则 · 打印版', tag: '像骗子一样思考，学会保护自己。', meta: ['3–4 人', '13 岁以上', '先到 10 分获胜'],
  intro: ['你是一名骗子。你知道怎样让人轻信陌生人、在紧急的“最后期限”前慌了神，或者想都没想就点了按钮。', '但你的对手也知道：桌上每个骗子都在盯着同一批受害者，最后只有一个人能赢。在这个过程中，你也许就学会了识别别人对你用的那些骗术。'],
  H: { overview: '概览', goal: '目标', comp: '配件', setup: '准备', turn: '你的回合', chips: '筹码和卡牌', reserve: '预约受害者', scam: '行骗', def: '防御', ctr: '反制', draw: '打出防御牌之后', res: '结算', ok: '骗局成功', no: '骗局被挡住', both: '无论哪种', faq: '常见问题', ref: '骗术速查' },
  overview: '在 Scamboo! 里，你要收集骗术，找最容易上当的受害者，大声说出你的骗局，同时在对手得手前挡住他们。', overviewLead: '轮到你时，选一个：',
  overviewList: ['<b>收集：</b>从供应区拿骗术筹码。', '<b>收集 + 预约：</b>少拿一些筹码，但预约一位受害者，除了你谁也不能骗。', '<b>换防御牌：</b>用一张防御牌换一张新的。', '<b>尝试行骗：</b>讲出你的骗局故事，用上受害者容易上当的每一种骗术。'],
  overviewEnd: '对手行骗时，你可以用防御牌挡住他，代价是付一枚你要挡的那种骗术的筹码。但要小心！如果他多留了一枚这种骗术的筹码，就能压过你的防御。',
  goal: '最先通过行骗拿到 <b>10 分</b>的骗子获胜；有人一到 10 分，游戏立刻结束。你收集的筹码大家都看得见，但防御牌不给别人看。观察对手，预判他们的动作，仔细计划你的下一次行骗！',
  comp: ['<b>主游戏板：</b>放翻开的受害者卡、受害者牌堆、牌堆、公共筹码供应区和玩家的东西。', '<b>玩家垫</b>（每人 1 张）：放你的骗子牌、预约的受害者卡、已骗到的受害者卡、骗术筹码、防御牌（背面朝上）和计分标记。', '<b>骗子牌（6 张）：</b>你的骗子身份。牌上的骗术是永久的，每次行骗都能用，永远不会用掉。', '<b>受害者卡（27 张）：</b>每张写着受害者的特点、分值和骗到他需要的骗术筹码。一个筹码图标就是一枚筹码：两个恐吓威胁图标表示需要 2 枚恐吓威胁筹码。', '<b>骗术筹码（50 枚：十种骗术每种 5 枚）：</b>收集起来，用来行骗、防御和反制。', '<b>防御牌（15 张）：</b>每张列出它能挡住的 3 种骗术。不给别人看。'],
  setup: ['把主游戏板放在桌子中间。', '<b>摆好供应。</b>洗混受害者卡，翻开 5 张放在板上，其余背面朝上作为受害者牌堆。', '把骗术筹码按十种分好，放进板上的十个格子。', '洗混防御牌，背面朝上放在板上。', '每位玩家拿一张玩家垫和 1 张骗子牌，骗子牌正面朝上放在垫上。没用到的骗子牌放回盒子。', '给每位玩家发 <b>2 张防御牌</b>，不给别人看。', '<b>开始！</b>最近一次收到诈骗信息的玩家先开始，按顺时针轮流。'],
  turnLead: '轮到你时，五个动作选一个：',
  turn: ['<b>拿 3 枚不同的筹码：</b>从供应区拿 3 枚不同的骗术筹码。', '<b>拿 2 枚相同的筹码：</b>拿 2 枚同一种骗术的筹码。供应区里这种至少还有 2 枚时才可以。', '<b>收集 + 预约受害者：</b>任拿 2 枚筹码（种类不限），并预约 1 位翻开的受害者（见“预约受害者”）。', '<b>换防御牌：</b>换掉 1 张你的防御牌：抽 2 张，留 1 张，另一张放回防御牌堆底部。', '<b>骗一位受害者：</b>对 5 位翻开的受害者之一或你预约的受害者行骗（见“行骗”）。'],
  chips: [['筹码公开，防御牌保密', '筹码放在大家都看得见的地方。防御牌在打出之前不给别人看。'], ['筹码上限：10', '回合结束时最多持有 10 枚筹码。多出来的，自选退回供应区。骗子牌上的骗术不算在内。'], ['供应区空了', '主游戏板上某种筹码拿光了，就不能拿这种。']],
  resLead: '想要某位受害者，但还没准备好行骗？预约下来，别人就拿不走了。作为你这回合的动作：', resSteps: ['任拿 2 枚骗术筹码，种类不限。', '把一张翻开的受害者卡放在你的玩家垫旁边。', '补一张新的受害者卡，让板上一直有 5 位翻开的受害者。'],
  resRulesLead: '预约规则：', resRules: ['只有你能对你预约的受害者行骗。', '预约的那个回合不能行骗。', '预约一直有效，直到你对这位受害者行骗，或把预约换成另一位受害者。', '同一时间只能预约一位受害者。预约新的一位时，把原来那位放到受害者牌堆底部。', '你对预约的受害者行骗时，对手照样可以防御。行骗被挡住，受害者放到受害者牌堆底部。'],
  steps: [['第 1 步 · 选受害者', '5 张翻开的受害者卡之一，或你预约的那张。'], ['第 2 步 · 凑齐骗术', '受害者卡上的每种骗术都要有，一个筹码图标一枚筹码。可以把收集的筹码和骗子牌上的骗术合起来用。收集的筹码会用掉，骗子牌上的骗术永远不会。例如莽撞浣熊卡上有 1 个要求保密和 2 个恐吓威胁图标，所以需要 1 枚要求保密筹码和 2 枚恐吓威胁筹码。'], ['第 3 步 · 讲出你的骗局', '给大家讲一个小故事：你假装成谁、说了什么、这位受害者为什么会上当。你花的每种骗术都要用上。'], ['第 4 步 · 面对防御', '对手可能会挡你，你也可以压过去（见“防御”）。'], ['第 5 步 · 结算', '根据成败得分并补满主游戏板（见“结算”），然后你的回合结束。']],
  storyLead: '例如：哟嚯！骗心急大象，用到的骗术：', used: '用到的骗术', story: '“我给心急大象发消息，说有个投资项目，[money-reward|100 美元一周就能变成 5,000 美元]。我发去截图，显示[social-proof|他所在的城市已经有 2,000 人加入]，还说[urgency|这个机会 10 分钟后就截止]。大象做着发财梦，没核实真假就会把钱转过来！”', sell: '光念出骗术名字可不够，要把它卖出去！',
  defLead: '骗局讲出来之后，对手可以用一张防御牌来阻止，只要这张牌能挡住这次行骗用到的某一种骗术（受害者卡上的骗术）。防御牌不会自动取消骗局，它只是让行骗的代价变高。',
  def: ['从攻击方左边的玩家开始按顺时针，每位对手选择防御或放过。', '防御时，打出 1 张防御牌，说出一种在你的防御牌和受害者卡上都有的骗术。', '付 1 枚这种骗术的筹码到供应区。', '用一句话告诉大家你怎样保护这位受害者。'],
  defEg: '例如：你打出“核实身份”，它能挡住冒充身份、冒充权威或甜言蜜语。受害者需要冒充身份，所以你说出冒充身份，并付 1 枚冒充身份筹码：“蜥蜴和这位新‘朋友’视频通话，发现他根本不是他自称的那个人。”',
  ctrLead: '攻击方可以再付 1 枚被挡住的那种骗术的筹码，压过防御。', ctr: ['<b>付了 → 骗局成功！</b>', '<b>付不起或不想付 → 骗局被挡住！</b>', '这必须是收集的筹码，在行骗已用的筹码之外。骗子牌上的骗术不能用来支付。'],
  drawLead: '打出防御牌之后：', draw: ['弃掉用过的防御牌。', '抽<b>两张</b>新的防御牌。', '选<b>一张</b>留下，另一张洗回防御牌堆。', '留下的牌不给别人看。这样你手里又是 2 张防御牌。'],
  resOk: ['把受害者卡放到你玩家垫上“已骗到”的位置。', '计分标记往上移这位受害者的分数。', '用掉的所有筹码（包括反制的那枚）放回供应区。', '到 10 分了？你立刻获胜！'],
  trackEg: '例如：你现在 0 分，刚刚成功骗到甜心海豹（3 分），就把计分标记从 0 移到 3。', mat: ['玩家垫', '计分标记'],
  resNo: ['不得分。', '把受害者卡放到受害者牌堆底部。', '用掉的筹码都放回供应区。'], resBoth: ['骗子牌上的骗术一直保留，之后的回合照样能用。', '受害者来自游戏板时，补一张新的，让 5 位一直翻开。'],
  faq: [['预约要花什么吗？', '要。预约的那个回合，你只拿 2 枚筹码（种类不限），而不是 3 枚。'], ['预约算额外的动作吗？', '不算。收集 + 预约是一个动作。预约的那个回合不能行骗。'], ['预约能保留多久？', '直到你对这位受害者行骗（无论成败，预约随后结束），或改为预约另一位。'], ['可以一直收集，先不骗预约的受害者吗？', '可以。预约会一直保留，直到你对它行骗，或改为预约另一位。'], ['能预约两位受害者吗？', '不能。一次只能预约一位。预约新的一位时，把原来那位放到受害者牌堆底部。'], ['别人能骗我预约的受害者吗？', '不能。只有你能对它行骗。'], ['对手能防御我对预约受害者的行骗吗？', '能。预约只是不让别人拿走这位受害者，并不能阻止别人防御。'], ['对预约受害者的行骗被挡住了怎么办？', '受害者放到受害者牌堆底部，你的筹码用掉了，预约也结束。'], ['预约结束时要补满游戏板吗？', '不用。预约时已经补过了。只有受害者从游戏板上被拿走时才补。'], ['我的防御牌上有 3 种骗术，能同时挡好几种吗？', '不能。只说出一种在你的防御牌和受害者卡上都有的骗术，那就是你挡住的骗术。'], ['能对同一次行骗打出两张防御牌吗？', '不能。每次行骗只能打出 1 张防御牌。'], ['没有对应的筹码也能防御吗？', '不能。要挡住一种骗术，就必须付 1 枚这种骗术的筹码。'], ['几位玩家能同时防御同一次行骗吗？', '不能。从攻击方开始按顺时针轮流决定，一旦有人防御，其他人就不能再防。'], ['没人防御会怎样？', '骗局成功。攻击方拿走受害者、得分，并把用掉的筹码放回供应区。'], ['攻击方能压过防御吗？', '能！攻击方可以再付 1 枚被挡住的那种骗术的筹码。付了，骗局就成功；防御者照样失去防御牌和那枚筹码。'], ['被挡住的骗术来自我的骗子牌，还能压过去吗？', '能，但你必须付一枚收集的这种骗术筹码。骗子牌上的骗术不能支付防御或反制的费用。'], ['打出防御牌之后呢？', '弃掉它，抽 2 张防御牌，留 1 张，另一张洗回防御牌堆，这样手里又是 2 张。不管防御成功没有都这样做。'], ['不喜欢手里的防御牌怎么办？', '用你的回合换防御牌：换掉 1 张，抽 2 张，留 1 张，另一张放回防御牌堆底部。'], ['某种筹码拿光了怎么办？', '在有人把这种筹码退回供应区之前，你不能拿它。'], ['我有预约时，别人到了 10 分？', '游戏立刻结束。预约不会推迟胜利。']],
  ref: [['制造紧迫', '逼你马上行动'], ['冒充权威', '自称专家或官方'], ['限量诱惑', '说东西快没了'], ['小恩小惠', '让你觉得要还人情'], ['恐吓威胁', '用坏结果吓唬你'], ['冒充身份', '假装成别人'], ['金钱利诱', '承诺奖金或奖品'], ['甜言蜜语', '用过度夸奖骗取信任'], ['从众心理', '说别人都在做'], ['要求保密', '坚持让你保密']],
  foot: ['SCAMBOO! · 游戏规则 · 按 100% 打印', '看看怎么玩：scamboo.rachelzhao.com'] }
};
const TACTICS = ['money-reward', 'social-proof', 'urgency'];
function story(t) {   // the scam told as a story, as in the working document: the words that use each tactic are marked with its chip
  const said = t.story.replace(/\[([a-z-]+)\|([^\]]+)\]/g, (m, id, w) => `<span class="hl ${id}">${w}</span>${chipImg(id)}`);
  const names = { en: { 'money-reward': 'Money Reward', 'social-proof': 'Social Proof', urgency: 'Urgency' }, zh: { 'money-reward': '金钱利诱', 'social-proof': '从众心理', urgency: '制造紧迫' } }[t.lang];
  return `<div class="story"><p><b>${t.storyLead}</b></p><div class="bubble">${said}</div>
    <div class="who">${art('yahooze.webp')}<div class="used">${TACTICS.map(id => `<figure>${chipImg(id, 'c')}${names[id]}</figure>`).join('')}</div>${art('eager-elephant.webp')}</div></div>`;
}
function doc(t) {
  const li = a => a.map(x => `<li>${x}</li>`).join('');
  return `<section class="lang" lang="${t.lang}">
  <div class="head"><div><h1>Scamboo!</h1><p>${t.sub} · ${t.tag}</p></div><div class="cast">${cast}</div></div>
  <div class="meta">${t.meta.map(m => `<span>${m}</span>`).join('')}</div>
  <div class="cols">
    ${t.intro.map(p => `<p>${p}</p>`).join('')}
    <h2>${t.H.overview}</h2><p>${t.overview}</p><p><b>${t.overviewLead}</b></p><ul>${li(t.overviewList)}</ul><p>${t.overviewEnd}</p>
    <h2>${t.H.goal}</h2><p>${t.goal}</p>
    <h2>${t.H.comp}</h2><ul>${t.comp.map((x, i) => `<li>${x}${i === 1 ? `<div class="fig"><figure>${art('player-mat.webp', 'width:150px')}${t.mat[0]}</figure><figure>${art('point-tracker.webp', 'width:34px')}${t.mat[1]}</figure></div>` : ''}</li>`).join('')}</ul>
    <h2>${t.H.setup}</h2><ol>${li(t.setup)}</ol>
    <h2>${t.H.turn}</h2><div class="dark"><p><b>${t.turnLead}</b></p><ul>${li(t.turn)}</ul></div>
    <h2>${t.H.chips}</h2>${t.chips.map(r => `<h3>${r[0]}</h3><p>${r[1]}</p>`).join('')}
    <div class="box"><h3>${t.H.reserve}</h3><p>${t.resLead}</p><ol>${li(t.resSteps)}</ol><p><b>${t.resRulesLead}</b></p><ul>${li(t.resRules)}</ul></div>
    <h2>${t.H.scam}</h2>${t.steps.map((s, i) => `<h3>${s[0]}</h3><p>${s[1]}</p>${i === 1 ? card('rancid-raccoon') : ''}${i === 2 ? story(t) + `<p><b>${t.sell}</b></p>` : ''}`).join('')}
    <h2>${t.H.def}</h2><p>${t.defLead}</p><ol>${li(t.def)}</ol><div class="pair">${card('verify-identity', 'x')}${card('lonely-lizard', 'x')}</div><p>${t.defEg}</p>
    <h2>${t.H.ctr}</h2><p>${t.ctrLead}</p><ul>${li(t.ctr)}</ul>
    <h2>${t.H.draw}</h2><p>${t.drawLead}</p><ol>${li(t.draw)}</ol>
    <h2>${t.H.res}</h2><h3>${t.H.ok}</h3><ul>${t.resOk.map((x, i) => `<li>${x}${i === 1 ? `<div class="fig col">${art('sweet-seal.webp', 'width:48%;border-radius:7px')}${art('tracker-at-3.webp', 'width:100%')}<p>${t.trackEg}</p></div>` : ''}</li>`).join('')}</ul><h3>${t.H.no}</h3><ul>${li(t.resNo)}</ul><h3>${t.H.both}</h3><ul>${li(t.resBoth)}</ul>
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
