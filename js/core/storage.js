// localStorage can throw (Safari private mode, blocked site data, full quota).
// Every read and write goes through here so a storage failure never breaks a
// session: reads fall back to null, writes report false.

function getLocalStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export const storage = {
  get(key) {
    try {
      return getLocalStorage()?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      getLocalStorage()?.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },
  remove(key) {
    try {
      getLocalStorage()?.removeItem(key);
    } catch {
      // Nothing to clean up.
    }
  },
};
