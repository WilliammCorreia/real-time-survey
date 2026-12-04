import express from "express";
import cors from "cors";
import { io } from "./io";
import { registerParticipants } from "./participants";
import { registerAnimator } from "./animator";

const app = express();
app.use(cors());
app.get("/", (_req, res) => {
    res.json({ message: "Serveur de sondages en direct" });
});

registerParticipants();
registerAnimator();

const PORT = Number(process.env.PORT) || 4000;
const server = app.listen(PORT, () =>
    console.log(`Listening on http://localhost:${PORT}`));
io.attach(server);
