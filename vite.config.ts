import { defineConfig, loadEnv, type HtmlTagDescriptor } from 'vite';

export default defineConfig(({ mode }) => {
  const site = loadEnv(mode, '.', 'SITE_URL').SITE_URL;
  const publicUrl = site ? new URL(site) : undefined;
  if (publicUrl) {
    if (!['https:', 'http:'].includes(publicUrl.protocol) || publicUrl.username || publicUrl.password) {
      throw new Error('SITE_URL must be an absolute HTTP or HTTPS URL without credentials.');
    }
    publicUrl.pathname = publicUrl.pathname.replace(/\/?$/, '/');
    publicUrl.search = ''; publicUrl.hash = '';
  }
  if (process.env.VERCEL_ENV === 'production' && !publicUrl) throw new Error('Set SITE_URL to the approved public homepage URL before production deployment.');
  const socialPreview = 'assets/brand/akshaj-social.png';
  const image = publicUrl ? new URL(socialPreview, publicUrl).href : `./${socialPreview}`;
  const xml = (text: string) => text.replace(/[<>&"']/g, character => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[character]!));
  return {
    base: './',
    plugins: [{
      name: 'portfolio-metadata',
      transformIndexHtml() {
        const tags: HtmlTagDescriptor[] = [
          { tag: 'meta', attrs: { property: 'og:image', content: image }, injectTo: 'head' },
          { tag: 'meta', attrs: { name: 'twitter:image', content: image }, injectTo: 'head' },
        ];
        if (publicUrl) {
          tags.push(
            { tag: 'meta', attrs: { property: 'og:url', content: publicUrl.href }, injectTo: 'head' },
            { tag: 'link', attrs: { rel: 'canonical', href: publicUrl.href }, injectTo: 'head' },
            { tag: 'script', attrs: { type: 'application/ld+json' }, children: JSON.stringify({
              '@context': 'https://schema.org', '@type': 'ProfilePage', url: publicUrl.href,
              name: 'Akshaj — Developer Loadout', mainEntity: { '@type': 'Person', name: 'Akshaj',
                url: publicUrl.href, sameAs: ['https://github.com/akshaj658', 'https://www.linkedin.com/in/akshaj658/'] },
            }).replace(/</g, '\\u003c'), injectTo: 'head' },
          );
        }
        return tags;
      },
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'robots.txt', source: 'User-agent: *\nAllow: /\n' + (publicUrl ? `Sitemap: ${new URL('sitemap.xml', publicUrl).href}\n` : '') });
        if (publicUrl) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${xml(publicUrl.href)}</loc></url></urlset>\n` });
        else this.warn('SITE_URL is unset: canonical URL, sitemap, and structured data are omitted. Configure it before production deployment.');
      },
    }],
  };
});
