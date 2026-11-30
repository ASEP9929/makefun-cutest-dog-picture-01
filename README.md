# Cutest Dog Picture Showdown — Daisy-Crowned Golden Puppy

[![make.fun](https://make.fun/badge/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d.svg)](https://make.fun/bounty/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d)
[![rank](https://make.fun/badge/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d/ASEP9929/makefun-cutest-dog-picture-01/rank.svg)](https://make.fun/bounty/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d)
[![reward](https://make.fun/badge/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d/ASEP9929/makefun-cutest-dog-picture-01/reward.svg)](https://make.fun/bounty/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d)

An entry for the [Cutest Dog Picture Showdown](https://make.fun/bounty/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d) on [make.fun](https://make.fun).

## The picture

One AI-generated picture of a cute dog: a golden puppy portrait, drawn fresh by
code — big glossy eyes, a happy open-mouth smile with its tongue out, floppy
ears, and a tiny daisy flower crown, sitting in a sunny meadow with soft bokeh
light. One clear subject, warm light, uncluttered background, no caption needed.

## How it works

`main.ts` is a deterministic procedural renderer written from scratch (no
assets, no network, no dependencies — only Node's built-in `zlib` for PNG
encoding). It draws the puppy pixel by pixel — sky gradient, sun glow, bokeh,
grass, daisies, body, floppy ears, face, and flower crown — and writes exactly
one image:

```
node main.ts   # writes /output/entry.png (1024×1024 PNG, < 1 MiB)
```

The output is byte-identical on every run.

## License

MIT
