const rooms = {}; // roomId: { password, hostId }

io.on("connection", (socket) => {

  // Create Room
  socket.on("createRoom", ({ roomId, password }) => {
    socket.join(roomId);
    rooms[roomId] = { password, hostId: socket.id };
    console.log(`Room created: ${roomId} with password: ${password}`);

    // ✅ Notify host
    socket.emit("roomCreated", { roomId });
  });

  // Join Room
  socket.on("joinRoom", ({ roomId, password }) => {
    const roomData = rooms[roomId];
    const room = io.sockets.adapter.rooms.get(roomId);

    if (!roomData) return socket.emit("errorMessage", "Room not found");
    if (room && room.size >= 2) return socket.emit("roomFull");
    if (roomData.password && roomData.password !== password)
      return socket.emit("errorMessage", "Incorrect password");

    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room ${roomId}`);

    const color = room.size === 1 ? "white" : "black";
    socket.emit("playerColor", color);

    socket.to(roomId).emit("opponent-joined", socket.id);
  });

  // Move syncing
  socket.on("move", (move) => {
    const roomsOfSocket = Array.from(socket.rooms).filter((r) => r !== socket.id);
    if (!roomsOfSocket.length) return;
    const roomId = roomsOfSocket[0];
    socket.to(roomId).emit("opponent-move", move);
  });
});
