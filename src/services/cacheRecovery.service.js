
const PROFILE_CACHE_PATTERN = "authpro:user:profile:*";

// Remove potentially outdated profile cache entries
export const clearUserProfileCache = async (redisClient) => {
  let cursor = "0";
  let deletedCount = 0;

  try {
    do {
      const [nextCursor, keys] = await redisClient.scan(
        cursor,
        "MATCH",
        PROFILE_CACHE_PATTERN,
        "COUNT",
        100
      );

      cursor = nextCursor;

      if (keys.length > 0) {
        const deleted = await redisClient.unlink(...keys);

        deletedCount += deleted;
      }
    } while (cursor !== "0");

    console.log(
      `Profile cache recovery completed. Deleted ${deletedCount} keys.`
    );

    return deletedCount;
  } catch (error) {
    console.error("Profile cache recovery failed:", error.message);

    throw error;
  }
};
