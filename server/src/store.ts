import { io } from "./io";
import type { Participant, Poll, Vote } from "./types";

export const ROOMS = ["Salle 1", "Salle 2", "Salle 3"];

export const participants = new Map<Participant["pseudo"], Participant>();

export function findSocket(pseudo: Participant["pseudo"]) {
    return [...io.sockets.sockets.values()].find((socket) => socket.data.pseudo === pseudo);
}

export function presents(room: string): string[] {
    const ids = io.sockets.adapter.rooms.get(room) ?? new Set<string>();
    return [...ids].flatMap((id) => {
        const socket = io.sockets.sockets.get(id);
        return socket ? [socket.data.pseudo] : [];
    });
}

export function sendPresents(room: string): void {
    io.to(room).emit("room:presents", { room, presents: presents(room) });
}
