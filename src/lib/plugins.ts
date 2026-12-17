import data from '../data/plugins.json';

export interface Plugin {
  slug: string;
  name: string;
  group: string;
  kind: string;
  line: string;
  lede: string;
  does: string[];
  uses: string[];
  controls: { group: string; params: string[] }[];
  related: string[];
  note?: { text: string; links: { href: string; label: string }[] };
  media?: { accent: string; w: number; h: number; cardW: number; cardH: number };
  hear?: { kind: 'presets' | 'faultGlass'; items: { label: string; src: string }[] };
  samples?: { anchor: string; count: number };
  short?: string;
  explainer?: { id: string; title: string };
  /** Settings for the playable WebAssembly version of the plugin, if it has one. */
  live: { clip: number; synth: boolean } | null;
}

export const plugins = data as Plugin[];

export const pluginsBySlug = Object.fromEntries(plugins.map((p) => [p.slug, p])) as Record<string, Plugin>;

/** Groups in the order they first appear, each with its plugins. */
export const pluginGroups = plugins.reduce<{ name: string; plugins: Plugin[] }[]>((groups, p) => {
  const g = groups.find((x) => x.name === p.group);
  if (g) g.plugins.push(p);
  else groups.push({ name: p.group, plugins: [p] });
  return groups;
}, []);

/** "Amp head" -> "amp head", for use mid-sentence. */
export const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
