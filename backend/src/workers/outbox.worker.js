
import { processOutboxBatch } from "../services/outbox.service.js";

const POLL_INTERVAL = 1000;

let isRunning = false;

const startOutboxWorker = () => {
    if (isRunning) return;

    isRunning = true;

    console.log("Outbox worker started");

    const poll = async () => {
        if (!isRunning) return;

        await processOutboxBatch();

        if (isRunning) {
            setTimeout(poll, POLL_INTERVAL);
        }
    };

    poll();
};

const stopOutboxWorker = () => {
    isRunning = false;
    console.log("Outbox worker stopped");
};

export {
    startOutboxWorker,
    stopOutboxWorker,
};
