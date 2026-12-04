import { Server } from "socket.io";
import type { ClientToServerEvents, ServerToClientEvents, SocketData } from "./events";

export const io = new Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>({
    cors: { origin: "*" },
    transports: ["websocket"],
});

export const animators = io.of("/animator");
