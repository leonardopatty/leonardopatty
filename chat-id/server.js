const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;

const app = express();
app.use(cors());
app.use(express.static('public'));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
  },
});

// Simple in-memory store for connected users: socketId -> name
const socketIdToName = new Map();

function getOnlineCount() {
  return socketIdToName.size;
}

function getTimestamp() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

io.on('connection', (socket) => {
  // Notify new connection (no name yet)
  io.emit('online_count', getOnlineCount());

  socket.on('register', (name) => {
    const safeName = String(name || 'Pengguna').slice(0, 50);
    socketIdToName.set(socket.id, safeName);

    socket.emit('system', {
      type: 'info',
      text: `Selamat datang, ${safeName}!`,
      time: getTimestamp(),
    });

    socket.broadcast.emit('system', {
      type: 'join',
      text: `${safeName} bergabung ke obrolan`,
      time: getTimestamp(),
    });

    io.emit('online_count', getOnlineCount());
  });

  socket.on('chat_message', (msg) => {
    const name = socketIdToName.get(socket.id) || 'Anonim';
    const text = String(msg || '').slice(0, 2000);
    if (!text.trim()) return;

    io.emit('message', {
      from: name,
      text,
      time: getTimestamp(),
    });
  });

  socket.on('typing', (isTyping) => {
    const name = socketIdToName.get(socket.id) || 'Seseorang';
    socket.broadcast.emit('typing', {
      from: name,
      isTyping: Boolean(isTyping),
    });
  });

  socket.on('disconnect', () => {
    const name = socketIdToName.get(socket.id);
    if (name) {
      socketIdToName.delete(socket.id);
      socket.broadcast.emit('system', {
        type: 'leave',
        text: `${name} keluar dari obrolan`,
        time: getTimestamp(),
      });
    }
    io.emit('online_count', getOnlineCount());
  });
});

server.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});