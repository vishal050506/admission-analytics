/**
 * Lightweight, RBAC-scoped in-memory TTL cache for analytics queries.
 * Keys always include user role, user ID, and team ID so cached results
 * can never leak across authorization boundaries.
 */
const DEFAULT_TTL_MS = Number(process.env.ANALYTICS_CACHE_TTL_MS) || 30 * 1000;
const MAX_ENTRIES = 500;

const cacheStore = new Map();

const sortObject = (val) => {
  if (Array.isArray(val)) return val.map(sortObject);
  if (val && typeof val === 'object' && !(val instanceof Date)) {
    return Object.keys(val)
      .sort()
      .reduce((acc, k) => {
        if (val[k] !== undefined) acc[k] = sortObject(val[k]);
        return acc;
      }, {});
  }
  return val;
};

const buildCacheKey = (namespace, user, payload) => {
  const scope = {
    role: user?.role || 'anon',
    userId: user?._id ? String(user._id) : '',
    teamId: user?.currentTeamId ? String(user.currentTeamId) : '',
  };
  return `${namespace}:${JSON.stringify(scope)}:${JSON.stringify(sortObject(payload))}`;
};

const get = (key) => {
  const entry = cacheStore.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cacheStore.delete(key);
    return null;
  }
  return entry.value;
};

const set = (key, value, ttlMs = DEFAULT_TTL_MS) => {
  if (cacheStore.size >= MAX_ENTRIES) {
    const oldestKey = cacheStore.keys().next().value;
    if (oldestKey !== undefined) {
      cacheStore.delete(oldestKey);
    }
  }
  cacheStore.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
};

const clear = () => {
  cacheStore.clear();
};

const stats = () => ({
  size: cacheStore.size,
  ttlMs: DEFAULT_TTL_MS,
  maxEntries: MAX_ENTRIES,
});

module.exports = {
  buildCacheKey,
  get,
  set,
  clear,
  stats,
};
