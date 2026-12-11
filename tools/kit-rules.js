// The team's rulebook (scamboo_rulebook, 10 December), set in the site's Rules of Play layout: the navy header with the
// QR code, two columns, the coloured headings and the shaded boxes. The words are the team's, every one of them, with
// their bold, italics and underlining, in their order; the pictures are the team's own, cut from their PDF exactly as
// they show them (tools/rulebook-art). Only the layout is ours. tools/rules-check.py compares the words with the team's PDF.
// Usage: FONTSRC=<folder holding the @fontsource/inter package> OUT=assets/print node tools/kit-rules.js
//   → <OUT>/scamboo-rules.pdf (US Letter); then python3 tools/rules-book.py makes the pages of the book on the site.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const SITE = process.env.SITE || path.join(__dirname, '..');
const FONT = process.env.FONTSRC;
if (!FONT) { console.error('Set FONTSRC (see the comment at the top).'); process.exit(1); }
const ART = path.join(__dirname, 'rulebook-art') + '/';
const type = f => f.endsWith('.woff2') ? 'font/woff2' : f.endsWith('.png') ? 'image/png' : 'image/webp';
const b64 = f => 'data:' + type(f) + ';base64,' + fs.readFileSync(f).toString('base64');
const art = (n, style, cls) => `<img${cls ? ` class="${cls}"` : ''} src="${b64(ART + n + (n === 'qr' ? '.png' : '.webp'))}"${style ? ` style="${style}"` : ''} alt="">`;
const css = `
@font-face { font-family: Bricolage; font-weight: 800; src: url(${b64(SITE + '/assets/fonts/bricolage-grotesque-latin-800-normal.woff2')}); }
@font-face { font-family: Inter; font-weight: 400; src: url(${b64(FONT + 'inter/package/files/inter-latin-400-normal.woff2')}); }
@font-face { font-family: Inter; font-weight: 400; font-style: italic; src: url(${b64(FONT + 'inter/package/files/inter-latin-400-italic.woff2')}); }
@font-face { font-family: Inter; font-weight: 700; src: url(${b64(FONT + 'inter/package/files/inter-latin-700-normal.woff2')}); }
@font-face { font-family: Inter; font-weight: 700; font-style: italic; src: url(${b64(FONT + 'inter/package/files/inter-latin-700-italic.woff2')}); }
@page { size: Letter; margin: .5in .55in .55in; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Inter, sans-serif; color: #1d2230; -webkit-print-color-adjust: exact; print-color-adjust: exact; font-size: 10.9px; line-height: 1.4; }
.head { background: #263248; color: #f5efe6; border-radius: 14px; padding: 16px 22px; display: flex; align-items: center; gap: 18px; }
.head h1 { font-family: Bricolage; font-weight: 800; font-size: 38px; line-height: 1; }
.head p { font-size: 12.5px; opacity: .85; margin-top: 6px; font-weight: 700; letter-spacing: .02em; }
.head .qr { margin-left: auto; background: #fff; color: #1d2230; border-radius: 8px; padding: 4px 4px 3px; width: 82px; text-align: center; font-size: 7.4px; font-weight: 700; line-height: 1.15; }
.head .qr img { display: block; width: 74px; height: 74px; margin: 0 auto 2px; }
.meta { display: flex; gap: 8px; margin: 10px 0 8px; } .meta span { background: #f5efe6; border-radius: 99px; padding: 3px 11px; font-size: 10.5px; font-weight: 700; }
.cols { column-count: 2; column-gap: 20px; }
h2 { font-family: Bricolage; font-weight: 800; font-size: 16px; color: #b8432f; margin: 10px 0 4px; break-after: avoid; letter-spacing: .02em; }
h3 { font-size: 11.2px; font-weight: 700; margin: 6px 0 2px; break-after: avoid; }
p { margin: 0 0 4px; } ol, ul { padding-left: 16px; margin: 0 0 4px; } li { margin: 1px 0; } li.withfig { break-inside: avoid; } li > ul, li > ol { margin: 2px 0 2px; }
.box > ul { list-style: circle; } .box ul ul { list-style: square; }   /* as in the team's rulebook: ○ then ■ */
u { text-decoration-thickness: 1px; text-underline-offset: 1.5px; }
.cap { font-size: 9.4px; color: #3d4457; text-align: center; margin: 3px 0 0; }
.box { background: #f4eee2; border-radius: 10px; padding: 7px 11px; margin: 4px 0 6px; break-inside: avoid; }
.box h3:first-child { margin-top: 0; }
.dark { background: #263248; color: #f5efe6; border-radius: 10px; padding: 7px 11px; margin: 4px 0 6px; break-inside: avoid; } .dark b { color: #e0b341; }
.say { background: #f5efe6; border: 1px dashed #c7b99c; border-radius: 9px; padding: 5px 9px; margin: 3px 0 5px; break-inside: avoid; }
.fig { background: #f7f7f7; border-radius: 9px; padding: 6px 8px; margin: 4px 0 6px; break-inside: avoid; display: flex; gap: 10px; align-items: flex-end; justify-content: center; }
.fig figure { text-align: center; font-size: 9px; font-weight: 700; } .fig figure img { display: block; margin: 0 auto 2px; }
.fig.col { flex-direction: column; align-items: center; gap: 5px; } .fig.col .cap { align-self: stretch; }
.fig img { max-width: 100%; height: auto; }
.banner { display: block; width: 100%; margin: 6px 0 2px; break-inside: avoid; }
.stack { float: right; width: 70px; margin: 0 0 2px 8px; }
.faq div { break-inside: avoid; } .faq dt { font-weight: 700; margin-top: 4px; break-after: avoid; } .faq dd { margin: 0 0 2px; }
table { width: 100%; border-collapse: collapse; break-inside: avoid; } th, td { padding: 2px 4px; border-bottom: 1px solid #e5dccb; text-align: left; }
th { border-bottom: 2px solid #c7b99c; } td:first-child { width: 38%; }
`;
// The team's words, in their order. ● ○ ■ and 1. 2. 3. are the lists' own markers here.
const body = `
<div class="head"><div><h1>SCAMBOO!</h1><p>THINK LIKE A SCAMMER. LEARN TO DEFEND.</p></div><div class="qr">Watch the rules here!${art('qr')}</div></div>
<div class="meta"><span>2–5 PLAYERS | AGES 13+</span></div>
<div class="cols">
<p>You're a scammer. You know the secrets that make people trust a stranger, panic over an urgent deadline, or click a button before they think.</p>
<p>But so do your rivals—every scammer at the table targets the same victims, and only one comes out on top. Along the way, you might just learn to recognize the tricks being played on you.</p>

<h2>OVERVIEW</h2>
<p>In Scamboo!, you'll collect scam tactics, target the victims most likely to fall for them, and pitch your scams out loud—all while blocking rivals before they cash in.</p>
<p>On your turn, choose one:</p>
<ul>
<li><b>Collect:</b> Take Scam Tactic Chips from the supply.</li>
<li><b>Collect + Reserve:</b> Take 1 chip, and reserve a victim so no one else can scam them but you.</li>
<li><b>Swap Defense</b>: Trade in a Defense Card for a newer one.</li>
<li><b>Attempt a Scam:</b> Tell the story of your scam, using every tactic your victim is vulnerable to.</li>
</ul>
<p>When a rival attempts a scam, you can block them with a Defense Card by paying a chip of the tactic you block. But watch out! They can overcome your defense if they've saved one more chip of that tactic.</p>

<h2>GOAL</h2>
<p>Be the first scammer to reach <b>10 points</b> by successfully scamming victims. The game ends the moment someone reaches 10 points. Your collected chips are visible to everyone, but your Defense Cards stay hidden. Watch your rivals, anticipate their moves, and plan your next scam carefully!</p>
${art('victims-banner', '', 'banner')}

<h2>COMPONENTS</h2>
<ul>
<li class="withfig"><b>Main Board (1):</b> Holds face-up Victim Cards, the Victim pile, the Defense deck and discard pile, and the chip supply
  <div class="fig">${art('main-board', 'width:84%;border-radius:6px;display:block')}</div></li>
<li class="withfig"><b>Player Mats (5):</b> Hold your Scammer Card, reserved Victim Card, scammed Victim Cards, Scam Tactic Chips, Defense Cards (face down), and a point tracker.
  <div class="fig"><figure>${art('player-mat', 'width:108px')}Player Mat</figure><figure>${art('point-tracker', 'width:26px')}Point Tracker</figure></div></li>
<li class="withfig"><b>Scammer Cards (6)</b>: Your scammer profile. Gives you permanent Scam Tactics to use in every scam. They are never spent.
  <div class="fig">${art('scammer-card', 'width:92px;border-radius:5px')}</div></li>
<li class="withfig"><b>Victim Cards (27):</b> Each shows the victim's trait, their points, and the Scam Tactic Chips needed to scam them. Each chip icon is one chip: two Fear icons means you need 2 Fear chips.
  <div class="fig">${art('victim-card', 'width:122px;border-radius:5px')}</div></li>
<li class="withfig"><b>Defense Cards (20):</b> Each lists 3 Scam Tactics it can block. Keep yours hidden.
  <div class="fig">${art('defense-card', 'width:62px;border-radius:5px')}</div></li>
<li class="withfig"><b>Scam Tactic Chips (50: 5 of each of the 10 tactics):</b> Collect them and spend them on scams, defenses and counter-defenses.
  <div class="fig col">${art('chips-row-1', 'width:78%')}${art('chips-row-2', 'width:78%')}</div></li>
</ul>

<h2>SET UP</h2>
<ol>
<li>Place the main board in the center of the table.
  <div class="box"><ul>
  <li><b>Print &amp; play</b>: Lay the 3 printed and cut tiles side by side, and tape.</li>
  <li><b>3D-printed board</b>: The board comes in six tiles that lock together like a jigsaw: the round pegs on one tile slide into the slots on the next. Each tile is labelled on its underside: F for the front row, B for the back row.
    <ul><li>Front row: join F1, then F2, then F3.</li><li>Back row: add B2, then B3, and last B1.</li><li>The little arrows on each tile point toward the other row.</li></ul></li>
  </ul></div></li>
<li>Shuffle the Victim Cards. Place 5 face up on the board and the rest face down as the Victim pile.</li>
<li>Sort the Scam Tactic Chips into their 10 piles on the board.</li>
<li>Shuffle the Defense Cards and place the deck face down on the board.</li>
<li>Give each player a Player Mat, 1 Scammer Card, and a point tracker (placed on 0). Return any unused Scammer Cards to the box.</li>
<li>Deal 2 Defense Cards to each player. Keep them hidden.</li>
<li><b>Start playing!</b> The player who most recently got a real-life scam message (a text, email, or call) goes first. Play goes clockwise.</li>
</ol>

<h2>YOUR TURN</h2>
<div class="dark"><p><b>On your turn, choose ONE action:</b></p>
<ul>
<li><b>COLLECT 3 DIFFERENT CHIPS:</b> Take <b>3</b> <b><i><u>different</u></i></b> Scam Tactic Chips from the supply.</li>
<li><b>COLLECT 2 MATCHING CHIPS:</b> Take <b>2 chips of the</b> <b><i><u>same tactic</u></i></b>. You can do this only if that tactic's pile has at least 2 chips left on the main board supply.</li>
<li><b>COLLECT + RESERVE A VICTIM:</b> Take 1 chip of any kind and reserve 1 face-up victim. (See RESERVE A VICTIM).</li>
<li><b>SWAP DEFENSE</b>: Swap out one of your Defense Cards. Draw 1 from the main board Defense Card deck, and discard your old Defense Card in the Defense Discard pile.</li>
<li><b>SCAM A VICTIM:</b> Scam one of the 5 face-up victims or your reserved victim. (see ATTEMPT A SCAM).</li>
</ul></div>

<h2>CHIPS AND CARDS</h2>
<p><b>VISIBLE CHIPS, HIDDEN DEFENSE:</b> Keep your chips where everyone can see them. Your Defense Cards stay hidden until you play them.</p>
<p>${art('chip-stack', '', 'stack')}<b>CHIP LIMIT is 10:</b> At the end of your turn, you may hold no more than 10 chips. If you have more, return the extras of your choice to the supply. Your Scammer Card tactics don't count toward this limit.</p>
<p><b>EMPTY SUPPLY:</b> You can't take a chip if its pile on the main board is empty.</p>

<div class="box"><h3>RESERVING A VICTIM</h3>
<p>Want a victim, but not ready to scam them yet? Reserve them so no one else can take them.</p>
<p>As your action:</p>
<ol><li>Take 1 Scam Tactic Chip of any kind.</li><li>Place 1 face-up Victim Card next to your Player Mat to reserve it.</li><li>Draw a new Victim Card so 5 victims stay face up on the board.</li></ol>
<p>Reservation rules:</p>
<ul>
<li>Only you may attempt to scam your reserved victim.</li>
<li>You can't attempt a scam on the same turn you reserve.</li>
<li><b>You may have only one reserved victim at a time.</b> Your reservation lasts until you attempt to scam that victim, or change the reserved victim for another one. If you reserve a new one, put your old one at the bottom of the Victim pile.</li>
<li>Rivals can still defend when you scam your reserved victim. If your scam is blocked, the victim goes to the bottom of the Victim pile.</li>
</ul></div>

<h2>ATTEMPT A SCAM</h2>
<h3>STEP 1: CHOOSE A VICTIM</h3>
<p>Choose one of the 5 face-up Victim Cards, or your reserved Victim Card.</p>
<h3>STEP 2: MATCH THE TACTICS</h3>
<p>You need every tactic shown on the Victim Card. Each chip icon is one chip. Combine your collected chips and your Scammer Card tactics. Collected chips are spent; Scammer Card tactics are never spent.</p>
<div class="fig col">${art('rancid-raccoon', 'width:52%;border-radius:6px')}<p class="cap">E.g. Rancid Raccoon shows 1 Secrecy and 1 Fear icon, so you need 1 Secrecy chip and 1 Fear chip.</p></div>
<h3>STEP 3: TELL YOUR SCAM</h3>
<p>Tell the table a short story of your scam: who you pretend to be, what you say, and why this victim falls for it. Use every tactic you're spending.</p>
<div class="fig col">${art('yahooze-pitch', 'width:90%')}<p class="cap">E.g. Yahooze! Scamming Eager Elephant using:</p>${art('pitch-chips', 'width:72%')}</div>
<p>Just naming the tactics isn't enough — Sell it!</p>
<h3>STEP 4: FACE THE DEFENSE</h3>
<p>Rivals may block you, and you may push through (See DEFENDING A SCAM).</p>
<h3>STEP 5: RESOLVE</h3>
<p>Depending on whether you succeed or fail your scam attempt, collect points and replenish missing Victim Cards on the main board (see SCAM RESULTS). Then your turn ends.</p>

<h2>DEFENDING A SCAM</h2>
<p>A Defense Card doesn't automatically cancel a scam — It raises the price.</p>
<ol>
<li>After a scam is pitched, each rival either defends or passes, starting with the player on the attacker's left and going clockwise. <b>Only one player may attempt to defend a scam.</b></li>
<li>To defend, play 1 Defense Card and name one tactic that appears on both your Defense Card and the Victim Card. Pay 1 chip of that tactic to the supply. (Example below)</li>
<li>Tell the story of how you protected that victim.</li>
<li>After playing a Defense Card:
  <ul style="list-style: disc"><li>Discard the used Defense Card into the Defense Discard pile on the main board.</li><li>Draw a new Defense Card. Remember to keep your Defense Card hidden.</li><li>If the Defense deck runs out, shuffle the discard pile to make a new deck.</li></ul></li>
</ol>
<p>E.g. You play Verify Identity, which blocks False Identity, Authority or Flattery. The victim needs False Identity, so you name False Identity and pay 1 False Identity chip.</p>
<p class="say">"Lonely Lizard video-calls the new 'friend' and sees he isn't who he says he is."</p>
<div class="fig" style="align-items:center">${art('lonely-lizard', 'width:122px;border-radius:5px')}${art('verify-identity', 'width:68px;border-radius:5px')}</div>

<h2>COUNTER-DEFENSE</h2>
<p>The attacker may push through by paying 1 more chip of the tactic that was blocked.</p>
<ul>
<li><b>Pay it → SCAM SUCCEEDS!</b></li>
<li><b>Can't or won't pay → SCAM BLOCKED!</b></li>
<li>This must be a collected chip, on top of the chips already used in the scam. <b><u>Scammer Card tactics can't pay for a counter-defense.</u></b></li>
</ul>

<h2>SCAM RESULTS</h2>
<h3>SCAM SUCCEEDS</h3>
<ul>
<li>Keep the Victim Card next to your Player Mat.</li>
<li>Move your point tracker up by the victim's points.</li>
<li>Return all chips used in the scam, including any counter-defense chips, to the supply on the main board.</li>
<li>Reached 10 points? You win immediately!</li>
</ul>
<div class="fig col"><div style="display:flex;gap:8px;align-items:center;justify-content:center">${art('mat-scored', 'width:56%')}${art('sweet-seal', 'width:32%;border-radius:5px')}</div>${art('tracker', 'width:88%')}<p class="cap">E.g. You are at 0 points, and just successfully scammed Sweet Seal (3 points). Move your point tracker from 0 to 3.</p></div>
<h3>SCAM BLOCKED</h3>
<ul>
<li>No points are earned.</li>
<li>Put the Victim Card at the bottom of the Victim pile.</li>
<li>Return all chips used in the scam to the supply on the main board.</li>
</ul>
<h3>Either way:</h3>
<ul>
<li>Your Scammer Card tactics stay available for future turns.</li>
<li>If the victim came from the board, draw a new one so 5 stay face up.</li>
</ul>

<h2>FAQ</h2>
<dl class="faq">
<div><dt>Does reserving cost anything?</dt><dd>Yes. On the turn you reserve, you can only take 1 chip.</dd></div>
<div><dt>Is reserving an extra action?</dt><dd>Collect + Reserve is one action. You can't attempt a scam on the same turn you reserved a victim.</dd></div>
<div><dt>How long does a reservation last?</dt><dd>Until you attempt to scam that victim or reserve a different one. Whether the scam succeeds or not, the reservation then ends.</dd></div>
<div><dt>Can I keep collecting instead of scamming my reserved victim?</dt><dd>Yes. Your reservation stays until you scam that victim or reserve a different one.</dd></div>
<div><dt>Can I reserve two victims?</dt><dd>No. You may have only one reserved victim. If you reserve a new one, put your old one at the bottom of the Victim pile.</dd></div>
<div><dt>Can someone else scam my reserved victim?</dt><dd>No. Only you may attempt to scam it.</dd></div>
<div><dt>Can opponents defend against my reserved victim?</dt><dd>Yes. Reserving stops others from taking that victim, but not from defending it.</dd></div>
<div><dt>What happens if my scam on a reserved victim is blocked?</dt><dd>The victim goes to the bottom of the Victim pile, your chips are spent, and your reservation ends.</dd></div>
<div><dt>Do I refill the board when my reservation ends?</dt><dd>No. You already refilled it when you reserved it. Only refill when a victim is taken from the board.</dd></div>
<div><dt>My Defense Card lists 3 tactics. Can I block more than one?</dt><dd>No. Name one tactic that appears on both your Defense Card and the Victim Card. That's the tactic you block.</dd></div>
<div><dt>Can I play both of my Defense Cards on the same scam?</dt><dd>No. Only 1 Defense Card can be played per scam.</dd></div>
<div><dt>Can I defend without the matching chip?</dt><dd>No. To block a tactic, you must pay 1 chip of that tactic.</dd></div>
<div><dt>Can more than one player defend the same scam?</dt><dd>No. Players get the chance clockwise from the attacker. Once one player defends, no one else may.</dd></div>
<div><dt>What happens if nobody defends?</dt><dd>The scam succeeds. The attacker takes the victim, scores its points, and returns the chips used to the supply.</dd></div>
<div><dt>Can the attacker push through a defense?</dt><dd>Yes! The attacker may pay 1 more chip of the blocked tactic. If they pay, the scam succeeds. The defender still loses their Defense Card and chip.</dd></div>
<div><dt>The tactic that was blocked came from my Scammer Card. Can I still push through?</dt><dd>Yes, but you must pay a collected chip of that tactic. Scammer Card tactics can't pay defense or counter-defense costs.</dd></div>
<div><dt>What happens after I play a Defense Card?</dt><dd>Discard it, and draw a new Defense Card. This happens whether your defense worked or not.</dd></div>
<div><dt>What if I don't like my Defense Cards?</dt><dd>Use your turn to Swap Defense: discard 1, draw 1.</dd></div>
<div><dt>What if a chip's pile is empty?</dt><dd>You can't take that chip until some are returned to the supply.</dd></div>
<div><dt>What happens if another player reaches 10 points while I have a reserved victim?</dt><dd>The game ends immediately. Reservations don't delay a win.</dd></div>
</dl>

<h2>SCAM TACTICS: QUICK REFERENCE</h2>
<table><tr><th>Tactic</th><th>Meaning</th></tr>
${[['Urgency', 'Pressure to act immediately'], ['Authority', 'Claimed expertise or official power'], ['Scarcity', 'Claim that something will run out'], ['Reciprocity', 'Pressure to return a favor'], ['Fear', 'Threat of a bad outcome'], ['False Identity', 'Pretending to be someone else'], ['Money Reward', 'Promise of money or a prize'], ['Flattery', 'Excess praise to gain trust'], ['Social Proof', 'Claim that others are doing it'], ['Secrecy', 'Insistence on keeping something hidden']].map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join('')}
</table>
</div>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>SCAMBOO! Rulebook</title><style>${css}</style></head><body>${body}</body></html>`, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  const out = path.join(process.env.OUT || '.', 'scamboo-rules.pdf');
  await p.pdf({ path: out, format: 'Letter', printBackground: true, preferCSSPageSize: true });
  if (process.env.TEXT) fs.writeFileSync(process.env.TEXT, await p.evaluate(() => document.body.innerText));   // for tools/rules-check.py
  await b.close(); console.log('wrote', out);
})();
