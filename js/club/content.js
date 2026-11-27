/*
 * Scamboo Club — marketing content for the room (English / Simplified Chinese).
 */
(function (root) {
  'use strict';
  var SB = (root.SB = root.SB || {});
  function L(en, zh) { return { en: en, zh: zh }; }

  /* What the regulars say while they wander (their catchphrase is added from data.js) */
  var LINES = {
    'yahooze': [L('Psst… feeling lucky tonight?', '嘘……今晚手气不错吧？'), L('Tables are hot. Grab a seat before it’s too late!', '牌桌正热，再不坐就没位置啦！'), L('I never pay a prize fee. I collect them.', '我从不交领奖费，我只收。')],
    'scamboo': [L('Everybody who’s anybody plays here.', '有头有脸的人都在这儿玩。'), L('Only one seat left at the table!', '牌桌只剩最后一个位置！'), L('Seen the glass case? Ten tricks, all classics.', '看过那个玻璃柜吗？十种骗术，全是经典。')],
    'sagi-sushi': [L('Between us… the phone is ringing for you.', '只告诉你……那部电话是打给你的。'), L('Don’t tell the others about the vault.', '别跟别人提那个保险柜。'), L('I’m whoever you need me to be.', '你需要我是谁，我就是谁。')],
    'officer-whang': [L('Official business. Step away from the vault.', '公务在身，请离保险柜远一点。'), L('I’m keeping an eye on that TV.', '我盯着那台电视呢。'), L('Cooperate now and nobody gets a fine.', '现在配合，谁都不会被罚款。')],
    'confidence-man': [L('Let me show you around. You can thank me later.', '我带你转转，以后再谢我。'), L('The rulebook’s on the shelf. I’ve read it twice.', '规则书在书架上，我读了两遍。'), L('Need a favor? I’m always happy to help… first.', '需要帮忙？我总是乐意先帮你……'), L('Trust me. I’m a professional.', '相信我，我是专业的。')],
    'perfect-lover-alex': [L('You have the kindest eyes in the whole club.', '你的眼睛是整个俱乐部里最温柔的。'), L('Sit next to me at the table?', '待会儿牌桌上坐我旁边？'), L('I’ve never met anyone like you.', '我从没遇到过像你这样的人。')]
  };
  var TIPS = [L('Click anything that glows.', '点任何会发光的东西。'), L('The phone is ringing…', '电话在响……'), L('Take a seat at the table to play.', '坐到牌桌边就能开始玩。')];

  function line(id) {
    var lang = SB.i18n.lang();
    var list = (LINES[id] || []).slice();
    var s = SB.data.scammer[id];
    if (s) list.push(s.quote);
    if (Math.random() < 0.18) list = TIPS;
    var pick = list[Math.floor(Math.random() * list.length)];
    return pick[lang] || pick.en;
  }

  /* The scam call: Officer Whang rings the club phone */
  var CALL = {
    caller: L('Unknown number · “Officer Whang”', '未知号码 · “黄警官”'),
    lines: [
      { text: L('Hello? This is Officer Whang from the National Security Department.', '喂？我是国家安全部门的黄警官。'), tactics: ['authority', 'falseIdentity'] },
      { text: L('Your bank account was used in a money-laundering case. A warrant is being issued right now.', '你的银行账户涉嫌一宗洗钱案，逮捕令正在签发。'), tactics: ['fear'] },
      { text: L('To clear your name, you must move your savings to a “safe account” within the next hour.', '为了证明清白，你必须在一小时内把存款转到“安全账户”。'), tactics: ['urgency'] },
      { text: L('This is a confidential investigation. Do not tell your family or your bank.', '这是保密调查，不许告诉家人和银行。'), tactics: ['secrecy'] },
      { text: L('I’m sending a code to your phone. Read it to me so I can protect your account.', '我给你手机发个验证码，念给我听，我好保护你的账户。'), tactics: ['authority', 'fear'] }
    ],
    question: L('What do you do?', '你会怎么做？'),
    choices: [
      { id: 'hang', label: L('Hang up, then call the bank on the number printed on my card', '挂断，然后用银行卡背面的号码打给银行'), good: true,
        reply: L('Exactly. Real police and banks never ask you to move money or read out a code. Hanging up is always allowed.', '完全正确。真正的警察和银行从不要求你转账或念验证码。挂断永远是可以的。') },
      { id: 'code', label: L('Read the code to the officer, just to be safe', '为了保险，把验证码念给警官'), good: false,
        reply: L('That code unlocks your account. Officer Whang used Authority, Fear, Urgency and Secrecy to rush you. Next time: hang up and call back on a number you trust.', '这个验证码能打开你的账户。黄警官用了冒充权威、恐吓威胁、制造紧迫和要求保密来催你。下次：挂断，再用你信任的号码回拨。') },
      { id: 'family', label: L('Keep it secret, but ask a family member first', '先保密，但问一下家人'), good: true,
        reply: L('Good instinct. Telling someone breaks the Secrecy trick. Then hang up and call the bank yourself.', '直觉不错。告诉别人就打破了“要求保密”这一招。然后挂断，自己打给银行。') }
    ],
    defense: L('Defenses used: Refuse to Share OTP Code · Verify Identity · Ask a Friend', '用到的防御：拒绝透露验证码 · 核实身份 · 问问亲友')
  };

  var STEPS = [1, 2, 3, 4, 5, 6];

  SB.clubContent = { LINES: LINES, TIPS: TIPS, line: line, CALL: CALL, STEPS: STEPS };
})(typeof window !== 'undefined' ? window : globalThis);
