# Wireless headphones landing page

A static landing page for premium wireless Bluetooth headphones, built from the cream and rose-gold design. Store name in the logo: **Ayesh**. The headphones themselves carry no name.

There is no build step: open it through any static server.

```bash
python3 -m http.server 8765 --bind 127.0.0.1
# open http://127.0.0.1:8765/
```

## What's in it

| Path | What it is |
| --- | --- |
| `index.html` | All sections: loader, animated nav, hero, marquee, features bento, sound/EQ, film, shop, reviews, about, FAQ, signup, footer. |
| `assets/css/style.css` | Styles, responsive breakpoints (1180 / 960 / 640 px) and reduced-motion rules. |
| `assets/js/art.js` | SVG artwork for the headphones (3/4 and worn views) and the stone plinth. |
| `assets/js/hero-scene.js` | Hero animation: a character walks in, picks up the headphones, pairs them over Bluetooth with his phone, puts them on and plays a song. |
| `assets/js/audio.js` | In-browser lo-fi beat (Web Audio) with EQ presets. Plays only after the visitor taps **Sound**. |
| `assets/js/main.js` | Nav, menu, scroll reveals, EQ demo, shop, cart, FAQ and other interactions (GSAP + ScrollTrigger, vendored in `assets/vendor`). |
| `assets/media/ayesh-promo.mp4` | 32 s vertical promo (1080×1920) with a female voiceover, made for social media. |

## Rebuilding the promo video

The promo is a deterministic HTML composition (`promo/index.html` + `promo/promo.js`) rendered frame by frame.

1. Voiceover (local neural TTS, Kokoro-82M): `python tools/make_vo.py <model.onnx> <voices.npz> promo/vo`
2. Music, sound effects and mix, plus `promo/timeline.json`: `python tools/build_promo_audio.py`
3. Video, poster and preview audio (needs Playwright with Chromium, and ffmpeg): start the server above, then run `node tools/render_promo.js`

Open `promo/index.html` in the browser for a live preview with play and scrub controls.

## Real photos and video

The hero character and the product are illustrations for now. To use real photos or video of a person picking up the headphones, pairing them and putting them on, drop the files into `assets/media/` and swap them into the hero stage (`[data-stage]` in `index.html`).
