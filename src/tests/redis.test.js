
import { redis, waitForCacheReady } from "../config/redis.js";

const testRedis = async () => {
  try {

     await redis.ping();
    await waitForCacheReady();

    // 1. Store data
    await redis.set("authpro:test:name", "Nabarun");

    console.log("SET:", "Data stored successfully");

    // 2. Retrieve data
    const name = await redis.get("authpro:test:name");

    console.log("GET:", name);

    // 3. Set expiration (60 seconds)
    await redis.expire("authpro:test:name", 60);

    console.log("EXPIRE:", "Key expires in 60 seconds");

    // 4. Check remaining TTL
    const ttl = await redis.ttl("authpro:test:name");

    console.log("TTL:", ttl, "seconds");

    // 5. Delete data
    await redis.del("authpro:test:name");

    console.log("DEL:", "Data deleted successfully");
  } catch (error) {
    console.error("Redis test failed:", error.message);
  }
};

testRedis();
