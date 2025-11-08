const nameInput = document.getElementById('nameInput');
const roomInput = document.getElementById('roomInput');
const joinBtn = document.getElementById('joinBtn');
const toolEl = document.getElementById('tool');
const colorEl = document.getElementById('color');
const widthEl = document.getElementById('width');
const undoBtn = document.getElementById('undo');
const redoBtn = document.getElementById('redo');
const clearBtn = document.getElementById('clear');
const userListEl = document.getElementById('userList');
const toggleBtn = document.getElementById('toggleTools');
const leftPanel = document.getElementById('left-panel');

joinBtn.addEventListener('click', () => {
  const name = (nameInput.value || '').trim();
  if (!name) { alert('Please enter your name'); nameInput.focus(); return; }
  const room = (roomInput.value || 'default').trim();
  WS.emit('join-room', { room, name });
  joinBtn.disabled = true;
  joinBtn.textContent = 'Joined';
});

toolEl.addEventListener('change', () => CanvasState.tool = toolEl.value);
colorEl.addEventListener('input', () => CanvasState.color = colorEl.value);
widthEl.addEventListener('input', () => CanvasState.width = +widthEl.value);
undoBtn.addEventListener('click', () => WS.emit('undo'));
redoBtn.addEventListener('click', () => WS.emit('redo'));
clearBtn.addEventListener('click', () => {
  if (confirm('Clear canvas for everyone?')) WS.emit('clear');
});

toggleBtn.addEventListener('click', () => {
  if (leftPanel.style.display === 'none' || !leftPanel.style.display)
    leftPanel.style.display = 'block';
  else
    leftPanel.style.display = 'none';
});

WS.on('users', (users) => {
  userListEl.innerHTML = '';
  users.forEach(u => {
    const li = document.createElement('li');
    const dot = document.createElement('span');
    dot.className = 'user-dot';
    dot.style.background = u.color || '#999';
    const nameSpan = document.createElement('span');
    nameSpan.className = 'user-name';
    nameSpan.textContent = u.name;
    li.appendChild(dot);
    li.appendChild(nameSpan);
    userListEl.appendChild(li);
  });
});
