const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 8;

interface Bucket {
  count: number;
  windowStart: number;
}

const buckets = new Map<string, Bucket>();

// Clean expired buckets to prevent unlimited memory growth.
function cleanupExpiredBuckets(now: number) {
  for (const [key, bucket] of buckets.entries()) {
    if (now - bucket.windowStart >= WINDOW_MS) {
      buckets.delete(key);
    }
  }
}

export function checkLoginRateLimit(
  key: string
): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();

  // Remove expired records.
  cleanupExpiredBuckets(now);

  const bucket = buckets.get(key);

  // Create a new window if no bucket exists or the previous window expired.
  if (!bucket || now - bucket.windowStart >= WINDOW_MS) {
    buckets.set(key, {
      count: 1,
      windowStart: now,
    });

    return { allowed: true };
  }

  // Block requests after the maximum attempts.
  if (bucket.count >= MAX_ATTEMPTS) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((WINDOW_MS - (now - bucket.windowStart)) / 1000)
    );

    return {
      allowed: false,
      retryAfterSeconds,
    };
  }

  // Increment attempts.
  bucket.count += 1;

  return { allowed: true };
}

export function resetLoginRateLimit(key: string): void {
  buckets.delete(key);
}