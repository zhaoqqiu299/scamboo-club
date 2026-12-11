# Scamboo Club

An explorable 3D neon club for the **Scamboo!** anti-scam card game. Visitors look around the room, where every
glowing object explains one idea of the game, meet six scammer characters who wander and talk, sit down at the table
and play Scamboo! with them right there in 3D, and can download the free Print & Play kit to play the real board game
at home. English, 简体中文 and Español (pick one on the welcome screen or at the top right).

- **The club (Three.js):** every object is modelled in code and every texture is drawn on a canvas. Hover glow,
  labels, camera moves, a ringing scam phone, a lounge loop made with the Web Audio API (starts only after “Enter the club”).
- **The regulars:** Yahooze! (eagle), Scamboo… (elephant), Sagi-Sushi (red-crowned crane), Officer Whang (panda),
  Confidence Man (bear) and The Perfect Lover Alex (bunny), drawn from the print edition's Scammer Cards. Each is a 3D
  character modelled in code (lathed bodies, sculpted heads, eyes with lids that blink and squint, outfits and props)
  that walks, sits, talks and reacts. Invite one to four of them; they play as their own Scammer Card.
- **The game, on the table:** no separate game screen. The table holds the 3D-printed edition, modelled from its top
  view and renders: a charcoal board in six tiles on a blue chamfered frame, recessed wells with finger notches, raised
  outlines, labels and braille (Victim 1–5; Defense Discard, the ten chip wells A–Z, Victim Pile, Defense Deck), and the
  3D-printed chips built from their own outlines (`js/club/chipdata.js`, made by `tools/chips.py`): notched edges and
  raised ring, icon, braille and name. Cards are their printed sizes and layouts in every language, and every player has
  a Player Mat in the 3D-printed style (Scammer Profile and Defense Card slots, ten chip wells, and a point track
  0–10 whose white peg moves when they score). Chips fly to whoever takes them and victim cards slide to whoever
  scams them. You play against the regulars (27 victims, each vulnerable to 1–3 tactics, 10 tricks, 20 Defense Cards with three tactics each, a card
  blocks if any of its three is used; 10-chip limit; first to 6 or 10).
  Three short steps before the first turn, a hint for the next move, and real buttons over every chip and card.
- **Video guide:** how to play the *board game*, following its working rules document (English, Chinese and
  Spanish; about 5 minutes, 5½ in Chinese and Spanish), in eight chapters, each opened by a two-second title card: The game
  (what you play, and why it teaches you to spot scams), What's in the box (one screen with every part and its name, then
  the main board's six tiles from underneath with their F1–F3 and B1–B3 labels and the order they go together, Victim
  Cards, the 50 chips, the 15 Defense Cards with three tactics each, Scammer Cards, the Player Mat and the point
  tracker), Set up, The goal (chips match a victim's weak spots one to one; a rival's Defense Card can block), Your
  turn (who goes first, then clockwise; the five actions, Collect 1 + Reserve included), Attempt a scam (a scam told as
  a story, defending, pushing through, a blocked scam, the peg moving up the point track), Key rules and How to win. It is acted out with the real parts: the 3D-printed board, mats and
  chips and the printed cards (in the new layout, with the 3D-printed chips drawn on them). It has a recorded
  voice-over (an open-source speech model, Kokoro) over light music, and captions in the picture; one button switches
  to the music-only cut at the same moment, and the dialog has a transcript. `tools/video/tabletop.py` and
  `tools/video/voice.py` make it (see `tools/video/README.md`). The club's own table plays a shorter version of the
  rules for learning the tricks. How to play opens the team's rulebook as a book: the team's words, every one as they wrote it,
  and their pictures, set in the site's Rules of Play layout (`tools/kit-rules.js`, which writes
  `assets/print/scamboo-rules.pdf`, 4 pages, in English; tap a page to read it larger). `tools/rules-check.py` checks
  its words against the team's PDF, and `tools/rules-book.py` turns the PDF into the book's pages.
- **Print & Play:** a stand in the room, a button that is always on screen and the end of every game lead to the
  free kit (`assets/print/scamboo-print-and-play.pdf`, 44 pages, made to print double-sided). `tools/kit-pnp.py` builds it
  from the team's Print & Play file (12.10): the team's cover (What's inside, with the kit's page numbers, and How to
  print), the team's rulebook (`assets/print/scamboo-rules.pdf`, the team's words and pictures in the site's
  layout), then the team's sheets, each with its back: 6 Scammer Cards, 27 Victim Cards, 20 Defense Cards (three tactics on
  each), the Board Mat in three tiles, four Player Mats (point track 0–9 and WIN), 50 chips (5 of each tactic) and the
  Quick Reference cards (four on a page). On the way it repaints every chip in the printed chips' colours
  (`tools/recolour-chips.py`, the Board Mat's supply spots and the cover's chip stack included), brings the few
  out-of-date rule lines on the mats and the Quick Reference cards up to the current rules (`tools/pnp-fix-text.py`:
  reserving takes 1 chip, a swap draws 1 card, no Reserve Tokens), and numbers every page again.
  `tools/victim-cards.py`, `tools/scammer-cards.py` and `tools/defense-cards.py` cut the card faces out of the sheets
  for the video and the rules (and each victim's picture for the site), and `tools/kit-thumbs.py` cuts the sheets'
  pictures on the site out of the PDFs.
- **Chip colours:** every chip, wherever it appears, has the printed chips' colours from the team's colours file
  (Scamboo_chip_colours.pdf): Urgency #E06A00 (the printed chip's deeper orange; the file's first version said
  #E69F00), Scarcity #F2F2EE, Fear #C12E1F, Authority #0072B2, Secrecy #2E2E34, Flattery #F7E6DE (beige: there was no
  pink filament), Reciprocity #009E73, Social Proof #0072B2, False Identity #8E8E93, Money Reward #F0E442. Rims and
  names are black, or white on Fear, Authority and Secrecy, so Authority (white
  rim) and Social Proof (black rim) share a blue, and the icon and name always come with the colour. The table is in
  `js/core/data.js` and `tools/chips.py` (which writes `js/club/chipdata.js` and `assets/img/chips/`). The chips drawn on
  the team's card sheets are repainted to it by `tools/recolour-chips.py` (each chip picture keeps its shading, mask and
  size; nothing else on the sheet changes), and the three chips whose colour changed (Fear, Flattery, Social Proof) by
  `tools/recolour-renders.py` in the 3D renders.
  Each part is also its own PDF. The section also shows the 3D-printed edition, every render from the team's 3D-print
  files with a caption (`assets/img/print3d/`): the board put together and from above, its six print tiles and the
  jigsaw joint between them, the ten chips, chips stacked in their wells, braille close up, the top of every chip,
  the Player Mat with its point track and peg, the storage box (all parts, finished, from above, the assembly guide)
  and the box art. "Print it yourself" offers the team's 3D print files as five zips in `assets/print3d/` (game board,
  tactic chips, Player Mat and peg, storage box, box art: Bambu Studio .3mf projects, STL files for other printers and
  the team's readmes), copied from their 3D-print folder without its paper rulebook folder.
- **Access:** a menu reaches everything without the 3D room, a simple version opens automatically when a device
  cannot show 3D, a list view of the game table (the default on phones), text up to 200%, high contrast, reading fonts
  (Atkinson Hyperlegible, Lexend, OpenDyslexic), “wait for me” pacing, reduced motion, and read-aloud that picks the
  most natural voice on the device (Edge “Natural”, Apple “Premium”/“Enhanced”, Google voices), with a voice picker.
- **Voices:** Why it matters on the TV, the six regulars and their scam calls speak with recorded, natural voices
  (Kokoro, the onboarding video's speech model), one voice per character, chosen for who they are: the narrator is the
  onboarding video's voice; Officer Whang (the panda in uniform) low, slow and official; Yahooze! (the eagle with the
  gold chain) a loud, quick prize-show host; Scamboo… (the elephant with the phone) bright and fast; Sagi-Sushi (the
  crane in shades) hushed and secretive; Confidence Man (the bear in a suit) polished and calm; The Perfect Lover Alex
  (the bunny with the heart) warm and sweet. Each has a voice in English, Chinese and Spanish (Kokoro has three Spanish
  voices, so some Spanish ones are a blend of a Spanish and an English voice). They say their catchphrase, every line
  of their call, the scam they pitch for each of the 27 Victim Cards, and the things they say at the table; what
  depends on the chips in play stays in their speech bubble. `tools/voice-lines.js` lists the 1,767 lines,
  `tools/voice-record.py` records them (`assets/voice/`, MP3) and writes `assets/voice/index.json`, and
  `js/services.js` plays a line's recording when there is one and the device's own voice otherwise. Change a line's
  text and record again: only that line is recorded anew.

## Rooms and sections

| Object in the room | Section |
|---|---|
| Neon sign | (decoration) |
| Glass case of chips | The 10 tricks (take a chip out to look closer) |
| Evidence board | The victims (27 polaroids, strung together where they share a weak spot: take one off the board) |
| Shield on the back wall | The defenses (take a card off the shield) |
| The six standees | The regulars |
| Scam News TV | Why it matters (a short narrated report with captions) |
| Red rotary phone | Answer a scam call (a different regular calls each time) |
| Rulebook on the shelf | How to play (the printed rules fly out as a book, English first) |
| Print & Play stand (by the left wall) | Download the print-at-home kit |
| Notebook on the desk | Designer’s notes (opens as a book; starts with the team) |
| Game table | Take a seat, then play on the table |

## Run it

Serve the folder (browsers do not load 3D modules from a file opened by double-click; it would open the simple version):

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Put it online (GitHub + Vercel)

1. Create a GitHub repository and upload everything in this folder (`index.html` must stay at the top level; the GitHub
   website uploads at most 100 files at a time, so upload the top level first, then each folder).
2. On vercel.com: Add New → Project → choose the repository → Deploy. No build settings are needed: `vercel.json`
   copies the site into `public/`, which Vercel serves.
3. `robots.txt` and `vercel.json` ask AI crawlers to stay out and add “noai” headers. For more protection, make the
   repository private and turn on Vercel → Firewall → AI Bots → Deny.

## Project structure

```
index.html              the page (import map points to the local Three.js copy)
css/club.css            design tokens, club overlays, game table
js/club/scene.js        the 3D club (ES module): room, camera, seating, frame loop
js/club/characters.js   the six regulars as 3D characters (built from primitives)
js/club/board3d.js      the game on the table: mats, cards, chips and their moves
js/club/showcase.js     the evidence board, the defense shield, flying books, and taking things off the wall
js/club/inworld.js      close-up cards, book pages and the TV player (HTML over the 3D room)
js/club/explainer.js    the "Why it matters" report on the TV
js/club/thoughts.js     what the regulars think out loud before they act
js/club/ui.js           enter screen, menu, section panels, settings, simple version
js/club/content.js      what the regulars say, the scam call script
js/game/table.js        the HUD over the 3D table, the list view, and the dialogs
js/app.js               controller: club flow, game loop, bots, pass-and-play
js/core/                cards, rules engine, bots (pure logic, tested in Node)
js/i18n.js, js/i18n-club.js, js/i18n-v3.js, js/notes.js   text in English, Chinese and Spanish (SB.i18n.pick(en, zh, es) for words drawn in 3D)
js/sound.js             Web Audio music and sounds
js/vendor/              Preact, htm, Three.js r160 (+ the add-ons used)
assets/img, assets/fonts, assets/print (the Print & Play PDF)
tests/                  rules engine tests
tools/build.py          builds the single-page artifact version (dist/artifact)
```

## Test and build

```bash
node --test tests/*.test.js
```

```bash
npm run build:artifact
```

Vercel needs no settings: `vercel.json` copies the site into `public/` and serves it.

The tests check every rule, simulate 300 complete bot games, check that each regular keeps their own Scammer Card, and
check that every text exists in Chinese and Spanish with the same placeholders.
During development the HTML interface was audited with axe-core (WCAG 2.2 AA) on every screen (welcome, video guide,
room, all eleven sections, a victim close-up, a regular, settings, the intro, the 3D table, the defense dialog, game
over and the simple version) in 3 setups (desktop; phone in Chinese at 200% with high contrast; tablet at 150%), and again in Spanish (desktop,
phone, phone at 200% with OpenDyslexic and wide spacing, tablet at 150% with high contrast), and a
whole game was played to the end on the 3D table: no violations, no script errors.

## Credits

- Game design, rules and illustrations: the *Scamboo!* board game (print-and-play edition, 2026 art). The rules and
  chip sheets in the kit are set in the same style.
- Fonts: Bricolage Grotesque (the print edition's display face), Atkinson Hyperlegible Next, Lexend, OpenDyslexic
  (SIL Open Font License, see `assets/fonts/`).
- Libraries: Three.js (MIT), Preact (MIT), htm (Apache-2.0), see `js/vendor/`.
- Statistics: FBI IC3 *2025 Internet Crime Report*; FTC *Protecting Older Consumers 2025–2026*.
