/*
 * Scamboo Club — marketing content for the room (English / Simplified Chinese / Spanish).
 */
(function (root) {
  'use strict';
  var SB = (root.SB = root.SB || {});
  function L(en, zh, es) { return { en: en, zh: zh, es: es }; }

  /* What the regulars say while they wander (their catchphrase is added from data.js) */
  var LINES = {
    'yahooze': [L('Psst… feeling lucky tonight?', '嘘……今晚手气不错吧？', 'Psst… ¿te sientes con suerte esta noche?'), L('Tables are hot. Grab a seat before it’s too late!', '牌桌正热，再不坐就没位置啦！', 'Las mesas están que arden. ¡Siéntate antes de que sea tarde!'), L('I never pay a prize fee. I collect them.', '我从不交领奖费，我只收。', 'Yo nunca pago comisiones por un premio. Yo las cobro.')],
    'scamboo': [L('Everybody who’s anybody plays here.', '有头有脸的人都在这儿玩。', 'Aquí juega toda la gente importante.'), L('Only one seat left at the table!', '牌桌只剩最后一个位置！', '¡Solo queda un sitio en la mesa!'), L('Seen the glass case? Ten tricks, all classics.', '看过那个玻璃柜吗？十种骗术，全是经典。', '¿Has visto la vitrina? Diez trucos, todos clásicos.')],
    'sagi-sushi': [L('Between us… the phone is ringing for you.', '只告诉你……那部电话是打给你的。', 'Entre nosotros… el teléfono está sonando para ti.'), L('Don’t tell the others about the vault.', '别跟别人提那个保险柜。', 'No les cuentes a los demás lo de la caja fuerte.'), L('I’m whoever you need me to be.', '你需要我是谁，我就是谁。', 'Soy quien tú necesites que sea.')],
    'officer-whang': [L('Official business. Step away from the vault.', '公务在身，请离保险柜远一点。', 'Asunto oficial. Aléjate de la caja fuerte.'), L('I’m keeping an eye on that TV.', '我盯着那台电视呢。', 'Estoy vigilando esa tele.'), L('Cooperate now and nobody gets a fine.', '现在配合，谁都不会被罚款。', 'Coopera ahora y nadie recibirá una multa.')],
    'confidence-man': [L('Let me show you around. You can thank me later.', '我带你转转，以后再谢我。', 'Deja que te enseñe el club. Ya me lo agradecerás.'), L('The rulebook’s on the shelf. I’ve read it twice.', '规则书在书架上，我读了两遍。', 'El libro de reglas está en la estantería. Lo he leído dos veces.'), L('Need a favor? I’m always happy to help… first.', '需要帮忙？我总是乐意先帮你……', '¿Necesitas un favor? Siempre me encanta ayudar… primero.'), L('Trust me. I’m a professional.', '相信我，我是专业的。', 'Confía en mí. Soy un profesional.')],
    'perfect-lover-alex': [L('You have the kindest eyes in the whole club.', '你的眼睛是整个俱乐部里最温柔的。', 'Tienes los ojos más dulces de todo el club.'), L('Sit next to me at the table?', '待会儿牌桌上坐我旁边？', '¿Te sientas a mi lado en la mesa?'), L('I’ve never met anyone like you.', '我从没遇到过像你这样的人。', 'Nunca he conocido a nadie como tú.')]
  };
  var TIPS = [L('Click anything that glows.', '点任何会发光的东西。', 'Haz clic en todo lo que brille.'), L('The phone is ringing…', '电话在响……', 'El teléfono está sonando…'), L('Take a seat at the table to play.', '坐到牌桌边就能开始玩。', 'Siéntate a la mesa para jugar.')];

  function line(id) {
    var lang = SB.i18n.lang();
    var list = (LINES[id] || []).slice();
    var s = SB.data.scammer[id];
    if (s) list.push(s.quote);
    if (Math.random() < 0.18) list = TIPS;
    var pick = list[Math.floor(Math.random() * list.length)];
    return pick[lang] || pick.en;
  }

  /* The scam calls: each regular rings the club phone with their own scam */
  var CALLS = [
    { who: 'officer-whang',
      caller: L('Unknown number · “Officer Whang”', '未知号码 · “黄警官”', 'Número desconocido · “Agente Whang”'),
      lines: [
        { text: L('Hello? This is Officer Whang from the National Security Department.', '喂？我是国家安全部门的黄警官。', '¿Hola? Soy el Agente Whang, del Departamento de Seguridad Nacional.'), tactics: ['authority', 'falseIdentity'] },
        { text: L('Your bank account was used in a money-laundering case. A warrant is being issued right now.', '你的银行账户涉嫌一宗洗钱案，逮捕令正在签发。', 'Tu cuenta bancaria se usó en un caso de lavado de dinero. Ahora mismo se está emitiendo una orden de arresto.'), tactics: ['fear'] },
        { text: L('To clear your name, you must move your savings to a “safe account” within the next hour.', '为了证明清白，你必须在一小时内把存款转到“安全账户”。', 'Para limpiar tu nombre, tienes que pasar tus ahorros a una “cuenta segura” en la próxima hora.'), tactics: ['urgency'] },
        { text: L('This is a confidential investigation. Do not tell your family or your bank.', '这是保密调查，不许告诉家人和银行。', 'Es una investigación confidencial. No se lo digas a tu familia ni a tu banco.'), tactics: ['secrecy'] },
        { text: L('I’m sending a code to your phone. Read it to me so I can protect your account.', '我给你手机发个验证码，念给我听，我好保护你的账户。', 'Te voy a enviar un código al teléfono. Léemelo para que pueda proteger tu cuenta.'), tactics: ['authority', 'fear'] }
      ],
      choices: [
        { label: L('Hang up, then call the bank on the number printed on my card', '挂断，然后用银行卡背面的号码打给银行', 'Colgar y llamar al banco al número que viene impreso en mi tarjeta'), good: true,
          reply: L('Exactly. Real police and banks never ask you to move money or read out a code. Hanging up is always allowed.', '完全正确。真正的警察和银行从不要求你转账或念验证码。挂断永远是可以的。', 'Exacto. La policía y los bancos de verdad nunca te piden mover dinero ni leer un código en voz alta. Colgar siempre está permitido.') },
        { label: L('Read the code to the officer, just to be safe', '为了保险，把验证码念给警官', 'Leerle el código al agente, por si acaso'), good: false,
          reply: L('That code unlocks your account. Officer Whang used Authority, Fear, Urgency and Secrecy to rush you. Next time: hang up and call back on a number you trust.', '这个验证码能打开你的账户。黄警官用了冒充权威、恐吓威胁、制造紧迫和要求保密来催你。下次：挂断，再用你信得过的号码回拨。', 'Ese código abre tu cuenta. El Agente Whang usó Autoridad, Miedo, Urgencia y Secreto para meterte prisa. La próxima vez: cuelga y llama tú a un número de confianza.') },
        { label: L('Keep it secret, but ask a family member first', '先保密，但问一下家人', 'Guardar el secreto, pero preguntar antes a un familiar'), good: true,
          reply: L('Good instinct. Telling someone breaks the Secrecy trick. Then hang up and call the bank yourself.', '直觉不错。告诉别人就打破了“要求保密”这一招。然后挂断，自己打给银行。', 'Buen instinto. Contárselo a alguien rompe el truco del Secreto. Después cuelga y llama tú al banco.') }
      ],
      defense: L('Defenses that work: Refuse to Share OTP Code · Verify Identity · Ask a Friend', '管用的防御：拒绝透露验证码 · 核实身份 · 问问亲友', 'Defensas que funcionan: No compartas el código · Verifica la identidad · Consulta a un amigo') },

    { who: 'yahooze',
      caller: L('Unknown number · “Global Prize Center”', '未知号码 · “全球大奖中心”', 'Número desconocido · “Centro Mundial de Premios”'),
      lines: [
        { text: L('Congratulations! This is Yahooze from the Global Prize Center. You’ve won fifty thousand dollars!', '恭喜你！我是全球大奖中心的哟嚯！你中了五万美元！', '¡Felicidades! Soy Yahooze, del Centro Mundial de Premios. ¡Has ganado cincuenta mil dólares!'), tactics: ['moneyReward'] },
        { text: L('Your name was picked from millions of entries. There are only three winners this year!', '你的名字是从几百万人里抽出来的。今年只有三位中奖者！', 'Tu nombre salió entre millones de participantes. ¡Este año solo hay tres ganadores!'), tactics: ['scarcity'] },
        { text: L('To release your prize, you only need to pay a small processing fee of two hundred and ninety-nine dollars.', '想领奖，你只需要先付一笔299美元的小额手续费。', 'Para liberar tu premio, solo tienes que pagar una pequeña tarifa de gestión de doscientos noventa y nueve dólares.'), tactics: ['moneyReward'] },
        { text: L('But you must pay today, or the prize goes to the next winner.', '但今天必须付，不然奖金就给下一位中奖者了。', 'Pero tienes que pagar hoy, o el premio pasa al siguiente ganador.'), tactics: ['urgency'] },
        { text: L('The fastest way is gift cards. Buy them at any store and read me the numbers.', '最快的办法是买购物卡。随便哪家店都能买，把卡号念给我。', 'Lo más rápido son las tarjetas de regalo. Cómpralas en cualquier tienda y léeme los números.'), tactics: ['urgency'] }
      ],
      choices: [
        { label: L('Hang up. A real prize never asks me to pay first', '挂断。真正的奖品从不要求先付钱', 'Colgar. Un premio de verdad nunca me pide pagar antes'), good: true,
          reply: L('Right. Real lotteries and sweepstakes never charge a fee to collect a prize, and no real company asks to be paid in gift cards.', '没错。真正的抽奖从不收领奖手续费，也没有正规公司会要求用购物卡付款。', 'Así es. Las loterías y los sorteos de verdad nunca cobran por recoger un premio, y ninguna empresa seria pide que le paguen con tarjetas de regalo.') },
        { label: L('Pay the fee with gift cards. It’s a small price for fifty thousand dollars', '用购物卡付手续费，为了五万美元很划算', 'Pagar la tarifa con tarjetas de regalo. Es poco para cincuenta mil dólares'), good: false,
          reply: L('That money is gone: gift cards work like cash and can’t be traced. Yahooze used Money Reward and Urgency. Next time: if you have to pay to win, it’s a scam.', '这笔钱拿不回来了：购物卡就像现金，无法追踪。哟嚯！用了金钱利诱和制造紧迫。下次记住：要先付钱才能领奖，就是骗局。', 'Ese dinero ya no vuelve: las tarjetas de regalo son como dinero en efectivo y no se pueden rastrear. Yahooze usó Recompensa económica y Urgencia. La próxima vez: si tienes que pagar para ganar, es una estafa.') },
        { label: L('Ask for it in writing and look up the company myself', '要求书面通知，自己去查这家公司', 'Pedirlo por escrito y buscar yo la empresa'), good: true,
          reply: L('Good. Look the company up yourself, not with the number they gave you. You’ll find it doesn’t exist.', '很好。自己去查这家公司，不要用对方给的号码。你会发现它根本不存在。', 'Bien. Busca tú la empresa, sin usar el número que te dieron. Verás que no existe.') }
      ],
      defense: L('Defenses that work: Block Credit Card · Slow Down & Think · Fact Check', '管用的防御：冻结银行卡 · 停一停想一想 · 查证事实', 'Defensas que funcionan: Bloquea la tarjeta · Para y piensa · Comprueba los datos') },

    { who: 'scamboo',
      caller: L('Private number · “Flash Deals”', '隐藏号码 · “闪购特卖”', 'Número privado · “Ofertas Relámpago”'),
      lines: [
        { text: L('Hi! It’s Scamboo from Flash Deals. That phone everyone is talking about? Ninety percent off, just for our callers!', '嗨！我是闪购特卖的 Scamboo。大家都在抢的那款手机？只给接到电话的人打一折！', '¡Hola! Soy Scamboo, de Ofertas Relámpago. ¿Ese teléfono del que todo el mundo habla? ¡Con un noventa por ciento de descuento, solo por esta llamada!'), tactics: ['scarcity'] },
        { text: L('Ten thousand people bought one this morning. Look at all the five-star reviews!', '今天早上已经有一万人买了。你看那么多五星好评！', 'Diez mil personas lo compraron esta mañana. ¡Mira todas las reseñas de cinco estrellas!'), tactics: ['socialProof'] },
        { text: L('There are only two left in stock. Once they’re gone, they’re gone.', '库存只剩两台了，卖完就没了。', 'Solo quedan dos. Cuando se acaben, no habrá más.'), tactics: ['scarcity'] },
        { text: L('Just pay by bank transfer now, and I’ll hold one for you.', '现在用银行转账付款，我就给你留一台。', 'Paga ahora por transferencia bancaria y te guardo uno.'), tactics: ['urgency'] }
      ],
      choices: [
        { label: L('Check the shop’s website and reviews myself before paying', '付款前自己查一查这家店的网站和评价', 'Revisar yo la web y las reseñas de la tienda antes de pagar'), good: true,
          reply: L('Smart. Fake shops copy real logos and buy fake reviews. A price that seems too good to be true usually is.', '聪明。假网店会盗用真品牌的标志，还会刷假好评。好得不像真的，往往就不是真的。', 'Muy bien pensado. Las tiendas falsas copian logotipos reales y compran reseñas falsas. Si un precio parece demasiado bueno para ser verdad, seguramente no lo es.') },
        { label: L('Pay by bank transfer before they sell out', '赶紧转账，别被抢光了', 'Pagar por transferencia antes de que se agoten'), good: false,
          reply: L('Bank transfers are almost impossible to get back. Scamboo used Scarcity and Social Proof to make you rush. Next time: pay by credit card on a shop you found yourself.', '银行转账几乎追不回来。Scamboo 用了限量诱惑和从众心理逼你着急。下次：在你自己找到的商店用信用卡付款。', 'Una transferencia bancaria es casi imposible de recuperar. Scamboo usó Escasez y Prueba social para meterte prisa. La próxima vez: paga con tarjeta de crédito en una tienda que hayas encontrado tú.') },
        { label: L('Say no thanks. If I want a phone, I’ll buy it from a shop I know', '说不用了。要买手机，我会去熟悉的店买', 'Decir que no, gracias. Si quiero un teléfono, lo compraré en una tienda que conozco'), good: true,
          reply: L('Exactly. You decide where to shop, not the caller.', '完全正确。在哪里买东西由你决定，不由来电的人决定。', 'Exacto. Tú decides dónde comprar, no quien te llama.') }
      ],
      defense: L('Defenses that work: Fraud Caution Alert · Fact Check · Slow Down & Think', '管用的防御：防诈警报 · 查证事实 · 停一停想一想', 'Defensas que funcionan: Alerta de fraude · Comprueba los datos · Para y piensa') },

    { who: 'sagi-sushi',
      caller: L('Unknown number · “It’s me…”', '未知号码 · “是我呀……”', 'Número desconocido · “Soy yo…”'),
      lines: [
        { text: L('Grandma? Grandpa? It’s me… I can’t talk for long.', '奶奶？爷爷？是我呀……我不能说太久。', '¿Abuela? ¿Abuelo? Soy yo… No puedo hablar mucho.'), tactics: ['falseIdentity'] },
        { text: L('I had a car accident and I’m at the police station. I need money for bail.', '我出了车祸，现在在派出所，需要钱保释。', 'Tuve un accidente de tráfico y estoy en la comisaría. Necesito dinero para la fianza.'), tactics: ['fear'] },
        { text: L('Please don’t tell Mom and Dad. They’ll be so angry with me.', '千万别告诉爸妈，他们会气坏的。', 'Por favor, no se lo digas a mamá ni a papá. Se van a poner furiosos conmigo.'), tactics: ['secrecy'] },
        { text: L('A lawyer will call you. Send the money today, in cash or gift cards.', '等下会有律师给你打电话。今天就把钱寄过来，现金或者购物卡都行。', 'Te va a llamar un abogado. Manda el dinero hoy, en efectivo o en tarjetas de regalo.'), tactics: ['urgency'] }
      ],
      choices: [
        { label: L('Hang up and call my grandchild or their parents on the number I already have', '挂断，用我手机里存的号码打给孙子或他爸妈', 'Colgar y llamar a mi nieto o a sus padres al número que ya tengo'), good: true,
          reply: L('Right. A scammer can copy a voice, or simply guess. Calling back on a number you know breaks the disguise, and telling the family breaks the secrecy.', '没错。骗子可以模仿声音，或者干脆靠猜。用你知道的号码回拨就能拆穿伪装，告诉家人就打破了保密。', 'Así es. Un estafador puede imitar una voz, o simplemente adivinar. Llamar tú a un número que conoces rompe el disfraz, y contárselo a la familia rompe el secreto.') },
        { label: L('Send the money quickly. Family comes first', '赶紧寄钱，家人最重要', 'Mandar el dinero rápido. La familia es lo primero'), good: false,
          reply: L('Sagi-Sushi used False Identity and Secrecy to cut you off from the people who could warn you. Next time: ask something only your real grandchild would know, and call the family.', '诈欺寿司用冒充身份和要求保密，把你和能提醒你的人隔开了。下次：问一个只有真孙子才知道的问题，再打给家人。', 'Sagi-Sushi usó Identidad falsa y Secreto para alejarte de las personas que podían avisarte. La próxima vez: pregunta algo que solo tu nieto de verdad sabría, y llama a la familia.') },
        { label: L('Ask: “What was the name of our first dog?”', '问一句：“我们家第一条狗叫什么名字？”', 'Preguntar: “¿Cómo se llamaba nuestro primer perro?”'), good: true,
          reply: L('Good instinct. An impostor can’t answer a personal question. Then hang up and call your family yourself.', '直觉很好。冒充的人答不上私人问题。然后挂断，自己打给家人。', 'Buen instinto. Un impostor no puede responder una pregunta personal. Después cuelga y llama tú a tu familia.') }
      ],
      defense: L('Defenses that work: Verify Identity · Slow Down & Think · Ask a Friend', '管用的防御：核实身份 · 停一停想一想 · 问问亲友', 'Defensas que funcionan: Verifica la identidad · Para y piensa · Consulta a un amigo') },

    { who: 'confidence-man',
      caller: L('Unknown number · “Computer Security Center”', '未知号码 · “电脑安全中心”', 'Número desconocido · “Centro de Seguridad Informática”'),
      lines: [
        { text: L('Good afternoon. This is the Computer Security Center. Your computer has been sending us virus alerts.', '下午好，这里是电脑安全中心。你的电脑一直在给我们发送病毒警报。', 'Buenas tardes. Te llamamos del Centro de Seguridad Informática. Tu computadora nos está enviando alertas de virus.'), tactics: ['authority'] },
        { text: L('Don’t worry, I’m here to help. I’ll fix it for free, right now.', '别担心，我来帮你。我现在就免费帮你修好。', 'No te preocupes, estoy aquí para ayudarte. Te la arreglo gratis, ahora mismo.'), tactics: ['reciprocity'] },
        { text: L('Please install this small program so I can see your screen.', '请安装这个小程序，这样我能看到你的屏幕。', 'Por favor, instala este pequeño programa para que yo pueda ver tu pantalla.'), tactics: ['authority'] },
        { text: L('Oh no! I refunded you five thousand dollars by mistake instead of fifty. Please send the difference back, or I could lose my job.', '糟了！我本该退你50美元，却手滑退了5000美元。请把多出来的钱转回来，不然我会丢工作的。', '¡Ay, no! Por error te reembolsé cinco mil dólares en lugar de cincuenta. Por favor, devuélveme la diferencia, o podría perder mi trabajo.'), tactics: ['reciprocity', 'urgency'] }
      ],
      choices: [
        { label: L('Hang up. Real tech companies don’t call out of the blue', '挂断。正规的科技公司不会突然打来电话', 'Colgar. Las empresas de tecnología de verdad no llaman de la nada'), good: true,
          reply: L('Correct. Never let a stranger control your computer. If you’re worried, ask someone you trust or take it to a shop you know.', '正确。绝不要让陌生人控制你的电脑。担心的话，问问你信任的人，或者拿去熟悉的店里看看。', 'Correcto. Nunca dejes que un desconocido controle tu computadora. Si te preocupa, pregunta a alguien de confianza o llévala a una tienda que conozcas.') },
        { label: L('Install the program so he can fix it', '安装小程序，让他帮我修', 'Instalar el programa para que me la arregle'), good: false,
          reply: L('Now he can see everything, including your bank. Confidence Man used Authority and Reciprocity: a favor first, then a request. Next time: hang up, and never install software for a caller.', '现在他能看到你的一切，包括银行账户。老千先生用了冒充权威和小恩小惠：先帮个忙，再提要求。下次：挂断，绝不为来电的人安装软件。', 'Ahora puede verlo todo, incluso tu banco. Don Confianza usó Autoridad y Reciprocidad: primero un favor, luego una petición. La próxima vez: cuelga, y nunca instales programas porque te lo pida alguien por teléfono.') },
        { label: L('Check my bank account myself, without his program', '不用他的程序，自己登录银行查一下', 'Revisar yo mi cuenta del banco, sin su programa'), good: true,
          reply: L('Good. Log in yourself and you’ll see no refund was ever sent. The “refund” was a trick to make you feel you owe him.', '很好。你自己登录就会发现根本没有什么退款。“退款”只是让你觉得欠他人情的套路。', 'Bien. Entra tú en tu cuenta y verás que nunca hubo ningún reembolso. El “reembolso” era un truco para que sintieras que le debes algo.') }
      ],
      defense: L('Defenses that work: Two-Factor Authentication · Ask a Friend · Verify Identity', '管用的防御：双重验证 · 问问亲友 · 核实身份', 'Defensas que funcionan: Verificación en dos pasos · Consulta a un amigo · Verifica la identidad') },

    { who: 'perfect-lover-alex',
      caller: L('Overseas number · “Alex ♥”', '海外号码 · “Alex ♥”', 'Número del extranjero · “Alex ♥”'),
      lines: [
        { text: L('Hi, my love! It’s Alex. I’ve been thinking about you all day.', '嗨，亲爱的！我是 Alex，我一整天都在想你。', '¡Hola, mi amor! Soy Alex. Llevo todo el día pensando en ti.'), tactics: ['flattery'] },
        { text: L('You’re the only one who really understands me.', '只有你真正懂我。', 'Eres la única persona que de verdad me entiende.'), tactics: ['flattery'] },
        { text: L('I’m stuck at an airport abroad, and my bank card stopped working.', '我被困在国外的机场了，银行卡也用不了了。', 'Estoy en un aeropuerto en el extranjero sin poder volver, y mi tarjeta del banco dejó de funcionar.'), tactics: ['falseIdentity'] },
        { text: L('Could you send me two thousand dollars for the ticket? I’ll pay you back as soon as we finally meet.', '你能先给我转两千美元买机票吗？等我们终于见面，我马上还你。', '¿Podrías mandarme dos mil dólares para el vuelo? Te los devuelvo en cuanto por fin nos veamos.'), tactics: ['reciprocity'] },
        { text: L('Please don’t tell your family about us yet. They wouldn’t understand.', '先别把我们的事告诉家人，他们不会理解的。', 'Por favor, no le cuentes todavía a tu familia lo nuestro. No lo entenderían.'), tactics: ['secrecy'] }
      ],
      choices: [
        { label: L('Say no, and tell a friend or family member about Alex', '拒绝，并把 Alex 的事告诉朋友或家人', 'Decir que no, y contarle lo de Alex a un amigo o a un familiar'), good: true,
          reply: L('That’s the best move. Someone you have never met in person who asks for money is the classic romance scam. Talking to people you trust breaks the spell.', '这是最好的做法。从没见过面却开口要钱，就是典型的杀猪盘。和你信任的人聊聊，就能打破这个魔咒。', 'Es lo mejor que puedes hacer. Alguien a quien nunca has visto en persona y que te pide dinero: es la típica estafa romántica. Hablar con gente de confianza rompe el hechizo.') },
        { label: L('Send the money. Alex loves me', '转钱给他，Alex 是爱我的', 'Mandar el dinero. Alex me quiere'), good: false,
          reply: L('Alex used Flattery and False Identity, and Secrecy to keep you alone. Next time: never send money to someone you’ve only met online, however real it feels.', 'Alex 用了甜言蜜语和冒充身份，还用保密让你孤立无援。下次：不管感觉多真，都不要给只在网上认识的人转钱。', 'Alex usó Halagos e Identidad falsa, y el Secreto para alejarte de los demás. La próxima vez: nunca mandes dinero a alguien que solo conoces por internet, por muy real que parezca.') },
        { label: L('Ask for a live video call first', '先要求视频通话', 'Pedir primero una videollamada en vivo'), good: true,
          reply: L('Good test. Romance scammers always have an excuse not to show their face. Then talk to someone you trust.', '好办法。网恋骗子总有理由不露脸。然后再和你信任的人聊聊。', 'Buena prueba. Los estafadores del amor siempre tienen una excusa para no mostrar la cara. Después habla con alguien de confianza.') }
      ],
      defense: L('Defenses that work: Report & Block · Verify Identity · Ask a Friend', '管用的防御：举报拉黑 · 核实身份 · 问问亲友', 'Defensas que funcionan: Denuncia y bloquea · Verifica la identidad · Consulta a un amigo') }
  ];
  var CALL = CALLS[0];
  CALLS.forEach(function (c) { c.question = L('What do you do?', '你会怎么做？', '¿Qué haces?'); });

  var STEPS = [1, 2, 3, 4, 5, 6];

  SB.clubContent = { LINES: LINES, TIPS: TIPS, line: line, CALL: CALL, CALLS: CALLS, STEPS: STEPS };
})(typeof window !== 'undefined' ? window : globalThis);
