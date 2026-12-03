(function (window, document) {
  'use strict';

  const fallbackImage = 'assets/img/banners/hero-video-poster.webp';

  function getOrigin() {
    return new URL('https://' + window.RG.data.getConfig().domain);
  }

  function setMeta(attribute, name, value) {
    let meta = document.head.querySelector(`meta[${attribute}="${name}"]`);
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute(attribute, name);
      document.head.append(meta);
    }
    meta.content = value;
  }

  function publish({ path, title, description, image, parent, product }) {
    const origin = getOrigin();
    const canonicalUrl = new URL(path, origin).href;
    const imageUrl = new URL(image || fallbackImage, origin).href;
    const brand = window.RG.data.getConfig().brandName;
    const pageTitle = `${title} | ${brand}`;
    document.title = pageTitle;

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.append(canonical);
    }
    canonical.href = canonicalUrl;

    setMeta('name', 'description', description);
    setMeta('property', 'og:site_name', brand);
    setMeta('property', 'og:title', pageTitle);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('property', 'og:image', imageUrl);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', pageTitle);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', imageUrl);

    const crumbs = [{ title: 'Home', path: '/' }, ...(parent ? [parent] : []), { title, path }];
    const graph = [{
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.title,
        item: new URL(crumb.path, origin).href
      }))
    }];
    if (product) {
      graph.push({
        '@type': 'Product',
        name: title,
        description,
        url: canonicalUrl,
        sku: product.sku,
        category: product.categories.join(', '),
        ...(image ? { image: imageUrl } : {})
      });
    }

    let schema = document.getElementById('rg-page-structured-data');
    if (!schema) {
      schema = document.createElement('script');
      schema.id = 'rg-page-structured-data';
      schema.type = 'application/ld+json';
      document.head.append(schema);
    }
    schema.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
  }

  window.RG.seo = {
    publish,
    markUnavailable() {
      setMeta('name', 'robots', 'noindex');
    }
  };
})(window, document);
