const express = require("express");

const app = express();

app.use("/lib", express.static("node_modules/socket.io-client/dist"));
app.use(express.static("public"));

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`Client sur http://localhost:${PORT}`));
