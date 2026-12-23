# jsa-masterchief.github.io

Personal portfolio of **Jujhaar Singh Aidhen**: AI & software engineer, final-year B.Tech Computer Engineering.

**Live:** https://jsa-masterchief.github.io/

Hand-built static site: plain HTML, CSS and JavaScript, no framework, no build step, no tracking.

## The idea: look closer

One defined system - near-black, bone-white type, a single brass accent, one serif - and one thing held back. The headline has a second headline set directly underneath it in the same type, on the same lines. A lens (the cursor, or a finger on a phone) reveals it wherever it passes: *I build AI systems* becomes *I play tabla*. The lens sweeps the headline once after the intro so people know it is there. The About photo works the same way: monochrome until you look at it.

## Performance

Measured with Chrome's own metrics, same method before and after the redesign:

| | Before | After |
|---|---|---|
| Main thread busy, idle on the hero | 23% | 11% |
| Main thread busy, scrolling | 31% | 19% |

What made the difference: no animated full-page grain, no `backdrop-filter` (it re-blurs every frame over the moving canvas), no `will-change` on per-character spans, native scrolling instead of a JS smooth-scroller, and a hero canvas drawn at 1x and capped at 25fps that stops when off screen.

## What's in it

| File | Purpose |
|---|---|
| `index.html` | All content. Edit text here. |
| `styles.css` | The visual system. Tokens at the top; the performance rules it follows are listed in its header. |
| `main.js` | Baseline behaviour that needs no library: theme, nav, menu, copy-email, the oscilloscope. |
| `hero.js` | The hero's terrain canvas, and the lens that reveals the hidden headline. |
| `anim.js` | The motion layer: intro, text reveals, pinned horizontal scroll, cursor, marquee. |
| `vendor/` | GSAP 3.13.0 with ScrollTrigger, SplitText and ScrambleText, self-hosted. |
| `assets/og.png` | The preview card LinkedIn and others show when the link is shared. |
| `tools/` | HTML sources for `og.png` and the touch icon, and the script that renders them. |

The oscilloscope beside the internships is a simulated bearing vibration, and the spectrum under it is a real radix-2 FFT of the visible signal, computed in the browser.

## How it stays robust

The page is complete before any animation code runs. `anim.js` only enhances it, and three things guarantee that:

- **Load order.** Scripts that need no library run first. `defer` executes in document order, so anything listed after GSAP would otherwise wait for it.
- **A failsafe.** If the animation layer has not started within 4.5 s, or throws, the page is released (`html.anim-failed`) instead of being left half-hidden. If GSAP arrives after that, it does not start animating content someone is already reading.
- **Non-blocking fonts.** A plain font stylesheet holds every script until it arrives. The fonts load asynchronously instead, and `anim.js` waits for the real faces before measuring text.

Counters keep their true value until their count starts, so a missed trigger shows the right number, never zero.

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
