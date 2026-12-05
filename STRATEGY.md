# Strategy — Draw the Cutest Puppy

## The idea
Win the first glance. The judge picks the cuter puppy in a pairwise
comparison, weighing cuteness first, then craft, originality and fit — so
the whole image is built around one instant "aww": a big-headed cartoon
puppy, face forward, filling the frame, with oversized round eyes (large
white catchlights, lashes, raised brows), a tan patch over one eye, rosy
blush cheeks, a tiny red bow, and a pink tongue peeking out.

## Why this wins pairs
- **Cuteness:** baby-schema proportions — huge eyes, round head, tiny paws,
  small nose and mouth — read as cute in under a second, at any size.
- **Craft:** a warm, coherent palette (cream fur, tan ears, peach
  background with soft polka dots and a halo), clean outlines, and small
  details (freckles, toe lines, bow, fluffy tail) that reward a closer look.
- **Originality:** an original character drawn from scratch in code, not a
  generic clip-art puppy: the one-eye patch, the side-peeking tongue and
  the bow give it a distinct, memorable face.
- **Fit:** exactly one puppy, drawn entirely with code, no text, no photo,
  no borrowed artwork.

## The program
Pure TypeScript + Node built-ins: an own tiny rasterizer (ellipses,
rotated ellipses, polygons, arcs, thick lines) and an own PNG encoder
(zlib deflate, CRC32). No dependencies, no network, deterministic —
repeated runs are byte-identical. It writes only `/output/entry.png`
(1024×1024, ~21 KB, far under the 1 MiB / 1024×1024 gate) and verifies
the written bytes back before exiting.
