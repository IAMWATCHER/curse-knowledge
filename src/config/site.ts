/**
 * Single source of truth for site-wide identity and SEO defaults.
 * Change SITE_URL here when you move from *.pages.dev to a custom domain.
 */

export const SITE = {
  /**
   * No trailing slash. THIS ONE LINE drives every canonical tag, the
   * sitemap, the RSS feed and all og:/twitter: URLs. Change it the moment a
   * custom domain goes live, or search engines index the wrong hostname.
   */
  url: 'https://curse-knowledge.curseknowledge.workers.dev',
  name: 'CURSE_KNOWLEDGE',
  /** Shown in <title> suffix and structured data */
  shortName: 'CURSE_KNOWLEDGE',
  tagline: 'Knowledge Unlocked',
  description:
    'A digital archive exploring history, geopolitics, technology, artificial intelligence, programming, space and the theories governing reality.',
  /** Pseudonymous author. Never put a legal name here. */
  author: 'The Watcher',
  authorRole: 'Root / System Architect',
  authorInitials: 'TW',
  locale: 'en_IN',
  lang: 'en',
  /** Used for og:image fallback; generated at /og-default.png */
  defaultImage: '/og-default.png',
} as const;

/** Primary navigation, used by both desktop nav and mobile overlay. */
export const NAV_LINKS = [
  { href: '/about/', label: 'ABOUT_ME' },
  { href: '/contact/', label: 'CONTACT_ME' },
  { href: '/disclaimer/', label: 'DISCLAIMER' },
  { href: '/privacy/', label: 'PRIVACY_POLICY' },
] as const;

export const FOOTER_LINKS = {
  directory: [
    { href: '/', label: 'Initialization (Home)' },
    { href: '/about/', label: 'Operative Profile (About)' },
    { href: '/archive/', label: 'Knowledge Base (Blog)' },
    { href: '/search/', label: 'Query Archive (Search)' },
    { href: '/sitemap-index.xml', label: 'Global Sitemap' },
  ],
  legal: [
    { href: '/privacy/', label: 'Privacy Policy' },
    { href: '/terms/', label: 'Terms of Service' },
    { href: '/disclaimer/', label: 'Legal Disclaimer' },
    { href: '/cookies/', label: 'Cookie Matrix' },
  ],
  comms: [
    { href: '/contact/', label: 'Encrypted Mail' },
    { href: '/rss.xml', label: 'RSS Feed' },
  ],
} as const;
