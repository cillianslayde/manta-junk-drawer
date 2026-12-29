const Storage = (() => {
  const KEY = 'manta_junk_drawer_gh_v1';

  function uid() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return seed();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : seed();
    } catch (_) {
      return seed();
    }
  }

  function save(items) {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
      return true;
    } catch (_) {
      return false;
    }
  }

  function approxBytes() {
    const raw = localStorage.getItem(KEY) || '';
    return new Blob([raw]).size;
  }

  function seed() {
    const now = Date.now();
    return [
      {
        id: uid(),
        type: 'note',
        title: 'GitHub Pages + Mobile Install',
        content: 'Push this repo to GitHub Pages, open on your phone, and Add to Home Screen for standalone offline use.',
        pinned: true,
        ts: now - 3600000,
        upd: now - 3600000
      },
      {
        id: uid(),
        type: 'list',
        title: 'Quick Checklist',
        items: [
          { id: uid(), text: 'Enable GitHub Actions Pages workflow', done: true },
          { id: uid(), text: 'Export JSON backup before major edits', done: false }
        ],
        pinned: false,
        ts: now - 1800000,
        upd: now - 1800000
      }
    ];
  }

  return { uid, load, save, approxBytes };
})();
