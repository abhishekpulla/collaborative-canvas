(function() {
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d', { alpha: true });
  let dpr = window.devicePixelRatio || 1;

  const State = {
    tool: 'brush',
    color: '#000000',
    width: 4,
    drawing: false,
    current: [],
    ops: [],
    cursors: new Map(),
    tempStrokes: new Map()
  };

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    render();
  }

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function p(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function drawOp(op) {
    if (!op || !op.points || op.points.length === 0) return;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = op.width || 4;
    ctx.strokeStyle = op.tool === 'eraser' ? '#000' : op.color || '#000';
    ctx.globalCompositeOperation = op.tool === 'eraser' ? 'destination-out' : 'source-over';
    const pts = op.points;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1], cur = pts[i];
      const mx = (prev.x + cur.x) / 2, my = (prev.y + cur.y) / 2;
      ctx.quadraticCurveTo(prev.x, prev.y, mx, my);
    }
    ctx.stroke();
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const op of State.ops) drawOp(op);
    if (State.drawing && State.current.length)
      drawOp({ tool: State.tool, color: State.color, width: State.width, points: State.current });
    for (const s of State.tempStrokes.values()) drawOp(s);
  }

  canvas.addEventListener('pointerdown', (ev) => {
    canvas.setPointerCapture(ev.pointerId);
    State.drawing = true;
    State.current = [p(ev)];
    WS.emit('pointer', { x: State.current[0].x, y: State.current[0].y });
  });

  canvas.addEventListener('pointermove', (ev) => {
    const pos = p(ev);
    WS.emit('pointer', { x: pos.x, y: pos.y });
    if (!State.drawing) return;
    State.current.push(pos);
    if (State.current.length % 3 === 0) {
      WS.emit('draw-progress', {
        tool: State.tool,
        color: State.color,
        width: State.width,
        points: State.current.slice(-3)
      });
    }
    render();
  });

  canvas.addEventListener('pointerup', () => {
    if (!State.drawing) return;
    State.drawing = false;
    const op = { tool: State.tool, color: State.color, width: State.width, points: State.current.slice() };
    WS.emit('stroke', op);
    State.current = [];
    render();
  });

  canvas.addEventListener('pointercancel', () => {
    State.drawing = false;
    State.current = [];
    render();
  });

  WS.on('init', (payload) => {
    State.ops = payload.operations || [];
    render();
  });

  WS.on('stroke', (op) => {
    State.ops.push(op);
    State.tempStrokes.delete(op.userId);
    render();
  });

  WS.on('draw-progress', (packet) => {
    let s = State.tempStrokes.get(packet.userId);
    if (!s) {
      s = { tool: packet.tool, color: packet.color, width: packet.width, points: [] };
      State.tempStrokes.set(packet.userId, s);
    }
    s.points.push(...packet.points);
    render();
  });

  WS.on('undo', ({ opId }) => {
    State.ops = State.ops.filter(o => o.id !== opId);
    render();
  });

  WS.on('clear', () => {
    State.ops = [];
    State.tempStrokes.clear();
    render();
  });

  WS.on('pointer', (data) => {
    if (!data || !data.userId) return;
    let item = State.cursors.get(data.userId);
    if (!item) {
      const el = document.createElement('div');
      el.className = 'cursor';
      el.innerHTML = `<div class="dot"></div><div class="lbl"></div>`;
      document.getElementById('main').appendChild(el);
      item = { el, t: null };
      State.cursors.set(data.userId, item);
    }
    const dot = item.el.querySelector('.dot');
    const lbl = item.el.querySelector('.lbl');
    dot.style.background = data.color || '#000';
    lbl.textContent = data.name || 'User';
    item.el.style.left = data.x + 'px';
    item.el.style.top = data.y + 'px';
    if (item.t) clearTimeout(item.t);
    item.t = setTimeout(() => {
      item.el.remove();
      State.cursors.delete(data.userId);
    }, 900);
  });

  window.CanvasState = State;
})();
