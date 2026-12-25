import { processOutboxBatch } from "../services/outbox.service.js";

const POLL_INTERVAL = 1000;
let isRunning = false;
let pollTimer = null;
let activePoll = null;

const startOutboxWorker = () => {
    if (isRunning) return;
    isRunning = true;
    console.log("Outbox worker started");

    const poll = async () => {
        if (!isRunning) return;
        activePoll = processOutboxBatch();

        try {
            await activePoll;
        } catch (error) {
            console.error("Unexpected outbox worker error:", error);
        } finally {
            activePoll = null;
        }

        if (isRunning) pollTimer = setTimeout(poll, POLL_INTERVAL);
    };

    void poll();
};

const stopOutboxWorker = async () => {
    isRunning = false;
    if (pollTimer) {
        clearTimeout(pollTimer);
        pollTimer = null;
    }
    if (activePoll) await activePoll;
    console.log("Outbox worker stopped");
};

export { startOutboxWorker, stopOutboxWorker };
