/*
 * Scamboo! Digital — interface text in English and Simplified Chinese.
 * t('key', {param}) returns the current language, falling back to English.
 * Plain language, short sentences, no jargon (written for older adults and
 * readers with dyslexia; tactic/card content lives in core/data.js).
 */
(function (root) {
  'use strict';
  var SB = (root.SB = root.SB || {});

  var en = {
    'app.name': 'Scamboo!',
    'app.tagline1': 'Think like a scammer.',
    'app.tagline2': 'Learn to defend.',
    'app.skip': 'Skip to main content',

    'nav.home': 'Home', 'nav.guide': 'Tactic guide', 'nav.rules': 'How to play', 'nav.comfort': 'Reading & display',
    'nav.about': 'Design notes', 'nav.educators': 'For educators', 'nav.menu': 'Menu', 'nav.close': 'Close',
    'nav.back': 'Back', 'nav.next': 'Next', 'nav.continue': 'Continue', 'nav.done': 'Done', 'nav.start': 'Start',
    'lang.switch': 'Language', 'lang.en': 'English', 'lang.zh': '中文',

    'home.lead': 'A card game about the tricks scammers use, and how to stop them.',
    'home.body': 'You play a scammer. Read each victim’s weak spot, collect the right tricks, and pitch your scam out loud. The other players try to block you with real-life defenses. By playing the scammer, you learn to spot the tricks when they are used on you.',
    'home.play': 'Play', 'home.how': 'How to play', 'home.guide': 'Scam tactic guide', 'home.comfort': 'Reading & display', 'home.educators': 'For educators & reviewers',
    'home.modes': 'Play alone against friendly computer players, or pass one device around with 2–5 people.',
    'home.factTitle': 'Why this matters',
    'home.fact1': 'People aged 60 and over reported $7.7 billion in losses to the FBI in 2025.',
    'home.fact1src': 'FBI Internet Crime Complaint Center, 2025 Internet Crime Report',
    'home.fact2': 'Adults 60+ told the FTC they lost over $3 billion to fraud in 2025, and most fraud is never reported.',
    'home.fact2src': 'Federal Trade Commission, Protecting Older Consumers 2025–2026',
    'home.resume': 'Continue your game',

    'comfort.title': 'Make it comfortable',
    'comfort.lead': 'Choose what helps you. The page changes right away, so you can see the difference. You can change this any time with the “Aa” button.',
    'comfort.bigger': 'Bigger text', 'comfort.biggerDesc': 'Makes all the words larger.',
    'comfort.contrast': 'High contrast', 'comfort.contrastDesc': 'Black and white with strong outlines.',
    'comfort.reading': 'Easier reading', 'comfort.readingDesc': 'A clearer font with more space between letters and lines.',
    'comfort.voice': 'Read aloud to me', 'comfort.voiceDesc': 'The game speaks what happens. You can also press any speaker button.',
    'comfort.relaxed': 'Relaxed pace', 'comfort.relaxedDesc': 'Computer players wait until you press Continue.',
    'comfort.preview': 'Preview', 'comfort.sample': 'I’m going to scam Lonely Lizard using Flattery and False Identity, because this victim desperately needs love and attention.',
    'comfort.more': 'More options', 'comfort.go': 'Looks good',

    'set.title': 'Reading & display', 'set.text': 'Text size', 'set.theme': 'Colors', 'set.themeSystem': 'Match my device', 'set.themeLight': 'Light', 'set.themeDark': 'Dark',
    'set.contrast': 'High contrast', 'set.font': 'Font', 'set.fontAtkinson': 'Atkinson Hyperlegible (clear, for low vision)', 'set.fontLexend': 'Lexend (easy reading)', 'set.fontDyslexic': 'OpenDyslexic', 'set.fontSystem': 'My device’s font',
    'set.spacing': 'Extra spacing between letters, words and lines', 'set.voice': 'Read game events aloud', 'set.rate': 'Speaking speed', 'set.rateSlow': 'Slow', 'set.rateNormal': 'Normal',
    'set.noVoice': 'This browser cannot read aloud. Your device’s screen reader still works.',
    'set.motion': 'Reduce movement', 'set.pace': 'Computer players', 'set.paceStep': 'Wait for me (press Continue)', 'set.paceSlow': 'Slow', 'set.paceNormal': 'Normal', 'set.paceFast': 'Fast',
    'set.coach': 'Show helpful tips during the game', 'set.realLife': '“In real life” explanations', 'set.realFirst': 'First time each trick appears', 'set.realAlways': 'Every time', 'set.realOff': 'Off',
    'set.defensePrompt': 'When others try a scam', 'set.defAlways': 'Always ask me to check my Defense Card', 'set.defCan': 'Only ask when my card can block it',
    'set.sound': 'Sound effects', 'set.on': 'On', 'set.off': 'Off', 'set.reset': 'Reset to standard',

    'setup.title': 'Set up the game', 'setup.players': 'Players', 'setup.playersHelp': '2 to 5 players. Computer players fill any seats without a person.',
    'setup.you': 'You', 'setup.person': 'Person', 'setup.computer': 'Computer', 'setup.name': 'Name', 'setup.level': 'Computer skill',
    'setup.easy': 'Friendly', 'setup.normal': 'Normal', 'setup.clever': 'Clever', 'setup.add': 'Add a player', 'setup.remove': 'Remove {name}',
    'setup.seat': 'Player {n}', 'setup.length': 'Game length', 'setup.short': 'Short game: first to 6 points (about 10 minutes)', 'setup.full': 'Full game: first to 10 points (about 20 minutes)',
    'setup.trading': 'Trading at the end of each round', 'setup.tradingHelp': 'Swap tactic chips with other players. Optional.',
    'setup.check': 'Measure what I learn', 'setup.checkHelp': 'A 3-minute “Scam Radar” check before and after the game, so you can see the difference.',
    'setup.start': 'Start', 'setup.passPlay': 'With more than one person, you will pass the device so each person can see their secret cards.',
    'setup.defaultName': 'You', 'setup.personName': 'Player {n}',

    'first.title': 'Who goes first?', 'first.rule': 'The rule: the player who most recently received a scam message goes first.',
    'first.q': '{name}, when did you last get a scam message, call or email?',
    'first.0': 'Today', 'first.1': 'This week', 'first.2': 'This month', 'first.3': 'Longer ago', 'first.4': 'I can’t remember',
    'first.bot': '{name} (computer): {when}', 'first.goes': '{name} goes first!',

    'check.preTitle': 'Scam Radar check: before you play', 'check.postTitle': 'Scam Radar check: after you play',
    'check.preLead': '10 quick questions and 1 about how sure you feel. It takes about 3 minutes.',
    'check.postLead': 'Same kinds of questions, new examples. Then you will see what changed.',
    'check.reassure': 'This is not a test of you. There are no trick questions. If you don’t know, choose “Not sure”.',
    'check.forPlayer': 'For {name}', 'check.start': 'Start the check', 'check.skip': 'Skip the check',
    'check.progress': 'Question {n} of {total}', 'check.spot': 'Spot it', 'check.name': 'Name the trick', 'check.respond': 'What would you do?',
    'check.spotQ': 'Is this message a scam, or is it safe?', 'check.nameQ': 'Which trick is the highlighted part using?', 'check.respondQ': 'What is the safest thing to do?',
    'check.scam': 'Scam', 'check.safe': 'Safe', 'check.unsure': 'Not sure',
    'check.confQ': 'How sure are you that you could spot a scam message?',
    'check.conf1': 'Not sure at all', 'check.conf2': 'A little sure', 'check.conf3': 'Somewhat sure', 'check.conf4': 'Quite sure', 'check.conf5': 'Very sure',
    'check.intentQ': 'Next time a message feels suspicious, what will you do? Choose all that apply.',
    'check.enjoyQ': 'How much did you enjoy playing?', 'check.enjoy1': 'Not at all', 'check.enjoy3': 'It was OK', 'check.enjoy5': 'A lot',
    'check.reflectQ': 'In your own words, what is one thing you learned? (optional)',
    'check.thanksPre': 'Thank you! Your answers are saved. We will compare them after the game.',
    'check.finish': 'See my results', 'check.channel.sms': 'Text message', 'check.channel.call': 'Phone call', 'check.channel.email': 'Email', 'check.channel.social': 'Social media message', 'check.channel.letter': 'Letter',
    'check.from': 'From:',

    'tour.title': 'How to play', 'tour.offer': 'New to Scamboo? See the rules in 6 short steps.', 'tour.show': 'Show me', 'tour.skip': 'I know how to play',
    'tour.step': 'Step {n} of {total}',
    'tour.1t': 'You are a scammer', 'tour.1b': 'Everyone plays a scammer. Scam victims to win points. The first player to reach the target score wins.',
    'tour.2t': 'Read the victims', 'tour.2b': 'Five victims are always on the table. Each card shows the victim’s weak spot, the tricks they fall for, and how many points they are worth. “×2” means you need two of that trick.',
    'tour.3t': 'Collect tactic chips', 'tour.3b': 'On your turn, do ONE thing: take 3 different tactic chips, or take 2 of the same, or try a scam. You can hold up to 10 chips.',
    'tour.4t': 'Your Scammer Card', 'tour.4b': 'Your secret Scammer Card gives you 2 tricks for free, every time. You never need chips for those.',
    'tour.5t': 'Pitch your scam', 'tour.5b': 'When you have every trick a victim needs, pitch your scam out loud: “I’m going to scam [name] using [tricks] because this victim [weak spot].”',
    'tour.6t': 'Block with real defenses', 'tour.6b': 'Each player has one secret Defense Card. It blocks one trick, the way it works in real life. If it matches any trick in a scam, you can stop it. Then you draw a new card.',

    'deal.title': 'Your secret cards', 'deal.for': '{name}, these are your secret cards.', 'deal.keep': 'Keep them secret from the other players.',
    'deal.scammer': 'Your Scammer Card', 'deal.scammerHelp': 'These 2 tricks are always yours. You never need chips for them.',
    'deal.defense': 'Your Defense Card', 'deal.defenseHelp': 'Use it to block another player’s scam that uses {tactic}.', 'deal.ok': 'Got it',

    'hand.title': 'Pass the device to {name}', 'hand.body': 'Other players, please look away. {name} will see secret cards.', 'hand.ready': 'I am {name}, show me',

    'game.round': 'Round {n}', 'game.goal': 'First to {n} points', 'game.turnOf': '{name}’s turn', 'game.yourTurn': 'Your turn, {name}',
    'game.victims': 'Victims on the table', 'game.deckLeft': '{n} cards left in the victim pile', 'game.supply': 'Tactic chip supply',
    'game.supplyLeft': '{n} left', 'game.players': 'Players', 'game.log': 'What happened', 'game.logEmpty': 'Game events will appear here.',
    'game.mat': 'Your mat', 'game.matOf': '{name}’s mat', 'game.chips': 'Your chips', 'game.chipCount': '{n} of 10 chips', 'game.noChips': 'No chips yet.',
    'game.score': 'Score', 'game.points': '{n} points', 'game.points1': '{n} point', 'game.point': '{n} point', 'game.victimsWon': 'Victims scammed', 'game.none': 'None yet',
    'game.hiddenScammer': 'Scammer Card is secret', 'game.hiddenDefense': 'Defense Card is secret', 'game.you': 'you', 'game.computer': 'computer',
    'game.chooseOne': 'Choose ONE action:', 'game.collect3': 'Take 3 different chips', 'game.collect3Help': 'Pick 3 different tactics from the supply.',
    'game.collect2': 'Take 2 matching chips', 'game.collect2Help': 'Take 2 of the same tactic (at least 2 must be left).',
    'game.attempt': 'Try a scam', 'game.attemptHelp': 'Pick a victim whose tricks you have.', 'game.attemptReady': '{n} victims are ready to scam', 'game.attemptReady1': '1 victim is ready to scam', 'game.attemptNone': 'You don’t have all the tricks for any victim yet.',
    'game.pick3': 'Choose 3 different tactics. Selected: {n} of {max}.', 'game.pick2': 'Choose 1 tactic to take 2 of it.', 'game.take': 'Take these chips', 'game.cancel': 'Back',
    'game.pickVictim': 'Choose a victim to scam. Ready victims have a green check.',
    'game.ready': 'Ready to scam', 'game.needs': 'You still need: {list}', 'game.scamThis': 'Scam {name}', 'game.vulnerable': 'Falls for', 'game.worth': 'Worth',
    'game.plan': 'Plan your scam', 'game.planCard': 'from your Scammer Card (free)', 'game.planChip': 'chip(s) you will spend', 'game.pitchIntro': 'Now pitch it out loud:',
    'game.pitch': 'Pitch the scam', 'game.mustReturn': 'You have {total} chips. The limit is 10. Choose {n} chip(s) to put back.', 'game.returnSel': 'Put back: {n} of {max}', 'game.returnBtn': 'Put these back',
    'game.waiting': '{name} is thinking…', 'game.botStep': 'Continue', 'game.endNow': 'End the game now', 'game.endConfirm': 'End the game now? The player with the most points wins.', 'game.endYes': 'Yes, end it', 'game.endNo': 'Keep playing',
    'game.hint': 'Tip', 'game.hintReady': 'You can scam {name} right now. Choose “Try a scam”.',
    'game.hintNeed': '{name} is worth {pts}. You still need {list}.', 'game.hintCard': 'Your Scammer Card already gives you {list}.',
    'game.permanent': 'Always yours', 'game.revealed': 'Revealed: {name}', 'game.secret': 'Secret',
    'game.supplyBtn': '{tactic}: {n} left. Select', 'game.selected': 'selected',

    'def.title': 'Scam attempt!', 'def.trying': '{name} is trying to scam {victim} using:', 'def.yourCard': 'Your secret Defense Card',
    'def.protects': 'Protects against', 'def.q': 'Can your card stop this scam?', 'def.block': 'Block it with {card}', 'def.let': 'Let it go',
    'def.mismatch': 'Your card protects against {tactic}. This scam doesn’t use {tactic}, so your card can’t block it.',
    'def.missed': 'You could have blocked this! Your {card} card protects against {tactic}, and this scam used {tactic}.',
    'def.say': 'Say it out loud:', 'def.checking': 'Other players are checking their Defense Cards…',

    'out.blocked': 'Scam blocked!', 'out.scammed': 'Scammed!', 'out.blockedBy': '{blocker} used {card} to protect against {tactic}.',
    'out.safe': '{victim} is safe and goes to the bottom of the victim pile.', 'out.scored': '{name} scammed {victim} and scored {pts}.',
    'out.youScored': 'You scammed {victim} and scored {pts}!', 'out.youBlocked': 'You blocked the scam!', 'out.nobody': 'Nobody could block it.',
    'out.chipsBack': 'The chips used go back to the supply.', 'out.realLife': 'In real life', 'out.realScam': 'This card is based on: {scam}',
    'out.tacticTip': 'What to do:', 'out.sounds': 'It sounds like:',

    'trade.title': 'Trading time (optional)', 'trade.lead': 'Round {n} is over. Players may swap tactic chips on any terms both agree to. No one can go over 10 chips.',
    'trade.with': 'Trade with', 'trade.give': 'You give', 'trade.get': 'You get', 'trade.propose': 'Offer this trade', 'trade.done': 'Finish trading',
    'trade.none': 'Choose chips to give and chips to get.', 'trade.offerTo': '{from} offers {to} a trade:', 'trade.gives': '{name} gives', 'trade.accept': 'Accept', 'trade.decline': 'No thanks',
    'trade.accepted': '{to} accepted the trade.', 'trade.declined': '{to} said no thanks.', 'trade.why.winning': '{name}: “I won’t help you win!”', 'trade.why.needs': '{name}: “I need those chips.”', 'trade.why.nogain': '{name}: “That doesn’t help me.”',
    'trade.err.over-limit': 'That trade would put someone over 10 chips.', 'trade.err.they-lack': 'They don’t have those chips.', 'trade.err.not-owned': 'You don’t have those chips.', 'trade.err.empty-trade': 'Choose at least one chip.',
    'trade.forPerson': 'Pass the device to {to} to answer.',

    'log.start': '{name} goes first.', 'log.turn': '{name}’s turn.', 'log.collected': '{name} took {list}.', 'log.returned': '{name} put back {list}.',
    'log.attempt': '{name} tries to scam {victim}!', 'log.revealed': '{name} is {scammer}!', 'log.pass': '{name} did not block.', 'log.mismatch': '{name}’s card could not block it.',
    'log.blocked': '{blocker} blocked it with {card}. {victim} is safe.', 'log.scammed': '{name} scammed {victim} (+{pts}).', 'log.round': 'Round {n} is over.',
    'log.trade': '{from} and {to} traded.', 'log.tradeNo': '{to} declined {from}’s trade.', 'log.over': 'Game over!', 'log.passed': '{name} could not do anything and passed.',
    'log.newVictim': 'New victim: {victim}.',

    'pitch.scam': 'I’m going to scam {victim} using {tactics}, because this victim {because}.',
    'pitch.defend': 'I am going to {card} to protect against {tactic}.',
    'list.and': ' and ', 'list.comma': ', ',

    'over.title': 'Game over', 'over.wins': '{name} wins!', 'over.tie': 'It’s a tie: {names}!', 'over.youWin': 'You win, {name}!',
    'over.reason.ended': 'The game was ended early.', 'over.reason.noVictims': 'There are no victims left.', 'over.reason.maxRounds': 'Time is up after many rounds.',
    'over.scores': 'Final scores', 'over.yourGame': 'Your game in numbers', 'over.attempts': 'Scams you tried', 'over.successes': 'Scams that worked', 'over.blocks': 'Scams you blocked',
    'over.saved': 'Points you saved from rivals', 'over.missed': 'Blocks you missed', 'over.toCheck': 'Take the after-game check', 'over.again': 'Play again', 'over.home': 'Home',
    'over.lesson': 'The tricks you met today', 'over.lessonBody': 'Every trick you used or blocked is one you can now spot in a real message.',

    'res.title': 'Your Scam Radar: before and after', 'res.for': 'Results for {name}', 'res.score': 'Score', 'res.before': 'Before', 'res.after': 'After', 'res.change': 'Change',
    'res.outOf': '{n} of {max}', 'res.gain': 'Learning gain', 'res.gainHelp': 'How much of the room to improve you used: (after − before) ÷ (10 − before).',
    'res.skills': 'Skill by skill', 'res.skill.spot': 'Spot the scam', 'res.skill.name': 'Name the trick', 'res.skill.respond': 'Choose a safe response',
    'res.conf': 'How sure you felt', 'res.calib': 'Confidence and accuracy',
    'res.calib.over': 'Careful: you felt more sure than your answers showed. Scammers count on confident people letting their guard down.',
    'res.calib.under': 'You know more than you think! Your answers were better than your confidence.', 'res.calib.ok': 'Your confidence matched your answers well.',
    'res.discern': 'Telling scams from safe messages', 'res.discernBody': 'Scams caught: {hits} of 2 · Safe messages trusted: {safe} of 2',
    'res.review': 'Review the after-game answers', 'res.yourAnswer': 'Your answer: {a}', 'res.correct': 'Correct', 'res.wrong': 'Not quite', 'res.right': 'Best answer: {a}',
    'res.intent': 'Your plan for next time', 'res.takeaways': 'Three habits that stop most scams',
    'res.tk1': 'Slow down. Pressure and deadlines are the scammer’s tool.', 'res.tk2': 'Check through another channel. Call back on a number you already trust.', 'res.tk3': 'Never share codes, passwords or gift-card numbers.',
    'res.copy': 'Copy my results', 'res.copied': 'Copied. You can paste your results into an email or a document.', 'res.copyFail': 'Copying is blocked here. The results are selected below: press Ctrl+C (or ⌘+C) to copy.',
    'res.download': 'Download results (CSV)', 'res.print': 'Print certificate', 'res.cert': 'Scam Defender', 'res.certBody': '{name} practiced spotting {n} scam tactics and blocking them with real-life defenses.',
    'res.noPre': 'You skipped the before-game check, so there is nothing to compare. Next time, keep “Measure what I learn” on.',
    'res.next': 'Next player’s results', 'res.saved': 'Results are saved on this device only.',

    'edu.title': 'For educators & reviewers', 'edu.lead': 'Results from sessions played on this device. Nothing is sent anywhere.',
    'edu.sessions': 'Sessions', 'edu.avgBefore': 'Average before', 'edu.avgAfter': 'Average after', 'edu.avgGain': 'Average learning gain', 'edu.improved': 'Players who improved',
    'edu.bySkill': 'Average score by skill, before vs after', 'edu.table': 'All sessions', 'edu.date': 'Date', 'edu.player': 'Player', 'edu.form': 'Forms', 'edu.empty': 'No completed sessions yet. Finish a game with “Measure what I learn” turned on, and the results appear here.',
    'edu.copy': 'Copy all as CSV', 'edu.download': 'Download CSV', 'edu.clear': 'Delete all saved results', 'edu.clearConfirm': 'Delete all saved results on this device? This cannot be undone.', 'edu.clearYes': 'Delete', 'edu.clearNo': 'Cancel', 'edu.cleared': 'All saved results were deleted.',
    'edu.sample': 'Load example data', 'edu.sampleNote': 'Example data (not real players)', 'edu.plan': 'Running a session', 'edu.notes': 'Read the design notes',
    'edu.plan1': 'Before (3 min): players take the “Scam Radar” check. No feedback yet.',
    'edu.plan2': 'Play (10–20 min): one device per group, or each person against computer players.',
    'edu.plan3': 'After (3 min): the parallel check, then the before-and-after results.',
    'edu.plan4': 'Talk (5 min): “Which trick have you seen in real life? Which defense will you use first?”',

    'guide.title': 'Scam tactic guide', 'guide.lead': 'The 10 tricks in Scamboo are the same ones real scammers use. Learn to spot them, and the matching defense.',
    'guide.tactics': 'The 10 tricks', 'guide.scammers': 'The 6 scammers', 'guide.victims': 'The 18 victims', 'guide.example': 'Example', 'guide.sounds': 'Red-flag words', 'guide.do': 'What to do', 'guide.defense': 'Defense card',
    'guide.realWorld': 'In real life', 'guide.signature': 'Signature tricks', 'guide.chipArt': 'Board game chip',

    'rules.title': 'How to play', 'rules.full': 'All the rules', 'rules.digital': 'What is different in the digital edition',
    'rules.d1': 'The computer keeps track of chips, cards and points, so nothing can be miscounted.',
    'rules.d2': 'The printed rules do not say how many chips there are. This edition uses 7 of each tactic.',
    'rules.d3': 'People are asked to defend before computer players, so a person never misses a chance to practice blocking.',
    'rules.d4': 'A short game (6 points) is offered for classes and groups with less time.',
    'rules.d5': 'After a scam, an “In real life” note explains how that trick appears in real scams.',
    'rules.d6': 'Scammer Cards stay secret until the player uses one of its tricks.',
    'rules.r1': 'Setup: 5 victims face up; each player gets 1 secret Scammer Card and 1 secret Defense Card.',
    'rules.r2': 'The player who most recently received a scam message goes first. Turns go clockwise.',
    'rules.r3': 'On your turn do ONE action: take 3 different chips, take 2 matching chips (only if at least 2 are left), or attempt a scam.',
    'rules.r4': 'You may hold at most 10 chips at the end of your turn. Scammer Card tricks don’t count.',
    'rules.r5': 'To attempt a scam you need every trick the victim lists, using chips and your Scammer Card. Pitch it out loud.',
    'rules.r6': 'Any other player may block with a Defense Card that matches ONE of the tricks used. One valid card blocks the whole scam.',
    'rules.r7': 'Blocked: the victim goes to the bottom of the pile and is replaced; the chips used go back; the defender draws a new Defense Card.',
    'rules.r8': 'Success: take the victim card and its points; the chips used go back; a new victim is drawn.',
    'rules.r9': 'At the end of each round, players may trade chips on any terms both agree to.',
    'rules.r10': 'The first player to reach the target score wins.',

    'about.title': 'Design notes',
    'common.readAloud': 'Read aloud', 'common.stop': 'Stop reading', 'common.points': 'points', 'common.chips': 'chips', 'common.close': 'Close', 'common.yes': 'Yes', 'common.no': 'No',
    'common.exampleData': 'Example', 'common.loading': 'Loading…', 'common.or': 'or'
  };

  var zh = {
    'app.name': 'Scamboo!',
    'app.tagline1': '像骗子一样思考，',
    'app.tagline2': '学会保护自己。',
    'app.skip': '跳到主要内容',

    'nav.home': '首页', 'nav.guide': '骗术图鉴', 'nav.rules': '玩法说明', 'nav.comfort': '阅读与显示',
    'nav.about': '设计说明', 'nav.educators': '教育者专区', 'nav.menu': '菜单', 'nav.close': '关闭',
    'nav.back': '返回', 'nav.next': '下一步', 'nav.continue': '继续', 'nav.done': '完成', 'nav.start': '开始',
    'lang.switch': '语言', 'lang.en': 'English', 'lang.zh': '中文',

    'home.lead': '一款关于骗子套路、以及如何识破它们的卡牌游戏。',
    'home.body': '你来扮演骗子：看清每位“受害者”的弱点，收集合适的骗术，然后大声说出你的骗局。其他玩家会用现实生活中的防骗方法来阻止你。站在骗子的角度玩一遍，你就更容易认出别人对你用的套路。',
    'home.play': '开始游戏', 'home.how': '玩法说明', 'home.guide': '骗术图鉴', 'home.comfort': '阅读与显示', 'home.educators': '教育者与评审专区',
    'home.modes': '可以一个人和友好的电脑玩家对战，也可以2到5个人轮流使用同一台设备。',
    'home.factTitle': '为什么这很重要',
    'home.fact1': '2025年，美国60岁及以上人群向FBI报告的诈骗损失达77亿美元。',
    'home.fact1src': 'FBI 互联网犯罪投诉中心《2025年互联网犯罪报告》',
    'home.fact2': '2025年，60岁以上成年人向美国联邦贸易委员会报告的诈骗损失超过30亿美元，而大多数诈骗从未被报告。',
    'home.fact2src': '美国联邦贸易委员会《保护老年消费者 2025–2026》',
    'home.resume': '继续上次的游戏',

    'comfort.title': '调整到舒服的样子',
    'comfort.lead': '选择对你有帮助的设置。页面会立刻变化，你可以直接看到效果。之后随时可以点“Aa”按钮修改。',
    'comfort.bigger': '放大文字', 'comfort.biggerDesc': '让所有文字都变大。',
    'comfort.contrast': '高对比度', 'comfort.contrastDesc': '黑白配色，边框更清楚。',
    'comfort.reading': '更易阅读', 'comfort.readingDesc': '更清晰的字体，字与字、行与行之间留更多空间。',
    'comfort.voice': '为我朗读', 'comfort.voiceDesc': '游戏会把发生的事读出来。你也可以随时点任何喇叭按钮。',
    'comfort.relaxed': '放慢节奏', 'comfort.relaxedDesc': '电脑玩家会等你按“继续”再行动。',
    'comfort.preview': '效果预览', 'comfort.sample': '我要用甜言蜜语和冒充身份来骗孤单蜥蜴，因为这个受害者非常渴望爱和关注。',
    'comfort.more': '更多选项', 'comfort.go': '就这样',

    'set.title': '阅读与显示', 'set.text': '文字大小', 'set.theme': '配色', 'set.themeSystem': '跟随设备', 'set.themeLight': '浅色', 'set.themeDark': '深色',
    'set.contrast': '高对比度', 'set.font': '字体', 'set.fontAtkinson': 'Atkinson Hyperlegible（清晰，适合视力不好的人）', 'set.fontLexend': 'Lexend（易读）', 'set.fontDyslexic': 'OpenDyslexic（阅读障碍友好）', 'set.fontSystem': '设备默认字体',
    'set.spacing': '加大字距、词距和行距', 'set.voice': '朗读游戏中发生的事', 'set.rate': '朗读速度', 'set.rateSlow': '慢', 'set.rateNormal': '正常',
    'set.noVoice': '这个浏览器不支持朗读。设备自带的读屏软件仍然可以使用。',
    'set.motion': '减少动画', 'set.pace': '电脑玩家速度', 'set.paceStep': '等我按“继续”', 'set.paceSlow': '慢', 'set.paceNormal': '正常', 'set.paceFast': '快',
    'set.coach': '游戏中显示提示', 'set.realLife': '“现实中”的讲解', 'set.realFirst': '每种骗术第一次出现时', 'set.realAlways': '每次都显示', 'set.realOff': '关闭',
    'set.defensePrompt': '别人行骗时', 'set.defAlways': '每次都请我查看防御卡', 'set.defCan': '只在我的卡能挡住时提醒我',
    'set.sound': '音效', 'set.on': '开', 'set.off': '关', 'set.reset': '恢复标准设置',

    'setup.title': '设置游戏', 'setup.players': '玩家', 'setup.playersHelp': '2到5名玩家。没有真人的座位由电脑玩家补上。',
    'setup.you': '你', 'setup.person': '真人', 'setup.computer': '电脑', 'setup.name': '名字', 'setup.level': '电脑水平',
    'setup.easy': '友好', 'setup.normal': '普通', 'setup.clever': '聪明', 'setup.add': '添加玩家', 'setup.remove': '移除{name}',
    'setup.seat': '玩家{n}', 'setup.length': '游戏时长', 'setup.short': '短局：先到6分获胜（约10分钟）', 'setup.full': '完整局：先到10分获胜（约20分钟）',
    'setup.trading': '每轮结束时可以交易', 'setup.tradingHelp': '和其他玩家交换骗术筹码。可选。',
    'setup.check': '测一测我学到了多少', 'setup.checkHelp': '游戏前后各做一次3分钟的“防骗雷达”小测，看看前后变化。',
    'setup.start': '开始', 'setup.passPlay': '有多位真人玩家时，需要轮流传递设备，让每个人查看自己的秘密卡牌。',
    'setup.defaultName': '我', 'setup.personName': '玩家{n}',

    'first.title': '谁先开始？', 'first.rule': '规则：最近一次收到诈骗信息的玩家先开始。',
    'first.q': '{name}，你最近一次收到诈骗短信、电话或邮件是什么时候？',
    'first.0': '今天', 'first.1': '这周', 'first.2': '这个月', 'first.3': '更早以前', 'first.4': '记不清了',
    'first.bot': '{name}（电脑）：{when}', 'first.goes': '{name}先开始！',

    'check.preTitle': '防骗雷达小测：游戏前', 'check.postTitle': '防骗雷达小测：游戏后',
    'check.preLead': '10道小题，外加1道关于你有多大把握的问题，大约3分钟。',
    'check.postLead': '题型相同，例子不同。做完就能看到前后的变化。',
    'check.reassure': '这不是考你，也没有陷阱题。不知道就选“不确定”。',
    'check.forPlayer': '答题人：{name}', 'check.start': '开始小测', 'check.skip': '跳过小测',
    'check.progress': '第{n}题，共{total}题', 'check.spot': '识别骗局', 'check.name': '说出骗术', 'check.respond': '你会怎么做？',
    'check.spotQ': '这条信息是骗局，还是安全的？', 'check.nameQ': '高亮的部分用了哪种骗术？', 'check.respondQ': '最安全的做法是什么？',
    'check.scam': '骗局', 'check.safe': '安全', 'check.unsure': '不确定',
    'check.confQ': '你有多大把握能认出诈骗信息？',
    'check.conf1': '完全没把握', 'check.conf2': '有一点把握', 'check.conf3': '有些把握', 'check.conf4': '比较有把握', 'check.conf5': '非常有把握',
    'check.intentQ': '下次遇到可疑信息，你会怎么做？可以多选。',
    'check.enjoyQ': '你玩得开心吗？', 'check.enjoy1': '一点也不', 'check.enjoy3': '还行', 'check.enjoy5': '非常开心',
    'check.reflectQ': '用你自己的话说说，你学到了什么？（选填）',
    'check.thanksPre': '谢谢！你的答案已保存，游戏结束后我们会做对比。',
    'check.finish': '查看我的结果', 'check.channel.sms': '短信', 'check.channel.call': '电话', 'check.channel.email': '电子邮件', 'check.channel.social': '社交媒体消息', 'check.channel.letter': '信件',
    'check.from': '来自：',

    'tour.title': '玩法说明', 'tour.offer': '第一次玩？用6个简单步骤看懂规则。', 'tour.show': '看一看', 'tour.skip': '我会玩',
    'tour.step': '第{n}步，共{total}步',
    'tour.1t': '你是骗子', 'tour.1b': '每个人都扮演骗子。骗到受害者就能得分，先达到目标分数的玩家获胜。',
    'tour.2t': '看清受害者', 'tour.2b': '桌上始终有5位受害者。每张卡写着受害者的弱点、容易上当的骗术，以及值多少分。“×2”表示这种骗术需要两个。',
    'tour.3t': '收集骗术筹码', 'tour.3b': '轮到你时只能做一件事：拿3个不同的骗术筹码，或拿2个相同的，或者尝试行骗。你最多可以持有10个筹码。',
    'tour.4t': '你的骗子卡', 'tour.4b': '你的秘密骗子卡每次都免费提供2种骗术，这两种永远不需要筹码。',
    'tour.5t': '说出你的骗局', 'tour.5b': '当你集齐某位受害者需要的所有骗术，就大声说出来：“我要用【骗术】来骗【名字】，因为这个受害者【弱点】。”',
    'tour.6t': '用真实的防骗方法阻止', 'tour.6b': '每位玩家有一张秘密防御卡，能挡住一种骗术，就像现实中一样。只要它对应骗局里的任意一种骗术，你就能阻止这次行骗，然后再抽一张新卡。',

    'deal.title': '你的秘密卡牌', 'deal.for': '{name}，这是你的秘密卡牌。', 'deal.keep': '不要让其他玩家看到。',
    'deal.scammer': '你的骗子卡', 'deal.scammerHelp': '这2种骗术永远属于你，不需要筹码。',
    'deal.defense': '你的防御卡', 'deal.defenseHelp': '当别人的骗局用到“{tactic}”时，用它来阻止。', 'deal.ok': '知道了',

    'hand.title': '请把设备交给{name}', 'hand.body': '其他玩家请先别看，{name}要查看秘密卡牌。', 'hand.ready': '我是{name}，请显示',

    'game.round': '第{n}轮', 'game.goal': '先到{n}分获胜', 'game.turnOf': '轮到{name}', 'game.yourTurn': '轮到你了，{name}',
    'game.victims': '桌上的受害者', 'game.deckLeft': '受害者牌堆还剩{n}张', 'game.supply': '骗术筹码库',
    'game.supplyLeft': '剩{n}个', 'game.players': '玩家', 'game.log': '刚才发生了什么', 'game.logEmpty': '游戏中发生的事会显示在这里。',
    'game.mat': '你的玩家垫', 'game.matOf': '{name}的玩家垫', 'game.chips': '你的筹码', 'game.chipCount': '共{n}个筹码（上限10个）', 'game.noChips': '还没有筹码。',
    'game.score': '得分', 'game.points': '{n}分', 'game.point': '{n}分', 'game.victimsWon': '已骗到的受害者', 'game.none': '暂无',
    'game.hiddenScammer': '骗子卡保密中', 'game.hiddenDefense': '防御卡保密中', 'game.you': '你', 'game.computer': '电脑',
    'game.chooseOne': '请选择一项行动：', 'game.collect3': '拿3个不同的筹码', 'game.collect3Help': '从筹码库中选3种不同的骗术。',
    'game.collect2': '拿2个相同的筹码', 'game.collect2Help': '拿2个同一种骗术（这种筹码至少还剩2个）。',
    'game.attempt': '尝试行骗', 'game.attemptHelp': '选择一位你已经集齐骗术的受害者。', 'game.attemptReady': '有{n}位受害者可以行骗', 'game.attemptNone': '你还没有集齐任何一位受害者需要的骗术。',
    'game.pick3': '请选3种不同的骗术。已选：{n}/{max}。', 'game.pick2': '选1种骗术，拿2个。', 'game.take': '拿这些筹码', 'game.cancel': '返回',
    'game.pickVictim': '选择要行骗的受害者。打绿勾的表示已经可以行骗。',
    'game.ready': '可以行骗', 'game.needs': '还需要：{list}', 'game.scamThis': '骗{name}', 'game.vulnerable': '容易被这些骗术骗', 'game.worth': '分值',
    'game.plan': '计划你的骗局', 'game.planCard': '来自你的骗子卡（免费）', 'game.planChip': '个要花掉的筹码', 'game.pitchIntro': '现在大声说出来：',
    'game.pitch': '说出骗局', 'game.mustReturn': '你有{total}个筹码，上限是10个。请选{n}个放回去。', 'game.returnSel': '放回：{n}/{max}', 'game.returnBtn': '放回这些',
    'game.waiting': '{name}正在思考……', 'game.botStep': '继续', 'game.endNow': '现在结束游戏', 'game.endConfirm': '现在结束游戏吗？分数最高的玩家获胜。', 'game.endYes': '是的，结束', 'game.endNo': '继续玩',
    'game.hint': '提示', 'game.hintReady': '你现在就可以骗{name}。请选择“尝试行骗”。',
    'game.hintNeed': '{name}值{pts}，你还需要{list}。', 'game.hintCard': '你的骗子卡已经提供了{list}。',
    'game.permanent': '永久拥有', 'game.revealed': '已揭晓：{name}', 'game.secret': '保密',
    'game.supplyBtn': '{tactic}：剩{n}个。选择', 'game.selected': '已选',

    'def.title': '有人在行骗！', 'def.trying': '{name}正在用以下骗术骗{victim}：', 'def.yourCard': '你的秘密防御卡',
    'def.protects': '可以防御', 'def.q': '你的卡能阻止这次行骗吗？', 'def.block': '用“{card}”阻止', 'def.let': '放过这次',
    'def.mismatch': '你的卡防御的是“{tactic}”。这次骗局没有用“{tactic}”，所以挡不住。',
    'def.missed': '你本来可以挡住的！你的“{card}”卡能防御“{tactic}”，而这次骗局正好用了“{tactic}”。',
    'def.say': '大声说出来：', 'def.checking': '其他玩家正在查看自己的防御卡……',

    'out.blocked': '骗局被挡住了！', 'out.scammed': '骗成了！', 'out.blockedBy': '{blocker}用“{card}”防御了“{tactic}”。',
    'out.safe': '{victim}安全了，回到受害者牌堆底部。', 'out.scored': '{name}骗到了{victim}，得到{pts}。',
    'out.youScored': '你骗到了{victim}，得到{pts}！', 'out.youBlocked': '你挡住了这次骗局！', 'out.nobody': '没有人能挡住。',
    'out.chipsBack': '用掉的筹码回到筹码库。', 'out.realLife': '现实中', 'out.realScam': '这张卡对应的真实骗局：{scam}',
    'out.tacticTip': '应对方法：', 'out.sounds': '常见说法：',

    'trade.title': '交易时间（可选）', 'trade.lead': '第{n}轮结束。玩家之间可以按双方同意的条件交换骗术筹码。任何人都不能超过10个筹码。',
    'trade.with': '交易对象', 'trade.give': '你给出', 'trade.get': '你得到', 'trade.propose': '提出交易', 'trade.done': '结束交易',
    'trade.none': '选择要给出和想得到的筹码。', 'trade.offerTo': '{from}向{to}提出交易：', 'trade.gives': '{name}给出', 'trade.accept': '接受', 'trade.decline': '不用了',
    'trade.accepted': '{to}接受了交易。', 'trade.declined': '{to}拒绝了。', 'trade.why.winning': '{name}：“我可不会帮你赢！”', 'trade.why.needs': '{name}：“这些筹码我自己要用。”', 'trade.why.nogain': '{name}：“这对我没好处。”',
    'trade.err.over-limit': '这笔交易会让有人超过10个筹码。', 'trade.err.they-lack': '对方没有这些筹码。', 'trade.err.not-owned': '你没有这些筹码。', 'trade.err.empty-trade': '请至少选择一个筹码。',
    'trade.forPerson': '请把设备交给{to}来回应。',

    'log.start': '{name}先开始。', 'log.turn': '轮到{name}。', 'log.collected': '{name}拿了{list}。', 'log.returned': '{name}放回了{list}。',
    'log.attempt': '{name}试图骗{victim}！', 'log.revealed': '{name}的身份是{scammer}！', 'log.pass': '{name}没有阻止。', 'log.mismatch': '{name}的卡挡不住。',
    'log.blocked': '{blocker}用“{card}”挡住了。{victim}安全了。', 'log.scammed': '{name}骗到了{victim}（+{pts}）。', 'log.round': '第{n}轮结束。',
    'log.trade': '{from}和{to}完成了交易。', 'log.tradeNo': '{to}拒绝了{from}的交易。', 'log.over': '游戏结束！', 'log.passed': '{name}无事可做，跳过了。',
    'log.newVictim': '新的受害者：{victim}。',

    'pitch.scam': '我要用{tactics}来骗{victim}，因为这个受害者{because}。',
    'pitch.defend': '我要用“{card}”来防御“{tactic}”。',
    'list.and': '和', 'list.comma': '、',

    'over.title': '游戏结束', 'over.wins': '{name}获胜！', 'over.tie': '平局：{names}！', 'over.youWin': '恭喜你赢了，{name}！',
    'over.reason.ended': '游戏被提前结束。', 'over.reason.noVictims': '受害者已经全部被骗走了。', 'over.reason.maxRounds': '已经进行了很多轮，时间到。',
    'over.scores': '最终得分', 'over.yourGame': '你的游戏数据', 'over.attempts': '你尝试的骗局', 'over.successes': '成功的骗局', 'over.blocks': '你挡住的骗局',
    'over.saved': '你帮对手“保住”的分数', 'over.missed': '错过的阻止机会', 'over.toCheck': '做游戏后小测', 'over.again': '再玩一局', 'over.home': '回到首页',
    'over.lesson': '今天你遇到的骗术', 'over.lessonBody': '你用过或挡住的每一种骗术，以后在真实信息里都能认出来。',

    'res.title': '你的防骗雷达：游戏前后对比', 'res.for': '{name}的结果', 'res.score': '得分', 'res.before': '游戏前', 'res.after': '游戏后', 'res.change': '变化',
    'res.outOf': '{n}/{max}', 'res.gain': '学习增益', 'res.gainHelp': '你用掉了多少“进步空间”：（游戏后 − 游戏前）÷（10 − 游戏前）。',
    'res.skills': '分项能力', 'res.skill.spot': '识别骗局', 'res.skill.name': '说出骗术', 'res.skill.respond': '选择安全做法',
    'res.conf': '你的把握程度', 'res.calib': '把握与准确度',
    'res.calib.over': '注意：你的把握比实际答题表现更高。骗子就是利用自信的人放松警惕。',
    'res.calib.under': '你比自己想的懂得更多！你的答题表现好过你的把握。', 'res.calib.ok': '你的把握和答题表现很一致。',
    'res.discern': '区分骗局和安全信息', 'res.discernBody': '认出的骗局：{hits}/2 · 正确信任的安全信息：{safe}/2',
    'res.review': '查看游戏后小测的答案', 'res.yourAnswer': '你的答案：{a}', 'res.correct': '答对了', 'res.wrong': '还差一点', 'res.right': '最佳答案：{a}',
    'res.intent': '你下次的打算', 'res.takeaways': '能挡住大多数骗局的三个习惯',
    'res.tk1': '慢下来。催促和期限是骗子的工具。', 'res.tk2': '换个渠道核实。用你本来就信任的号码打回去。', 'res.tk3': '绝不透露验证码、密码或购物卡卡号。',
    'res.copy': '复制我的结果', 'res.copied': '已复制。你可以把结果粘贴到邮件或文档里。', 'res.copyFail': '这里无法自动复制。结果已在下方选中，请按 Ctrl+C（或 ⌘+C）复制。',
    'res.download': '下载结果（CSV）', 'res.print': '打印证书', 'res.cert': '防骗卫士', 'res.certBody': '{name}练习了识别{n}种骗术，并用现实中的防骗方法挡住它们。',
    'res.noPre': '你跳过了游戏前的小测，所以没有可以对比的数据。下次请打开“测一测我学到了多少”。',
    'res.next': '下一位玩家的结果', 'res.saved': '结果只保存在这台设备上。',

    'edu.title': '教育者与评审专区', 'edu.lead': '在这台设备上进行过的游戏结果。数据不会发送到任何地方。',
    'edu.sessions': '场次', 'edu.avgBefore': '游戏前平均分', 'edu.avgAfter': '游戏后平均分', 'edu.avgGain': '平均学习增益', 'edu.improved': '有进步的玩家',
    'edu.bySkill': '各项能力平均分：游戏前与游戏后', 'edu.table': '全部场次', 'edu.date': '日期', 'edu.player': '玩家', 'edu.form': '试卷', 'edu.empty': '还没有完成的场次。打开“测一测我学到了多少”完成一局游戏后，结果会显示在这里。',
    'edu.copy': '复制为CSV', 'edu.download': '下载CSV', 'edu.clear': '删除全部已保存结果', 'edu.clearConfirm': '确定删除这台设备上的全部结果吗？删除后无法恢复。', 'edu.clearYes': '删除', 'edu.clearNo': '取消', 'edu.cleared': '已删除全部结果。',
    'edu.sample': '载入示例数据', 'edu.sampleNote': '示例数据（并非真实玩家）', 'edu.plan': '如何组织一场活动', 'edu.notes': '阅读设计说明',
    'edu.plan1': '游戏前（3分钟）：玩家完成“防骗雷达”小测，此时不显示答案。',
    'edu.plan2': '游戏（10–20分钟）：每组共用一台设备，或每人和电脑玩家对战。',
    'edu.plan3': '游戏后（3分钟）：完成平行小测，然后查看前后对比结果。',
    'edu.plan4': '讨论（5分钟）：“你在现实中见过哪种骗术？你会先用哪种防骗方法？”',

    'guide.title': '骗术图鉴', 'guide.lead': 'Scamboo里的10种骗术，就是真实骗子常用的套路。学会识别它们，以及对应的防骗方法。',
    'guide.tactics': '10种骗术', 'guide.scammers': '6位骗子', 'guide.victims': '18位受害者', 'guide.example': '例子', 'guide.sounds': '危险说法', 'guide.do': '应对方法', 'guide.defense': '防御卡',
    'guide.realWorld': '现实中', 'guide.signature': '招牌骗术', 'guide.chipArt': '桌游筹码',

    'rules.title': '玩法说明', 'rules.full': '完整规则', 'rules.digital': '电子版有哪些不同',
    'rules.d1': '电脑会自动记录筹码、卡牌和分数，不会算错。',
    'rules.d2': '纸质规则没有写筹码数量。电子版每种骗术各有7个筹码。',
    'rules.d3': '真人玩家会比电脑玩家先被询问是否防御，确保真人不会错过练习阻止骗局的机会。',
    'rules.d4': '为课堂和时间较少的小组提供短局（6分）。',
    'rules.d5': '每次行骗之后，“现实中”提示会说明这种骗术在真实骗局里的样子。',
    'rules.d6': '骗子卡在玩家第一次用到其中的骗术之前保持保密。',
    'rules.r1': '准备：桌上翻开5位受害者；每位玩家拿1张秘密骗子卡和1张秘密防御卡。',
    'rules.r2': '最近一次收到诈骗信息的玩家先开始，按顺时针轮流。',
    'rules.r3': '轮到你时只能做一项：拿3个不同的筹码、拿2个相同的筹码（这种至少还剩2个），或尝试行骗。',
    'rules.r4': '回合结束时最多持有10个筹码。骗子卡上的骗术不算在内。',
    'rules.r5': '行骗时必须集齐受害者列出的所有骗术（筹码加上骗子卡），并大声说出你的骗局。',
    'rules.r6': '其他任何玩家都可以用防御卡阻止：只要对应其中一种骗术即可。一张有效的卡就能挡住整个骗局。',
    'rules.r7': '被挡住：受害者放到牌堆底部并补一张新的；用掉的筹码放回；防御者弃掉防御卡并抽一张新卡。',
    'rules.r8': '成功：拿走受害者卡并得分；用掉的筹码放回；补一张新的受害者。',
    'rules.r9': '每轮结束时，玩家可以按双方同意的条件交易筹码。',
    'rules.r10': '最先达到目标分数的玩家获胜。',

    'about.title': '设计说明',
    'common.readAloud': '朗读', 'common.stop': '停止朗读', 'common.points': '分', 'common.chips': '筹码', 'common.close': '关闭', 'common.yes': '是', 'common.no': '否',
    'common.exampleData': '示例', 'common.loading': '加载中……', 'common.or': '或'
  };

  Object.assign(en, {
    'card.victim': 'Victim card', 'card.defense': 'Defense card', 'card.scammer': 'Scammer card', 'card.score': '{n} pts', 'card.score1': '{n} pt', 'card.worth': 'Worth {n} points', 'card.worth1': 'Worth 1 point',
    'card.weak': 'Weak spot', 'card.fallsFor': 'Falls for', 'card.have': 'you have this', 'card.nowPlaying': 'Now playing', 'card.victimsCount': '{n} victims', 'card.victimsCount1': '1 victim', 'card.pile': 'Victim pile', 'card.pileLeft': '{n} cards left', 'card.pileLeft1': '1 card left', 'card.pileEmpty': 'The pile is empty',
    'game.yourTurnSolo': 'Your turn', 'game.sideLabel': 'Game controls', 'game.youCap': 'You',
    'trade.less': 'One fewer {t}', 'trade.more': 'One more {t}', 'trade.make': 'Make a trade',
    'log.start.you': 'You go first.', 'log.turn.you': 'Your turn.', 'log.attempt.you': 'You try to scam {victim}!', 'log.revealed.you': 'You are {scammer}!',
    'log.pass.you': 'You did not block.', 'log.mismatch.you': 'Your card could not block it.', 'log.passed.you': 'You could not do anything and passed.',
    'log.collected.you': 'You took {list}.', 'log.returned.you': 'You put back {list}.',
    'first.q.you': 'When did you last get a scam message, call or email?', 'first.goes.you': 'You go first!',
    'home.pill1': 'First to 10 points wins', 'home.pill2': '2–5 players, or you vs. the computer', 'home.pill3': 'English · 中文',
    'home.sticker': 'DON’T GET SCAMMED', 'home.howTitle': 'How it works',
    'home.stepA': 'Read.', 'home.stepAb': 'Study a victim’s weak spot.', 'home.stepB': 'Collect.', 'home.stepBb': 'Work out which tricks would work and collect them.',
    'home.stepC': 'Strike.', 'home.stepCb': 'Pitch your scam out loud and hope nobody defends.', 'home.whoTitle': 'Play your way',
    'home.credit': 'Digital edition of the Scamboo! board game, based on its official rules of play.',
    'check.highlighted': 'Highlighted part', 'check.progressLabel': 'Progress', 'check.thanksTitle': 'All done for now', 'check.postDone': 'Finished!',
    'deal.forYou': 'These are your secret cards.', 'over.youWinSolo': 'You win!',
    'res.discernWhy': 'A good scam radar catches scams without distrusting everything.',
    'res.notSaved': 'This browser could not save your results. Copy them to keep a record.',
    'edu.notesBody': 'Learning objectives, theory, assessment design, accessibility decisions and references.'
  });
  Object.assign(zh, {
    'card.victim': '受害者卡', 'card.defense': '防御卡', 'card.scammer': '骗子卡', 'card.score': '{n}分', 'card.worth': '值{n}分',
    'card.weak': '弱点', 'card.fallsFor': '容易被这些骗术骗', 'card.have': '你已拥有', 'card.nowPlaying': '正在行动', 'card.victimsCount': '{n}位受害者', 'card.pile': '受害者牌堆', 'card.pileLeft': '还剩{n}张', 'card.pileEmpty': '牌堆已空',
    'game.yourTurnSolo': '轮到你了', 'game.sideLabel': '游戏操作', 'game.youCap': '你',
    'trade.less': '{t}减少一个', 'trade.more': '{t}增加一个', 'trade.make': '发起交易',
    'log.start.you': '你先开始。', 'log.turn.you': '轮到你了。', 'log.attempt.you': '你试图骗{victim}！', 'log.revealed.you': '你的身份是{scammer}！',
    'log.pass.you': '你没有阻止。', 'log.mismatch.you': '你的卡挡不住。', 'log.passed.you': '你无事可做，跳过了。',
    'log.collected.you': '你拿了{list}。', 'log.returned.you': '你放回了{list}。',
    'first.q.you': '你最近一次收到诈骗短信、电话或邮件是什么时候？', 'first.goes.you': '你先开始！',
    'home.pill1': '先到10分获胜', 'home.pill2': '2–5名玩家，或人机对战', 'home.pill3': 'English · 中文',
    'home.sticker': '别被骗了', 'home.howTitle': '怎么玩',
    'home.stepA': '看：', 'home.stepAb': '研究受害者的弱点。', 'home.stepB': '收集：', 'home.stepBb': '想清楚哪些骗术管用，并把它们收集起来。',
    'home.stepC': '出手：', 'home.stepCb': '大声说出你的骗局，希望没人能挡住。', 'home.whoTitle': '按你的方式玩',
    'home.credit': '本作为桌游《Scamboo!》的电子版，依据官方游戏规则制作。',
    'check.highlighted': '高亮部分', 'check.progressLabel': '进度', 'check.thanksTitle': '先做到这里', 'check.postDone': '完成了！',
    'deal.forYou': '这是你的秘密卡牌。', 'over.youWinSolo': '你赢了！',
    'res.discernWhy': '好的“防骗雷达”既能抓住骗局，又不会对所有信息都疑神疑鬼。',
    'res.notSaved': '这个浏览器无法保存结果。请复制结果留作记录。',
    'edu.notesBody': '学习目标、理论基础、测评设计、无障碍设计决策和参考文献。',
    'setup.defaultName': '你'
  });

  var dict = { en: en, zh: zh };
  var current = 'en';

  function fill(s, p) {
    if (!p) return s;
    return s.replace(/\{(\w+)\}/g, function (m, k) { return p[k] != null ? p[k] : m; });
  }

  SB.i18n = {
    dict: dict,
    setLang: function (l) { current = dict[l] ? l : 'en'; },
    lang: function () { return current; },
    t: function (key, params) {
      var s = (dict[current] && dict[current][key]) || en[key];
      if (s == null) return key;
      return fill(s, params);
    },
    /** singular form when n === 1 and a key+'1' exists */
    plural: function (key, n, params) {
      var p = Object.assign({ n: n }, params || {});
      if (n === 1 && dict[current][key + '1']) return SB.i18n.t(key + '1', p);
      return SB.i18n.t(key, p);
    },
    /** pick a {en, zh} field */
    L: function (obj) {
      if (obj == null) return '';
      if (typeof obj === 'string') return obj;
      return obj[current] != null ? obj[current] : obj.en;
    },
    /** "A and B", "A, B and C" (en) / "A和B", "A、B和C" (zh) */
    list: function (items) {
      var and = SB.i18n.t('list.and'), comma = SB.i18n.t('list.comma');
      if (items.length <= 1) return items.join('');
      if (items.length === 2) return items[0] + and + items[1];
      return items.slice(0, -1).join(comma) + (current === 'en' ? ',' : '') + and + items[items.length - 1];
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
