import { RateLimitError } from "@/shared/errors/application-error";

type Usage = {
  tries: number;
  expiresAt: number;
};

const globalForRateLimiter = globalThis as typeof globalThis & {
  rateLimitUsage?: Map<string, Usage>;
};

function createUsageCache(): Map<string, Usage> {
  const cache = new Map<string, Usage>();
  setInterval(() => {
    const now = Date.now();
    for (const [key, usage] of cache) {
      if (now >= usage.expiresAt) cache.delete(key);
    }
  }, 60_000).unref();
  return cache;
}

const usageByKey = (globalForRateLimiter.rateLimitUsage ??= createUsageCache());

export function applyRateLimiter({
  key,
  maxTries,
  expiresAt,
  message,
}: {
  key: string;
  maxTries: number;
  expiresAt: number;
  message: string;
}): () => void {
  const now = Date.now();
  let usage = usageByKey.get(key);

  if (!usage || now >= usage.expiresAt) {
    usage = { tries: 0, expiresAt };
    usageByKey.set(key, usage);
  }

  if (usage.tries >= maxTries) {
    throw new RateLimitError(message, Math.ceil((usage.expiresAt - now) / 1000));
  }

  usage.tries++;
  const admittedUsage = usage;

  // Return the attempt only to the window that admitted it.
  return () => {
    if (usageByKey.get(key) !== admittedUsage) return;

    admittedUsage.tries--;
    if (admittedUsage.tries === 0) usageByKey.delete(key);
  };
}

export function resetRateLimit(key: string): void {
  usageByKey.delete(key);
}
