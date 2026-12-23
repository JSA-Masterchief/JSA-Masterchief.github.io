# jsa-masterchief.github.io

Personal portfolio of **Jujhaar Singh Aidhen**: AI & software engineer, final-year B.Tech Computer Engineering.

**Live:** https://jsa-masterchief.github.io/

Hand-built static site: plain HTML, CSS and JavaScript, no framework, no build step, no tracking.

## The idea: four people, one portfolio

The site will not settle on one identity. There are four, each a complete palette and typographic voice:

| Identity | Who | Voice |
|---|---|---|
| `signal` | the engineer | near-black, phosphor chartreuse, Instrument Serif, a signal terrain |
| `taal` | the musician | indigo and brass, Fraunces, a live Teentaal cycle |
| `phulkari` | the roots | plum, marigold, magenta, emerald, Syne caps, stitched lattice |
| `lab` | the experimenter | paper, cobalt, signal orange, Bricolage Grotesque, findings as poster blocks |

The hero cycles through them (or a visitor picks one), each section below wears one, and the nav, cursor and ground follow whichever is under the nav. Every visit opens on a random identity. The content never changes, only the voice, so it always reads clearly.

## What's in it

| File | Purpose |
|---|---|
| `index.html` | All content. Edit text here. |
| `styles.css` | The visual system. The four identities are defined as `[data-mode]` scopes near the end. |
| `main.js` | Baseline behaviour that needs no library: theme, nav, menu, copy-email, the oscilloscope. |
| `hero.js` | The identity controller, and the canvas behind the hero: terrain, Teentaal ring, phulkari lattice, graph paper. |
| `anim.js` | The motion layer: intro, text reveals, pinned horizontal scroll, cursor, marquee. |
| `vendor/` | GSAP 3.13.0 (ScrollTrigger, SplitText, ScrambleText) and Lenis 1.3.4, self-hosted. |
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
