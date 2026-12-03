# Kerahet guide — the owner's original posters, lossless WebP

## Status
- The screen has two tabs: **Ağır Kerahet** / **Hafif Kerahet**.
- Posters renewed by the owner on 03.12.2026, 2448×3930 PNG:
  - heavy (`agir-kerahat`): the arc, the legend, the hadith, the 45/30 minute
    durations and the ikindi farz note;
  - light (`hafif-kerahat`): the arc, the legend and what may be prayed in
    each light-kerahet colour.
- The tabs show the posters with no cropping or overlays; zoom/scroll keep
  the whole content. The screen reads their size from `poster-integrity.json`.

## Source of truth
`scripts/kerahat-poster-spec.mjs` pins the size and the SHA-256 of each
original PNG:
- heavy `9519ba3f1573b1538eae2ef365c170a52f41b9c527e45a2caa11d27139d0bd65`
- light `27c3ad7996e8156f69c72aa9109b102be0f4a47e32405fed49be04baa7b2bfb2`

A different poster means a new PNG, its hash in the spec and a conversion.

## Converting
```powershell
node scripts/convert-kerahat-posters.mjs <folder with agir-kerahat.png and hafif-kerahat.png>
npm run verify:kerahat-posters
```
or, from a ZIP (nested folders allowed), with `-Publish` to commit and push
only the posters and their manifest on the feature branch:
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-kerahat-posters.ps1 -ArchivePath <zip> -Publish
```
The converter refuses a PNG whose SHA-256 differs from the spec and writes
nothing unless both WebPs decode to exactly the PNGs' RGBA pixels.

## Release quality gates
- `poster-integrity.json` (version 3) must list both WebPs at the spec size
  with the original PNG hashes, file SHA-256 and decoded RGBA pixel SHA-256.
- The APK build runs `verify-kerahat-posters.mjs`.
- On a device: tab switching, zooming, safe areas and readability.
