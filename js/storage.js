/* ==========================================================================
   GadCinema — LocalStorage State Manager
   Stores watch statuses, favorites, personal ratings, reviews, history,
   user profile, TMDB API settings, and lightweight API cache.
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.Storage = (function () {
  const KEYS = {
    COLLECTION: "gadcinema_collection_v1",
    REVIEWS: "gadcinema_reviews_v1",
    HISTORY: "gadcinema_history_v1",
    PROGRESS: "gadcinema_player_progress_v1",
    SETTINGS: "gadcinema_settings_v1",
    PROFILE: "gadcinema_profile_v1",
    API_CACHE: "gadcinema_api_cache_v1"
  };

  const DEFAULT_SETTINGS = {
    tmdbApiKey: "",
    tmdbReadToken: "",
    tmdbProxyBase: "",
    language: "ru-RU",
    autoplayDemoVideo: false,
    bannerDismissed: false
  };

  const DEFAULT_PROFILE = {
    name: "Зритель GadCinema",
    country: "Россия",
    favoriteGenre: "Фантастика"
  };

  function safeRead(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return typeof fallback === "object" && fallback !== null ? structuredClone(fallback) : fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return typeof fallback === "object" && fallback !== null ? structuredClone(fallback) : fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.warn("[GadCinema Storage] Write failed:", err);
      return false;
    }
  }

  function mediaKey(mediaType, id) {
    return `${mediaType}:${id}`;
  }

  // ---- Collection (Status + Favorite + Personal Rating + Cached Card Snapshot) ----
  function getCollectionMap() {
    return safeRead(KEYS.COLLECTION, {});
  }

  function getItemState(mediaType, id) {
    const map = getCollectionMap();
    return map[mediaKey(mediaType, id)] || {
      key: mediaKey(mediaType, id),
      id: Number(id),
      mediaType,
      status: "none",
      favorite: false,
      personalRating: 0,
      updatedAt: null,
      snapshot: null
    };
  }

  function normalizeSnapshot(item) {
    if (!item) return null;
    return {
      id: Number(item.id),
      mediaType: item.mediaType || item.media_type || (item.name && !item.title ? "tv" : "movie"),
      title: item.title || item.name || "Без названия",
      originalTitle: item.originalTitle || item.original_title || item.original_name || "",
      posterPath: item.posterPath || item.poster_path || "",
      backdropPath: item.backdropPath || item.backdrop_path || "",
      releaseDate: item.releaseDate || item.release_date || item.first_air_date || "",
      voteAverage: Number(item.voteAverage ?? item.vote_average ?? 0),
      genreIds: item.genreIds || item.genre_ids || (Array.isArray(item.genres) ? item.genres.map((g) => g.id) : []),
      countries: item.countries || item.origin_country || [],
      runtime: item.runtime || null,
      seasonsCount: item.seasonsCount || item.number_of_seasons || null,
      overview: item.overview || ""
    };
  }

  function upsertItemState(mediaType, id, patch, snapshotItem) {
    const map = getCollectionMap();
    const key = mediaKey(mediaType, id);
    const current = getItemState(mediaType, id);
    const next = {
      ...current,
      ...patch,
      key,
      id: Number(id),
      mediaType,
      updatedAt: Date.now(),
      snapshot: snapshotItem ? normalizeSnapshot(snapshotItem) : current.snapshot
    };

    // Keep entry if it has any active status, favorite, or personal rating
    if (next.status === "none" && !next.favorite && (!next.personalRating || next.personalRating <= 0)) {
      delete map[key];
    } else {
      map[key] = next;
    }

    safeWrite(KEYS.COLLECTION, map);
    window.dispatchEvent(new CustomEvent("gadcinema:collection-updated"));
    return next;
  }

  function setWatchStatus(mediaType, id, status, snapshotItem) {
    const valid = ["planned", "watching", "watched", "dropped", "none"];
    const nextStatus = valid.includes(status) ? status : "none";
    return upsertItemState(mediaType, id, { status: nextStatus }, snapshotItem);
  }

  function toggleFavorite(mediaType, id, snapshotItem) {
    const current = getItemState(mediaType, id);
    return upsertItemState(mediaType, id, { favorite: !current.favorite }, snapshotItem);
  }

  function setPersonalRating(mediaType, id, rating, snapshotItem) {
    const num = Math.max(0, Math.min(5, Number(rating) || 0));
    return upsertItemState(mediaType, id, { personalRating: num }, snapshotItem);
  }

  function removeFromCollection(mediaType, id, mode = "all") {
    const current = getItemState(mediaType, id);
    if (mode === "favorites") {
      return upsertItemState(mediaType, id, { favorite: false });
    }
    if (mode === "status") {
      return upsertItemState(mediaType, id, { status: "none" });
    }
    return upsertItemState(mediaType, id, { status: "none", favorite: false, personalRating: 0 });
  }

  function getCollectionCounts() {
    const values = Object.values(getCollectionMap());
    const counts = {
      planned: 0,
      watching: 0,
      watched: 0,
      dropped: 0,
      favorites: 0,
      totalUnique: values.length
    };
    for (const entry of values) {
      if (entry.status && counts[entry.status] !== undefined) counts[entry.status] += 1;
      if (entry.favorite) counts.favorites += 1;
    }
    return counts;
  }

  function getCollectionByTab(tab) {
    const values = Object.values(getCollectionMap());
    if (tab === "favorites") {
      return values.filter((item) => item.favorite);
    }
    return values.filter((item) => item.status === tab);
  }

  // ---- Reviews ----
  function getUserReviews(mediaType, id) {
    const all = safeRead(KEYS.REVIEWS, {});
    return all[mediaKey(mediaType, id)] || [];
  }

  function addUserReview(mediaType, id, review) {
    const all = safeRead(KEYS.REVIEWS, {});
    const key = mediaKey(mediaType, id);
    const list = all[key] || [];
    const entry = {
      id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      author: (review.author || "Гость").trim(),
      rating: Math.max(1, Math.min(5, Number(review.rating) || 5)),
      text: (review.text || "").trim(),
      language: review.language || "RU",
      createdAt: new Date().toISOString(),
      isUser: true
    };
    all[key] = [entry, ...list];
    safeWrite(KEYS.REVIEWS, all);
    return entry;
  }

  function deleteUserReview(mediaType, id, reviewId) {
    const all = safeRead(KEYS.REVIEWS, {});
    const key = mediaKey(mediaType, id);
    all[key] = (all[key] || []).filter((r) => r.id !== reviewId);
    safeWrite(KEYS.REVIEWS, all);
    return all[key];
  }

  function getTotalUserReviewsCount() {
    const all = safeRead(KEYS.REVIEWS, {});
    return Object.values(all).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0);
  }

  // ---- Watch History & Playback Progress ----
  function getHistory() {
    return safeRead(KEYS.HISTORY, []);
  }

  function addToHistory(item) {
    const snap = normalizeSnapshot(item);
    if (!snap) return;
    const list = getHistory().filter((h) => !(h.id === snap.id && h.mediaType === snap.mediaType));
    list.unshift({ ...snap, viewedAt: Date.now() });
    safeWrite(KEYS.HISTORY, list.slice(0, 30));
  }

  function clearHistory() {
    safeWrite(KEYS.HISTORY, []);
  }

  function getPlaybackProgress(sourceKey) {
    const map = safeRead(KEYS.PROGRESS, {});
    return Number(map[sourceKey] || 0);
  }

  function savePlaybackProgress(sourceKey, seconds) {
    const map = safeRead(KEYS.PROGRESS, {});
    map[sourceKey] = Math.floor(seconds);
    safeWrite(KEYS.PROGRESS, map);
  }

  // ---- Settings & Profile ----
  function getSettings() {
    return { ...DEFAULT_SETTINGS, ...safeRead(KEYS.SETTINGS, {}) };
  }

  function saveSettings(patch) {
    const next = { ...getSettings(), ...patch };
    safeWrite(KEYS.SETTINGS, next);
    window.dispatchEvent(new CustomEvent("gadcinema:settings-updated", { detail: next }));
    return next;
  }

  function getProfile() {
    return { ...DEFAULT_PROFILE, ...safeRead(KEYS.PROFILE, {}) };
  }

  function saveProfile(patch) {
    const next = { ...getProfile(), ...patch };
    safeWrite(KEYS.PROFILE, next);
    return next;
  }

  // ---- API Cache (session-friendly TTL in localStorage, bounded size) ----
  function getCachedApi(cacheKey) {
    const cache = safeRead(KEYS.API_CACHE, {});
    const item = cache[cacheKey];
    if (!item) return null;
    if (Date.now() > item.expiresAt) {
      delete cache[cacheKey];
      safeWrite(KEYS.API_CACHE, cache);
      return null;
    }
    return item.data;
  }

  function setCachedApi(cacheKey, data, ttlMs = 15 * 60 * 1000) {
    const cache = safeRead(KEYS.API_CACHE, {});
    const keys = Object.keys(cache);
    if (keys.length > 80) {
      // Evict oldest 25 entries
      keys.sort((a, b) => (cache[a].expiresAt || 0) - (cache[b].expiresAt || 0));
      for (let i = 0; i < 25; i++) delete cache[keys[i]];
    }
    cache[cacheKey] = {
      expiresAt: Date.now() + ttlMs,
      data
    };
    safeWrite(KEYS.API_CACHE, cache);
  }

  function clearApiCache() {
    localStorage.removeItem(KEYS.API_CACHE);
  }

  function resetAllUserData() {
    localStorage.removeItem(KEYS.COLLECTION);
    localStorage.removeItem(KEYS.REVIEWS);
    localStorage.removeItem(KEYS.HISTORY);
    localStorage.removeItem(KEYS.PROGRESS);
    window.dispatchEvent(new CustomEvent("gadcinema:collection-updated"));
  }

  return {
    getCollectionMap,
    getItemState,
    setWatchStatus,
    toggleFavorite,
    setPersonalRating,
    removeFromCollection,
    getCollectionCounts,
    getCollectionByTab,
    getUserReviews,
    addUserReview,
    deleteUserReview,
    getTotalUserReviewsCount,
    getHistory,
    addToHistory,
    clearHistory,
    getPlaybackProgress,
    savePlaybackProgress,
    getSettings,
    saveSettings,
    getProfile,
    saveProfile,
    getCachedApi,
    setCachedApi,
    clearApiCache,
    resetAllUserData
  };
})();
