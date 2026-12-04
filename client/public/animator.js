const SERVER_URL = `${location.protocol}//${location.hostname}:4000`;

const loginForm = document.getElementById("login");
const loginError = document.getElementById("login-error");
const app = document.getElementById("app");
const statusEl = document.getElementById("status");

let socket = null;
let rooms = [];

loginForm.onsubmit = (e) => {
    e.preventDefault();
    connect(document.getElementById("token").value);
};

function connect(token) {
    socket?.disconnect();
    loginError.textContent = "";
    socket = io(`${SERVER_URL}/animator`, {
        auth: { token },
        transports: ["websocket"],
    });

    socket.on("connect", () => {
        loginForm.hidden = true;
        app.hidden = false;
        statusEl.textContent = "";
    });

    socket.on("connect_error", (err) => {
        if (socket.active) {
            statusEl.className = "error";
            statusEl.textContent = "Connexion perdue, nouvelle tentative…";
            return;
        }
        loginError.textContent = err.message;
        loginForm.hidden = false;
        app.hidden = true;
    });

    socket.on("disconnect", () => {
        statusEl.className = "error";
        statusEl.textContent = "Connexion perdue, reconnexion…";
    });

    socket.on("rooms:overview", (data) => {
        rooms = data;
        renderOverview();
    });
}

function fillSelect(select, values) {
    const selected = select.value;
    select.replaceChildren(...values.map((value) => new Option(value, value)));
    if (values.includes(selected)) select.value = selected;
}

function showReply(el, reply, message) {
    el.className = reply.ok ? "success" : "error";
    el.textContent = reply.ok ? message : `Refusé : ${reply.error}`;
}

function renderOverview() {
    fillSelect(document.getElementById("poll-room"), rooms.map((r) => r.room));
    fillSelect(document.getElementById("message-room"), rooms.map((r) => r.room));
    fillPseudos();
    const container = document.getElementById("overview");
    container.replaceChildren();
    for (const room of rooms) {
        const card = document.createElement("section");
        card.className = "card";
        const title = document.createElement("h2");
        title.textContent = room.room;
        const info = document.createElement("p");
        info.className = "muted";
        info.textContent = `${room.presents.length} présent(s), ${room.voted} ont voté : ${room.presents.join(", ") || "personne"}`;
        card.append(title, info);

        if (!room.poll) {
            const empty = document.createElement("p");
            empty.textContent = "Aucun sondage";
            card.appendChild(empty);
            container.appendChild(card);
            continue;
        }

        const { poll } = room.poll;
        const question = document.createElement("h3");
        question.textContent = poll.open ? poll.question : `${poll.question} (clos)`;
        card.appendChild(question);
        if (poll.open && room.poll.timeLeft !== null) {
            const timer = document.createElement("p");
            timer.className = "muted timer";
            timer.dataset.endsAt = Date.now() + room.poll.timeLeft * 1000;
            card.appendChild(timer);
        }
        const list = document.createElement("ul");
        for (const choice of poll.choices) {
            const li = document.createElement("li");
            li.textContent = `${choice} : ${room.poll.results[choice] ?? 0}`;
            list.appendChild(li);
        }
        card.appendChild(list);
        if (poll.open) {
            const button = document.createElement("button");
            button.textContent = "Clore le sondage";
            button.onclick = () => closePoll(room.room);
            card.appendChild(button);
        }
        container.appendChild(card);
    }
    renderTimers();
}

document.getElementById("poll-form").onsubmit = (e) => {
    e.preventDefault();
    const choiceInputs = [...document.querySelectorAll(".poll-choice")];
    const duration = document.getElementById("poll-duration").value;
    socket.emit("poll:open", {
        room: document.getElementById("poll-room").value,
        question: document.getElementById("poll-question").value,
        choices: choiceInputs.map((input) => input.value.trim()).filter(Boolean),
        duration: duration ? Number(duration) : null,
    }, (reply) => {
        showReply(document.getElementById("poll-reply"), reply, "Sondage ouvert");
        if (!reply.ok) return;
        document.getElementById("poll-question").value = "";
        for (const input of choiceInputs) input.value = "";
    });
};

function closePoll(room) {
    socket.emit("poll:close", room, (reply) => {
        showReply(statusEl, reply, `Sondage clos dans ${room}`);
    });
}

function fillPseudos() {
    const room = rooms.find((r) => r.room === document.getElementById("message-room").value);
    fillSelect(document.getElementById("message-pseudo"), room ? room.presents : []);
}

document.getElementById("message-room").onchange = fillPseudos;

document.getElementById("message-form").onsubmit = (e) => {
    e.preventDefault();
    const textInput = document.getElementById("message-text");
    socket.emit("message:send", {
        pseudo: document.getElementById("message-pseudo").value,
        text: textInput.value,
    }, (reply) => {
        showReply(document.getElementById("message-reply"), reply, "Message envoyé");
        if (reply.ok) textInput.value = "";
    });
};

function renderTimers() {
    for (const timer of document.querySelectorAll(".timer")) {
        const left = Math.max(0, Math.ceil((Number(timer.dataset.endsAt) - Date.now()) / 1000));
        timer.textContent = `Temps restant : ${left} s`;
    }
}

setInterval(renderTimers, 1000);
