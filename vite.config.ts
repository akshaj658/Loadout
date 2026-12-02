import { defineConfig, loadEnv, type HtmlTagDescriptor } from 'vite';

export default defineConfig(({ mode }) => {
  const site = loadEnv(mode, '.', 'SITE_URL').SITE_URL;
  const publicUrl = site ? new URL(site) : undefined;
  if (publicUrl) {
    if (publicUrl.protocol !== 'https:' && publicUrl.protocol !== 'http:') {
      throw new Error('SITE_URL must be an absolute HTTP or HTTPS URL.');
    }
    publicUrl.pathname = publicUrl.pathname.replace(/\/?$/, '/');
    publicUrl.search = '';
    publicUrl.hash = '';
  }
  const imagePath = 'assets/brand/social-preview.jpg';
  const image = publicUrl ? new URL(imagePath, publicUrl).href : './' + imagePath;

  return {
    base: './',
    plugins: [{
      name: 'portfolio-social-preview',
      transformIndexHtml() {
        const tags: HtmlTagDescriptor[] = [
          { tag: 'meta', attrs: { property: 'og:image', content: image }, injectTo: 'head' },
          { tag: 'meta', attrs: { name: 'twitter:image', content: image }, injectTo: 'head' },
        ];
        if (publicUrl) tags.push({ tag: 'meta', attrs: { property: 'og:url', content: publicUrl.href }, injectTo: 'head' });
        return tags;
      },
    }],
  };
});
