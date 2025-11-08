
---

# 🧠 **ARCHITECTURE.md**

Paste this into a new file named `ARCHITECTURE.md`:

```markdown
# 🧩 Architecture Documentation — Real-Time Collaborative Drawing Canvas

---

## 1️⃣ Overview

This application allows multiple users to draw simultaneously on a shared HTML5 canvas with live synchronization.  
It uses **Socket.io** for bidirectional WebSocket communication and **Node.js** for managing shared state between clients.

The server ensures consistency by broadcasting updates to all connected clients within the same room.

---

## 2️⃣ System Components

### 🖥️ Client (Frontend)
- Captures pointer/mouse/touch drawing events.  
- Renders strokes locally using the Canvas API.  
- Sends events like `stroke`, `undo`, `redo`, and `clear` to the server.  
- Receives updates from the server to maintain a synchronized canvas.  
- Displays other users’ cursors and usernames.

### 🧠 Server (Backend)
- Manages connected users and rooms.  
- Stores a shared operation history for each room.  
- Handles global undo/redo operations.  
- Broadcasts real-time updates to all users in a room.  

---

## 3️⃣ Data Flow Diagram

┌────────────┐ stroke event ┌──────────────┐
│ User A │ ─────────────────────────▶ │ Server │
│ (Canvas.js)│ │ (Socket.io) │
└──────┬─────┘ └──────┬───────┘
│ │
│ broadcast to room │
▼ ▼
┌────────────┐ ┌────────────┐
│ User B │ │ User C │
│ (Canvas.js)│ │ (Canvas.js)│
└────────────┘ └────────────┘

---

## 4️⃣ WebSocket Events

| Event | Direction | Payload | Description |
|--------|------------|----------|-------------|
| `join-room` | client → server | `{ room, name }` | Joins a room and registers user. |
| `init` | server → client | `{ operations, users }` | Sends initial canvas state. |
| `stroke` | client ↔ server | `{ tool, color, width, points[] }` | Transmits completed strokes. |
| `pointer` | client ↔ server | `{ x, y }` | Shares live cursor position. |
| `undo` | client ↔ server | none | Removes the last stroke globally. |
| `redo` | client ↔ server | none | Restores last undone stroke. |
| `clear` | client ↔ server | none | Clears the entire canvas for all users. |
| `users` | server → client | `[ { id, name, color } ]` | Updates user list in real-time. |

---

## 5️⃣ Undo/Redo Strategy

Each room maintains two arrays:
- `operations[]` — list of all strokes on the canvas.
- `undone[]` — list of undone operations for redo.

When **Undo**:
- The server pops the latest stroke from `operations`.  
- Broadcasts `undo { opId }` to all clients.  
- Clients remove that stroke locally.

When **Redo**:
- The server pushes the last undone stroke back to `operations`.  
- Broadcasts `stroke` again so all clients re-render it.

---

## 6️⃣ Performance Optimizations

- **Quadratic curves** (`ctx.quadraticCurveTo`) for smooth strokes.  
- **Batched pointer events** to reduce socket traffic.  
- **Single re-render loop** for efficient drawing.  
- **High-DPI scaling** with `window.devicePixelRatio`.  
- **Minimal DOM updates** for cursors and user indicators.  

---

## 7️⃣ Conflict Resolution

- Server acts as **source of truth**.  
- Clients only render operations confirmed by server.  
- Undo/Redo actions are global to ensure synchronization.  
- “Last-write-wins” rule for overlapping strokes.

---

## 8️⃣ Scalability & Persistence

- Horizontal scaling possible using **Redis Pub/Sub** for socket clustering.  
- Persistent snapshots can be stored in **MongoDB or S3**.  
- Canvas deltas can be compressed before transmission.  
- Each room is an isolated session (ideal for multi-user scaling).  

---

## 9️⃣ Future Enhancements

- Persistent save/load canvas.  
- Per-user undo/redo.  
- Shape and text drawing tools.  
- Canvas export (PNG/JPEG).  
- Latency and FPS stats.  
- Authentication with avatars.  

---

## 🔍 Key Design Decisions

| Choice | Reason |
|---------|--------|
| **Socket.io** | Simplifies bidirectional real-time communication. |
| **Vanilla JS + Canvas API** | Demonstrates low-level control and efficiency. |
| **Room-based architecture** | Enables isolated, scalable sessions. |
| **Global undo/redo** | Keeps all users perfectly in sync. |

---

## 👨‍💻 Author

**Abhishek Pulla**  
📧 [pullaabhishek06@gmail.com]  
📅 2025
