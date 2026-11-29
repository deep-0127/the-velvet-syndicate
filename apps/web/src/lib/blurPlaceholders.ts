// Warm obsidian + crimson-velvet SVG blur placeholders for zero-jank Next/Image loading
const toBase64 = (svg: string) =>
  `data:image/svg+xml;base64,${
    typeof window === 'undefined'
      ? Buffer.from(svg).toString('base64')
      : window.btoa(svg)
  }`;

export const VELVET_CREST_BLUR = toBase64(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><radialGradient id="g" cx="50%" cy="42%" r="60%"><stop offset="0%" stop-color="#8F2426"/><stop offset="55%" stop-color="#221111"/><stop offset="100%" stop-color="#080707"/></radialGradient></defs><rect width="64" height="64" fill="url(#g)"/></svg>`
);

export const VELVET_PARLOR_BLUR = toBase64(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><defs><radialGradient id="p" cx="50%" cy="30%" r="75%"><stop offset="0%" stop-color="#4A2718"/><stop offset="48%" stop-color="#240D0E"/><stop offset="100%" stop-color="#080707"/></radialGradient></defs><rect width="160" height="90" fill="url(#p)"/></svg>`
);
