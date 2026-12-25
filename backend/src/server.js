
import "dotenv/config";

import app from "./app.js";
import { initializeWebSocket } from "./websocket/socket.server.js";
import { startOutboxWorker } from "./workers/outbox.worker.js";

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
    console.log(`Sprintly is running on ${PORT}`);
});

initializeWebSocket(server);

// Start the transactional outbox relay.
startOutboxWorker();
