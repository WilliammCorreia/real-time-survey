const SERVER_URL = `${location.protocol}//${location.hostname}:4000`;

const loginForm = document.getElementById("login");
const loginError = document.getElementById("login-error");
const app = document.getElementById("app");
const statusEl = document.getElementById("status");
const roomsEl = document.getElementById("rooms");
const pollEl = document.getElementById("poll");
const noPollEl = document.getElementById("no-poll");

let socket = null;
let currentRoom = null;
let current = null;
let endsAt = null;

loginForm.onsubmit = (e) => {
    e.preventDefault();
    connect(document.getElementById("pseudo").value);
};

function connect(pseudo) {
    socket?.disconnect();
    loginError.textContent = "";
    socket = io(SERVER_URL, {
        auth: {
            pseudo,
            sessionId: Math.random().toString(36).slice(2) + Date.now().toString(36),
        },
        transports: ["websocket"],
    });

    socket.on("connect", () => {
        statusEl.textContent = "";
    });

    socket.on("connect_error", (err) => {
        if (socket.active) {
            statusEl.textContent = "Connexion perdue, nouvelle tentative…";
            return;
        }
        loginError.textContent = err.message;
        loginForm.hidden = false;
        app.hidden = true;
    });

    socket.on("disconnect", () => {
        statusEl.textContent = "Connexion perdue, reconnexion…";
    });

    socket.on("session", ({ pseudo, rooms, room }) => {
        loginForm.hidden = true;
        app.hidden = false;
        document.getElementById("me").textContent = `Connecté en tant que ${pseudo}`;
        currentRoom = room;
        renderRooms(rooms);
        current = null;
        renderPoll();
    });

    socket.on("room:presents", ({ room, presents }) => {
        if (room !== currentRoom) return;
        document.getElementById("presents").textContent = presents.join(", ");
    });

    socket.on("poll:state", (state) => {
        current = state;
        document.getElementById("vote-reply").textContent = "";
        endsAt = state?.timeLeft ? Date.now() + state.timeLeft * 1000 : null;
        renderPoll();
    });

    socket.on("poll:results", ({ pollId, results }) => {
        if (current?.poll.id !== pollId) return;
        current.results = results;
        renderPoll();
    });

    socket.on("poll:closed", ({ pollId, results }) => {
        if (current?.poll.id !== pollId) return;
        current.results = results;
        current.poll.open = false;
        endsAt = null;
        renderPoll();
    });

    socket.on("message", ({ text }) => {
        document.getElementById("messages").hidden = false;
        const li = document.createElement("li");
        li.textContent = `${new Date().toLocaleTimeString()} : ${text}`;
        document.getElementById("message-list").prepend(li);
    });
}

function renderRooms(rooms) {
    roomsEl.replaceChildren();
    for (const room of rooms) {
        const button = document.createElement("button");
        button.textContent = room;
        button.dataset.room = room;
        button.onclick = () => join(room);
        roomsEl.appendChild(button);
    }
    showRoom();
}

function showRoom() {
    for (const button of roomsEl.children) {
        button.classList.toggle("active", button.dataset.room === currentRoom);
    }
    document.getElementById("room").hidden = !currentRoom;
    document.getElementById("room-name").textContent = currentRoom ?? "";
}

function join(room) {
    socket.emit("room:join", room, (reply) => {
        if (!reply.ok) {
            statusEl.textContent = reply.error;
            return;
        }
        currentRoom = room;
        showRoom();
        renderPoll();
    });
}

function renderPoll() {
    pollEl.hidden = !current;
    noPollEl.hidden = Boolean(current) || !currentRoom;
    if (!current) return;
    const { poll } = current;
    document.getElementById("question").textContent = poll.open ? poll.question : `${poll.question} (terminé)`;
    const choicesEl = document.getElementById("choices");
    choicesEl.replaceChildren();
    const total = Object.values(current.results).reduce((a, b) => a + b, 0);
    for (const choice of poll.choices) {
        const count = current.results[choice] ?? 0;
        const percent = total ? Math.round((count / total) * 100) : 0;
        const button = document.createElement("button");
        button.className = current.myVote === choice ? "choice mine" : "choice";
        button.innerHTML = `<span class="bar" style="width: ${percent}%"></span><span class="label"></span><span class="count">${count} (${percent} %)</span>`;
        button.querySelector(".label").textContent = choice;
        button.onclick = () => vote(choice);
        choicesEl.appendChild(button);
    }
    document.getElementById("vote-info").textContent = current.myVote
        ? `Tu as voté : ${current.myVote}`
        : poll.open ? "Clique sur un choix pour voter" : "Tu n'as pas voté";
    renderTimer();
}

function vote(choice) {
    socket.emit("poll:vote", { pollId: current.poll.id, choice }, (reply) => {
        const replyEl = document.getElementById("vote-reply");
        if (reply.ok) {
            current.myVote = choice;
            renderPoll();
            replyEl.className = "success";
            replyEl.textContent = "Vote accepté";
        } else {
            replyEl.className = "error";
            replyEl.textContent = `Vote refusé : ${reply.error}`;
        }
    });
}

function renderTimer() {
    const timerEl = document.getElementById("timer");
    if (!endsAt || !current?.poll.open) {
        timerEl.textContent = "";
        return;
    }
    const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
    timerEl.textContent = `Temps restant : ${left} s`;
}

setInterval(renderTimer, 1000);
