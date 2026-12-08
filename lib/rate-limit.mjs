export function createRateLimiter({ windowMs = 60_000, max = 20, maxClients = 5_000 } = {}) {
  const clients = new Map();

  function evict(now) {
    for (const [key, entry] of clients) {
      if (now - entry.start >= windowMs) clients.delete(key);
    }
    if (clients.size <= maxClients) return;

    const overflow = clients.size - maxClients;
    const oldest = [...clients.entries()]
      .sort((left, right) => left[1].start - right[1].start)
      .slice(0, overflow);
    for (const [key] of oldest) clients.delete(key);
  }

  return function check(key, now = Date.now()) {
    if (clients.size > maxClients) evict(now);

    const entry = clients.get(key);
    if (!entry || now - entry.start >= windowMs) {
      clients.set(key, { start: now, count: 1 });
      return { limited: false, remaining: max - 1, reset: now + windowMs };
    }

    entry.count += 1;
    return {
      limited: entry.count > max,
      remaining: Math.max(0, max - entry.count),
      reset: entry.start + windowMs
    };
  };
}
