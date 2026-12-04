const SERVER_URL = `${location.protocol}//${location.hostname}:4000`;

const loginForm = document.getElementById("login");
const loginError = document.getElementById("login-error");
const app = document.getElementById("app");
const statusEl = document.getElementById("status");
const roomsEl = document.getElementById("rooms");

let socket = null;
let currentRoom = null;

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
    });

    socket.on("room:presents", ({ room, presents }) => {
        if (room !== currentRoom) return;
        document.getElementById("presents").textContent = presents.join(", ");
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
    });
}
