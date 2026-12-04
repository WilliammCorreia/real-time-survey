import { animators } from "./io";
import type { PollInput } from "./events";
import {
    ROOMS,
    closePoll,
    openPollOf,
    overview,
    startPoll,
} from "./store";

function checkPoll(input: PollInput): string | null {
    if (!ROOMS.includes(input.room)) return "Salle inconnue";
    if (typeof input.question !== "string" || !input.question.trim()) return "La question est obligatoire";
    if (!Array.isArray(input.choices) || input.choices.length < 2 || input.choices.length > 4) {
        return "Il faut entre 2 et 4 choix";
    }
    const choices = input.choices.map((choice) => (typeof choice === "string" ? choice.trim() : ""));
    if (choices.includes("")) return "Un des choix est vide";
    if (new Set(choices).size !== choices.length) return "Deux choix sont identiques";
    if (openPollOf(input.room)) return "Un sondage est déjà ouvert dans cette salle";
    return null;
}

export function registerAnimator(): void {
    animators.use((socket, next) => {
        const { token } = socket.handshake.auth as { token?: unknown };
        if (!process.env.ANIMATOR_TOKEN || token !== process.env.ANIMATOR_TOKEN) {
            return next(new Error("Token animateur invalide"));
        }
        next();
    });

    animators.on("connection", (socket) => {
        console.log("animateur connecté");
        socket.emit("rooms:overview", overview());

        socket.on("poll:open", (data, ack) => {
            if (typeof ack !== "function") return;
            const input: PollInput = { ...data };
            const error = checkPoll(input);
            if (error) {
                return ack({ ok: false, error });
            }
            startPoll(input);
            ack({ ok: true });
        });

        socket.on("poll:close", (room, ack) => {
            if (typeof ack !== "function") return;
            const poll = openPollOf(room);
            if (!poll) {
                return ack({ ok: false, error: "Aucun sondage ouvert dans cette salle" });
            }
            closePoll(poll);
            ack({ ok: true });
        });

        socket.on("disconnect", () => console.log("animateur déconnecté"));
    });
}
