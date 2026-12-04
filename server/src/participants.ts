import { io } from "./io";
import {
    ROOMS,
    findSocket,
    lastPollOf,
    participants,
    pollState,
    sendPresents,
} from "./store";

type Auth = {
    pseudo?: unknown;
};

export function registerParticipants(): void {
    io.use((socket, next) => {
        const auth = socket.handshake.auth as Auth;
        const pseudo = typeof auth.pseudo === "string" ? auth.pseudo.trim() : "";
        if (!pseudo) {
            return next(new Error("Le pseudo est obligatoire"));
        }
        const other = findSocket(pseudo);
        if (other) {
            return next(new Error(`Le pseudo ${pseudo} est déjà pris`));
        }
        socket.data.pseudo = pseudo;
        next();
    });

    io.on("connection", (socket) => {
        const pseudo = socket.data.pseudo;
        const participant = participants.get(pseudo) ?? { pseudo, room: null };
        participants.set(pseudo, participant);
        console.log(`${pseudo} connecté`);

        function enterRoom(room: string): void {
            socket.join(room);
            participant.room = room;
            sendPresents(room);
            const poll = lastPollOf(room);
            socket.emit("poll:state", poll ? pollState(poll, pseudo) : null);
        }

        participant.room = null;
        socket.emit("session", { pseudo, rooms: ROOMS, room: null });

        socket.on("room:join", (room, ack) => {
            if (typeof ack !== "function") return;
            if (!ROOMS.includes(room)) {
                return ack({ ok: false, error: "Salle inconnue" });
            }
            const previous = participant.room;
            if (previous === room) {
                return ack({ ok: true });
            }
            ack({ ok: true });
            if (previous) {
                socket.leave(previous);
                sendPresents(previous);
            }
            enterRoom(room);
        });

        socket.on("disconnect", () => {
            console.log(`${pseudo} déconnecté`);
            if (participant.room) sendPresents(participant.room);
        });
    });
}
