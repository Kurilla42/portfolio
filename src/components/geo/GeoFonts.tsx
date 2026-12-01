import './geo-fonts.css';

const preloadedFonts = [
  'oswald-cyrillic.woff2',
  'oswald-latin.woff2',
  'ibm-plex-mono-400-cyrillic.woff2',
  'ibm-plex-mono-400-latin.woff2',
  'ibm-plex-mono-700-cyrillic.woff2',
  'ibm-plex-mono-700-latin.woff2',
  'inter-cyrillic.woff2',
  'inter-latin.woff2',
];

export function GeoFonts() {
  return preloadedFonts.map(font => (
    <link key={font} rel="preload" href={`/fonts/geo/${font}`} as="font" type="font/woff2" crossOrigin="anonymous" />
  ));
}
