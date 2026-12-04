# Video guides

## How to play the board game (`tabletop.py`, the one on the site)

The onboarding video teaches the tabletop game from its working rules document, acted out with the real parts.

1. Inputs, in one folder (`ASSETS`): `cards/` (every printed card cropped from the card PDFs at 300 dpi, plus
   `back-victim`, `back-defense`, `back-scammer`, then repainted in the new layout with the 3D-printed chips by
   `tools/cards.py`; the same faces go on the kit's card PDFs with `tools/kit-cards.py`), `chips/` (the 3D chips rendered top-down from `js/club/chip3d.js`,
   one PNG per tactic id), `board/board-top-view.png` and `renders/` (`01_A2_assembled.png`, `06_chips_all_ten.png`,
   `07_chip_macro_braille_notches.png`) from the 3D-printed set.
2. Fonts (`FONTS`): the `.ttf` files listed in step 3 below; Chinese uses WenQuanYi Zen Hei.
3. `ASSETS=… FONTS=… SITE=. python3 tools/video/tabletop.py en` (and `zh`): a 1080p MP4 with captions in the picture,
   generated music and the sound of pieces landing, a poster and `.vtt`/`.srt` captions in `out/<lang>/`.
   `ONLY=17:6` writes a single still (scene 17 at 6 s) for checking a shot.
4. Web copies: see step 5 below. The `.vtt` file is the descriptions track the site reads aloud; keep the transcript
   in `js/i18n-v3.js` (`vid.*`) in step with the script in `tabletop.py`.

## The club walkthrough (`capture.js` + `render.py`, earlier version)

The video guide in `assets/video/` is recorded from the real site, so it can be made again after the site changes.

1. Serve the site: `npm start` (port 8766).
2. Take the screenshots (1920×1080, one set per language) with Playwright:
   `LANG2=en node tools/video/capture.js` and `LANG2=zh node tools/video/capture.js` (writes `shots/<lang>/`).
3. Convert the site's fonts for Pillow, once: for each of `bricolage-grotesque-latin-800-normal`,
   `atkinson-hyperlegible-next-latin-400-normal` and `atkinson-hyperlegible-next-latin-700-normal`, run
   `fonttools ttLib.woff2 decompress assets/fonts/<name>.woff2 -o tools/video/fonts/<name>.ttf`.
   Chinese uses WenQuanYi Zen Hei (`fonts-wqy-zenhei`).
4. Render (Pillow, NumPy, ffmpeg): `python3 tools/video/render.py en` and `... zh`. Each makes a 1080p MP4 with
   captions in the picture, generated music, a poster and `.srt`/`.vtt` captions in `out/<lang>/`.
5. Make the web copies:
   `ffmpeg -i out/en/scamboo-onboarding-en.mp4 -vf scale=1280:720:flags=lanczos -c:v libx264 -preset slow -crf 23 -c:a aac -b:a 96k -movflags +faststart assets/video/scamboo-onboarding-en.mp4`,
   then copy the `.vtt` and a 1280×720 poster next to it.

The `.vtt` file is the video's descriptions track: the site reads each caption aloud and holds the picture until
the voice is done. Keep the caption text in `render.py` and the transcript in `js/i18n-v3.js` (`vid.*`) in step.
