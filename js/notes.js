/*
 * Scamboo! Digital — design notes shown in the app (English, Simplified Chinese and Spanish).
 */
(function (root) {
  'use strict';
  var SB = (root.SB = root.SB || {});

  var REFS = [
    'Basol, M., Roozenbeek, J., & van der Linden, S. (2020). Good news about Bad News: Gamified inoculation boosts confidence and cognitive immunity against fake news. Journal of Cognition, 3(1), 2.',
    'British Dyslexia Association. (2023). Dyslexia style guide 2023: Creating dyslexia friendly content.',
    'CAST. (2024). Universal Design for Learning Guidelines version 3.0. https://udlguidelines.cast.org',
    'Chi, M. T. H., de Leeuw, N., Chiu, M.-H., & LaVancher, C. (1994). Eliciting self-explanations improves understanding. Cognitive Science, 18(3), 439–477.',
    'Cialdini, R. B. (2021). Influence, new and expanded: The psychology of persuasion. Harper Business.',
    'Collins, A., Brown, J. S., & Newman, S. E. (1989). Cognitive apprenticeship: Teaching the crafts of reading, writing, and mathematics. In L. B. Resnick (Ed.), Knowing, learning, and instruction: Essays in honor of Robert Glaser (pp. 453–494). Lawrence Erlbaum Associates.',
    'Czaja, S. J., Boot, W. R., Charness, N., & Rogers, W. A. (2019). Designing for older adults: Principles and creative human factors approaches (3rd ed.). CRC Press.',
    'Federal Bureau of Investigation, Internet Crime Complaint Center. (2026). 2025 Internet Crime Report.',
    'Federal Trade Commission. (2026). Protecting older consumers 2025–2026: A report of the Federal Trade Commission.',
    'Fiorella, L., & Mayer, R. E. (2016). Eight ways to promote generative learning. Educational Psychology Review, 28(4), 717–741.',
    'Hake, R. R. (1998). Interactive-engagement versus traditional methods: A six-thousand-student survey of mechanics test data for introductory physics courses. American Journal of Physics, 66(1), 64–74.',
    'Kolb, D. A. (1984). Experiential learning: Experience as the source of learning and development. Prentice Hall.',
    'Mayer, R. E. (2009). Multimedia learning (2nd ed.). Cambridge University Press.',
    'McGuire, W. J. (1964). Inducing resistance to persuasion: Some contemporary approaches. Advances in Experimental Social Psychology, 1, 191–229.',
    'Okabe, M., & Ito, K. (2008). Color Universal Design (CUD): How to make figures and presentations that are friendly to colorblind people. J*FLY.',
    'Rello, L., & Baeza-Yates, R. (2013). Good fonts for dyslexia. Proceedings of the 15th International ACM SIGACCESS Conference on Computers and Accessibility (ASSETS ’13).',
    'Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term retention. Psychological Science, 17(3), 249–255.',
    'Roozenbeek, J., & van der Linden, S. (2019). Fake news game confers psychological resistance against online misinformation. Palgrave Communications, 5, 65.',
    'Ryan, R. M., & Deci, E. L. (2000). Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being. American Psychologist, 55(1), 68–78.',
    'Stajano, F., & Wilson, P. (2011). Understanding scam victims: Seven principles for systems security. Communications of the ACM, 54(3), 70–75.',
    'Sweller, J. (1988). Cognitive load during problem solving: Effects on learning. Cognitive Science, 12(2), 257–285.',
    'W3C. (2023). Web Content Accessibility Guidelines (WCAG) 2.2. https://www.w3.org/TR/WCAG22/',
    'Wery, J. J., & Diliberto, J. A. (2017). The effect of a specialized dyslexia font, OpenDyslexic, on reading rate and accuracy. Annals of Dyslexia, 67(2), 114–127.'
  ];

  var en = {
    kicker: 'Designer’s notes · for reviewers and educators',
    title: 'Design notes',
    lead: 'The Scamboo Club turns a scam-awareness board game into an explorable 3D space and an accessible digital game. Visitors wander a neon club where every object explains one idea of the game, meet six scammer characters, and then sit down at the table to play with them. Players take the scammer’s role, collect the psychological tricks real scammers use, and block each other with real-life defenses.',
    sections: [
      { id: 'team', h: 'The team', blocks: ['Scamboo! was made by (in order of last name):', { list: ['Yuina Iseki', 'Saharat Laksanasut', 'Olu Oyetoke', 'Rachel Zhao'] }] },
      { id: 'problem', h: 'The problem', blocks: [
        'Scams are a growing harm, and older adults lose the most per incident. In 2025, people aged 60 and over reported $7.7 billion in losses to the FBI’s Internet Crime Complaint Center, a 59% rise from 2024. The Federal Trade Commission received reports of more than $3 billion in losses from adults 60+, and estimates the true figure is many times higher because most fraud is never reported.',
        'Most scam-awareness materials are lists of warnings. They tell people what to avoid, but they rarely let people practice noticing manipulation while it is happening. Research on psychological inoculation suggests a more active approach: people resist manipulation better after they have seen, in a weakened and safe form, how the technique works from the inside.'
      ] },
      { id: 'learners', h: 'Learners and context', blocks: [
        { list: [
          'Older adults and the families who help them, including grandparents and grandchildren playing together on one device.',
          'People with low vision, people who use screen readers, and readers with dyslexia.',
          'Chinese- and Spanish-speaking communities: the whole game, including the learning checks, is available in English, Simplified Chinese and Spanish.',
          'Classrooms, libraries and senior centers, where a facilitator runs a 20–30 minute session.'
        ] },
        'The game runs in a browser on a tablet or laptop. One person can play against computer players, or 2–5 people can pass one device around. Nothing needs to be installed and no account is needed.'
      ] },
      { id: 'objectives', h: 'Learning objectives', blocks: [
        'Each objective is practiced in the club or at the table.',
        { table: [
          ['After visiting and playing, learners can…', 'Practiced by…'],
          ['Name the persuasion trick in a message (10 tactics)', 'Collecting tactic chips and matching them to each victim’s weak spot; the glass case of chips'],
          ['Recognize a scam while it is happening', 'The ringing phone: a scam call where each trick lights up as it is used'],
          ['Choose a protective action that matches the trick', 'Deciding whether their Defense Card can block a rival’s scam; the vault of defenses'],
          ['Explain why a trait makes someone vulnerable', 'Pitching each scam: “…because this victim [weak spot]”; the evidence board'],
          ['Treat confidence with care', 'Feedback on missed and mismatched blocks; Obnoxious Owl, who “never falls for scams”']
        ] }
      ] },
      { id: 'theory', h: 'Why “think like a scammer” works', blocks: [
        'Inoculation theory (McGuire, 1964) proposes that exposure to a weakened form of a persuasive attack builds resistance to the full attack. Roozenbeek and van der Linden (2019) turned this into an active game: in Bad News, players produce fake news using six manipulation techniques, and a pre–post evaluation with about 15,000 players found that people rated fake headlines as less reliable after playing. Scamboo applies the same logic to fraud: players assemble scams from named techniques, so they meet each technique from the manipulator’s side.',
        'The 10 tactics map onto established principles of persuasion and scam susceptibility, such as authority, scarcity, social proof and reciprocity (Cialdini, 2021), and time pressure, herd behavior, kindness, and need and greed (Stajano & Wilson, 2011).',
        { list: [
          'Generative learning and self-explanation: pitching each scam out loud requires the player to connect a tactic to a human trait (Chi et al., 1994; Fiorella & Mayer, 2016).',
          'Retrieval practice: every rival’s scam asks each player to retrieve which tactic their Defense Card blocks (Roediger & Karpicke, 2006).',
          'Transfer: each new tactic is followed by a short “In real life” note with a realistic message and the matching protective habit, so experience, reflection and application follow Kolb’s (1984) cycle.',
          'Empathy without blame: victims are animals with human traits, and the overconfident Obnoxious Owl (“I never fall for scams”) is vulnerable too. Anyone can be fooled.'
        ] }
      ] },
      { id: 'club', h: 'The club: a space to explore before you play', blocks: [
        'Most people will not read a rulebook about scams, but they will poke around an interesting room. The club works as a digital marketing experience for the game: it creates curiosity first, then turns that curiosity into play.',
        { list: [
          'One object, one idea. Each glowing object holds one part of the game: the neon sign (what it is), the glass case (the 10 tricks), the evidence board (the victims), the shield (the defenses), the TV (why it matters), the rulebook and the designer’s notebook.',
          'Look closer, not away. Nothing opens in a side panel: photos come off the evidence board, Defense Cards come off the shield and chips come out of the glass case, each enlarged next to its card; the rulebook and the notebook fly out and open in front of you with large type; “Why it matters” plays as a short news report on the TV, with narration, captions and a transcript.',
          'Social presence. Six scammer characters wander the club and talk in their own voice (“This is serious. You need to cooperate immediately.”). Visitors meet the personas before they meet them at the table, and choose who to invite.',
          'Learning by doing, even before the game. The ringing phone plays a short scam call from a different regular each time (a fake officer, a prize, a flash sale, a grandchild in trouble, tech support, a romance): the caller speaks every line out loud, each trick lights up as it is used, and the visitor chooses how to respond.',
          'Thinking out loud. Before a regular acts, they pause and say their reasoning (“Lonely Lizard falls for Flattery. After this I still need one more.”), then what they do, then their pitch, each in their own voice. This makes the scammer’s plan visible, the way an expert models a strategy in a cognitive apprenticeship (Collins et al., 1989).',
          'Choice and autonomy. Visitors explore in any order and decide when to sit down, which supports intrinsic motivation (Ryan & Deci, 2000).',
          'A plain path for everyone. Every object is also in the menu, the menu works without 3D, and a simple version opens automatically when a device cannot show 3D.',
          'A video guide for the board game. The guide (about three minutes, in English, Chinese and Spanish) teaches the real tabletop game from its rules, acted out with the real parts: the 3D-printed board and chips and the printed cards. It opens with the core idea in two shots (the chips you collect match a victim’s weak spots one to one; one tactic on a rival’s Defense Card blocks the scam) before any detail, then moves in short, numbered chapters (the cards, set up, your turn, attempting a scam, key rules, winning), each action shown on an empty Player Mat, with highlights on the part being talked about. This follows the pre-training, segmenting and signaling principles of multimedia learning (Mayer, 2009). A recorded voice-over reads every caption over light music that never stops, so people who cannot see the captions still get every step (one button switches to music only); a text transcript sits under the video. The club’s own table plays a shorter version of the rules for practising the tricks; the rulebook says what is different.',
          'Play where you sit. There is no separate game screen: you sit down and the game is dealt onto the club’s table, laid out like the print edition’s Board Mat, with the printed cards and chips (the same art as the kit you can download). Chips fly to whoever takes them and victim cards slide to whoever scams them, so the rules are seen, not only read.',
          'From screen to kitchen table. The Print & Play stand, a button that is always on screen and the end of every game all lead to the free print-at-home kit, because the goal is for families to play the real board game together.',
          'One board, on the screen and in the hand. The club’s table is the 3D-printed edition, modelled from its parts: the six-tile board with a well, finger notch, raised outline and braille label for every card and chip, and tactic chips that carry their name in raised letters and braille and a pattern of notches on the edge, so they can be told apart by touch. The chip colours follow the Okabe–Ito palette, which stays distinct for colour-blind players (Okabe & Ito, 2008), and every chip is also named, so colour is never the only cue.'
        ] }
      ] },
      { id: 'adaptation', h: 'From the board game to the digital edition', blocks: [
        { table: [
          ['Board game', 'Digital edition', 'Reason'],
          ['Players tell their scam out loud as a short story', 'The pitch sentence is built for the player, highlighted, and can be read aloud', 'Keeps the learning moment for players who cannot speak, see or type easily'],
          ['Rivals defend or pass in turn, starting on the attacker’s left', 'People are asked to defend before computer players; wrong blocks and missed blocks get feedback', 'Every defense prompt becomes a practice moment that a bot cannot take away'],
          ['5 chips per tactic', '7 chips per tactic', 'Tested in 300+ simulated games: every game ends, and no piece is ever lost or duplicated'],
          ['3–4 people at a table', 'One visitor against 1–4 of the club’s regulars (Friendly, Normal, Clever), on the 3D table or in an accessible list view of the same table', 'Nothing to set up; groups are invited to the Print & Play edition instead'],
          ['Each player holds 2 of the 20 Defense Cards; each lists 3 tactics and blocks one of them, and a player may spend a turn swapping one', 'Each player holds 1 Defense Card, and it blocks if any of its 3 tactics is used; blocking costs no chip and there is no swapping', 'Fewer choices at once while the tactics are new; the full rules are in the video guide and the Print & Play kit'],
          ['Players read the rulebook first', 'Three short steps before the first turn, a reminder printed on your side of the table and a hint for the next move', 'Less to read up front; help arrives at the moment it is needed (Sweller, 1988)'],
          ['Scammer Cards are dealt at random and lie face up', 'The club’s regulars play as themselves; the visitor’s own Scammer Card stays a random secret', 'Visitors meet a persona in the room and face the same persona at the table'],
          ['First to 10 points', 'Full game (10) or Short game (6), plus “End the game now”', 'Fits a class period or a senior-center session'],
          ['Who goes first: most recent scam message', 'The regulars answer it themselves', 'One less step before playing; the question stays in the printed rules as an icebreaker']
        ] }
      ] },
      { id: 'access', h: 'Accessibility and inclusive design', blocks: [
        'The design follows WCAG 2.2 level AA, the Universal Design for Learning guidelines (CAST, 2024) and research on designing for older adults (Czaja et al., 2019).',
        { table: [
          ['Need', 'Design response', 'Reference'],
          ['Low vision', 'Text sizes up to 200% with reflowing layout; Atkinson Hyperlegible as the default font; high-contrast mode; text contrast of at least 4.5:1; 54-pixel touch targets; strong focus outlines', 'WCAG 1.4.3, 1.4.4, 1.4.10, 2.4.7, 2.5.8'],
          ['Color blindness', 'Every tactic has a unique icon and its name; color is never the only cue; chart colors validated for color-vision deficiency', 'WCAG 1.4.1'],
          ['Screen reader users', 'All card and panel text is real text; the 3D room has a full menu and a simple version; spoken game events through live regions; dialogs that trap and return focus', 'WCAG 1.3.1, 2.4.3, 4.1.2, 4.1.3'],
          ['Dyslexia', 'Optional Lexend or OpenDyslexic fonts; wider letter, word and line spacing; short sentences; left-aligned text; read-aloud on every card and question', 'BDA style guide (2023); WCAG 1.4.12'],
          ['Older adults', 'Plain language; one action at a time; no time limits (computer players can wait for “Continue”); no drag and drop; a menu that reaches everything without the 3D room', 'WCAG 2.2.1, 3.3; Czaja et al. (2019)'],
          ['Language', 'English, Simplified Chinese and Spanish throughout, with speech in the chosen language', 'UDL: multiple means of representation'],
          ['Listening', 'Read-aloud picks the most natural voice the device offers (Edge “Natural”, Apple “Premium” or “Enhanced”, Google voices) and avoids robotic ones; visitors can preview and choose a voice; text is cleaned of symbols and read sentence by sentence', 'UDL: options for perception'],
          ['Motion sensitivity', 'Follows the device’s reduced-motion setting, with a switch in the app', 'WCAG 2.3.3']
        ] },
        'A note on fonts: studies have not found that OpenDyslexic improves reading speed or accuracy on average (Wery & Diliberto, 2017), while clear sans-serif type and spacing do help (Rello & Baeza-Yates, 2013). The “Easier reading” preset therefore uses Lexend with wide spacing, and OpenDyslexic remains available as a personal choice.'
      ] },
      { id: 'ethics', h: 'Privacy and ethics', blocks: [
        { list: [
          'Everything stays on the player’s device. There are no accounts, no tracking and no data sent anywhere. Names are optional.',
          'Playing a scammer is framed by its purpose: every scam in the game ends with the protective habit that stops it.',
          'Real-world examples use common, publicly reported scam patterns and never real people or organizations’ branding.'
        ] }
      ] },
      { id: 'next', h: 'Limitations and next steps', blocks: [
        { list: [
          'Usability testing with older adults (think-aloud sessions and the System Usability Scale) and with screen-reader users on NVDA and VoiceOver.',
          'A small study of learning: compare playing with reading the same tips, with a short check before, right after and two weeks later.',
          'Online play across devices, so families in different cities can play together.',
          'More languages (for example Korean) and facilitator-made victim cards based on local scams.'
        ] }
      ] },
      { id: 'refs', h: 'References', blocks: [{ refs: REFS }] }
    ]
  };

  var zh = {
    kicker: '致评审与教育者',
    title: '设计说明',
    lead: 'Scamboo 俱乐部把一款防诈骗桌游变成可以探索的3D空间和无障碍的电子游戏。访客在霓虹俱乐部里四处走走，每件物品讲述游戏的一个理念，还能认识六位骗子角色，然后坐到牌桌边和他们一起玩。玩家扮演骗子，收集真实骗子使用的心理套路，再用现实中的防骗方法互相阻止。',
    sections: [
      { id: 'team', h: '制作团队', blocks: ['Scamboo! 的制作团队（按姓氏首字母排序）：', { list: ['Yuina Iseki', 'Saharat Laksanasut', 'Olu Oyetoke', 'Rachel Zhao'] }] },
      { id: 'problem', h: '要解决的问题', blocks: [
        '诈骗造成的伤害在不断增加，而老年人每次被骗的损失最大。2025年，美国60岁及以上人群向FBI互联网犯罪投诉中心报告的损失达77亿美元，比2024年增长59%。美国联邦贸易委员会收到的60岁以上成年人报告的损失超过30亿美元，并估计实际数字要高出许多倍，因为大多数诈骗从未被报告。',
        '大多数防骗宣传材料是一张张警示清单。它们告诉人们要避开什么，却很少让人练习在被操控的当下察觉套路。“心理免疫”研究提出了更主动的方法：当人们以弱化、安全的形式从内部看过一种操控技巧如何运作之后，就更能抵抗它。'
      ] },
      { id: 'learners', h: '学习者与使用场景', blocks: [
        { list: [
          '老年人以及帮助他们的家人，包括祖孙两代在同一台设备上一起玩。',
          '视力不好的人、使用读屏软件的人，以及有阅读障碍的人。',
          '华语和西班牙语社区：整个游戏，包括前后测，都提供英文、简体中文和西班牙语。',
          '课堂、图书馆和老年活动中心，由组织者带领20到30分钟的活动。'
        ] },
        '游戏在平板或电脑的浏览器里运行。一个人可以和电脑玩家对战，也可以2到5个人轮流使用同一台设备。不需要安装，也不需要注册账号。'
      ] },
      { id: 'objectives', h: '学习目标', blocks: [
        '每个目标都在俱乐部里或牌桌上练习。',
        { table: [
          ['参观和游玩之后，学习者能够……', '通过……来练习'],
          ['说出一条信息里用的说服套路（10种骗术）', '收集骗术筹码并对应受害者的弱点；陈列筹码的玻璃柜'],
          ['在骗局发生的当下认出它', '响铃的电话：一通诈骗电话，每用到一种骗术就会亮起来'],
          ['选择与骗术相对应的防护做法', '判断自己的防御卡能否挡住对手的骗局；放着防骗方法的保险柜'],
          ['解释为什么某种性格特点会让人容易上当', '说出每一个骗局：“……因为这个受害者【弱点】”；线索板'],
          ['对自己的自信保持警惕', '错过阻止或用错卡时的反馈；“从来不会上当”的自负猫头鹰']
        ] }
      ] },
      { id: 'theory', h: '为什么“像骗子一样思考”有效', blocks: [
        '心理免疫理论（McGuire, 1964）认为，接触弱化形式的说服攻击，可以建立对完整攻击的抵抗力。Roozenbeek 和 van der Linden（2019）把这一理论做成了主动参与的游戏：在 Bad News 中，玩家用六种操控技巧制造假新闻；一项约1.5万名玩家参与的前后测评估发现，玩过之后，人们认为假新闻标题更不可信。Scamboo 把同样的逻辑用在防诈骗上：玩家用有名称的技巧拼出骗局，从操控者的角度认识每一种技巧。',
        '这10种骗术对应已有研究中的说服原则和受骗原因，例如权威、稀缺、从众和互惠（Cialdini, 2021），以及时间压力、从众心理、善良、需求与贪念（Stajano & Wilson, 2011）。',
        { list: [
          '生成性学习与自我解释：大声说出每个骗局，需要玩家把骗术和人的特点联系起来（Chi et al., 1994；Fiorella & Mayer, 2016）。',
          '提取练习：每当对手行骗，每位玩家都要回想自己的防御卡能挡住哪种骗术（Roediger & Karpicke, 2006）。',
          '迁移：每种新骗术出现后，都有一段简短的“现实中”提示，包含真实的信息示例和对应的防护习惯，让体验、反思和应用符合 Kolb（1984）的经验学习循环。',
          '同理而不责怪：受害者是带有人类特点的动物，而过度自信的“自负猫头鹰”（“我从来不会上当”）同样会被骗。谁都可能上当。'
        ] }
      ] },
      { id: 'club', h: '俱乐部：开玩之前先探索', blocks: [
        '大多数人不会去读一本讲诈骗的规则书，但会好奇地在一个有趣的房间里东看西看。俱乐部是这款游戏的数字营销体验：先激发好奇心，再把好奇心变成游戏。',
        { list: [
          '一件物品，一个理念。每件发光的物品承载游戏的一部分：霓虹招牌（这是什么）、玻璃柜（10种骗术）、线索板（受害者）、盾牌（防骗方法）、电视（为什么重要）、规则书和设计笔记。',
          '凑近看，而不是移开视线。不再从侧边弹出面板：照片从线索板上取下来，防御牌从盾牌上取下来，筹码从玻璃柜里拿出来，都会放大并配上介绍；规则书和笔记本会飞出来在你面前翻开，字体很大；“为什么这很重要”在电视上播放成一段简短的新闻报道，有配音、字幕和文字稿。',
          '社交临场感。六位骗子角色在俱乐部里走动，用自己的口吻说话（“事态严重，请立即配合。”）。访客先在房间里认识这些人设，再在牌桌上与他们交手，并自己决定邀请谁。',
          '开玩之前就动手学。响铃的电话每次都由不同的常客打来（假警官、中奖、限时特卖、孙子出事、电脑技术支持、网恋），来电者会把每一句话都说出来，每用到一种骗术就亮起来，访客自己选择如何应对。',
          '把想法说出来。常客行动之前会停一下，说出自己的思路（“寂寞蜥蜴会被花言巧语骗到。拿完还差一枚。”），再说要做什么，最后念出骗局台词，每个人都有自己的声音。这让骗子的计划看得见，就像认知学徒制中专家示范策略一样（Collins et al., 1989）。',
          '选择与自主。访客可以按任意顺序探索，自己决定何时坐下，这有助于激发内在动机（Ryan & Deci, 2000）。',
          '人人都有简单通道。每件物品也都在菜单里，菜单不依赖3D；设备无法显示3D时会自动打开简易版。',
          '一段讲桌游的视频指南。视频（约三分钟，有英文、中文和西班牙语三个版本）按规则讲解真正的桌游，用真实的配件来演示：3D 打印的游戏板和筹码，以及打印的卡牌。开头先用两个画面讲清核心：收集的筹码和受害者的弱点一一对应；对手防御牌上的一种骗术就能挡下这次行骗。然后分成简短的编号章节（卡牌、准备、你的回合、行骗、重点规则、获胜），每个动作都在空的玩家垫上演示，并高亮正在讲的部分，遵循多媒体学习的“预训练”“分段”和“标记”原则（Mayer, 2009）。录好的语音讲解读出每条字幕，背景轻音乐一直不停，看不清字幕的人也能听到每一步（一个按钮就能切换成只有音乐）；视频下方附有文字稿。俱乐部牌桌上玩的是简化版规则，方便练习骗术；规则书里写明了两者的区别。',
          '坐下就开玩。没有单独的游戏界面：一坐下，牌就发在俱乐部的牌桌上，布局和打印版的游戏桌垫一样，卡牌和筹码也是打印版的同一套美术（和可下载的打印包一致）。筹码会飞到拿走它的人面前，受害者卡会滑到骗到他的人那里，规则看得见，而不只是读出来。',
          '从屏幕回到餐桌。打印版展台、一直在屏幕上的按钮和每局结束时的提示，都会引向免费的打印版，因为最终目的是让一家人一起玩真正的桌游。',
          '屏幕上和手里是同一块板。俱乐部的牌桌就是 3D 打印版，按它的部件建模：由六块拼成的游戏板上，每张卡、每种筹码都有凹槽、指槽、凸起轮廓和盲文标签；骗术筹码上有凸起的文字和盲文名称，边缘还有不同的刻口，靠触摸就能分辨。筹码颜色采用 Okabe–Ito 配色，色盲人士也能分清（Okabe & Ito, 2008），而且每枚筹码都写着名字，颜色从来不是唯一的线索。'
        ] }
      ] },
      { id: 'adaptation', h: '从桌游到电子版', blocks: [
        { table: [
          ['桌游', '电子版', '原因'],
          ['玩家用一个小故事大声讲出骗局', '系统自动生成骗局句子，突出关键部分，并可以朗读', '让说话、看字或打字有困难的玩家也能保留这个学习环节'],
          ['从攻击方左边开始，对手依次选择防御或放过', '真人玩家先于电脑玩家被询问是否防御；用错卡和错过阻止都会得到反馈', '每一次防御提示都成为练习机会，不会被电脑玩家抢走'],
          ['每种骗术5个筹码', '每种骗术7个筹码', '经过300多局模拟测试：每局都能结束，没有任何配件丢失或重复'],
          ['3到4个人围坐一桌', '一位访客对战1到4位俱乐部常客（友好、普通、聪明三档），可以在3D牌桌上玩，也可以用同一张牌桌的无障碍列表视图', '不需要设置；多人一起玩时推荐打印版'],
          ['每人从20张防御牌中拿2张，每张列着3种骗术、可挡住其中一种，还可以花一回合换牌', '每人1张防御牌，只要骗局用到牌上3种骗术中的任意一种就能挡住；防御不花筹码，也不能换牌', '刚接触这些骗术时，一次要做的选择少一些；完整规则在视频指南和打印版里'],
          ['玩家先读规则书', '第一轮之前只有三步简短说明，你面前的桌面上印着提示，并随时给出下一步的建议', '一开始要读的更少，需要时才出现帮助（Sweller, 1988）'],
          ['骗子卡随机发放，正面朝上', '俱乐部常客扮演自己；访客自己的骗子卡仍是随机的秘密', '访客在房间里认识的人设，就是牌桌上的对手'],
          ['先到10分获胜', '完整局（10分）或短局（6分），并可“现在结束游戏”', '适合一节课或一次老年中心活动的时长'],
          ['最近收到诈骗信息的人先开始', '常客们自己回答', '开玩前少一步；这个问题仍保留在打印版规则里，作为破冰话题']
        ] }
      ] },
      { id: 'access', h: '无障碍与包容性设计', blocks: [
        '设计遵循 WCAG 2.2 AA 级标准、通用学习设计（UDL）指南（CAST, 2024），以及面向老年人的设计研究（Czaja et al., 2019）。',
        { table: [
          ['需求', '设计对策', '依据'],
          ['视力不好', '文字可放大到200%且版面自动重排；默认使用 Atkinson Hyperlegible 字体；高对比度模式；文字对比度至少4.5:1；54像素的点击区域；清楚的焦点框', 'WCAG 1.4.3、1.4.4、1.4.10、2.4.7、2.5.8'],
          ['色盲', '每种骗术都有独特的图标和名称，颜色从不作为唯一提示；图表配色经过色觉障碍检验', 'WCAG 1.4.1'],
          ['使用读屏软件', '所有卡牌和面板文字都是真实文本；3D房间有完整菜单和简易版；游戏事件通过实时播报区读出；对话框会锁定并归还焦点', 'WCAG 1.3.1、2.4.3、4.1.2、4.1.3'],
          ['阅读障碍', '可选 Lexend 或 OpenDyslexic 字体；更宽的字距、词距和行距；短句；左对齐；每张卡和每道题都可以朗读', '英国阅读障碍协会风格指南（2023）；WCAG 1.4.12'],
          ['老年人', '简单直白的语言；一次只做一件事；没有时间限制（电脑玩家可以等你按“继续”）；不需要拖拽；不进入3D房间也能通过菜单到达所有内容', 'WCAG 2.2.1、3.3；Czaja et al.（2019）'],
          ['语言', '全程提供英文、简体中文和西班牙语，朗读使用所选语言', 'UDL：多种表征方式'],
          ['听', '朗读会选用设备上最自然的声音（Edge 的“Natural”声音、苹果的“高级”或“增强”声音、Google 声音），避开机械感重的声音；访客可以试听并选择声音；朗读前会去掉符号，并逐句朗读', 'UDL：多种感知方式'],
          ['对动画敏感', '遵循设备的“减少动画”设置，应用内也有开关', 'WCAG 2.3.3']
        ] },
        '关于字体：研究没有发现 OpenDyslexic 能普遍提高阅读速度或准确度（Wery & Diliberto, 2017），而清晰的无衬线字体和更大的间距确实有帮助（Rello & Baeza-Yates, 2013）。因此“更易阅读”预设使用 Lexend 加宽间距，OpenDyslexic 作为个人偏好保留。'
      ] },
      { id: 'ethics', h: '隐私与伦理', blocks: [
        { list: [
          '所有数据都只保存在玩家自己的设备上。没有账号，没有追踪，不向任何地方发送数据。名字可以不填。',
          '扮演骗子是为了学习：游戏里每一次行骗，最后都落到能阻止它的防护习惯上。',
          '现实例子使用公开报道过的常见诈骗模式，从不使用真实人物或机构的品牌。'
        ] }
      ] },
      { id: 'next', h: '局限与下一步', blocks: [
        { list: [
          '与老年人进行可用性测试（出声思考法和系统可用性量表SUS），并与使用 NVDA 和 VoiceOver 的读屏用户一起测试。',
          '做一项小型学习研究：把游戏与阅读同样的防骗提示做比较，在游戏前、刚玩完和两周后各做一次简短测验。',
          '支持跨设备在线游戏，让不同城市的家人也能一起玩。',
          '增加更多语言（例如韩语），并支持组织者根据本地常见骗局制作受害者卡。'
        ] }
      ] },
      { id: 'refs', h: '参考文献', blocks: [{ refs: REFS }] }
    ]
  };

  var es = {
    kicker: 'Notas de diseño · para evaluadores y educadores',
    title: 'Notas de diseño',
    lead: 'El Club Scamboo convierte un juego de mesa de prevención de estafas en un espacio 3D explorable y en un juego digital accesible. Los visitantes recorren un club de neón donde cada objeto explica una idea del juego, conocen a seis personajes estafadores y luego se sientan a la mesa para jugar con ellos. Los jugadores asumen el papel del estafador, recogen los trucos psicológicos que usan los estafadores reales y se bloquean entre sí con defensas de la vida real.',
    sections: [
      { id: 'team', h: 'El equipo', blocks: ['Scamboo! fue creado por (en orden de apellido):', { list: ['Yuina Iseki', 'Saharat Laksanasut', 'Olu Oyetoke', 'Rachel Zhao'] }] },
      { id: 'problem', h: 'El problema', blocks: [
        'Las estafas causan un daño cada vez mayor, y las personas mayores son las que más pierden en cada caso. En 2025, las personas de 60 años o más declararon al Internet Crime Complaint Center del FBI pérdidas por 7700 millones de dólares, un aumento del 59 % respecto a 2024. La Comisión Federal de Comercio (FTC) recibió denuncias de más de 3000 millones de dólares en pérdidas de adultos de 60 años o más, y calcula que la cifra real es muchas veces mayor, porque la mayoría de los fraudes nunca se denuncian.',
        'La mayoría de los materiales sobre estafas son listas de advertencias. Dicen a las personas qué deben evitar, pero rara vez les permiten practicar cómo detectar la manipulación mientras está ocurriendo. La investigación sobre la inoculación psicológica propone un enfoque más activo: las personas resisten mejor la manipulación después de haber visto, de forma atenuada y segura, cómo funciona la técnica desde dentro.'
      ] },
      { id: 'learners', h: 'Participantes y contexto', blocks: [
        { list: [
          'Personas mayores y los familiares que las ayudan, incluidos abuelos y nietos que juegan juntos en un mismo dispositivo.',
          'Personas con baja visión, personas que usan lectores de pantalla y personas con dislexia.',
          'Comunidades de habla china e hispana: todo el juego, incluidas las comprobaciones de aprendizaje, está disponible en inglés, chino simplificado y español.',
          'Aulas, bibliotecas y centros para personas mayores, donde un facilitador dirige una sesión de 20 a 30 minutos.'
        ] },
        'El juego funciona en el navegador de una tableta o un portátil. Una persona puede jugar contra jugadores virtuales, o de 2 a 5 personas pueden pasarse un mismo dispositivo. No hay que instalar nada ni crear una cuenta.'
      ] },
      { id: 'objectives', h: 'Objetivos de aprendizaje', blocks: [
        'Cada objetivo se practica en el club o en la mesa.',
        { table: [
          ['Después de visitar el club y jugar, los participantes pueden…', 'Se practica…'],
          ['Nombrar el truco de persuasión que usa un mensaje (10 tácticas)', 'Recogiendo fichas de táctica y emparejándolas con el punto débil de cada víctima; la vitrina de fichas'],
          ['Reconocer una estafa mientras está ocurriendo', 'Con el teléfono que suena: una llamada de estafa en la que cada truco se ilumina cuando se usa'],
          ['Elegir una medida de protección que corresponda al truco', 'Decidiendo si su carta de defensa puede bloquear la estafa de un rival; la caja fuerte de las defensas'],
          ['Explicar por qué un rasgo hace vulnerable a alguien', 'Contando cada estafa: “…porque esta víctima [punto débil]”; el panel de pistas'],
          ['Tratar con cautela la confianza en uno mismo', 'Retroalimentación sobre bloqueos que se dejaron pasar o que no correspondían; Búho Sabihondo, que “nunca cae en estafas”']
        ] }
      ] },
      { id: 'theory', h: 'Por qué funciona “piensa como un estafador”', blocks: [
        'La teoría de la inoculación (McGuire, 1964) propone que la exposición a una forma atenuada de un ataque persuasivo genera resistencia frente al ataque completo. Roozenbeek y van der Linden (2019) la convirtieron en un juego activo: en Bad News, los jugadores producen noticias falsas con seis técnicas de manipulación, y una evaluación antes y después con unos 15 000 jugadores halló que las personas consideraban los titulares falsos menos fiables después de jugar. Scamboo aplica la misma lógica al fraude: los jugadores arman estafas a partir de técnicas con nombre, de modo que conocen cada técnica desde el lado del manipulador.',
        'Las 10 tácticas se corresponden con principios consolidados de la persuasión y de la vulnerabilidad ante las estafas, como la autoridad, la escasez, la prueba social y la reciprocidad (Cialdini, 2021), y la presión del tiempo, el comportamiento gregario, la amabilidad, y la necesidad y la codicia (Stajano & Wilson, 2011).',
        { list: [
          'Aprendizaje generativo y autoexplicación: contar cada estafa en voz alta obliga al jugador a relacionar una táctica con un rasgo humano (Chi et al., 1994; Fiorella & Mayer, 2016).',
          'Práctica de recuperación: cada estafa de un rival pide a cada jugador que recuerde qué táctica bloquea su carta de defensa (Roediger & Karpicke, 2006).',
          'Transferencia: cada táctica nueva va seguida de una breve nota “En la vida real” con un mensaje realista y el hábito de protección correspondiente, de modo que la experiencia, la reflexión y la aplicación siguen el ciclo de Kolb (1984).',
          'Empatía sin culpa: las víctimas son animales con rasgos humanos, y el demasiado confiado Búho Sabihondo (“A mí nunca me estafan”) también es vulnerable. A cualquiera lo pueden engañar.'
        ] }
      ] },
      { id: 'club', h: 'El club: un espacio para explorar antes de jugar', blocks: [
        'La mayoría de la gente no leerá un libro de reglas sobre estafas, pero sí curioseará en una sala interesante. El club funciona como una experiencia de marketing digital para el juego: primero despierta la curiosidad y luego la convierte en juego.',
        { list: [
          'Un objeto, una idea. Cada objeto luminoso contiene una parte del juego: el letrero de neón (qué es), la vitrina (los 10 trucos), el panel de pistas (las víctimas), el escudo (las defensas), el televisor (por qué importa), el libro de reglas y el cuaderno de diseño.',
          'Mira más de cerca, no hacia otro lado. Nada se abre en una ventana lateral: las fotos salen del panel de pistas, las cartas de defensa salen del escudo y las fichas salen de la vitrina, cada una ampliada junto a su carta; el libro de reglas y el cuaderno salen volando y se abren delante de ti con letra grande; “Por qué importa” se reproduce en el televisor como un breve reportaje de noticias, con narración, subtítulos y transcripción.',
          'Presencia social. Seis personajes estafadores deambulan por el club y hablan con su propia voz (“Esto es grave. Tiene que cooperar de inmediato.”). Los visitantes conocen a los personajes antes de encontrárselos en la mesa, y eligen a quién invitar.',
          'Aprender haciendo, incluso antes del juego. El teléfono que suena reproduce una breve llamada de estafa de uno de los habituales, distinto cada vez (un falso agente, un premio, una oferta relámpago, un nieto en apuros, soporte técnico, un romance): quien llama dice cada frase en voz alta, cada truco se ilumina cuando se usa y el visitante elige cómo responder.',
          'Pensar en voz alta. Antes de actuar, cada habitual se detiene y explica su razonamiento (“Lagarto Solitario cae con los Halagos. Después de esto aún me falta una más.”), luego lo que hace y luego cuenta su estafa, cada uno con su propia voz. Así el plan del estafador se hace visible, igual que un experto modela una estrategia en el aprendizaje cognitivo (Collins et al., 1989).',
          'Elección y autonomía. Los visitantes exploran en el orden que quieran y deciden cuándo sentarse, lo que favorece la motivación intrínseca (Ryan & Deci, 2000).',
          'Un camino sencillo para todos. Cada objeto también está en el menú, el menú funciona sin 3D y se abre automáticamente una versión sencilla cuando un dispositivo no puede mostrar 3D.',
          'Una videoguía del juego de mesa. La guía (unos tres minutos, en inglés, chino y español) enseña el juego de mesa real a partir de sus reglas, representado con las piezas reales: el tablero y las fichas impresos en 3D y las cartas impresas. Empieza con la idea central en dos planos (las fichas que recoges coinciden una a una con los puntos débiles de una víctima; una táctica de la carta de defensa de un rival bloquea la estafa) antes de cualquier detalle, y luego avanza en capítulos breves y numerados (las cartas, la preparación, tu turno, intentar una estafa, reglas clave, cómo ganar), con cada acción mostrada sobre un tablero de jugador vacío y con la parte de la que se habla resaltada. Esto sigue los principios de preentrenamiento, segmentación y señalización del aprendizaje multimedia (Mayer, 2009). Una voz en off grabada lee cada subtítulo sobre una música suave que nunca se detiene, para que quienes no pueden ver los subtítulos reciban igualmente cada paso (un botón cambia a solo música); debajo del video hay una transcripción. La mesa del propio club usa una versión más corta de las reglas para practicar los trucos; el libro de reglas explica qué cambia.',
          'Juega donde te sientas. No hay una pantalla de juego aparte: te sientas y el juego se reparte sobre la mesa del club, dispuesto como el tapete de juego de la edición impresa, con las cartas y las fichas impresas (las mismas ilustraciones que el kit que puedes descargar). Las fichas vuelan hacia quien las toma y las cartas de víctima se deslizan hacia quien las estafa, así que las reglas se ven, no solo se leen.',
          'De la pantalla a la mesa de la cocina. El expositor de Imprime y juega, un botón que siempre está en pantalla y el final de cada partida llevan al kit gratuito para imprimir en casa, porque el objetivo es que las familias jueguen juntas al juego de mesa real.',
          'Un mismo tablero, en la pantalla y en la mano. La mesa del club es la edición impresa en 3D, modelada a partir de sus piezas: el tablero de seis losetas, con un hueco, una hendidura para el dedo, un contorno en relieve y una etiqueta en braille para cada carta y cada ficha, y fichas de táctica que llevan su nombre en letras en relieve y en braille y un patrón de muescas en el borde, para poder distinguirlas al tacto. Los colores de las fichas siguen la paleta Okabe–Ito, que sigue siendo distinguible para jugadores con daltonismo (Okabe & Ito, 2008), y cada ficha también lleva su nombre, así que el color nunca es la única pista.'
        ] }
      ] },
      { id: 'adaptation', h: 'Del juego de mesa a la edición digital', blocks: [
        { table: [
          ['Juego de mesa', 'Edición digital', 'Motivo'],
          ['Los jugadores cuentan su estafa en voz alta como una historia breve', 'La frase de la estafa se construye para el jugador, aparece resaltada y se puede leer en voz alta', 'Conserva el momento de aprendizaje para quienes no pueden hablar, ver o escribir con facilidad'],
          ['Los rivales defienden o pasan por turnos, empezando por la izquierda del atacante', 'Se pregunta a las personas si quieren defender antes que a los jugadores virtuales; los bloqueos equivocados y los que se dejan pasar reciben retroalimentación', 'Cada aviso de defensa se convierte en un momento de práctica que un bot no puede quitar'],
          ['5 fichas por táctica', '7 fichas por táctica', 'Probado en más de 300 partidas simuladas: todas las partidas terminan y ninguna pieza se pierde ni se duplica nunca'],
          ['De 3 a 4 personas en una mesa', 'Un visitante contra entre 1 y 4 habituales del club (Amistoso, Normal, Astuto), en la mesa 3D o en una vista de lista accesible de la misma mesa', 'No hay nada que preparar; a los grupos se les invita a usar la edición Imprime y juega'],
          ['Cada jugador tiene 2 de las 20 cartas de defensa; cada una muestra 3 tácticas y bloquea una de ellas, y puede gastar un turno en cambiar una', 'Cada jugador tiene 1 carta de defensa, que bloquea si la estafa usa cualquiera de sus 3 tácticas; bloquear no cuesta fichas y no se cambian cartas', 'Menos decisiones a la vez mientras las tácticas son nuevas; las reglas completas están en la videoguía y en el kit Imprime y juega'],
          ['Los jugadores leen primero el libro de reglas', 'Tres pasos breves antes del primer turno, un recordatorio impreso en tu lado de la mesa y una pista para la siguiente jugada', 'Menos que leer al principio; la ayuda llega en el momento en que se necesita (Sweller, 1988)'],
          ['Las cartas de estafador se reparten al azar y quedan boca arriba', 'Los habituales del club juegan como ellos mismos; la carta de estafador del visitante sigue siendo un secreto elegido al azar', 'Los visitantes conocen a un personaje en la sala y se enfrentan a ese mismo personaje en la mesa'],
          ['Gana quien llegue primero a 10 puntos', 'Partida completa (10) o partida corta (6), además de “Terminar la partida ahora”', 'Cabe en una clase o en una sesión en un centro para personas mayores'],
          ['Quién empieza: quien haya recibido el mensaje de estafa más reciente', 'Los habituales responden ellos mismos a esa pregunta', 'Un paso menos antes de jugar; la pregunta se mantiene en las reglas impresas para romper el hielo']
        ] }
      ] },
      { id: 'access', h: 'Accesibilidad y diseño inclusivo', blocks: [
        'El diseño sigue el nivel AA de WCAG 2.2, las pautas del Diseño Universal para el Aprendizaje (DUA; CAST, 2024) y la investigación sobre diseño para personas mayores (Czaja et al., 2019).',
        { table: [
          ['Necesidad', 'Respuesta de diseño', 'Referencia'],
          ['Baja visión', 'Texto ampliable hasta el 200 % con un diseño que se reorganiza; Atkinson Hyperlegible como fuente predeterminada; modo de alto contraste; contraste de texto de al menos 4.5:1; áreas táctiles de 54 píxeles; contornos de foco bien visibles', 'WCAG 1.4.3, 1.4.4, 1.4.10, 2.4.7, 2.5.8'],
          ['Daltonismo', 'Cada táctica tiene un icono único y su nombre; el color nunca es la única pista; colores de los gráficos validados para deficiencias de la visión del color', 'WCAG 1.4.1'],
          ['Personas que usan lectores de pantalla', 'Todo el texto de las cartas y los paneles es texto real; la sala 3D tiene un menú completo y una versión sencilla; los eventos del juego se anuncian mediante regiones dinámicas (live regions); cuadros de diálogo que retienen el foco y lo devuelven al cerrarse', 'WCAG 1.3.1, 2.4.3, 4.1.2, 4.1.3'],
          ['Dislexia', 'Fuentes opcionales Lexend u OpenDyslexic; más espacio entre letras, palabras y líneas; frases cortas; texto alineado a la izquierda; lectura en voz alta en cada carta y cada pregunta', 'Guía de estilo de la BDA (2023); WCAG 1.4.12'],
          ['Personas mayores', 'Lenguaje claro; una acción a la vez; sin límites de tiempo (los jugadores virtuales pueden esperar a que se pulse “Continuar”); sin arrastrar y soltar; un menú que llega a todo sin pasar por la sala 3D', 'WCAG 2.2.1, 3.3; Czaja et al. (2019)'],
          ['Idioma', 'Inglés, chino simplificado y español en todo el juego, con voz en el idioma elegido', 'DUA: múltiples formas de representación'],
          ['Escucha', 'La lectura en voz alta elige la voz más natural que ofrece el dispositivo (las voces “Natural” de Edge, “Premium” o “Enhanced” de Apple, las voces de Google) y evita las que suenan robóticas; los visitantes pueden escuchar una muestra y elegir una voz; el texto se limpia de símbolos y se lee frase por frase', 'DUA: opciones para la percepción'],
          ['Sensibilidad al movimiento', 'Respeta el ajuste de movimiento reducido del dispositivo, con un interruptor en la aplicación', 'WCAG 2.3.3']
        ] },
        'Una nota sobre las fuentes: los estudios no han encontrado que OpenDyslexic mejore en promedio la velocidad ni la precisión de lectura (Wery & Diliberto, 2017), mientras que una tipografía sans serif clara y un buen espaciado sí ayudan (Rello & Baeza-Yates, 2013). Por eso el ajuste predefinido “Lectura más fácil” usa Lexend con espaciado amplio, y OpenDyslexic sigue disponible como opción personal.'
      ] },
      { id: 'ethics', h: 'Privacidad y ética', blocks: [
        { list: [
          'Todo se queda en el dispositivo del jugador. No hay cuentas, ni seguimiento, ni datos que se envíen a ninguna parte. Los nombres son opcionales.',
          'Jugar como estafador se enmarca en su propósito: cada estafa del juego termina con el hábito de protección que la detiene.',
          'Los ejemplos de la vida real usan patrones de estafa comunes y denunciados públicamente, y nunca personas reales ni la marca de organizaciones reales.'
        ] }
      ] },
      { id: 'next', h: 'Limitaciones y próximos pasos', blocks: [
        { list: [
          'Pruebas de usabilidad con personas mayores (sesiones de pensamiento en voz alta y la escala SUS, System Usability Scale) y con usuarios de lectores de pantalla en NVDA y VoiceOver.',
          'Un pequeño estudio de aprendizaje: comparar jugar con leer los mismos consejos, con una breve prueba antes, justo después y dos semanas más tarde.',
          'Juego en línea entre dispositivos, para que familias que viven en ciudades distintas puedan jugar juntas.',
          'Más idiomas (por ejemplo, coreano) y cartas de víctima creadas por los facilitadores a partir de estafas locales.'
        ] }
      ] },
      { id: 'refs', h: 'Referencias', blocks: [{ refs: REFS }] }
    ]
  };

  SB.notes = { en: en, zh: zh, es: es };
})(typeof window !== 'undefined' ? window : globalThis);
