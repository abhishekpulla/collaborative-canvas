const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const { RoomManager } = require('./rooms');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
const PORT = process.env.PORT || 3000;
const rooms = new RoomManager();

app.use(express.static(path.join(__dirname, '..', 'client')));

io.on('connection', (socket) => {
  let joinedRoom = null;

  socket.on('join-room', ({ room = 'default', name = '' } = {}) => {
    joinedRoom = room.trim() || 'default';
    socket.join(joinedRoom);

    const state = rooms.getState(joinedRoom);
    const userName = name && name.trim() ? name.trim() : `User-${socket.id.slice(0, 4)}`;
    const user = { id: socket.id, name: userName };

    state.addUser(user);
    rooms.addMember(joinedRoom, socket.id);

    socket.emit('init', {
      operations: state.allOperations(),
      users: state.getUsers(),
      yourId: socket.id,
      room: joinedRoom
    });

    io.in(joinedRoom).emit('users', state.getUsers());
  });

  socket.on('draw-progress', (data) => {
    if (!joinedRoom) return;
    const state = rooms.getState(joinedRoom);
    const user = state.getUsers().find(u => u.id === socket.id);

    const packet = {
      userId: socket.id,
      color: user?.color || data.color || '#000',
      width: data.width || 4,
      tool: data.tool || 'brush',
      points: data.points || []
    };

    socket.to(joinedRoom).emit('draw-progress', packet);
  });

  socket.on('stroke', (op) => {
    if (!joinedRoom || !op) return;
    const state = rooms.getState(joinedRoom);
    op.userId = socket.id;
    const saved = state.pushOperation(op);
    io.in(joinedRoom).emit('stroke', saved);
  });

  socket.on('pointer', (pos) => {
    if (!joinedRoom) return;
    const state = rooms.getState(joinedRoom);
    const u = state.getUsers().find(x => x.id === socket.id);

    const payload = {
      userId: socket.id,
      x: pos.x,
      y: pos.y,
      name: u ? u.name : `User-${socket.id.slice(0, 4)}`,
      color: u ? u.color : '#000'
    };

    socket.to(joinedRoom).emit('pointer', payload);
  });

  socket.on('undo', () => {
    if (!joinedRoom) return;
    const state = rooms.getState(joinedRoom);
    const undone = state.undo();
    if (undone) io.in(joinedRoom).emit('undo', { opId: undone.id, by: socket.id });
  });

  socket.on('redo', () => {
    if (!joinedRoom) return;
    const state = rooms.getState(joinedRoom);
    const redone = state.redo();
    if (redone) io.in(joinedRoom).emit('stroke', redone);
  });

  socket.on('clear', () => {
    if (!joinedRoom) return;
    const state = rooms.getState(joinedRoom);
    state.clear();
    io.in(joinedRoom).emit('clear');
  });

  socket.on('disconnect', () => {
    if (!joinedRoom) return;
    const state = rooms.getState(joinedRoom);
    state.removeUser(socket.id);
    rooms.removeMember(joinedRoom, socket.id);
    io.in(joinedRoom).emit('users', state.getUsers());
  });
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
