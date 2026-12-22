# Nagare 流れ

Japanese pixel-art scenes that move by 8-bit color cycling. The pixels never change. Only the palette does.

![All nine scenes: shrine falls, the gate in the tide, rain on the lane, the snow village, the corner konbini in light rain, the Lawson under Mount Fuji, Akihabara at night, Nara deer at dawn, and a raked bonsai garden](preview.png)

## What's in it

- **Gallery**: nine original scenes, each with a day-long light cycle, four seasons and four single-ink palettes (indigo, ink wash, matcha and strict grayscale).
- **Paint**: the same workspace with docked tools, zoom and pan. Paint with flow, waterfall, water, ripple and stamp tools, pick up placed stamps with the hand, edit the 256 colors and how they move, then save or share the scene as a JSON file.
- **How it works**: a plain-language explainer with a live magnifier, based on the papers below.

### Paint shortcuts

| Key | Action |
| --- | --- |
| B F W A R S G I H | Pencil, Flow, Waterfall, Water, Ripples, Stamp, Fill, Pick, Hand |
| [ and ] | Brush size |
| + - 0 | Zoom in, zoom out, fit |
| Cmd or Ctrl + scroll | Zoom at the pointer |
| Space + drag | Pan |
| \ | Hide or show panels |
| Cmd or Ctrl + Z | Undo (add Shift to redo) |

## Run it

There is no build step and there are no dependencies. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 4178
```

## Files

| File | Job |
| --- | --- |
| `engine.js` | Palette layout, themes, seasons, and the cycling itself |
| `painter.js` | Brushes that write palette slots: rock, foliage, water, reflections, falling petals |
| `scenes.js` | Falls, sea gate, rainy lane, snow village |
| `places.js` | Konbini, Lawson under Fuji, Akihabara, Nara deer, bonsai garden |
| `viewer.js` | Viewing mode and explainer |
| `maker.js` | Scene editor |
| `portrait.js` | Original pixel portrait of Einstein, painted by code |
| `drift.js` | "Motion without movement" demo shown on hover in the explainer |

To add a scene, write a function in `scenes.js` that paints with `Pic` and returns `p.finish({...})`, then add it to `N.SCENES` and `N.ORDER`. All themes and seasons work on it automatically.

## Reading

- [Color Table Animation](https://history.siggraph.org/?p=104558), Shoup, SIGGRAPH 1979
- [Motion Without Movement](https://www.cns.nyu.edu/heegerlab/content/publications/Freeman-siggraph1991.pdf), Freeman, Adelson and Heeger, SIGGRAPH 1991
- [Automated Palette Cycling Animations](https://www.scitepress.org/PublishedPapers/2024/124325), Javid and Mould, GRAPP 2024
- [Generative Image Dynamics](https://generative-dynamics.github.io), Li, Tucker, Snavely and Holynski, CVPR 2024

## Credit

Inspired by the color-cycling paintings of Mark J. Ferrari, including *Jungle Waterfalls* and the *Living Worlds* series, and by Joseph Huckaby's [Canvas Cycle](http://www.effectgames.com/demos/canvascycle/). The scenes here are original, and this project isn't affiliated with either artist. The Lawson scene is a hand-coded pixel tribute to a well-known view in Fujikawaguchiko. Lawson's name and shop design belong to Lawson, Inc., which has no connection to this project.
