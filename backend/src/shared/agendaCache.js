const entries = new Map();
const CACHE_TTL_MS = 15_000;

function getAgenda(key) {
  const cached = entries.get(key);
  if (!cached) return null;
  if (cached.expiresAt <= Date.now()) {
    entries.delete(key);
    return null;
  }
  return cached.value;
}

function setAgenda(key, value) {
  entries.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function invalidateAgenda() {
  entries.clear();
}

module.exports = { getAgenda, setAgenda, invalidateAgenda };
