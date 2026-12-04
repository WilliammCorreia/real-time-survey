import { io } from "./io";
import {
    ROOMS,
    findSocket,
    lastPollOf,
    notifyAnimators,
    participants,
    pollState,
    polls,
    results,
    sendPresents,
    voteOf,
    votes,
} from "./store";

type Auth = {
    pseudo?: unknown;
    sessionId?: unknown;
};

export function registerParticipants(): void {
    io.use((socket, next) => {
        const auth = socket.handshake.auth as Auth;
        const pseudo = typeof auth.pseudo === "string" ? auth.pseudo.trim() : "";
        const sessionId = typeof auth.sessionId === "string" ? auth.sessionId : "";
        if (!pseudo) {
            return next(new Error("Le pseudo est obligatoire"));
        }
        const other = findSocket(pseudo);
        if (other && (!sessionId || other.data.sessionId !== sessionId)) {
            return next(new Error(`Le pseudo ${pseudo} est déjà pris`));
        }
        other?.disconnect(true);
        socket.data.sessionId = sessionId;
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

        socket.emit("session", { pseudo, rooms: ROOMS, room: participant.room });
        if (participant.room) enterRoom(participant.room);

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

        socket.on("poll:vote", (vote, ack) => {
            if (typeof ack !== "function") return;
            const poll = polls.find((p) => p.id === vote?.pollId);
            if (!poll) {
                return ack({ ok: false, error: "Sondage inconnu" });
            }
            if (!poll.open) {
                return ack({ ok: false, error: "Le sondage est clos" });
            }
            if (!poll.choices.includes(vote.choice)) {
                return ack({ ok: false, error: "Choix inconnu" });
            }
            if (participant.room !== poll.room) {
                return ack({ ok: false, error: "Tu n'es pas dans la salle de ce sondage" });
            }
            if (voteOf(poll.id, pseudo)) {
                return ack({ ok: false, error: "Tu as déjà voté" });
            }
            votes.push({ pollId: poll.id, pseudo, choice: vote.choice });
            ack({ ok: true });
            io.to(poll.room).emit("poll:results", { pollId: poll.id, results: results(poll) });
            notifyAnimators();
        });

        socket.on("disconnect", () => {
            console.log(`${pseudo} déconnecté`);
            if (participant.room) sendPresents(participant.room);
        });
    });
}
