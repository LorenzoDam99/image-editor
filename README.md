# Image Editor

**English** · [Italiano](README.it.md)

A collage maker and image converter that runs entirely in the browser. Arrange your pictures on a canvas, export the result as PNG, JPG or WEBP, or convert single images. Your files never leave your device.

**[Try it online](https://lorenzodam99.github.io/image-editor/)**. No pictures at hand? Click *Try an example*.

![Image Editor](docs/screenshot.jpg)

## Features

- **Library**: add images by drag and drop, from the file picker or from a URL, and convert any of them to PNG, JPG or WEBP
- **Canvas**: move, resize and rotate images, with snapping to edges and centers and an optional mode that blocks overlaps
- **Layouts**: two columns, three columns or grid, always keeping the original proportions
- **Sizes**: 16:9, Full HD, square, vertical or custom, plus a folded A4 card preset with fold and margin guides that are never exported
- **Precise editing**: position, size and rotation can be typed in, and layers can be reordered
- **Export**: PNG, JPG or WEBP with adjustable quality

It works with mouse, keyboard and touch, on computers, tablets and phones. The interface is available in English and Italian.

## Shortcuts

| Keys | Action |
|---|---|
| Arrows | Move the selection by 1 px (10 px with `Shift`) |
| Drag a corner | Resize, keeping proportions (`Shift` to resize freely) |
| Drag the round handle | Rotate (`Shift` to snap every 15°) |
| `PgUp` / `PgDn`, or `]` / `[` | Bring to front / send to back |
| `Del` | Remove the selection |

## Run it locally

There is nothing to install or build. Clone the repository and open `index.html` in a recent browser.

```bash
git clone https://github.com/LorenzoDam99/image-editor.git
```

Written in plain HTML, CSS and JavaScript, with no libraries.

## Limits

- Images from a URL work only if the site that hosts them allows other pages to read them. Otherwise, save the image and load it from your computer.
- There is no undo, and the collage is lost when the page is closed.
