import { animators, io } from "./io";
import type { Participant, Poll, Vote } from "./types";
import type {
    PollInput,
    PollState,
    Results,
    RoomOverview,
} from "./events";

export const ROOMS = ["Salle 1", "Salle 2", "Salle 3"];

export const participants = new Map<Participant["pseudo"], Participant>();
export const polls: Poll[] = [];
export const votes: Vote[] = [];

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
    notifyAnimators();
}

export function openPollOf(room: string): Poll | undefined {
    return polls.find((poll) => poll.room === room && poll.open);
}

export function lastPollOf(room: string): Poll | undefined {
    return polls.findLast((poll) => poll.room === room);
}

export function voteOf(pollId: Poll["id"], pseudo: Participant["pseudo"]): Vote | undefined {
    return votes.find((vote) => vote.pollId === pollId && vote.pseudo === pseudo);
}

export function results(poll: Poll): Results {
    const counts: Results = {};
    for (const choice of poll.choices) counts[choice] = 0;
    for (const vote of votes) {
        if (vote.pollId === poll.id) counts[vote.choice] = (counts[vote.choice] ?? 0) + 1;
    }
    return counts;
}

export function pollState(poll: Poll, pseudo: Participant["pseudo"] | null): PollState {
    return {
        poll,
        results: results(poll),
        myVote: pseudo ? voteOf(poll.id, pseudo)?.choice ?? null : null,
    };
}

export function overview(): RoomOverview[] {
    return ROOMS.map((room) => {
        const poll = lastPollOf(room);
        const people = presents(room);
        return {
            room,
            presents: people,
            poll: poll ? pollState(poll, null) : null,
        };
    });
}

export function notifyAnimators(): void {
    animators.emit("rooms:overview", overview());
}

export function startPoll(input: PollInput): void {
    const poll: Poll = {
        id: polls.length + 1,
        room: input.room,
        question: input.question.trim(),
        choices: input.choices.map((choice) => choice.trim()),
        open: true,
    };
    polls.push(poll);
    io.to(poll.room).emit("poll:state", pollState(poll, null));
    notifyAnimators();
}

export function closePoll(poll: Poll): void {
    poll.open = false;
    io.to(poll.room).emit("poll:closed", { pollId: poll.id, results: results(poll) });
    notifyAnimators();
}
