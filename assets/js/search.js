/* Shared search for the catalog and instant search dialog. */
(function (window) {
  'use strict';

  const RECENT_KEY = 'rg_recent_searches_v1';
  const SUGGESTED_TERMS = ['Gilgiti cap', 'Hunza shawl', 'Pattu waistcoat', 'Skardu cap', 'Heritage gift set'];
  const editorialLoads = new Map();

  function loadEditorialDataset(key, source) {
    if (Array.isArray(window.RG_DATA?.[key])) return Promise.resolve();
    if (!editorialLoads.has(key)) {
      editorialLoads.set(key, new Promise((resolve, reject) => {
        const script = window.document.createElement('script');
        script.src = source;
        script.addEventListener('load', resolve, { once: true });
        script.addEventListener('error', () => {
          editorialLoads.delete(key);
          script.remove();
          reject(new Error('Search dataset could not load: ' + key));
        }, { once: true });
        window.document.head.append(script);
      }));
    }
    return editorialLoads.get(key);
  }

  function normalize(text) {
    return String(text || '').normalize('NFKD').toLowerCase()
      .replace(/\p{M}+/gu, '')
      .replace(/\bwooll?en\b/g, 'wool')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  }

  function getTerms(query) {
    return normalize(String(query || '').slice(0, 120)).split(' ').filter(Boolean);
  }

  function matches(text, terms) {
    const searchable = normalize(text);
    return terms.every((term) => searchable.includes(term));
  }

  function getRecent() {
    try {
      const stored = JSON.parse(window.localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(stored) ? stored.filter((term) => typeof term === 'string').slice(0, 5) : [];
    } catch (e) {
      return [];
    }
  }

  function productMatcher(query) {
    const terms = getTerms(query);
    return (product) => terms.length > 0 && matches([
      product.name, product.region, product.district, product.short_description,
      product.technique, product.specs?.material, ...product.categories, ...(product.tags || [])
    ].join(' '), terms);
  }

  window.RG = window.RG || {};
  window.RG.search = {
    getSuggestedTerms() {
      return SUGGESTED_TERMS;
    },

    getRecentSearches: getRecent,

    loadEditorialResults() {
      return Promise.allSettled([
        loadEditorialDataset('artisans', 'assets/js/data/artisans.js'),
        loadEditorialDataset('journal', 'assets/js/data/journal.js')
      ]);
    },

    saveSearchTerm(term) {
      const clean = String(term || '').trim().slice(0, 120);
      if (!clean) return;
      try {
        const list = [clean, ...getRecent().filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(list));
      } catch (e) { }
    },

    productMatcher,

    query(rawTerm) {
      const terms = getTerms(rawTerm);
      if (!terms.length) {
        return { products: [], categories: [], regions: [], artisans: [], journal: [] };
      }

      const catalog = window.RG.data.getProducts();
      const products = catalog.filter(productMatcher(rawTerm));
      const categories = [...new Set(catalog.flatMap((product) => product.categories))]
        .filter((category) => matches(category, terms));
      const regions = window.RG.data.getRegions().filter((region) =>
        matches([region.name, region.shortDescription, ...region.signatureCrafts].join(' '), terms)
      );
      const artisans = window.RG.data.getArtisans().filter((artisan) =>
        matches([artisan.name, artisan.region, artisan.district, artisan.craft, artisan.shortBio].join(' '), terms)
      );
      const journal = window.RG.data.getJournalPosts().filter((post) =>
        matches([post.title, post.category, post.excerpt].join(' '), terms)
      );
      return { products, categories, regions, artisans, journal };
    }
  };
})(window);
