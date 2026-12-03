// The owner's kerahet teaching posters (renewed 03.12.2026), one source of
// truth for convert-kerahat-posters.mjs, verify-kerahat-posters.mjs and the
// installer. Each original PNG is pinned by its SHA-256; the app ships a
// pixel-identical lossless WebP of it (never cropped, recoloured or redrawn).
export const POSTER_WIDTH=2448;
export const POSTER_HEIGHT=3930;
export const POSTERS=[
  // The hadith, the 45/30 minute durations and the ikindi farz note.
  {key:'heavy',name:'agir-kerahat',originalPngSha256:'9519ba3f1573b1538eae2ef365c170a52f41b9c527e45a2caa11d27139d0bd65'},
  // What may be prayed in each light-kerahet colour.
  {key:'light',name:'hafif-kerahat',originalPngSha256:'27c3ad7996e8156f69c72aa9109b102be0f4a47e32405fed49be04baa7b2bfb2'},
];
