import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { env } from "./env.js";

let io;

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next();
    try {
      const payload = jwt.verify(token, env.jwtSecret);
      socket.user = payload;
      return next();
    } catch (err) {
      return next(new Error("Unauthorized socket"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user?.id;
    if (userId) {
      socket.join(`user:${userId}`);
      socket.join(`role:${socket.user.role}`);
    }

    socket.on("join-complaint", (complaintId) => {
      socket.join(`complaint:${complaintId}`);
    });
  });

  return io;
}

export function getIO() {
  if (!io) {
    throw new Error("Socket.io not initialized");
  }
  return io;
}
