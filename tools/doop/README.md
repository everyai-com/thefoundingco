# doop capture

Captures thefounding.co pages as self-contained DOM snapshots (CSS inlined, scripts removed, vh units frozen to a 900px viewport) plus full-page PNGs, for the doop canvas "The Founding Co — Brand" (https://doop.design/c/PoqBzifcj5).

```sh
NODE_PATH=$(npm root -g) node tools/doop/capture.mjs /tmp/cap 1280 https://www.thefounding.co/ https://www.thefounding.co/about
NODE_PATH=$(npm root -g) node tools/doop/capture.mjs /tmp/cap 390  https://www.thefounding.co/
```

Each URL writes `<slug>.<width>.html`, `.png` and `.json` (url, width, height). Upload the HTML to doop with `create_frame` (width = capture width, height from the JSON). The doop key lives in `~/.claude.json` on the developer's Mac; never commit it.
