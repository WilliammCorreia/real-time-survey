import express from "express";
import cors from "cors";
import { Server } from "socket.io";

const app = express();
app.use(cors());
app.get("/", (_req, res) => {
    res.json({ message: "Serveur de sondages en direct" });
});

const PORT = Number(process.env.PORT) || 4000;
const server = app.listen(PORT, () =>
    console.log(`Listening on http://localhost:${PORT}`));

const io = new Server(server, {
    cors: { origin: "*" },
    transports: ["websocket"],
});

io.on("connection", (socket) => {
    console.log("Connecté :", socket.id);
    socket.on("disconnect", () => {
        console.log("Parti :", socket.id);
    });
});
