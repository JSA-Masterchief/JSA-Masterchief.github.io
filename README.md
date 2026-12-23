# jsa-masterchief.github.io

Personal portfolio of **Jujhaar Singh Aidhen**: AI & software engineer, final-year B.Tech Computer Engineering.

**Live:** https://jsa-masterchief.github.io/

Hand-built static site: plain HTML, CSS and JavaScript, no framework, no build step, no tracking.

## What's in it

| File | Purpose |
|---|---|
| `index.html` | All content. Edit text here. |
| `styles.css` | The visual system. Colour tokens for both themes are at the top. |
| `main.js` | Scroll reveals, counters, timeline, theme toggle, and the hero oscilloscope. |
| `assets/og.png` | The preview card LinkedIn and others show when the link is shared. |
| `tools/` | HTML sources for `og.png` and the touch icon, and the script that renders them. |

The hero oscilloscope is a simulated bearing vibration (shaft rotation plus defect impacts ringing a resonance), and the spectrum beneath it is a real radix-2 FFT of the visible signal, computed in the browser every other frame.

## Run locally

```bash
python -m http.server 8000
# open http://localhost:8000
```

## Update the social preview card

Edit `tools/og.html`, then:

```bash
bash tools/build-images.sh
```

LinkedIn caches previews. After changing the card, refresh it at https://www.linkedin.com/post-inspector/.

## Accessibility

- Everything is readable with JavaScript off. Reveal animations only hide content once the script has run.
- `prefers-reduced-motion` shows every final state immediately and freezes the oscilloscope on one frame.
- Light and dark themes follow the OS until a choice is made with the toggle.
