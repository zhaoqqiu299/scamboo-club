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
    'Czaja, S. J., Boot, W. R., Charness, N., & Rogers, W. A. (2019). Designing for older adults: Principles and creative human factors approaches (3rd ed.). CRC Press.',
    'Federal Bureau of Investigation, Internet Crime Complaint Center. (2026). 2025 Internet Crime Report.',
    'Federal Trade Commission. (2026). Protecting older consumers 2025–2026: A report of the Federal Trade Commission.',
    'Fiorella, L., & Mayer, R. E. (2016). Eight ways to promote generative learning. Educational Psychology Review, 28(4), 717–741.',
    'Hake, R. R. (1998). Interactive-engagement versus traditional methods: A six-thousand-student survey of mechanics test data for introductory physics courses. American Journal of Physics, 66(1), 64–74.',
    'Kolb, D. A. (1984). Experiential learning: Experience as the source of learning and development. Prentice Hall.',
    'McGuire, W. J. (1964). Inducing resistance to persuasion: Some contemporary approaches. Advances in Experimental Social Psychology, 1, 191–229.',
    'Rello, L., & Baeza-Yates, R. (2013). Good fonts for dyslexia. Proceedings of the 15th International ACM SIGACCESS Conference on Computers and Accessibility (ASSETS ’13).',
    'Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term retention. Psychological Science, 17(3), 249–255.',
    'Roozenbeek, J., & van der Linden, S. (2019). Fake news game confers psychological resistance against online misinformation. Palgrave Communications, 5, 65.',
    'Stajano, F., & Wilson, P. (2011). Understanding scam victims: Seven principles for systems security. Communications of the ACM, 54(3), 70–75.',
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
