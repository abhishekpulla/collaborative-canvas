// server/drawing-state.js
const { v4: uuidv4 } = require('uuid');

class DrawingState {
  constructor() {
    this.operations = [];      // canonical operations (committed by server)
    this.undone = [];          // redo stack
    this.users = new Map();    // socketId -> { id, name }
    this.colors = new Map();   // socketId -> color
    this.palette = [
      '#e6194b','#3cb44b','#ffe119','#4363d8','#f58231',
      '#911eb4','#46f0f0','#f032e6','#bcf60c','#fabebe'
    ];
  }

  // Assign or return existing color for user
  assignColor(userId) {
    if (this.colors.has(userId)) return this.colors.get(userId);
    const used = new Set(this.colors.values());
    const c = this.palette.find(col => !used.has(col)) || ('#' + Math.floor(Math.random()*16777215).toString(16).padStart(6,'0'));
    this.colors.set(userId, c);
    return c;
  }

  addUser(user) {
    // user = { id, name }
    this.users.set(user.id, { id: user.id, name: user.name });
    this.assignColor(user.id);
  }

  removeUser(id) {
    this.users.delete(id);
    this.colors.delete(id);
  }

  getUsers() {
    return Array.from(this.users.values()).map(u => ({
      id: u.id,
      name: u.name,
      color: this.colors.get(u.id) || '#999'
    }));
  }

  // Push operation and give it an id/timestamp
  pushOperation(op) {
    if (!op.id) op.id = uuidv4();
    op.ts = Date.now();
    this.operations.push(op);
    // new op invalidates redo
    this.undone = [];
    return op;
  }

  undo() {
    if (this.operations.length === 0) return null;
    const op = this.operations.pop();
    this.undone.push(op);
    return op;
  }

  redo() {
    if (this.undone.length === 0) return null;
    const op = this.undone.pop();
    this.operations.push(op);
    return op;
  }

  clear() {
    this.operations = [];
    this.undone = [];
  }

  allOperations() { return this.operations.slice(); }
}

module.exports = { DrawingState };
