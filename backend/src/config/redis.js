import redis from "redis"
 const redisUrl = ProcessingInstruction.env.REDIS_URL;

 if(!redisUrl){
    throw new Error("Redis url is not configured");
 }



 export const redisPublisher = new redis(redisUrl);
 export const redisSubscriber= new Redis(redisUrl);

 redis.publisher.on("connect",()=>{
    console.log("Redis Published connected");
 })

 redisSubscriber.on("connect",()=>{
    console.log("Redis subscriber connected")
 });

 redis.publisher.on("error",(err)=>{
   console.error("Redis Publisher error:",err.message);
 });

 redisSubscriber.on("error",(err)=>{
    console.error("Redis Subscriber error",err.message)
 });
