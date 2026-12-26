/**
 * Keeps the result of `load()` in memory.
 * - Fresh (younger than ttlMs): returned as is.
 * - Older: still returned at once, and reloaded in the background. If the reload fails, the old
 *   copy stays, so reads keep working through a short database outage.
 * - Empty (startup, or after clear()): waits for load(), and fails if it fails.
 * Requests that need a load at the same time share one.
 */
function createListCache({ name, load, ttlMs, now = Date.now }) {
  let value = null;
  let loadedAt = 0;
  let loading = null;

  function reload() {
    if (loading) return loading;
    const current = load()
      .then((rows) => {
        // After a clear() this load may have read the data from before the write: don't keep it
        if (loading === current) {
          value = rows;
          loadedAt = now();
        }
        return rows;
      })
      .finally(() => {
        if (loading === current) loading = null;
      });
    loading = current;
    return current;
  }

  return {
    async get() {
      if (!value) return reload();
      if (now() - loadedAt >= ttlMs) {
        reload().catch((error) => console.error(`[cache] refreshing ${name} failed, serving the old copy: ${error.message}`));
      }
      return value;
    },
    clear() {
      value = null;
      loading = null;
    },
  };
}

module.exports = { createListCache };
