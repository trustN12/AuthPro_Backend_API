
import assert from "node:assert/strict";
import { redis, waitForCacheReady } from "../config/redis.js";
import { clearUserProfileCache } from "../services/cacheRecovery.service.js";

const testCacheRecovery = async () => {
  const profileKey1 = "authpro:user:profile:recovery-test-1";
  const profileKey2 = "authpro:user:profile:recovery-test-2";
  const rateLimitKey = "authpro:rl:login:recovery-test";

  try {
    // 1. Establish Redis connection
    await redis.ping();
await waitForCacheReady();

    // 2. Create test profile cache entries
    await redis.set(
      profileKey1,
      JSON.stringify({ name: "Old Name 1" }),
      "EX",
      300
    );

    await redis.set(
      profileKey2,
      JSON.stringify({ name: "Old Name 2" }),
      "EX",
      300
    );

    console.log("STEP 1: Profile cache entries created.");

    // 3. Create a test rate limiter key
    await redis.set(rateLimitKey, "4", "EX", 900);

    console.log("STEP 2: Rate limiter key created.");

    // 4. Execute cache recovery
    const deletedCount = await clearUserProfileCache(redis);

    console.log("STEP 3: Deleted keys:", deletedCount);

    // 5. Verify profile cache entries were deleted
    const profile1 = await redis.exists(profileKey1);
    const profile2 = await redis.exists(profileKey2);

    assert.equal(profile1, 0);
    assert.equal(profile2, 0);

    console.log("STEP 4: Profile cache entries removed.");

    // 6. Verify rate limiter key was preserved
    const rateLimitValue = await redis.get(rateLimitKey);

    assert.equal(rateLimitValue, "4");

    console.log("STEP 5: Rate limiter value:", rateLimitValue);

    const ttl = await redis.ttl(rateLimitKey);

    assert.ok(ttl > 0 && ttl <= 900);

    console.log("STEP 6: Rate limiter TTL:", ttl);

    console.log("TEST PASSED: Cache recovery successful.");
  } catch (error) {
    console.error("TEST FAILED:", error.message);
    process.exitCode = 1;
  } finally {
    try {
      await redis.del(profileKey1, profileKey2, rateLimitKey);
    } finally {
      await redis.quit();
    }
  }
};

testCacheRecovery();
