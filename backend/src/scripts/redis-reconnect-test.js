
import "dotenv/config";
import Redis from "ioredis";

const subscriber = new Redis(process.env.REDIS_URL, {
    retryStrategy(times) {
        return Math.min(times * 1000, 10000);
    },
    autoResubscribe: true
});

const publisher = new Redis(process.env.REDIS_URL);

const channel = "sprintly:test:reconnect";

subscriber.on("ready", () => {
    console.log("Subscriber ready");
});

subscriber.on("reconnecting", (delay) => {
    console.log(`Reconnecting in ${delay}ms`);
});

subscriber.on("error", (error) => {
    console.log("Subscriber error:", error.message);
});

subscriber.on("message", (receivedChannel, message) => {
    console.log("Received:", receivedChannel, message);
});

await subscriber.subscribe(channel);
console.log("Subscribed to:", channel);

console.log("Now stop Valkey, wait a few seconds, and restart it.");

process.stdin.resume();

process.stdin.on("data", async () => {
    try {
        await publisher.publish(channel, "reconnection-success");
        console.log("Test message published");
    } catch (error) {
        console.log("Publish failed:", error.message);
    }
});

process.on("SIGINT", async () => {
    subscriber.disconnect();
    publisher.disconnect();
    process.exit(0);
});
publisher.on("error", (error) => {
    console.log("Publisher error:", error.message);
});