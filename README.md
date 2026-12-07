# floating-panels

A 3D hero background: your app screens float in a soft, foggy space over a dotted floor. They
bob gently, the scene leans toward the pointer and eases back as you scroll, and light/dark
themes fade into each other. One file, built on three.js, MIT licence.

**Live demo:** https://snw.com.au/demos/floating-panels (or just open `demo/index.html` in your
browser; it loads three.js from a CDN).

## Use it

```bash
npm i three
```

```html
<canvas id="hero" style="position: fixed; inset: 0; z-index: 0; width: 100%; height: 100%"></canvas>
```

Give your page content `position: relative; z-index: 1` so it sits above the canvas.

```js
import * as THREE from 'three';
import { floatingPanels } from './floating-panels.js';

const hero = floatingPanels(THREE, document.getElementById('hero'), {
  screens: [
    { light: '/shots/home-light.png', dark: '/shots/home-dark.png' },
    '/shots/chat.png',
    '/shots/cameras.png', // the third slot is landscape
    '/shots/radar.png',
  ],
});

// Later, e.g. from your theme switch:
hero.setTheme('dark');
```

You pass three.js in, so the file has no imports of its own and works with any recent three.js
(tested with r187).

Plain `<script>`: load `floating-panels.global.js`, then call `FloatingPanels.floatingPanels(THREE,
canvas, options)`. `demo/index.html` shows this with three.js from a CDN.

`floating-panels.global.js` is generated from `floating-panels.js` with `node build.mjs`; edit
the module and rebuild, never the global file.

## Options

| Option        | Default     | What it does                                                                     |
| ------------- | ----------- | -------------------------------------------------------------------------------- |
| `screens`     | `[]`        | Up to 4 screenshots: URL, canvas or image, or `{ light, dark }`. Slots 1, 2 and 4 are portrait (about 9:20), slot 3 is landscape (about 16:10). |
| `theme`       | `'auto'`    | `'light'`, `'dark'` or `'auto'` (follows the system).                            |
| `accent`      | `'#ff4b26'` | Colour of the centrepiece and its glow.                                          |
| `palettes`    | `{}`        | Colour overrides, e.g. `{ dark: { bg: '#000', panel: '#111', line: '#222' } }`.  |
| `centerpiece` | `true`      | `true` = a spinning accent cube, `false` = none, or your own `THREE.Object3D`.   |
| `pointer`     | `true`      | Lean toward the pointer.                                                         |
| `scroll`      | `true`      | Ease back over the first screen of scrolling.                                    |
| `mobileBelow` | `768`       | Below this width (CSS px) it uses a lighter phone layout.                        |
| `maxDpr`      | `1.75`      | Highest device pixel ratio it renders at.                                        |

The controller has `ready` (a promise for the first screenshots), `setTheme(theme, instant?)`,
`scene` and `camera` (to add your own objects), and `destroy()`. It returns `null` without WebGL.

## How it works

It's custom code on top of three.js.

1. **A foggy room.** Nine panels sit at hand-placed spots at different depths. Exponential fog
   in the background colour makes the far ones melt away, which gives the depth.
2. **Panels.** Each is a thin rounded slab with an outline. The first screen slots show your
   screenshots; the rest show a few simple UI bars, so the scene never looks empty.
3. **A dotted floor.** One small shader draws a dot grid on a big floor plane, fading out with
   distance. Soft round shadows sit under the panels in the light theme.
4. **Motion.** Each frame every panel bobs and sways on its own slow sine wave. The camera
   drifts a little, turns up to 3° toward the pointer and pulls back as the page scrolls.
5. **Themes.** Switching theme fades the background, fog, panels, lines and lights over 0.4 s,
   and swaps in the matching screenshots.
6. **Light on resources.** Phones get fewer, fainter panels and no shadows, and it stops
   rendering when the canvas is off screen or the tab is hidden.

## Licence

MIT. See `LICENSE`. Made by [SNW Labs](https://snw.com.au). Co-author: [bellidux-dev](https://github.com/bellidux-dev).
