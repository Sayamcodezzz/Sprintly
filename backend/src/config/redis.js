import Redis from "ioredis";
import "dotenv/config";
const redisUrl = process.env.REDIS_URL;

if(!redisUrl){
    throw new Error("Redis url is not configured");
}


// publisher :failed fast when Redis is unavailable 
export const redisPublisher = new Redis(redisUrl,{
    enableOfflineQueue :false,
    commandTimeout: 2000,
    maxRetriesPerRequest: 1,
    retryStrategy:()=>null
});

// subscriber : automatically reconnect and resubscribe  when redis returns

export const redisSubscriber = new Redis(redisUrl,{
    retryStrategy(times){
        const delay = Math.min(times*1000,10000);

        console.log(`Redis subscriber reconnecting in ${delay} ms`);

        return delay;
    }
});