(() => {
  let items = Storage.load();
  let filter = 'all';
  let viewMode = 'grid';
  let sortMode = 'updated';
  let searchQuery = '';
  let selectedId = items[0]?.id || null;
  let recorder = null, recChunks = [], recBlob = null;
  let deferredInstallPrompt = null;

  const $ = (id) => document.getElementById(id);
  const isMobile = () => window.innerWidth <= 768;

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function persist() {
    if (!Storage.save(items)) toast('Storage quota reached');
    updateStorageMeter();
  }

  function updateStorageMeter() {
    const bytes = Storage.approxBytes();
    const max = 5 * 1024 * 1024;
    const pct = Math.min(100, Math.round((bytes / max) * 100));
    $('meterFill').style.width = pct + '%';
    $('meterText').textContent = `${(bytes / 1024).toFixed(1)} KB local (${pct}%)`;
  }

  function closeDrawers() {
    $('rail').classList.remove('open');
    $('inspector').classList.remove('open');
    $('backdrop').classList.remove('show');
  }

  function openInspectorMobile() {
    if (!isMobile()) return;
    $('rail').classList.remove('open');
    $('inspector').classList.add('open');
    $('backdrop').classList.add('show');
  }

  function syncSearchInputs(val) {
    searchQuery = val;
    if ($('searchInput').value !== val) $('searchInput').value = val;
    if ($('mobileSearchInput').value !== val) $('mobileSearchInput').value = val;
    renderItems();
  }

  function filteredItems() {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((i) => {
      if (filter === 'pinned' && !i.pinned) return false;
      if (!['all', 'pinned'].includes(filter) && i.type !== filter) return false;
      if (!q) return true;
      const listTxt = (i.items || []).map((x) => x.text).join(' ');
      return [i.title, i.content, i.caption, listTxt].some((v) => (v || '').toLowerCase().includes(q));
    });
    if (sortMode === 'title') list.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    else if (sortMode === 'created') list.sort((a, b) => b.ts - a.ts);
    else list.sort((a, b) => b.upd - a.upd);
    return list;
  }

  function renderCounts() {
    const counts = {
      all: items.length,
      pinned: items.filter((i) => i.pinned).length,
      note: items.filter((i) => i.type === 'note').length,
      list: items.filter((i) => i.type === 'list').length,
      audio: items.filter((i) => i.type === 'audio').length,
      video: items.filter((i) => i.type === 'video').length,
      image: items.filter((i) => i.type === 'image').length,
      board: items.filter((i) => i.type === 'board').length
    };
    document.querySelectorAll('[data-count]').forEach((el) => {
      el.textContent = counts[el.dataset.count] ?? 0;
    });
  }

  function renderItems() {
    const host = $('itemsContainer');
    const list = filteredItems();
    host.className = viewMode === 'list' ? 'list-view' : viewMode === 'compact' ? 'compact-view' : 'grid-view';

    if (!list.length) {
      host.innerHTML = '<div style="color:var(--text-muted);font-family:var(--font-mono);font-size:12px;padding:16px;">No matching items.</div>';
      return;
    }

    if (viewMode === 'compact') {
      host.innerHTML = list.map((item) => `
        <div class="compact-row ${item.id === selectedId ? 'selected' : ''}" data-id="${item.id}">
          <span class="card-type">${item.type}</span>
          <span class="card-title">${esc(item.title || 'Untitled')}</span>
          <span class="card-meta">${new Date(item.upd).toLocaleDateString()}</span>
          <button class="btn btn-icon" data-del="${item.id}" title="Delete">x</button>
        </div>
      `).join('');
    } else {
      host.innerHTML = list.map((item) => {
        let body = '';
        if (item.type === 'note') body = `<div class="card-body">${esc(item.content || '')}</div>`;
        else if (item.type === 'list') {
          const rows = (item.items || []).slice(0, 4).map((r) => `${r.done ? '[x]' : '[ ]'} ${esc(r.text)}`).join('\n');
          body = `<div class="card-body">${rows}</div>`;
        } else if (item.type === 'image' && item.fileData) {
          body = `<img class="card-media" src="${item.fileData}" alt="">`;
        } else if (item.type === 'board' && item.canvasData) {
          body = `<img class="card-media" src="${item.canvasData}" alt="">`;
        } else if (item.type === 'audio') {
          body = `<div class="card-body">Audio clip${item.fileName ? ': ' + esc(item.fileName) : ''}</div>`;
        } else if (item.type === 'video') {
          body = `<div class="card-body">Video clip${item.fileName ? ': ' + esc(item.fileName) : ''}</div>`;
        }

        return `
          <div class="card t-${item.type} ${item.id === selectedId ? 'selected' : ''}" data-id="${item.id}">
            <div class="card-head">
              <span class="card-title">${item.pinned ? '* ' : ''}${esc(item.title || 'Untitled')}</span>
              <span class="card-type">${item.type}</span>
            </div>
            ${body}
            <div class="card-meta">
              <span>${new Date(item.upd).toLocaleDateString()}</span>
              <button class="btn btn-icon" data-del="${item.id}" title="Delete">x</button>
            </div>
          </div>
        `;
      }).join('');
    }

    host.querySelectorAll('[data-id]').forEach((el) => {
      el.addEventListener('click', () => {
        selectedId = el.dataset.id;
        renderItems();
        renderInspector();
        openInspectorMobile();
      });
    });

    host.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.del;
        items = items.filter((i) => i.id !== id);
        if (selectedId === id) selectedId = items[0]?.id || null;
        persist();
        renderCounts();
        renderItems();
        renderInspector();
        toast('Deleted');
      });
    });
  }

  function renderInspector() {
    const body = $('inspectorBody');
    const item = items.find((i) => i.id === selectedId);
    if (!item) {
      body.innerHTML = '<div style="color:var(--text-muted);font-size:12px;">Select an item or create a new one.</div>';
      return;
    }

    let extra = '';
    if (item.type === 'note') {
      extra = `
        <div>
          <label class="field-label" for="insContent">Content</label>
          <textarea id="insContent" class="textarea">${esc(item.content || '')}</textarea>
        </div>
      `;
    } else if (item.type === 'list') {
      const rows = (item.items || []).map((r, idx) => `
        <div class="check-row">
          <input type="checkbox" data-chk="${idx}" ${r.done ? 'checked' : ''}>
          <input class="input" data-chk-txt="${idx}" value="${esc(r.text)}">
          <button class="btn btn-icon" data-chk-rm="${idx}">x</button>
        </div>
      `).join('');
      extra = `
        <div>
          <label class="field-label">Checklist</label>
          <div id="checklistRows">${rows}</div>
          <button class="btn" id="addCheckRow">+ Add Row</button>
        </div>
      `;
    } else if (item.type === 'image') {
      extra = `
        <div>
          <label class="field-label" for="insFile">Replace Image</label>
          <input id="insFile" type="file" accept="image/*" class="input">
          ${item.fileData ? `<img src="${item.fileData}" class="card-media" style="margin-top:8px;max-height:200px;">` : ''}
        </div>
        <div>
          <label class="field-label" for="insCaption">Caption</label>
          <input id="insCaption" class="input" value="${esc(item.caption || '')}">
        </div>
      `;
    } else if (item.type === 'audio') {
      extra = `
        <div>
          <label class="field-label">Recorder / Upload</label>
          <div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
            <button class="btn" id="recStart">Record</button>
            <button class="btn" id="recStop">Stop</button>
            <input id="insAudioFile" type="file" accept="audio/*" class="input">
          </div>
          ${item.fileData ? `<audio controls src="${item.fileData}" style="width:100%;"></audio>` : ''}
        </div>
      `;
    } else if (item.type === 'video') {
      extra = `
        <div>
          <label class="field-label" for="insVideoFile">Video File</label>
          <input id="insVideoFile" type="file" accept="video/*" class="input">
          ${item.fileData ? `<video controls src="${item.fileData}" style="width:100%;margin-top:8px;"></video>` : ''}
        </div>
      `;
    } else if (item.type === 'board') {
      extra = `
        <div>
          ${item.canvasData ? `<img src="${item.canvasData}" class="card-media" style="max-height:200px;margin-bottom:8px;">` : ''}
          <button class="btn primary" id="openBoardBtn">Open Full Whiteboard</button>
        </div>
      `;
    }

    body.innerHTML = `
      <div>
        <label class="field-label" for="insTitle">Title</label>
        <input id="insTitle" class="input" value="${esc(item.title || '')}">
      </div>
      <div class="check-row">
        <input id="insPinned" type="checkbox" ${item.pinned ? 'checked' : ''}>
        <label for="insPinned">Pinned</label>
      </div>
      ${extra}
      <div style="display:flex;gap:6px;margin-top:auto;">
        <button class="btn primary" id="saveItemBtn" style="flex:1;">Save</button>
        <button class="btn danger" id="deleteItemBtn">Delete</button>
      </div>
    `;

    const readFile = (input, cb) => {
      const f = input?.files?.[0];
      if (!f) return;
      const fr = new FileReader();
      fr.onload = () => cb(fr.result, f.name);
      fr.readAsDataURL(f);
    };

    $('insFile')?.addEventListener('change', (e) => readFile(e.target, (data) => { item.fileData = data; renderInspector(); }));
    $('insVideoFile')?.addEventListener('change', (e) => readFile(e.target, (data, name) => { item.fileData = data; item.fileName = name; renderInspector(); }));
    $('insAudioFile')?.addEventListener('change', (e) => readFile(e.target, (data, name) => { item.fileData = data; item.fileName = name; renderInspector(); }));
    $('openBoardBtn')?.addEventListener('click', () => Whiteboard.open(item, $('wbTitle')));

    $('addCheckRow')?.addEventListener('click', () => {
      item.items = item.items || [];
      item.items.push({ id: Storage.uid(), text: '', done: false });
      renderInspector();
    });

    $('recStart')?.addEventListener('click', async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recChunks = [];
        recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (e) => { if (e.data.size > 0) recChunks.push(e.data); };
        recorder.onstop = () => {
          recBlob = new Blob(recChunks, { type: recorder.mimeType || 'audio/webm' });
          const fr = new FileReader();
          fr.onload = () => { item.fileData = fr.result; item.fileName = 'recording.webm'; renderInspector(); };
          fr.readAsDataURL(recBlob);
          stream.getTracks().forEach((t) => t.stop());
        };
        recorder.start();
        toast('Recording...');
      } catch (_) {
        toast('Microphone unavailable');
      }
    });
    $('recStop')?.addEventListener('click', () => {
      if (recorder && recorder.state === 'recording') recorder.stop();
    });

    $('saveItemBtn').addEventListener('click', () => {
      item.title = $('insTitle').value.trim() || 'Untitled';
      item.pinned = $('insPinned').checked;
      item.upd = Date.now();
      if (item.type === 'note') item.content = $('insContent').value;
      if (item.type === 'image') item.caption = $('insCaption').value;
      if (item.type === 'list') {
        item.items = Array.from(document.querySelectorAll('#checklistRows .check-row')).map((row) => ({
          id: Storage.uid(),
          done: row.querySelector('input[type="checkbox"]').checked,
          text: row.querySelector('input[type="text"]').value
        }));
      }
      persist();
      renderCounts();
      renderItems();
      closeDrawers();
      toast('Saved');
    });

    $('deleteItemBtn').addEventListener('click', () => {
      items = items.filter((i) => i.id !== item.id);
      selectedId = items[0]?.id || null;
      persist();
      renderCounts();
      renderItems();
      renderInspector();
      closeDrawers();
      toast('Deleted');
    });
  }

  function createItem(type) {
    const now = Date.now();
    const item = {
      id: Storage.uid(),
      type,
      title: 'Untitled ' + type,
      content: '',
      items: type === 'list' ? [{ id: Storage.uid(), text: '', done: false }] : undefined,
      pinned: false,
      ts: now,
      upd: now
    };
    if (type === 'board') {
      selectedId = item.id;
      items.unshift(item);
      persist();
      renderCounts();
      renderItems();
      closeDrawers();
      Whiteboard.open(item, $('wbTitle'));
      return;
    }
    items.unshift(item);
    selectedId = item.id;
    persist();
    renderCounts();
    renderItems();
    renderInspector();
    openInspectorMobile();
  }

  function openModal(title, bodyHtml, onConfirm) {
    $('modalTitle').textContent = title;
    $('modalBody').innerHTML = bodyHtml;
    $('modalBackdrop').classList.add('open');
    $('modalConfirm').onclick = () => {
      onConfirm();
      $('modalBackdrop').classList.remove('open');
    };
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    $('installBanner').classList.add('show');
  });

  $('installBtn').addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    $('installBanner').classList.remove('show');
  });
  $('installDismiss').addEventListener('click', () => $('installBanner').classList.remove('show'));

  $('mobileSearchToggle').addEventListener('click', () => {
    const d = $('mobileSearchDrawer');
    d.classList.toggle('open');
    if (d.classList.contains('open')) $('mobileSearchInput').focus();
  });

  $('searchInput').addEventListener('input', (e) => syncSearchInputs(e.target.value));
  $('mobileSearchInput').addEventListener('input', (e) => syncSearchInputs(e.target.value));

  $('backdrop').addEventListener('click', closeDrawers);
  $('closeInspectorBtn').addEventListener('click', closeDrawers);

  document.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      filter = btn.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach((b) => b.classList.toggle('active', b.dataset.filter === filter));
      renderItems();
      closeDrawers();
    });
  });

  document.querySelectorAll('[data-create]').forEach((btn) => {
    btn.addEventListener('click', () => createItem(btn.dataset.create));
  });

  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      viewMode = btn.dataset.view;
      document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === viewMode));
      renderItems();
    });
  });

  $('sortSelect').addEventListener('change', (e) => { sortMode = e.target.value; renderItems(); });

  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (isMobile()) {
        $('mobileSearchDrawer').classList.add('open');
        $('mobileSearchInput').focus();
      } else {
        $('searchInput').focus();
      }
    }
  });

  $('toggleRailBtn').addEventListener('click', () => {
    if (isMobile()) {
      const next = !$('rail').classList.contains('open');
      closeDrawers();
      if (next) {
        $('rail').classList.add('open');
        $('backdrop').classList.add('show');
      }
    } else {
      $('workspaceGrid').classList.toggle('rail-collapsed');
    }
  });

  $('toggleInspectorBtn').addEventListener('click', () => {
    if (isMobile()) {
      const next = !$('inspector').classList.contains('open');
      closeDrawers();
      if (next) {
        $('inspector').classList.add('open');
        $('backdrop').classList.add('show');
      }
    } else {
      $('workspaceGrid').classList.toggle('inspector-collapsed');
    }
  });

  $('exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ app: 'MantaJunkDrawer', exportedAt: new Date().toISOString(), items }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `manta-junk-drawer-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    toast('Exported JSON');
  });

  $('importInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const parsed = JSON.parse(fr.result);
        const incoming = Array.isArray(parsed) ? parsed : parsed.items;
        if (!Array.isArray(incoming)) throw new Error('Invalid');
        let added = 0;
        incoming.forEach((it) => {
          if (it && it.id && it.type && !items.some((x) => x.id === it.id)) {
            items.push(it);
            added++;
          }
        });
        persist();
        renderCounts();
        renderItems();
        renderInspector();
        toast(`Imported ${added} items`);
      } catch (_) {
        toast('Invalid backup file');
      }
    };
    fr.readAsText(file);
    e.target.value = '';
  });

  $('clearAllBtn').addEventListener('click', () => {
    openModal('Clear All Data', '<div style="font-size:12px;color:var(--text-secondary);">Permanently delete all items from local storage?</div>', () => {
      items = [];
      selectedId = null;
      persist();
      renderCounts();
      renderItems();
      renderInspector();
      toast('Cleared');
    });
  });

  $('modalCancel').addEventListener('click', () => $('modalBackdrop').classList.remove('open'));

  Whiteboard.init($('wbCanvas'), ({ id, title, canvasData }) => {
    const idx = items.findIndex((i) => i.id === id);
    if (idx !== -1) {
      items[idx].title = title;
      items[idx].canvasData = canvasData;
      items[idx].upd = Date.now();
    } else {
      items.unshift({ id: Storage.uid(), type: 'board', title, canvasData, pinned: false, ts: Date.now(), upd: Date.now() });
    }
    persist();
    renderCounts();
    renderItems();
    renderInspector();
    toast('Board saved');
  });

  $('wbPen').addEventListener('click', () => Whiteboard.setTool('pen'));
  $('wbLine').addEventListener('click', () => Whiteboard.setTool('line'));
  $('wbEraser').addEventListener('click', () => Whiteboard.setTool('eraser'));
  $('wbUndo').addEventListener('click', () => Whiteboard.undo());
  $('wbClear').addEventListener('click', () => Whiteboard.clear());
  $('wbColor').addEventListener('input', (e) => Whiteboard.setColor(e.target.value));
  $('wbSize').addEventListener('input', (e) => Whiteboard.setSize(e.target.value));
  $('wbGrid').addEventListener('click', () => toast(Whiteboard.toggleGrid() ? 'Grid on' : 'Grid off'));
  $('wbCancel').addEventListener('click', () => Whiteboard.close());
  $('wbSave').addEventListener('click', () => Whiteboard.save($('wbTitle').value.trim()));

  document.querySelectorAll('.mobile-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.mnav;
      closeDrawers();
      if (target === 'rail') {
        $('rail').classList.add('open');
        $('backdrop').classList.add('show');
      } else if (target === 'inspector') {
        $('inspector').classList.add('open');
        $('backdrop').classList.add('show');
      }
      document.querySelectorAll('.mobile-nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.mnav === target));
    });
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  }

  updateStorageMeter();
  renderCounts();
  renderItems();
  renderInspector();
})();
