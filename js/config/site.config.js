export const SITE_CONFIG = {
  breakpoints: {
    sm: 480,
    md: 768,
    lg: 1024,
    xl: 1360
  },
  chapters: [
    'identity',
    'origin',
    'mindset',
    'capabilities',
    'work',
    'evolution',
    'contact'
  ],
  loaderSessionKey: 'ezhaar_intro_seen_v2'
};

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
