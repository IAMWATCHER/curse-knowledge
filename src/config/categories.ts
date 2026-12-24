import {
  Globe,
  Eye,
  Terminal,
  Fingerprint,
  Cpu,
  Radar,
  type LucideIcon,
} from 'lucide-react';

export interface Category {
  /** Stable internal id — matches the original App.jsx ids. Used as data-cat. */
  id: string;
  /** URL segment: /category/<slug> */
  slug: string;
  label: string;
  /** Shorter form for breadcrumbs and cramped mobile layouts */
  shortLabel: string;
  icon: LucideIcon;
  desc: string;
  /** Longer, keyword-bearing copy for the category page <meta name="description"> */
  seoDescription: string;
  /** Bento grid span on the homepage */
  size: string;
  /** Tailwind gradient pair, preserved from the original design */
  gradient: string;
  /**
   * Accent colour used in dark and light modes (border/icon/heading tints).
   * Two values so each mode keeps a safe contrast ratio.
   */
  accentDark: string;
  accentLight: string;
  /**
   * COLOR MODE page background. Black body text sits on top of this,
   * so every value below is verified at >= 7:1 against #000000.
   */
  colorBg: string;
}

export const CATEGORIES: Category[] = [
  {
    id: 'hist_geo',
    slug: 'history-geopolitics',
    label: 'HISTORY & GEOPOLITICS',
    shortLabel: 'History',
    icon: Globe,
    desc: 'Analyzing past cycles and global power dynamics.',
    seoDescription:
      'Deep analysis of world history, geopolitical power shifts, empires, conflicts and the recurring cycles that shape global order.',
    size: 'sm:col-span-2 sm:row-span-2',
    gradient: 'from-orange-600 to-orange-900',
    accentDark: '#fb923c',
    accentLight: '#c2410c',
    colorBg: '#ffa94d',
  },
  {
    id: 'myths_theories',
    slug: 'myths-theories-facts',
    label: 'MYTHS, THEORIES & FACTS',
    shortLabel: 'Myths',
    icon: Eye,
    desc: 'Decrypting the unknown and validating the hidden.',
    seoDescription:
      'Examining myths, unexplained phenomena, fringe theories and contested claims against verifiable evidence and primary sources.',
    size: 'sm:col-span-1 sm:row-span-1',
    gradient: 'from-purple-600 to-purple-900',
    accentDark: '#c084fc',
    accentLight: '#7e22ce',
    colorBg: '#cf9bff',
  },
  {
    id: 'programming',
    slug: 'programming',
    label: 'PROGRAMMING',
    shortLabel: 'Code',
    icon: Terminal,
    desc: 'Syntax, logic, and architectural blueprints.',
    seoDescription:
      'Practical programming writing: language internals, algorithms, system architecture, tooling and engineering trade-offs.',
    size: 'sm:col-span-1 sm:row-span-2',
    gradient: 'from-emerald-600 to-emerald-900',
    accentDark: '#34d399',
    accentLight: '#047857',
    colorBg: '#5cf2a7',
  },
  {
    id: 'stories_people',
    slug: 'stories-people',
    label: 'STORIES & PEOPLE',
    shortLabel: 'Stories',
    icon: Fingerprint,
    desc: 'Human factor analysis and behavioral logs.',
    seoDescription:
      'Long-form stories about people who changed the course of events, and the psychology and behaviour behind their decisions.',
    size: 'sm:col-span-1 sm:row-span-1',
    gradient: 'from-rose-600 to-rose-900',
    accentDark: '#fb7185',
    accentLight: '#be123c',
    colorBg: '#ff93ab',
  },
  {
    id: 'tech_ai',
    slug: 'tech-ai',
    label: 'TECH & AI',
    shortLabel: 'Tech & AI',
    icon: Cpu,
    desc: 'Silicon advancements and neural network expansion.',
    seoDescription:
      'Coverage of artificial intelligence, machine learning, semiconductors, consumer technology and where the field is actually heading.',
    size: 'sm:col-span-2 sm:row-span-1',
    gradient: 'from-cyan-600 to-cyan-900',
    accentDark: '#22d3ee',
    accentLight: '#0e7490',
    colorBg: '#5ce8ff',
  },
  {
    id: 'universe_earth',
    slug: 'universe-earth',
    label: 'UNIVERSE & EARTH',
    shortLabel: 'Universe',
    icon: Radar,
    desc: 'Planetary metrics and cosmic phenomena.',
    seoDescription:
      'Astronomy, cosmology, planetary science and earth systems — from exoplanets and orbital mechanics to climate and geology.',
    size: 'sm:col-span-2 sm:row-span-1',
    gradient: 'from-blue-600 to-blue-900',
    accentDark: '#60a5fa',
    accentLight: '#1d4ed8',
    colorBg: '#8ac6ff',
  },
];

/**
 * Default COLOR-mode background for pages with no single category
 * (home, archive, legal pages). Pure red, paired with pure black.
 * Black text on #ff0000 measures 5.25:1 — clears WCAG AA for body text,
 * below the 7:1 AAA mark the category colours hit.
 */
export const DEFAULT_COLOR_BG = '#ff0000';
export const DEFAULT_COLOR_ACCENT = '#000000';

export const getCategoryBySlug = (slug: string): Category | undefined =>
  CATEGORIES.find((c) => c.slug === slug);

export const getCategoryById = (id: string): Category | undefined =>
  CATEGORIES.find((c) => c.id === id);
