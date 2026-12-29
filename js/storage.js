const Storage = (() => {
  const KEY = 'manta_junk_drawer_v3';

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
        title: 'Mobile Layout v3',
        content: 'Search toggles cleanly on phones, cards sit in a 2-column grid, and tapping an item opens the full-height editor.',
        pinned: true,
        ts: now - 3600000,
        upd: now - 3600000
      },
      {
        id: uid(),
        type: 'list',
        title: 'Phone Install Check',
        items: [
          { id: uid(), text: 'Add to Home Screen from browser menu', done: true },
          { id: uid(), text: 'Test offline reload with airplane mode', done: false }
        ],
        pinned: false,
        ts: now - 1800000,
        upd: now - 1800000
      }
    ];
  }

  return { uid, load, save, approxBytes };
})();
