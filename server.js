const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();

// ✅ Allow your production frontend to call the backend
const FRONTEND_URL = process.env.FRONTEND_URL || "*";
app.use(cors({ origin: FRONTEND_URL, methods: ["GET","POST"] }));

// (optional) simple health route
app.get("/", (_req, res) => res.send("OK"));

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: FRONTEND_URL, methods: ["GET","POST"] },
});

const rooms = {}; // { roomId: { password, hostId } }

io.on("connection", (socket) => {
  console.log("✅ Socket connected:", socket.id);

  socket.on("createRoom", ({ roomId, password }) => {
    socket.join(roomId);
    rooms[roomId] = { password, hostId: socket.id };
    socket.emit("roomCreated", { roomId, color: "white" });
  });

  socket.on("joinRoom", ({ roomId, password }) => {
    const roomData = rooms[roomId];
    if (!roomData) return socket.emit("errorMessage", "Room not found");

    const room = io.sockets.adapter.rooms.get(roomId);
    const playersCount = room ? room.size : 0;
    if (playersCount >= 2) return socket.emit("roomFull");

    if (roomData.password && roomData.password !== password) {
      return socket.emit("errorMessage", "Incorrect password");
    }

    socket.join(roomId);
    socket.emit("roomJoined", { roomId, color: "black" });
    socket.to(roomId).emit("opponent-joined", { playerId: socket.id, color: "black" });
  });

  socket.on("move", (move) => {
    const roomsOfSocket = [...socket.rooms].filter((r) => r !== socket.id);
    if (!roomsOfSocket.length) return;
    const roomId = roomsOfSocket[0];
    socket.to(roomId).emit("opponent-move", move);
  });
});

// ✅ Use Render’s port
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
