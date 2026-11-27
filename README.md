# Scamboo Club

An explorable 3D neon club for the **Scamboo!** anti-scam card game. Visitors look around the room, where every
glowing object explains one idea of the game, meet six scammer characters who wander and talk, and then sit down at
the game table to play Scamboo! with them. English and 简体中文.

- **The club (Three.js):** every object is modelled in code and every texture is drawn on a canvas. Hover glow,
  labels, camera moves, a ringing scam phone, a lounge loop made with the Web Audio API (starts only after “Enter the club”).
- **The regulars:** Yahooze!, Scamboo…, Sagi-Sushi, Officer Whang, Confidence Man and The Perfect Lover Alex. Invite up
  to four of them; they play as their own Scammer Card.
- **The game:** the full printed rules (18 victims, 10 tricks, 10 defenses, 10-chip limit, trading, first to 10 or a
  6-point short game), against the regulars or with friends passing one device around.
- **Access:** a menu reaches everything without the 3D room, a simple version opens automatically when a device
  cannot show 3D, text up to 200%, high contrast, reading fonts (Atkinson Hyperlegible, Lexend, OpenDyslexic),
  read-aloud, “wait for me” pacing, reduced motion.

## Rooms and sections

| Object in the room | Section |
|---|---|
| Neon sign | About the game |
| Glass case of chips | The 10 tricks |
| Evidence board | The victims |
| Vault | The defenses |
| The six standees | The regulars |
| Scam News TV | Why it matters |
| Red rotary phone | Answer a scam call |
| Rulebook on the shelf | How to play |
| Notebook on the desk | Designer’s notes |
| Game table | Take a seat (play) |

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
js/club/scene.js        the 3D club (ES module)
js/club/ui.js           enter screen, menu, section panels, settings, simple version
js/club/content.js      what the regulars say, the scam call script
js/game/table.js        the game table and its dialogs
js/app.js               controller: club flow, game loop, bots, pass-and-play
js/core/                cards, rules engine, bots (pure logic, tested in Node)
js/i18n.js, js/i18n-club.js, js/notes.js   text in English and Chinese
js/sound.js             Web Audio music and sounds
js/vendor/              Preact, htm, Three.js r160 (+ the add-ons used)
assets/img, assets/fonts
tests/                  rules engine tests
tools/build.py          builds the single-page artifact version (dist/artifact)
```

## Test and build

```bash
node --test tests/*.test.js
```

```bash
python3 tools/build.py
```

The tests check every rule, simulate 300 complete bot games, and check that each regular keeps their own Scammer Card.
During development the HTML interface was audited with axe-core (WCAG 2.2 AA) on 18 screens in 4 setups
(desktop, phone in Chinese, high contrast at 150%, 200% text with OpenDyslexic): no violations.

## Credits

- Game design, rules and illustrations: the *Scamboo!* board game (print-and-play edition).
- Fonts: Lilita One, Atkinson Hyperlegible Next, Lexend, OpenDyslexic (SIL Open Font License, see `assets/fonts/`).
- Libraries: Three.js (MIT), Preact (MIT), htm (Apache-2.0), see `js/vendor/`.
- Statistics: FBI IC3 *2025 Internet Crime Report*; FTC *Protecting Older Consumers 2025–2026*.
