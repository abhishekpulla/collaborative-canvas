
const { DrawingState } = require('./drawing-state');

class RoomManager {
  constructor() {
    this.rooms = new Map(); 
  }

  ensure(roomName = 'default') {
    if (!this.rooms.has(roomName)) {
      this.rooms.set(roomName, { state: new DrawingState(), members: new Set() });
    }
    return this.rooms.get(roomName);
  }

  addMember(roomName, socketId) {
    const r = this.ensure(roomName);
    r.members.add(socketId);
    return r;
  }

  removeMember(roomName, socketId) {
    const r = this.rooms.get(roomName);
    if (!r) return;
    r.members.delete(socketId);
    if (r.members.size === 0) this.rooms.delete(roomName); 
  }

  listRooms() {
    return Array.from(this.rooms.keys());
  }

  getState(roomName) {
    return this.ensure(roomName).state;
  }
}

module.exports = { RoomManager };
