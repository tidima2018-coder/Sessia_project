window.GadCinema = window.GadCinema || {};

window.GadCinema.Storage = (function () {
  const KEYS = {
    COLLECTION: "gadcinema_collection_v1",
    REVIEWS: "gadcinema_reviews_v1",
    HISTORY: "gadcinema_history_v1",
    PROGRESS: "gadcinema_player_progress_v1",
    PROFILE: "gadcinema_profile_v1",
    API_CACHE: "gadcinema_api_cache_v1"
  };

  const DEFAULT_PROFILE = {
    name: "Зритель GadCinema",
    avatarUrl: "",
    favoriteGenre: "Фантастика",
    bio: ""
  };

  function safeRead(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) ?? fallback) : JSON.parse(JSON.stringify(fallback));
    } catch {
      return JSON.parse(JSON.stringify(fallback));
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn("[GadCinema Storage] Write failed:", error);
      return false;
    }
  }

  function mediaKey(mediaType, id) {
    return `${mediaType === "tv" ? "tv" : "movie"}:${Number(id)}`;
  }

  function normalizeSnapshot(item) {
    if (!item) return null;
    const mediaType = item.mediaType || item.media_type || (item.name && !item.title ? "tv" : "movie");
    return {
      id: Number(item.id),
      mediaType,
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

  function getCollectionMap() {
    const value = safeRead(KEYS.COLLECTION, {});
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([, entry]) =>
      entry && typeof entry === "object" && !Array.isArray(entry)
    ));
  }

  function getItemState(mediaType, id) {
    const key = mediaKey(mediaType, id);
    return getCollectionMap()[key] || {
      key,
      id: Number(id),
      mediaType,
      status: "none",
      favorite: false,
      personalRating: 0,
      updatedAt: null,
      snapshot: null
    };
  }

  function upsertItemState(mediaType, id, patch, snapshotItem) {
    const map = getCollectionMap();
    const key = mediaKey(mediaType, id);
    const current = map[key] || getItemState(mediaType, id);
    const next = {
      ...current,
      ...patch,
      key,
      id: Number(id),
      mediaType: mediaType === "tv" ? "tv" : "movie",
      updatedAt: Date.now(),
      snapshot: snapshotItem ? normalizeSnapshot(snapshotItem) : current.snapshot
    };
    const isEmpty = next.status === "none" && !next.favorite && !next.personalRating;
    if (isEmpty) delete map[key];
    else map[key] = next;
    const persisted = safeWrite(KEYS.COLLECTION, map);
    window.dispatchEvent(new CustomEvent("gadcinema:collection-updated"));
    return { ...next, persisted };
  }

  function setWatchStatus(mediaType, id, status, snapshotItem) {
    const valid = ["planned", "watching", "watched", "dropped", "none"];
    return upsertItemState(mediaType, id, { status: valid.includes(status) ? status : "none" }, snapshotItem);
  }

  function toggleFavorite(mediaType, id, snapshotItem) {
    return upsertItemState(mediaType, id, { favorite: !getItemState(mediaType, id).favorite }, snapshotItem);
  }

  function setPersonalRating(mediaType, id, rating, snapshotItem) {
    return upsertItemState(mediaType, id, { personalRating: Math.max(0, Math.min(5, Number(rating) || 0)) }, snapshotItem);
  }

  function removeFromCollection(mediaType, id, mode = "all") {
    if (mode === "favorites") return upsertItemState(mediaType, id, { favorite: false });
    if (mode === "status") return upsertItemState(mediaType, id, { status: "none" });
    if (mode === "rating") return upsertItemState(mediaType, id, { personalRating: 0 });
    return upsertItemState(mediaType, id, { status: "none", favorite: false, personalRating: 0 });
  }

  function getCollectionCounts() {
    const values = Object.values(getCollectionMap());
    const counts = { planned: 0, watching: 0, watched: 0, dropped: 0, rated: 0, favorites: 0, totalUnique: values.length };
    for (const entry of values) {
      if (entry.status && counts[entry.status] !== undefined) counts[entry.status] += 1;
      const rating = Number(entry.personalRating);
      if (Number.isFinite(rating) && rating >= 1 && rating <= 5) counts.rated += 1;
      if (entry.favorite) counts.favorites += 1;
    }
    return counts;
  }

  function getCollectionByTab(tab) {
    const values = Object.values(getCollectionMap());
    if (tab === "favorites") return values.filter((item) => item.favorite);
    if (tab === "rated") return values.filter((item) => {
      const rating = Number(item.personalRating);
      return Number.isFinite(rating) && rating >= 1 && rating <= 5;
    });
    return values.filter((item) => item.status === tab);
  }

  function getLocalReviews(mediaType, id) {
    return safeRead(KEYS.REVIEWS, {})[mediaKey(mediaType, id)] || [];
  }

  function addLocalReview(mediaType, id, review) {
    const all = safeRead(KEYS.REVIEWS, {});
    const key = mediaKey(mediaType, id);
    const entry = {
      id: `loc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      author: (review.author || "Гость").trim(),
      rating: Math.max(1, Math.min(5, Number(review.rating) || 5)),
      text: (review.text || "").trim(),
      language: review.language || "RU",
      createdAt: new Date().toISOString(),
      isUser: true
    };
    all[key] = [entry, ...(all[key] || [])];
    safeWrite(KEYS.REVIEWS, all);
    return entry;
  }

  function deleteLocalReview(mediaType, id, reviewId) {
    const all = safeRead(KEYS.REVIEWS, {});
    const key = mediaKey(mediaType, id);
    all[key] = (all[key] || []).filter((review) => review.id !== reviewId);
    safeWrite(KEYS.REVIEWS, all);
    return all[key];
  }

  function getHistory() {
    const value = safeRead(KEYS.HISTORY, []);
    if (!Array.isArray(value)) return [];
    return value.filter((entry) => entry && typeof entry === "object" && !Array.isArray(entry)
      && (entry.mediaType === "movie" || entry.mediaType === "tv")
      && Number.isInteger(Number(entry.id)) && Number(entry.id) > 0);
  }

  function addToHistory(item) {
    const snapshot = normalizeSnapshot(item);
    if (!snapshot) return;
    const history = getHistory().filter((entry) => !(entry.id === snapshot.id && entry.mediaType === snapshot.mediaType));
    history.unshift({ ...snapshot, viewedAt: Date.now() });
    safeWrite(KEYS.HISTORY, history.slice(0, 30));
  }

  function clearHistory() {
    safeWrite(KEYS.HISTORY, []);
  }

  function removeFromHistory(mediaType, id) {
    const safeType = mediaType === "tv" ? "tv" : "movie";
    const safeId = Number(id);
    const history = getHistory();
    const next = history.filter((entry) =>
      !(entry.mediaType === safeType && Number(entry.id) === safeId)
    );
    return safeWrite(KEYS.HISTORY, next);
  }

  function getPlaybackProgressMap() {
    const progress = safeRead(KEYS.PROGRESS, {});
    return progress && typeof progress === "object" && !Array.isArray(progress) ? progress : {};
  }

  function getPlaybackProgress(sourceKey) {
    const seconds = Number(getPlaybackProgressMap()[sourceKey] || 0);
    return Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  }

  function savePlaybackProgress(sourceKey, seconds) {
    const progress = getPlaybackProgressMap();
    progress[sourceKey] = Math.floor(seconds);
    safeWrite(KEYS.PROGRESS, progress);
  }

  function getProfile() {
    return { ...DEFAULT_PROFILE, ...safeRead(KEYS.PROFILE, {}) };
  }

  async function saveProfile(patch) {
    const profile = { ...getProfile(), ...patch };
    safeWrite(KEYS.PROFILE, profile);
    return profile;
  }

  function getCachedApi(cacheKey, allowExpired = false) {
    const cache = safeRead(KEYS.API_CACHE, {});
    const entry = cache[cacheKey];
    if (!entry) return null;
    if (Date.now() > entry.expiresAt && !allowExpired) {
      delete cache[cacheKey];
      safeWrite(KEYS.API_CACHE, cache);
      return null;
    }
    return entry.data;
  }

  function setCachedApi(cacheKey, data, ttlMs = 15 * 60 * 1000) {
    const cache = safeRead(KEYS.API_CACHE, {});
    cache[cacheKey] = { expiresAt: Date.now() + ttlMs, data };
    let keys = Object.keys(cache);
    keys.sort((a, b) => (cache[a].expiresAt || 0) - (cache[b].expiresAt || 0));
    while (keys.length > 220 || JSON.stringify(cache).length > 4000000) {
      delete cache[keys.shift()];
    }
    safeWrite(KEYS.API_CACHE, cache);
  }

  function removeCachedApi(cacheKey) {
    const cache = safeRead(KEYS.API_CACHE, {});
    if (!Object.prototype.hasOwnProperty.call(cache, cacheKey)) return true;
    delete cache[cacheKey];
    return safeWrite(KEYS.API_CACHE, cache);
  }

  function getTotalUserReviewsCount() {
    return Object.values(safeRead(KEYS.REVIEWS, {}))
      .reduce((count, reviews) => count + (Array.isArray(reviews) ? reviews.length : 0), 0);
  }

  function resetAllUserData() {
    [KEYS.COLLECTION, KEYS.REVIEWS, KEYS.HISTORY, KEYS.PROGRESS, KEYS.PROFILE].forEach((key) => {
      localStorage.removeItem(key);
    });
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
    getLocalReviews,
    addLocalReview,
    deleteLocalReview,
    getTotalUserReviewsCount,
    getHistory,
    addToHistory,
    clearHistory,
    removeFromHistory,
    getPlaybackProgress,
    getPlaybackProgressMap,
    savePlaybackProgress,
    getProfile,
    saveProfile,
    getCachedApi,
    setCachedApi,
    removeCachedApi,
    resetAllUserData
  };
})();
