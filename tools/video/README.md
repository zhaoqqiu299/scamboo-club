# Video guides

## How to play the board game (`tabletop.py`, the one on the site)

The onboarding video teaches the tabletop game from its working rules document, acted out with the real parts.
It has seven chapters, each opened by a two-second title card (`chapter()` in the script): What's in the box, Set up,
The goal, Your turn, Attempt a scam, Key rules, How to win.

1. Inputs, in one folder (`ASSETS`): `cards/` (the 27 Victim Cards and `back-victim` cut out of the official sheet,
   `assets/print/scamboo-victim-cards.pdf`, by `tools/victim-cards.py`; the six Scammer Cards and `back-scammer` cut
   out of the team's sheet, `assets/print/scamboo-scammer-cards.pdf`, by `tools/scammer-cards.py`. The 15 Defense Cards and
   `back-defense` come straight from the official sheet, `assets/print/scamboo-defense-cards.pdf`, cut out by
   `tools/defense-cards.py`. Run `pdftoppm -r 300 -png <sheet> <pages>/p` first for each), `chips/` (the 3D chips
   rendered top-down from `js/club/chip3d.js`, one PNG per tactic id), `board/board-top-view.png` and `renders/`
   (`01_A2_assembled.png`, `06_chips_all_ten.png`, `07_chip_macro_braille_notches.png`, with the Fear, Flattery and
   Social Proof chips repainted in the printed colours by `tools/recolour-renders.py`, `--board` for the first one;
   and the Player Mat and point tracker photos `08_player_mat_top.jpg`,
   `09_player_mat_tracker.jpg`, `10_point_tracker.jpg`, and the underside of the six board tiles with their F1–F3 and
   B1–B3 labels, `11_board_underside.jpg`) from the 3D-printed set.
2. Fonts (`FONTS`): the `.ttf` files listed in step 3 below (Spanish uses the same ones); Chinese uses WenQuanYi Zen Hei.
3. The voice-over (optional, recommended): `voice.py` reads each line with Kokoro-82M (Apache-2.0; English voice
   `af_heart`, Chinese voice `zf_001` from `Kokoro-82M-v1.1-zh`, Spanish voice `ef_dora` with Latin American
   pronunciation from espeak-ng `es-419`; the voice says “Scambú” so the name sounds as in English). Kokoro needs Python 3.10–3.12:
   `uv venv -p python3.12 venv12 && . venv12/bin/activate && uv pip install torch kokoro "misaki[en,zh]" soundfile`.
   The models download from huggingface.co (in a cloud session, allow huggingface.co, cdn-lfs.huggingface.co,
   cdn-lfs.hf.co, cdn-lfs-us-1.hf.co and us.aws.cdn.hf.co, and set `HF_HUB_DISABLE_XET=1`).
   - `LINES=lines-en.json ASSETS=… FONTS=… python3 tools/video/tabletop.py en` writes the lines and the length, then stops.
   - `python tools/video/voice.py en lines-en.json voice/` writes `voice/en/NN.wav` and `voice/en/manifest.json`.
   Do the same for `zh` and `es`. Every line is a scene's caption (or its `say=` text); when you change a caption, record again.
4. `ASSETS=… FONTS=… VOICE=voice python3 tools/video/tabletop.py en` (and `zh`, `es`), with the Python that has Pillow and
   NumPy: each scene lasts at least as long as its line plus a short breath, the music dips under the voice and never
   stops, and you get two 1080p MP4s in `out/<lang>/`: `scamboo-onboarding-<lang>.mp4` (voice-over and music, the
   site's default) and `scamboo-onboarding-<lang>-music.mp4` (music only), plus a poster, `.vtt`/`.srt` captions
   and `script.json`. Without `VOICE` you get the music-only cut as `scamboo-onboarding-<lang>.mp4`.
   `ONLY=17:6` writes a single still (scene 17 at 6 s) for checking a shot.
5. Web copies (1280×720, as in step 5 below) of both MP4s and the poster go in `assets/video/`. The site plays the
   voice-over cut and its "Voice-over" button swaps to the music-only file at the same moment. Keep the transcript
   in `js/i18n-v3.js` (`vid.*`) in step with the lines in `tabletop.py`.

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

That earlier video had no voice-over; keep its caption text in `render.py` in step with what it shows.
