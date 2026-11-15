export interface CoverPalette {
  background: string;
  glow: string;
  accent: string;
  text: string;
}

const palettes: CoverPalette[] = [
  {
    background: 'from-emerald-950 via-emerald-900 to-teal-800',
    glow: 'bg-emerald-400/30',
    accent: 'text-emerald-300',
    text: 'text-emerald-50',
  },
  {
    background: 'from-slate-950 via-indigo-950 to-indigo-800',
    glow: 'bg-indigo-400/30',
    accent: 'text-indigo-300',
    text: 'text-indigo-50',
  },
  {
    background: 'from-stone-950 via-amber-950 to-amber-800',
    glow: 'bg-amber-400/30',
    accent: 'text-amber-300',
    text: 'text-amber-50',
  },
  {
    background: 'from-slate-950 via-sky-950 to-cyan-800',
    glow: 'bg-cyan-400/30',
    accent: 'text-cyan-300',
    text: 'text-cyan-50',
  },
];

export function coverPalette(name: string): CoverPalette {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) >>> 0;
  }

  return palettes[hash % palettes.length]!;
}
