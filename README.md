# Draw the Cutest Puppy

[![make.fun](https://make.fun/badge/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8.svg)](https://make.fun/bounty/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8)
[![Rank](https://make.fun/badge/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8/Wanxt27/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8-entry/rank.svg)](https://make.fun/bounty/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8)
[![Reward](https://make.fun/badge/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8/Wanxt27/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8-entry/reward.svg)](https://make.fun/bounty/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8)

A [make.fun](https://make.fun/bounty/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8) entry: a program that draws ONE original cute puppy image with code — a cartoon pup with oversized round eyes, floppy tan ears, rosy cheeks, a little red bow and a peeking pink tongue — to `/output/entry.png`.

Pure TypeScript + Node built-ins only: the program has its own tiny rasterizer (ellipses, rotated ellipses, polygons, arcs) and its own PNG encoder (zlib deflate, CRC32), no dependencies, no network. Runs are deterministic and byte-identical.

## Run

```sh
node main.ts            # writes /output/entry.png
OUTPUT_DIR=./out node main.ts   # local run
```
