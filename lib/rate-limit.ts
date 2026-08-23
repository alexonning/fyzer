/**
 * Janela deslizante em memória. Suficiente para travar força bruta em uma
 * instância; se um dia rodar em várias, troque o Map por Redis mantendo a API.
 */
type Bucket = { hits: number[]; blockedUntil?: number };

const globalForLimiter = globalThis as unknown as {
  __rateBuckets?: Map<string, Bucket>;
};

const buckets =
  globalForLimiter.__rateBuckets ??
  (globalForLimiter.__rateBuckets = new Map<string, Bucket>());

export type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
};

export function rateLimit(
  key: string,
  { limit = 5, windowMs = 15 * 60_000, blockMs = 15 * 60_000 } = {}
): RateLimitResult {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { hits: [] };

  if (bucket.blockedUntil && bucket.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((bucket.blockedUntil - now) / 1000),
      remaining: 0,
    };
  }

  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);

  if (bucket.hits.length >= limit) {
    bucket.blockedUntil = now + blockMs;
    buckets.set(key, bucket);
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(blockMs / 1000),
      remaining: 0,
    };
  }

  bucket.hits.push(now);
  bucket.blockedUntil = undefined;
  buckets.set(key, bucket);

  if (buckets.size > 5_000) sweep(now, windowMs);

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: limit - bucket.hits.length,
  };
}

/** Chamado após um login bem-sucedido: acerto limpa o histórico de falhas. */
export function resetRateLimit(key: string) {
  buckets.delete(key);
}

function sweep(now: number, windowMs: number) {
  for (const [key, bucket] of buckets) {
    const stale =
      (!bucket.blockedUntil || bucket.blockedUntil < now) &&
      bucket.hits.every((t) => now - t >= windowMs);
    if (stale) buckets.delete(key);
  }
}
