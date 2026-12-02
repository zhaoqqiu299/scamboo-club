/*
 * Scamboo! Digital — game content (bilingual: English / Simplified Chinese)
 * Source: Scamboo! Rules of Play + the print edition's cards, and the 3D-printed board and chips (colours
 * follow the printed chips: the Okabe–Ito palette, which stays distinct for colour-blind players).
 * Every field that players read is real text (never baked into images) so it can be
 * resized, read aloud, translated and reached by screen readers.
 */
(function (root) {
  'use strict';
  var SB = (root.SB = root.SB || {});

  /* ------------------------------------------------------------------ */
  /* The 10 scam tactics (chips)                                         */
  /* ------------------------------------------------------------------ */
  var TACTICS = [
    {
      id: 'urgency', color: '#E69F00', ink: '#1D2230', chip: 'urgency',
      name: { en: 'Urgency', zh: '制造紧迫' },
      short: { en: 'Rushes you so you have no time to think or check.', zh: '催你快点决定，让你来不及思考和核实。' },
      example: { en: '“FINAL NOTICE: Your account will be locked in 2 hours. Tap here now.”', zh: '“最后通知：您的账户将在2小时后被冻结，请立即点击处理。”' },
      phrases: { en: ['Act now', 'Final notice', 'Within 24 hours'], zh: ['立即处理', '最后通知', '24小时内'] },
      todo: { en: 'Slow down. Real companies give you time. Close the message and contact them yourself.', zh: '先慢下来。正规机构会给你时间。关掉信息，自己主动联系对方核实。' },
      defense: 'slow-down'
    },
    {
      id: 'authority', color: '#0072B2', ink: '#FFFFFF', chip: 'authority',
      name: { en: 'Authority', zh: '冒充权威' },
      short: { en: 'Pretends to be police, government, a bank or an expert so you obey.', zh: '假装是警察、政府、银行或专家，让你乖乖听话。' },
      example: { en: '“This is the Social Security Administration. Your number has been suspended.”', zh: '“这里是社保局，您的社保号码已被暂停使用。”' },
      phrases: { en: ['This is the police', 'Official notice', 'Bank security department'], zh: ['我是警察', '官方通知', '银行安全部'] },
      todo: { en: 'Hang up. Call the agency on a number you find yourself, like the one on your card or official website.', zh: '挂断电话。用你自己查到的号码（如卡背面或官网上的电话）联系该机构。' },
      defense: 'two-factor'
    },
    {
      id: 'scarcity', color: '#F2F2EE', ink: '#1D2230', chip: 'scarcity',
      name: { en: 'Scarcity', zh: '限量诱惑' },
      short: { en: 'Says something is rare or almost gone so you grab it fast.', zh: '说东西稀少、快没了，让你赶紧抢。' },
      example: { en: '“Only 3 spots left in this investment club. Doors close tonight!”', zh: '“投资俱乐部只剩3个名额，今晚截止！”' },
      phrases: { en: ['Limited stock', 'Only for you', 'Last chance'], zh: ['限量供应', '专属名额', '最后机会'] },
      todo: { en: 'Treat “limited” and “exclusive” as warning signs. A real deal can wait while you check.', zh: '把“限量”“专属”当作警告信号。真正的好机会经得起你花时间核实。' },
      defense: 'fraud-alert'
    },
    {
      id: 'fear', color: '#D55E00', ink: '#FFFFFF', chip: 'fear',
      name: { en: 'Fear', zh: '恐吓威胁' },
      short: { en: 'Scares you with threats or emergencies so you panic.', zh: '用威胁或“紧急情况”吓唬你，让你慌了神。' },
      example: { en: '“Your grandson is in jail. Send bail money now or he stays locked up.”', zh: '“你孙子被抓了，马上汇保释金，不然他就出不来了。”' },
      phrases: { en: ['You will be arrested', 'Your computer is infected', 'Emergency'], zh: ['你将被逮捕', '电脑中毒了', '紧急情况'] },
      todo: { en: 'Breathe. Never pay or share codes under threat. Call the family member or agency directly.', zh: '深呼吸。被威胁时绝不付钱、绝不说验证码。直接打电话给家人或相关机构确认。' },
      defense: 'refuse-otp'
    },
    {
      id: 'falseIdentity', color: '#8E8E93', ink: '#1D2230', chip: 'false-identity',
      name: { en: 'False Identity', zh: '冒充身份' },
      short: { en: 'Pretends to be someone you know or trust.', zh: '假装成你认识或信任的人。' },
      example: { en: '“Hi Mom, it’s me. I dropped my phone. This is my new number. Can you help me pay a bill?”', zh: '“妈，是我。我手机摔坏了，这是我的新号码。能帮我付个账单吗？”' },
      phrases: { en: ['It’s me, your grandson', 'New number', 'From your bank'], zh: ['是我，你孙子', '我换号码了', '我是银行客服'] },
      todo: { en: 'Check through another channel: call the person on the number you already have.', zh: '换个渠道核实：用你原本存着的号码打给对方。' },
      defense: 'verify-identity'
    },
    {
      id: 'flattery', color: '#CC79A7', ink: '#1D2230', chip: 'flattery',
      name: { en: 'Flattery', zh: '甜言蜜语' },
      short: { en: 'Showers you with praise or love to lower your guard.', zh: '用夸奖或“爱意”让你放下戒心。' },
      example: { en: '“You have such a kind heart. I’ve never met anyone like you.”', zh: '“你心地真好，我从没遇到过像你这样的人。”' },
      phrases: { en: ['You’re so special', 'My soulmate', 'Only you understand me'], zh: ['你太特别了', '你是我的灵魂伴侣', '只有你懂我'] },
      todo: { en: 'Be careful when a stranger moves fast with love or praise. Report and block.', zh: '陌生人很快就表白或猛夸你时要当心。举报并拉黑。' },
      defense: 'report-block'
    },
    {
      id: 'socialProof', color: '#56B4E9', ink: '#1D2230', chip: 'social-proof',
      name: { en: 'Social Proof', zh: '从众心理' },
      short: { en: 'Claims “everyone is doing it” with fake reviews or fake crowds.', zh: '用假好评、假人气告诉你“大家都在做”。' },
      example: { en: '“Join 10,000 happy members already earning $500 a day! Read their reviews.”', zh: '“已有1万名会员每天赚500元！快看他们的好评。”' },
      phrases: { en: ['Everyone is joining', '5-star reviews', 'Your neighbors signed up'], zh: ['大家都在参加', '五星好评', '你的邻居都报名了'] },
      todo: { en: 'Fact-check. Search the name plus the word “scam” and look for independent reviews.', zh: '查证事实。搜索“名称+骗局”，看看独立来源的评价。' },
      defense: 'fact-check'
    },
    {
      id: 'secrecy', color: '#2E2E34', ink: '#FFFFFF', chip: 'secrecy',
      name: { en: 'Secrecy', zh: '要求保密' },
      short: { en: 'Tells you to keep it secret so nobody can warn you.', zh: '让你保密，这样就没人能提醒你。' },
      example: { en: '“Don’t tell your bank or family about this. They won’t understand.”', zh: '“这件事别告诉银行和家人，他们不会理解的。”' },
      phrases: { en: ['Keep this between us', 'Don’t tell anyone', 'Confidential'], zh: ['这事只有你知我知', '别告诉任何人', '机密'] },
      todo: { en: 'Secrecy is a big red flag. Tell someone you trust. If you shared a password, change it.', zh: '要求保密是很大的危险信号。告诉你信任的人。如果说出过密码，马上修改。' },
      defense: 'change-password'
    },
    {
      id: 'reciprocity', color: '#009E73', ink: '#FFFFFF', chip: 'reciprocity',
      name: { en: 'Reciprocity', zh: '小恩小惠' },
      short: { en: 'Gives you a small gift or favor so you feel you owe them.', zh: '先给你一点小好处，让你觉得欠了人情。' },
      example: { en: '“I sent you a free gift. Could you do me a small favor and buy some gift cards?”', zh: '“我送了你一份礼物。能帮我个小忙，买几张购物卡吗？”' },
      phrases: { en: ['I helped you, now…', 'Free gift', 'Return the favor'], zh: ['我帮过你，现在……', '免费礼品', '还个人情'] },
      todo: { en: 'A gift does not mean you owe anything. Ask a friend for a second opinion.', zh: '收了礼物不代表欠人情。问问亲友的意见。' },
      defense: 'ask-a-friend'
    },
    {
      id: 'moneyReward', color: '#F0E442', ink: '#1D2230', chip: 'money-reward',
      name: { en: 'Money Reward', zh: '金钱利诱' },
      short: { en: 'Promises prizes, refunds or big profits, then asks you to pay first.', zh: '承诺奖金、退款或高回报，然后让你先交钱。' },
      example: { en: '“Congratulations! You won $50,000. Just pay a $99 processing fee to claim it.”', zh: '“恭喜！您中了5万元大奖，只需支付99元手续费即可领取。”' },
      phrases: { en: ['You’ve won', 'Guaranteed returns', 'Claim your refund'], zh: ['您中奖了', '稳赚不赔', '领取退款'] },
      todo: { en: 'Real prizes never make you pay. If you already paid, call your bank and freeze your card.', zh: '真正的奖品从不要你先付钱。如果已经付款，马上打电话给银行冻结银行卡。' },
      defense: 'block-card'
    }
  ];

  /* ------------------------------------------------------------------ */
  /* The 10 defense cards — each counters exactly one tactic              */
  /* ------------------------------------------------------------------ */
  var DEFENSES = [
    { id: 'fact-check', img: 'fact-check', counters: 'socialProof',
      name: { en: 'Fact Check', zh: '查证事实' },
      tip: { en: 'Check before you trust.', zh: '先查证，再相信。' },
      desc: { en: 'Check whether reviews and endorsements are genuine.', zh: '核实评价和推荐是不是真的。' } },
    { id: 'verify-identity', img: 'verify-identity', counters: 'falseIdentity',
      name: { en: 'Verify Identity', zh: '核实身份' },
      tip: { en: 'Make sure they’re real.', zh: '确认对方是真的。' },
      desc: { en: 'Confirm who someone is through another channel.', zh: '通过其他渠道确认对方的身份。' } },
    { id: 'slow-down', img: 'slow-down', counters: 'urgency',
      name: { en: 'Slow Down & Think', zh: '停一停想一想' },
      tip: { en: 'Pause before you act.', zh: '先停下，再行动。' },
      desc: { en: 'Scammers rely on rush and pressure.', zh: '骗子靠的就是催促和压力。' } },
    { id: 'ask-a-friend', img: 'ask-a-friend', counters: 'reciprocity',
      name: { en: 'Ask a Friend', zh: '问问亲友' },
      tip: { en: 'Get a second opinion.', zh: '听听别人的意见。' },
      desc: { en: 'A friend can remind you: a gift does not mean you owe a favor.', zh: '亲友会提醒你：收了礼物不代表欠人情。' } },
    { id: 'report-block', img: 'report-block', counters: 'flattery',
      name: { en: 'Report & Block', zh: '举报拉黑' },
      tip: { en: 'Cut off the scam.', zh: '切断骗局。' },
      desc: { en: 'Block strangers who use compliments to manipulate you.', zh: '拉黑用甜言蜜语操控你的陌生人。' } },
    { id: 'change-password', img: 'change-password', counters: 'secrecy',
      name: { en: 'Change Password', zh: '修改密码' },
      tip: { en: 'Lock it back up.', zh: '重新锁好账户。' },
      desc: { en: 'Asked to keep a login request secret? Change any password you exposed.', zh: '有人让你对登录请求保密？立刻修改可能泄露的密码。' } },
    { id: 'two-factor', img: 'two-factor', counters: 'authority',
      name: { en: 'Two-Factor Authentication', zh: '双重验证' },
      tip: { en: 'Add a second lock.', zh: '多加一把锁。' },
      desc: { en: 'An official-sounding request is no reason to approve a login.', zh: '听起来再“官方”的请求，也不是批准登录的理由。' } },
    { id: 'block-card', img: 'block-card', counters: 'moneyReward',
      name: { en: 'Block Credit Card', zh: '冻结银行卡' },
      tip: { en: 'Freeze the money trail.', zh: '冻结资金流向。' },
      desc: { en: 'Freeze your card if a promised prize led to suspicious charges.', zh: '如果“中奖”之后出现可疑扣款，立即冻结银行卡。' } },
    { id: 'refuse-otp', img: 'refuse-otp', counters: 'fear',
      name: { en: 'Refuse to Share OTP Code', zh: '拒绝透露验证码' },
      tip: { en: 'Your code is yours alone.', zh: '验证码只属于你自己。' },
      desc: { en: 'Even when threatened, never share your one-time code.', zh: '即使被威胁，也绝不说出一次性验证码。' } },
    { id: 'fraud-alert', img: 'fraud-alert', counters: 'scarcity',
      name: { en: 'Fraud Caution Alert', zh: '防诈警报' },
      tip: { en: 'Treat it as a red flag.', zh: '把它当作危险信号。' },
      desc: { en: 'Treat claims of limited stock or exclusive access as signals to check.', zh: '把“限量”“独家”之类的说法当作需要核实的信号。' } }
  ];

  /* ------------------------------------------------------------------ */
  /* The 6 scammer cards — two permanent signature tactics each           */
  /* ------------------------------------------------------------------ */
  var SCAMMERS = [
    { id: 'yahooze', img: 'yahooze', tactics: ['moneyReward', 'urgency'],
      name: { en: 'Yahooze!', zh: '哟嚯！' },
      quote: { en: 'Act now and you could get something big.', zh: '现在行动，大奖就是你的！' },
      style: { en: 'reward + pressure', zh: '利诱 + 施压' },
      real: { en: 'Prize, lottery and “you’ve won” scams', zh: '中奖、彩票类骗局' } },
    { id: 'scamboo', img: 'scamboo', tactics: ['scarcity', 'socialProof'],
      name: { en: 'Scamboo…', zh: 'Scamboo……' },
      quote: { en: 'Everyone wants this, and it won’t last.', zh: '人人都想要，手慢就没了。' },
      style: { en: 'hype + FOMO', zh: '炒作 + 怕错过' },
      real: { en: 'Fake shopping deals and investment hype', zh: '虚假购物优惠和投资炒作' } },
    { id: 'sagi-sushi', img: 'sagi-sushi', tactics: ['falseIdentity', 'secrecy'],
      name: { en: 'Sagi-Sushi', zh: '诈欺寿司' },
      quote: { en: 'Trust me… just keep this between us.', zh: '相信我……这事只有你知我知。' },
      style: { en: 'disguise + isolation', zh: '伪装 + 孤立' },
      real: { en: 'Impostor scams that cut you off from help', zh: '让你孤立无援的冒充类骗局' } },
    { id: 'officer-whang', img: 'officer-whang', tactics: ['authority', 'fear'],
      name: { en: 'Officer Whang', zh: '黄警官' },
      quote: { en: 'This is serious. You need to cooperate immediately.', zh: '事态严重，请立即配合。' },
      style: { en: 'power + fear', zh: '权力 + 恐吓' },
      real: { en: 'Fake police, government and bank calls', zh: '冒充警察、政府和银行的电话' } },
    { id: 'confidence-man', img: 'confidence-man', tactics: ['authority', 'reciprocity'],
      name: { en: 'Confidence Man', zh: '老千先生' },
      quote: { en: 'Let me help you first—you can return the favor later.', zh: '我先帮你，你以后再还我人情。' },
      style: { en: 'credibility + obligation', zh: '可信 + 人情债' },
      real: { en: 'Fake tech support and “helpful” advisers', zh: '假冒技术支持和“热心”顾问' } },
    { id: 'perfect-lover-alex', img: 'perfect-lover-alex', tactics: ['falseIdentity', 'flattery'],
      name: { en: 'The Perfect Lover Alex', zh: '完美恋人 Alex' },
      quote: { en: 'You’re different from everyone else.', zh: '你和其他人都不一样。' },
      style: { en: 'persona + praise', zh: '人设 + 夸赞' },
      real: { en: 'Romance scams', zh: '网恋诈骗（“杀猪盘”）' } }
  ];

  /* ------------------------------------------------------------------ */
  /* The 18 victim cards                                                 */
  /* needs: tactic -> how many are required (×2 means two of that tactic) */
  /* because: completes “…because this victim ___.” in the pitch          */
  /* real: the real-world scam this card is modelled on (digital addition)*/
  /* ------------------------------------------------------------------ */
  var VICTIMS = [
    { id: 'slow-snail', score: 1, needs: { urgency: 1 },
      name: { en: 'Slow Snail', zh: '慢半拍蜗牛' },
      quote: { en: 'Wait… what just happened?', zh: '等等……刚才发生了什么？' },
      trait: { en: 'Slow to react', zh: '反应慢' },
      desc: { en: 'Takes a while to notice what is going on.', zh: '要过好一会儿才意识到发生了什么。' },
      because: { en: 'takes a while to notice what is going on', zh: '要过好一会儿才意识到发生了什么' },
      real: { en: 'Fake delivery or “account locked” texts with tight deadlines', zh: '带有紧迫期限的假快递、“账户冻结”短信' } },
    { id: 'brainless-buffalo', score: 5, needs: { authority: 2, socialProof: 2, falseIdentity: 1 },
      name: { en: 'Brainless Buffalo', zh: '迷糊水牛' },
      quote: { en: 'If it looks official, it must be fine.', zh: '看起来很正规，应该没问题吧。' },
      trait: { en: 'Tech-clueless', zh: '不懂科技' },
      desc: { en: 'Limited use of technology and easily trusts official-looking things.', zh: '很少用科技产品，容易相信看起来“官方”的东西。' },
      because: { en: 'has limited tech experience and easily trusts official-looking things', zh: '不太懂科技，容易相信看起来“官方”的东西' },
      real: { en: 'Fake government or bank websites that look official', zh: '看起来很正规的假政府、假银行网站' } },
    { id: 'rancid-raccoon', score: 3, needs: { secrecy: 1, fear: 2 },
      name: { en: 'Rancid Raccoon', zh: '莽撞浣熊' },
      quote: { en: 'Maybe I should just go for it…', zh: '要不……干脆试试吧？' },
      trait: { en: 'Impulsive', zh: '冲动' },
      desc: { en: 'Does not think through opportunities and acts too fast.', zh: '遇到机会不多想，行动太快。' },
      because: { en: 'does not think things through and acts too fast', zh: '遇事不多想，行动太快' },
      real: { en: 'Threatening calls that demand secret, immediate payment', zh: '要求秘密、立即付款的恐吓电话' } },
    { id: 'maniac-meerkat', score: 2, needs: { scarcity: 1, flattery: 1 },
      name: { en: 'Maniac Meerkat', zh: '追潮狐獴' },
      quote: { en: 'Everyone’s doing it—I need it too!', zh: '大家都在买，我也要！' },
      trait: { en: 'Trend-obsessed', zh: '追逐潮流' },
      desc: { en: 'A fashionista who will do anything for the trend.', zh: '为了赶时髦什么都愿意做。' },
      because: { en: 'will do anything for the latest trend', zh: '为了赶时髦什么都愿意做' },
      real: { en: 'Fake “limited edition” deals on social media', zh: '社交媒体上的假“限量款”优惠' } },
    { id: 'lonely-lizard', score: 2, needs: { flattery: 1, falseIdentity: 1 },
      name: { en: 'Lonely Lizard', zh: '孤单蜥蜴' },
      quote: { en: 'Maybe this one really likes me…', zh: '也许这次是真的有人喜欢我……' },
      trait: { en: 'Needs affection', zh: '渴望关爱' },
      desc: { en: 'Desperately needs love and attention.', zh: '非常渴望爱和关注。' },
      because: { en: 'desperately needs love and attention', zh: '非常渴望爱和关注' },
      real: { en: 'Romance scams', zh: '网恋诈骗' } },
    { id: 'paranoid-pigeon', score: 1, needs: { fear: 1 },
      name: { en: 'Paranoid Pigeon', zh: '多虑鸽子' },
      quote: { en: 'Something bad is definitely about to happen.', zh: '肯定要出大事了。' },
      trait: { en: 'Pessimistic', zh: '悲观' },
      desc: { en: 'Quick to expect the worst.', zh: '总是往最坏处想。' },
      because: { en: 'is quick to expect the worst', zh: '总是往最坏处想' },
      real: { en: 'Pop-ups saying “your computer is infected”', zh: '“电脑中毒了”之类的弹窗' } },
    { id: 'amiable-alpaca', score: 1, needs: { falseIdentity: 1 },
      name: { en: 'Amiable Alpaca', zh: '话痨羊驼' },
      quote: { en: 'Sure, I can tell you all about it!', zh: '当然，我全都告诉你！' },
      trait: { en: 'Overshares online', zh: '网上爱分享' },
      desc: { en: 'No filter. Tells everything on social media.', zh: '毫无防备，什么都往社交媒体上发。' },
      because: { en: 'tells everything on social media', zh: '什么都往社交媒体上发' },
      real: { en: 'Impostors who use details you posted online', zh: '利用你网上公开信息的冒充者' } },
    { id: 'lush-llama', score: 2, needs: { socialProof: 1, flattery: 1 },
      name: { en: 'Lush Llama', zh: '爱奢大羊驼' },
      quote: { en: 'This deal looks so luxurious!', zh: '这优惠看起来好高级！' },
      trait: { en: 'Status-seeking', zh: '爱面子' },
      desc: { en: 'Trusting. Can’t differentiate fake luxury from real.', zh: '容易轻信，分不清真假奢侈品。' },
      because: { en: 'can’t tell fake luxury from real', zh: '分不清真假奢侈品' },
      real: { en: 'Counterfeit luxury goods with fake reviews', zh: '带假好评的冒牌奢侈品' } },
    { id: 'curious-capybara', score: 4, needs: { falseIdentity: 1, urgency: 1, authority: 1, secrecy: 1 },
      name: { en: 'Curious Capybara', zh: '好奇水豚' },
      quote: { en: 'What’s the harm in one more login?', zh: '多登录一个网站，能有什么坏处？' },
      trait: { en: 'Clicks first', zh: '先点了再说' },
      desc: { en: 'Logs into every website without checking.', zh: '不加核实就登录各种网站。' },
      because: { en: 'logs into every website without checking', zh: '不加核实就登录各种网站' },
      real: { en: 'Phishing: fake login pages that steal passwords', zh: '钓鱼网站：盗取密码的假登录页' } },
    { id: 'generous-giraffe', score: 5, needs: { reciprocity: 3, moneyReward: 1, fear: 1 },
      name: { en: 'Generous Giraffe', zh: '热心长颈鹿' },
      quote: { en: 'I can’t say no if someone needs help.', zh: '别人需要帮忙，我就没法拒绝。' },
      trait: { en: 'Soft-hearted', zh: '心软' },
      desc: { en: 'Willing to help anyone in need.', zh: '愿意帮助任何有需要的人。' },
      because: { en: 'is willing to help anyone in need', zh: '愿意帮助任何有需要的人' },
      real: { en: 'Fake charities and “grandchild in trouble” calls', zh: '假慈善和“孙子出事了”电话' } },
    { id: 'builder-beaver', score: 3, needs: { moneyReward: 2, urgency: 1 },
      name: { en: 'Builder Beaver', zh: '集卡河狸' },
      quote: { en: 'Another payment card? That could be useful!', zh: '再办一张卡？说不定用得上！' },
      trait: { en: 'Card collector', zh: '爱办卡' },
      desc: { en: 'Has multiple credit cards with different banks.', zh: '在不同银行办了很多张信用卡。' },
      because: { en: 'has many credit cards with different banks', zh: '在不同银行办了很多张信用卡' },
      real: { en: 'Fake credit offers and “cash back” scams', zh: '假信用卡优惠和“返现”骗局' } },
    { id: 'reckless-rhino', score: 5, needs: { scarcity: 2, urgency: 1, socialProof: 1, moneyReward: 1 },
      name: { en: 'Reckless Rhino', zh: '剁手犀牛' },
      quote: { en: 'I need the newest one right now!', zh: '最新款，我现在就要！' },
      trait: { en: 'Trendy spender', zh: '爱尝鲜消费' },
      desc: { en: 'Will purchase the newest version on release day.', zh: '新品发布当天一定要买到。' },
      because: { en: 'buys the newest version on release day', zh: '新品发布当天一定要买到' },
      real: { en: 'Fake pre-order and resale scams', zh: '假预售、假转卖骗局' } },
    { id: 'overthinking-otter', score: 1, needs: { scarcity: 1 },
      name: { en: 'Overthinking Otter', zh: '纠结水獭' },
      quote: { en: 'What if I miss my chance?', zh: '万一错过机会怎么办？' },
      trait: { en: 'Second-guesser', zh: '犹豫不决' },
      desc: { en: 'Second-guesses decisions and can be nudged by limited opportunities.', zh: '做决定反复犹豫，容易被“机会有限”推一把。' },
      because: { en: 'second-guesses decisions and can be nudged by limited offers', zh: '做决定反复犹豫，容易被“机会有限”推一把' },
      real: { en: '“Last chance” investment pitches', zh: '“最后机会”式的投资推销' } },
    { id: 'diligent-duck', score: 1, needs: { authority: 1 },
      name: { en: 'Diligent Duck', zh: '守规矩鸭' },
      quote: { en: 'I should do exactly what the instructions say.', zh: '说明怎么写，我就怎么做。' },
      trait: { en: 'Rule-follower', zh: '照章办事' },
      desc: { en: 'By the book and trusting of formal instructions.', zh: '一板一眼，信任正式的指示。' },
      because: { en: 'goes by the book and trusts formal instructions', zh: '一板一眼，信任正式的指示' },
      real: { en: 'Fake “official instructions” from a “bank” or “tax office”', zh: '冒充“银行”“税务局”的假指示' } },
    { id: 'friendly-frog', score: 4, needs: { falseIdentity: 1, flattery: 1, reciprocity: 1, secrecy: 1 },
      name: { en: 'Friendly Frog', zh: '自来熟青蛙' },
      quote: { en: 'They seem nice—I can trust them.', zh: '他们看起来人不错，可以信任。' },
      trait: { en: 'Trusting socialite', zh: '社交达人' },
      desc: { en: 'Sociable and trusts strangers.', zh: '爱交朋友，容易相信陌生人。' },
      because: { en: 'is sociable and trusts strangers', zh: '爱交朋友，容易相信陌生人' },
      real: { en: 'New online “friends” who soon ask for favors', zh: '很快就开口求帮忙的网上“新朋友”' } },
    { id: 'nerdy-narwhal', score: 2, needs: { authority: 2 },
      name: { en: 'Nerdy Narwhal', zh: '学霸独角鲸' },
      quote: { en: 'Wow, they sound so knowledgeable.', zh: '哇，他们听起来好专业。' },
      trait: { en: 'Expert-struck', zh: '迷信专家' },
      desc: { en: 'Easily impressed by experts.', zh: '容易被“专家”打动。' },
      because: { en: 'is easily impressed by experts', zh: '容易被“专家”打动' },
      real: { en: 'Fake experts and investment “gurus”', zh: '假专家和投资“大师”' } },
    { id: 'snoopy-shark', score: 3, needs: { secrecy: 2, scarcity: 1 },
      name: { en: 'Snoopy Shark', zh: '八卦鲨鱼' },
      quote: { en: 'A secret? Tell me more.', zh: '有秘密？快告诉我！' },
      trait: { en: 'Curious gossip', zh: '爱打听' },
      desc: { en: 'Secret? Fill me in!', zh: '有秘密？快说给我听！' },
      because: { en: 'can’t resist a secret', zh: '抵挡不住秘密的诱惑' },
      real: { en: '“Insider tip” and secret investment scams', zh: '“内幕消息”和秘密投资骗局' } },
    { id: 'obnoxious-owl', score: 1, needs: { flattery: 1 },
      name: { en: 'Obnoxious Owl', zh: '自负猫头鹰' },
      quote: { en: 'I never fall for scams.', zh: '我从来不会上当。' },
      trait: { en: 'Overconfident', zh: '过度自信' },
      desc: { en: 'Self-confident and hard to convince.', zh: '很自信，不容易被说服。' },
      because: { en: 'is overconfident and loves hearing how smart they are', zh: '过度自信，喜欢听别人夸自己聪明' },
      real: { en: 'Scams that flatter your intelligence—anyone can be fooled', zh: '吹捧你聪明的骗局——谁都可能上当' } }
  ];

  /* ------------------------------------------------------------------ */
  /* Lookup helpers                                                      */
  /* ------------------------------------------------------------------ */
  function indexBy(list) {
    var m = {};
    for (var i = 0; i < list.length; i++) m[list[i].id] = list[i];
    return m;
  }

  SB.data = {
    TACTICS: TACTICS,
    DEFENSES: DEFENSES,
    SCAMMERS: SCAMMERS,
    VICTIMS: VICTIMS,
    tactic: indexBy(TACTICS),
    defense: indexBy(DEFENSES),
    scammer: indexBy(SCAMMERS),
    victim: indexBy(VICTIMS),
    TACTIC_IDS: TACTICS.map(function (t) { return t.id; }),
    /** Defense card that counters a given tactic */
    defenseFor: function (tacticId) {
      for (var i = 0; i < DEFENSES.length; i++) if (DEFENSES[i].counters === tacticId) return DEFENSES[i];
      return null;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
