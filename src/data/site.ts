// Links and product facts shared by the home page components.

export const links = {
  gumroad: 'https://ryanbahan.gumroad.com/l/bloom',
  shopPay: 'https://ryan-bahans-store.myshopify.com/products/bloom',
  affiliates: 'https://ryanbahan.gumroad.com/affiliates',
  sponsor: 'https://ryanbahan.gumroad.com/l/vtnywl',
  halflifeBuy: 'https://ryan-bahans-store.myshopify.com/products/halflife',
  tryInBrowser: '/bloom/try/',
  plugins: '/plugins/',
  halflife: '/halflife/',
  halflifeRenders: '/halflife/#destroyed',
  mcp: '/mcp/',
  learn: '/learn/',
  learnMcp: '/learn/claude-mcp/',
  faq: '/faq/',
  github: 'https://github.com/bitdepth-audio/stave-plugins',
  discord: 'https://discord.com/invite/Pzs5bxfKk',
  youtube: 'https://www.youtube.com/@bitdepth_audio?sub_confirmation=1',
  reddit: 'https://www.reddit.com/r/bitdepth_audio/',
  instagram: 'https://www.instagram.com/bitdepthaudio/',
  tiktok: 'https://www.tiktok.com/@bitdepth.audio',
} as const;

export const nav = [
  { label: 'Bloom', href: '/bloom/' },
  { label: 'Plugins', href: '/plugins/' },
  { label: 'NAM & Capture', href: '/nam/' },
  { label: 'MCP', href: '/mcp/' },
  { label: 'Learn', href: '/learn/' },
  { label: 'FAQ', href: '/faq/' },
];

export interface PluginTile {
  name: string;
  kind: string;
  slug: string;
  width: number;
  height: number;
}

export const featuredPlugins: PluginTile[] = [
  { name: 'Halo', kind: 'Amp', slug: 'halo', width: 627, height: 400 },
  { name: 'Engram', kind: 'Reverb', slug: 'engram', width: 546, height: 400 },
  { name: 'Replica', kind: 'NAM + IR', slug: 'replica', width: 640, height: 219 },
  { name: 'Revenant', kind: 'Neural FX', slug: 'revenant', width: 436, height: 400 },
  { name: 'Opal', kind: 'FM synth', slug: 'opal', width: 640, height: 394 },
  { name: 'Ballast', kind: 'Bass', slug: 'ballast', width: 640, height: 346 },
];

export const pluginCategories = [
  { label: 'Amps & Drive', count: 6 },
  { label: 'Bass & Low End', count: 2 },
  { label: 'Delay & Time', count: 5 },
  { label: 'Reverb & Space', count: 4 },
  { label: 'Mixing & Mastering', count: 5 },
  { label: 'Synths & Generators', count: 4 },
];

export const pluginCount = pluginCategories.reduce((n, c) => n + c.count, 0);
