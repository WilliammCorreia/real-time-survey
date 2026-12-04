import type { Poll } from "./types";

export type Reply = { ok: true } | { ok: false; error: string };

type Ack = (reply: Reply) => void;

export type ClientToServerEvents = {
    "room:join": (room: string, ack: Ack) => void;
};

export type ServerToClientEvents = {
    session: (session: { pseudo: string; rooms: string[]; room: string | null }) => void;
    "room:presents": (presence: { room: string; presents: string[] }) => void;
};

export type SocketData = {
    pseudo: string;
};
