'use strict';

const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const ChessModule = require('chess.js');
const Chess = typeof ChessModule === 'function'
  ? ChessModule
  : (ChessModule.Chess || ChessModule.default);

if (typeof Chess !== 'function') {
  throw new Error('Não foi possível carregar chess.js. Confirme a versão 0.10.3 no package.json.');
}

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  pingInterval: 25000,
  pingTimeout: 20000,
  serveClient: true,
  maxHttpBufferSize: 1e5
});

const PORT = Number(process.env.PORT) || 3000;
const rooms = new Map();
const waitingQueue = [];
const socketRoom = new Map();
const NAME_MAX = 18;
const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

app.disable('x-powered-by');
app.use(express.static(path.join(__dirname, 'public'), {
  etag: true,
  maxAge: '1h',
  index: 'index.html'
}));
app.get('/health', (_req, res) => res.status(200).json({ ok: true, service: 'checkwin', rooms: rooms.size, queued: waitingQueue.length }));
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

function cleanName(value) {
  const name = String(value || 'Jogador').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, NAME_MAX);
  return name || 'Jogador';
}

function makeRoomCode() {
  let code;
  do {
    code = '';
    for (let i = 0; i < 6; i++) code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  } while (rooms.has(code));
  return code;
}

function ack(reply, payload) {
  if (typeof reply === 'function') reply(payload);
}

function removeFromQueue(socketId) {
  for (let i = waitingQueue.length - 1; i >= 0; i--) {
    if (waitingQueue[i] === socketId) waitingQueue.splice(i, 1);
  }
}

function closeRoom(code, options = {}) {
  const room = rooms.get(code);
  if (!room) return;
  const event = options.event || null;
  const exceptId = options.exceptId || null;
  for (const player of Object.values(room.players)) {
    if (!player) continue;
    socketRoom.delete(player.id);
    if (event && player.id !== exceptId) io.to(player.id).emit(event, options.payload || {});
    const playerSocket = io.sockets.sockets.get(player.id);
    if (playerSocket) playerSocket.leave(code);
  }
  rooms.delete(code);
}

function removeSocketFromRoom(socket, notify = true) {
  const code = socketRoom.get(socket.id);
  if (!code) return;
  const room = rooms.get(code);
  if (!room) {
    socketRoom.delete(socket.id);
    return;
  }
  closeRoom(code, { event: notify ? 'opponentLeft' : null, exceptId: socket.id });
}

function createActiveRoom(white, black) {
  const code = makeRoomCode();
  const room = {
    code,
    game: new Chess(),
    players: { w: white, b: black },
    started: true,
    finished: false,
    createdAt: Date.now()
  };
  rooms.set(code, room);
  for (const player of [white, black]) socketRoom.set(player.id, code);
  const whiteSocket = io.sockets.sockets.get(white.id);
  const blackSocket = io.sockets.sockets.get(black.id);
  if (whiteSocket) whiteSocket.join(code);
  if (blackSocket) blackSocket.join(code);

  io.to(white.id).emit('gameStart', {
    roomCode: code, color: 'w', fen: room.game.fen(), opponentName: black.name
  });
  io.to(black.id).emit('gameStart', {
    roomCode: code, color: 'b', fen: room.game.fen(), opponentName: white.name
  });
  return room;
}

io.on('connection', socket => {
  socket.data.playerName = 'Jogador';

  socket.on('createRoom', (data = {}, reply) => {
    data = data && typeof data === 'object' ? data : {};
    removeSocketFromRoom(socket);
    removeFromQueue(socket.id);
    const name = cleanName(data.name);
    socket.data.playerName = name;
    const code = makeRoomCode();
    const room = {
      code,
      game: new Chess(),
      players: { w: { id: socket.id, name }, b: null },
      started: false,
      finished: false,
      createdAt: Date.now()
    };
    rooms.set(code, room);
    socketRoom.set(socket.id, code);
    socket.join(code);
    socket.emit('roomWaiting', { roomCode: code });
    ack(reply, { ok: true, roomCode: code, waiting: true });
  });

  socket.on('joinRoom', (data = {}, reply) => {
    data = data && typeof data === 'object' ? data : {};
    removeFromQueue(socket.id);
    const code = String(data.roomCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    const room = rooms.get(code);
    if (!room) return ack(reply, { ok: false, error: 'Sala não encontrada. Confira o código.' });
    if (room.started || room.players.b) return ack(reply, { ok: false, error: 'Esta sala já está cheia.' });
    if (room.players.w.id === socket.id) return ack(reply, { ok: false, error: 'Você já está nesta sala.' });

    removeSocketFromRoom(socket);
    const name = cleanName(data.name);
    socket.data.playerName = name;
    room.players.b = { id: socket.id, name };
    room.started = true;
    socketRoom.set(socket.id, code);
    socket.join(code);

    const white = room.players.w;
    const black = room.players.b;
    io.to(white.id).emit('gameStart', { roomCode: code, color: 'w', fen: room.game.fen(), opponentName: black.name });
    io.to(black.id).emit('gameStart', { roomCode: code, color: 'b', fen: room.game.fen(), opponentName: white.name });
    ack(reply, { ok: true, roomCode: code, waiting: false });
  });

  socket.on('quickMatch', (data = {}, reply) => {
    data = data && typeof data === 'object' ? data : {};
    removeSocketFromRoom(socket);
    removeFromQueue(socket.id);
    const name = cleanName(data.name);
    socket.data.playerName = name;

    let opponentId = null;
    while (waitingQueue.length && !opponentId) {
      const candidate = waitingQueue.shift();
      const candidateSocket = io.sockets.sockets.get(candidate);
      if (candidateSocket && candidate !== socket.id && !socketRoom.has(candidate)) opponentId = candidate;
    }
    if (!opponentId) {
      waitingQueue.push(socket.id);
      socket.emit('queueWaiting');
      return ack(reply, { ok: true, waiting: true, message: 'Você entrou na fila. Avisaremos quando outro jogador chegar.' });
    }

    const opponentSocket = io.sockets.sockets.get(opponentId);
    if (!opponentSocket) {
      waitingQueue.push(socket.id);
      return ack(reply, { ok: true, waiting: true });
    }
    const challenger = { id: opponentId, name: cleanName(opponentSocket.data.playerName) };
    const joiner = { id: socket.id, name };
    createActiveRoom(challenger, joiner);
    ack(reply, { ok: true, waiting: false, message: 'Adversário encontrado!' });
  });

  socket.on('cancelQueue', () => removeFromQueue(socket.id));

  socket.on('playMove', (data = {}, reply) => {
    data = data && typeof data === 'object' ? data : {};
    const code = socketRoom.get(socket.id);
    const room = code && rooms.get(code);
    if (!room || !room.started || room.finished) return ack(reply, { ok: false, error: 'Esta partida não está ativa.' });
    const color = room.players.w.id === socket.id ? 'w' : room.players.b && room.players.b.id === socket.id ? 'b' : null;
    if (!color) return ack(reply, { ok: false, error: 'Você não pertence a esta sala.' });
    if (room.game.turn() !== color) return ack(reply, { ok: false, error: 'Ainda não é sua vez.' });

    const raw = data.move || {};
    const from = String(raw.from || '').toLowerCase();
    const to = String(raw.to || '').toLowerCase();
    const promotion = raw.promotion ? String(raw.promotion).toLowerCase() : undefined;
    if (!/^[a-h][1-8]$/.test(from) || !/^[a-h][1-8]$/.test(to)) {
      return ack(reply, { ok: false, error: 'Movimento inválido.' });
    }
    if (promotion && !['q', 'r', 'b', 'n'].includes(promotion)) {
      return ack(reply, { ok: false, error: 'Promoção inválida.' });
    }

    let made;
    try { made = room.game.move({ from, to, ...(promotion ? { promotion } : {}) }); }
    catch (_error) { made = null; }
    if (!made) return ack(reply, { ok: false, error: 'Jogada ilegal. O servidor não aceitou o movimento.' });

    const message = {
      move: { from: made.from, to: made.to, flags: made.flags, ...(made.promotion ? { promotion: made.promotion } : {}) },
      san: made.san,
      fen: room.game.fen(),
      by: room.players[color].name
    };
    io.to(code).emit('moveMade', message);
    if (room.game.game_over()) room.finished = true;
    ack(reply, { ok: true });
  });

  socket.on('resign', () => {
    const code = socketRoom.get(socket.id);
    const room = code && rooms.get(code);
    if (!room || room.finished) return;
    const color = room.players.w.id === socket.id ? 'w' : 'b';
    const winner = color === 'w' ? 'b' : 'w';
    io.to(code).emit('gameEnded', { reason: 'resign', winner });
    closeRoom(code);
  });

  socket.on('leaveRoom', () => removeSocketFromRoom(socket, true));

  socket.on('disconnect', () => {
    removeFromQueue(socket.id);
    const code = socketRoom.get(socket.id);
    if (code) closeRoom(code, { event: 'opponentDisconnected', exceptId: socket.id });
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`CheckWin online ativo na porta ${PORT}`);
});
