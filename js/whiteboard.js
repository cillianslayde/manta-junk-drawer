const Whiteboard = (() => {
  let canvas, ctx, onSaveCallback;
  let tool = 'pen', color = '#e6e6ea', size = 2, gridEnabled = true;
  let drawing = false, startX = 0, startY = 0, lastX = 0, lastY = 0;
  let undoStack = [], editId = null;

  function init(canvasEl, onSave) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    onSaveCallback = onSave;

    canvas.addEventListener('pointerdown', (e) => {
      drawing = true;
      canvas.setPointerCapture?.(e.pointerId);
      const p = pos(e);
      startX = lastX = p.x;
      startY = lastY = p.y;
      pushUndo();
      if (tool === 'pen' || tool === 'eraser') {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const p = pos(e);
      if (tool === 'pen' || tool === 'eraser') {
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = tool === 'eraser' ? '#111113' : color;
        ctx.lineWidth = tool === 'eraser' ? size * 5 : size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
      lastX = p.x;
      lastY = p.y;
    });

    const endStroke = (e) => {
      if (!drawing) return;
      drawing = false;
      if (tool === 'line') {
        const p = pos(e);
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = color;
        ctx.lineWidth = size;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    };

    canvas.addEventListener('pointerup', endStroke);
    canvas.addEventListener('pointercancel', endStroke);
  }

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / Math.max(1, r.width)) * canvas.width,
      y: ((e.clientY - r.top) / Math.max(1, r.height)) * canvas.height
    };
  }

  function pushUndo() {
    if (undoStack.length > 25) undoStack.shift();
    undoStack.push(canvas.toDataURL('image/png'));
  }

  function undo() {
    const prev = undoStack.pop();
    if (!prev) return;
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#111113';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = prev;
  }

  function clear() {
    pushUndo();
    ctx.fillStyle = '#111113';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function open(item, titleInput) {
    editId = item ? item.id : null;
    titleInput.value = item?.title || 'Draft Board';
    undoStack = [];
    const overlay = document.getElementById('wbOverlay');
    overlay.classList.add('open');
    requestAnimationFrame(() => {
      const stage = canvas.parentElement;
      canvas.width = Math.max(1, stage.clientWidth);
      canvas.height = Math.max(1, stage.clientHeight);
      ctx.fillStyle = '#111113';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (item?.canvasData) {
        const img = new Image();
        img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        img.src = item.canvasData;
      }
    });
  }

  function close() {
    document.getElementById('wbOverlay').classList.remove('open');
    editId = null;
  }

  function save(title) {
    const canvasData = canvas.toDataURL('image/png');
    if (onSaveCallback) onSaveCallback({ id: editId, title: title || 'Draft Board', canvasData });
    close();
  }

  return {
    init, open, close, save, undo, clear,
    setTool: (t) => { tool = t; },
    setColor: (c) => { color = c; },
    setSize: (s) => { size = Number(s) || 2; },
    toggleGrid: () => { gridEnabled = !gridEnabled; return gridEnabled; }
  };
})();
