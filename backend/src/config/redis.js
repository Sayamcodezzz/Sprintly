import Redis from "ioredis";

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
    throw new Error("Redis URL is not configured");
}

// Publisher client
export const redisPublisher = new Redis(redisUrl);

// Subscriber client
export const redisSubscriber = new Redis(redisUrl);


// Publisher events
redisPublisher.on("connect", () => {
    console.log("Redis Publisher connected");
});

redisPublisher.on("error", (err) => {
    console.error("Redis Publisher error:", err.message);
});


// Subscriber events
redisSubscriber.on("connect", () => {
    console.log("Redis Subscriber connected");
});

redisSubscriber.on("error", (err) => {
    console.error("Redis Subscriber error:", err.message);
});