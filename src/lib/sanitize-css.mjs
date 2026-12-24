/**
 * Per-post CSS sanitiser — the single source of truth.
 *
 * Plain JavaScript rather than TypeScript, and .mjs rather than .ts, for one
 * reason: it has to be imported by both sides of the project without a build
 * step between them. Astro and Vite import it directly, and so does the local
 * posting tool running under bare Node. A TypeScript file would need either a
 * compile step or Node's type-stripping flag, and a second copy of this
 * function would be worse than either — a security routine that exists twice
 * drifts, and the version the preview shows stops matching the version the
 * site runs. That is exactly how the original scoping bug hid.
 *
 * What this defends against: author CSS escaping the .post-body sandbox,
 * reaching the network, or breaking out of the <style> element. The author is
 * the site operator and therefore trusted, so this is defence in depth, not a
 * trust boundary — but it costs nothing and it means a mistake in a stylesheet
 * cannot take the whole site's layout down with it.
 */

/** @type {(css: string) => string} */
function cleanCssText(css) {
  return (
    css
      // No external fetches: @import, url(), image-set()
      .replace(/@import[^;]*;?/gi, '')
      .replace(/url\s*\(/gi, 'blocked-url(')
      .replace(/image-set\s*\(/gi, 'blocked-image-set(')
      // No escaping the sandbox by styling the shell
      .replace(/(^|[\s,{}])(html|body|:root)\b/gi, '$1.post-body')
      // No JS-in-CSS legacy vectors
      .replace(/expression\s*\(/gi, 'blocked(')
      .replace(/javascript\s*:/gi, 'blocked:')
      .replace(/-moz-binding/gi, 'blocked')
      // No breaking out of the <style> element.
      // Only "</style>" can actually terminate a style element, but rather
      // than depend on that, drop "<" entirely. CSS needs ">" (the child
      // combinator) but has no real use for "<" outside media range syntax,
      // so this kills every possible tag opening at negligible cost.
      .replace(/</g, '')
      .replace(/-->/g, '')
      // Keep it from covering the whole viewport
      .replace(/position\s*:\s*fixed/gi, 'position: static')
      .slice(0, 20000)
  );
}

/**
 * Wrap everything in `.post-body { ... }` using native CSS nesting, so an
 * author rule like `.callout {}` becomes `.post-body .callout {}` and can
 * never match anything in the site shell. If a browser were too old to
 * support nesting the rules are simply ignored — which fails closed rather
 * than leaking site-wide.
 *
 * @param {string | undefined} css
 * @returns {string}
 */
export function sanitizePostCss(css) {
  if (!css) return '';
  const cleaned = cleanCssText(css);
  if (!cleaned.trim()) return '';
  return `.post-body {\n${cleaned}\n}`;
}
