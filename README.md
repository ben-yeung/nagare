# Nagare 流れ

Japanese pixel-art scenes that move by 8-bit color cycling. The pixels never change. Only the palette does.

![Shrine falls at dusk, the gate in the tide, rain on the lane, and the snow village](preview.png)

## What's in it

- **Gallery**: four original scenes, each with a day-long light cycle, four seasons and three print-style palettes.
- **How it works**: a magnifier that shows the fixed slot number of every pixel while the colors rotate.
- **Maker**: paint your own scene with flow, waterfall, water, ripple and stamp tools. Edit the 256 colors and the cycles, then save or share it as a JSON file.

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
| `scenes.js` | The four scenes |
| `viewer.js` | Gallery and explainer |
| `maker.js` | Scene editor |

To add a scene, write a function in `scenes.js` that paints with `Pic` and returns `p.finish({...})`, then add it to `N.SCENES` and `N.ORDER`. All themes and seasons work on it automatically.

## Credit

Inspired by the color-cycling paintings of Mark J. Ferrari, including *Jungle Waterfalls* and the *Living Worlds* series, and by Joseph Huckaby's [Canvas Cycle](http://www.effectgames.com/demos/canvascycle/). The scenes here are original, and this project isn't affiliated with either artist.
