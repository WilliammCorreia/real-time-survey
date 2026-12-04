import type { Poll } from "./types";

export type Reply = { ok: true } | { ok: false; error: string };

type Ack = (reply: Reply) => void;

export type Results = Record<string, number>;

export type PollState = {
    poll: Poll;
    results: Results;
    myVote: string | null;
};

export type RoomOverview = {
    room: string;
    presents: string[];
    poll: PollState | null;
};

export type PollInput = {
    room: string;
    question: string;
    choices: string[];
};

export type ClientToServerEvents = {
    "room:join": (room: string, ack: Ack) => void;
    "poll:open": (input: PollInput, ack: Ack) => void;
    "poll:close": (room: string, ack: Ack) => void;
    "poll:vote": (vote: { pollId: Poll["id"]; choice: string }, ack: Ack) => void;
};

export type ServerToClientEvents = {
    session: (session: { pseudo: string; rooms: string[]; room: string | null }) => void;
    "room:presents": (presence: { room: string; presents: string[] }) => void;
    "poll:state": (state: PollState | null) => void;
    "rooms:overview": (rooms: RoomOverview[]) => void;
    "poll:results": (update: { pollId: Poll["id"]; results: Results }) => void;
    "poll:closed": (update: { pollId: Poll["id"]; results: Results }) => void;
};

export type SocketData = {
    pseudo: string;
};
