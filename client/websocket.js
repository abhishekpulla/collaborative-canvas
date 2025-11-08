// client/websocket.js - small wrapper
const socket = io();
window.WS = {
  on: (ev, cb) => socket.on(ev, cb),
  emit: (ev, data) => socket.emit(ev, data),
  id: () => socket.id
};
