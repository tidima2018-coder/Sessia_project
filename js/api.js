/* ==========================================================================
   GadCinema — TMDB API Client with Caching, Bilingual Search & Fallback
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.API = (function () {
  const { Config, Storage, FallbackData } = window.GadCinema;

  let runtimeStatus = {
    mode: "demo", // "live" | "demo" | "error_fallback"
    message: ""
  };

  function getAuthConfig() {
    const settings = Storage.getSettings();
    return {
      apiKey: (settings.tmdbApiKey || "").trim(),
      readToken: (settings.tmdbReadToken || "").trim(),
      proxyBase: (settings.tmdbProxyBase || "").trim().replace(/\/+$/, ""),
      language: settings.language || "ru-RU"
    };
  }

  function hasLiveCredentials() {
    const { apiKey, readToken } = getAuthConfig();
    return Boolean(apiKey || readToken);
  }

  function getApiBase() {
    const { proxyBase } = getAuthConfig();
    return proxyBase ? `${proxyBase}/3` : Config.TMDB_API_BASE;
  }

  function getImageUrl(path, size = "w500") {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:")) return path;
    return `${Config.TMDB_IMG_BASE}/${size}${path}`;
  }

  function updateStatus(mode, message = "") {
    runtimeStatus = { mode, message };
    window.dispatchEvent(new CustomEvent("gadcinema:api-status", { detail: runtimeStatus }));
  }

  function getStatus() {
    return runtimeStatus;
  }

  async function request(endpoint, params = {}, options = {}) {
    const { apiKey, readToken, language } = getAuthConfig();
    if (!apiKey && !readToken) {
      updateStatus("demo", "Ключ TMDB API не указан — активен встроенный демонстрационный каталог реальных фильмов.");
      throw Object.assign(new Error("NO_TMDB_KEY"), { code: "NO_TMDB_KEY" });
    }

    const queryParams = new URLSearchParams({
      language,
      ...Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""))
    });
    if (apiKey && !readToken) {
      queryParams.set("api_key", apiKey);
    }

    const url = `${getApiBase()}/${endpoint}?${queryParams.toString()}`;
    const cacheKey = `${endpoint}?${queryParams.toString()}`;
    if (!options.skipCache) {
      const cached = Storage.getCachedApi(cacheKey);
      if (cached) {
        updateStatus("live", "");
        return cached;
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const headers = { Accept: "application/json" };
      if (readToken) headers.Authorization = `Bearer ${readToken}`;

      const response = await fetch(url, { headers, signal: controller.signal });
      clearTimeout(timer);

      if (!response.ok) {
        const err = new Error(`TMDB HTTP ${response.status}`);
        err.status = response.status;
        throw err;
      }

      const data = await response.json();
      Storage.setCachedApi(cacheKey, data, options.ttlMs || 15 * 60 * 1000);
      updateStatus("live", "");
      return data;
    } catch (err) {
      clearTimeout(timer);
      updateStatus(
        "error_fallback",
        "TMDB API временно недоступен или неверный ключ — показаны сохранённые демонстрационные данные."
      );
      throw err;
    }
  }

  function normalizeItem(raw, forcedMediaType) {
    if (!raw) return null;
    const mediaType = forcedMediaType || raw.media_type || (raw.title ? "movie" : "tv");
    if (mediaType === "person") {
      return {
        id: raw.id,
        mediaType: "person",
        name: raw.name,
        profilePath: raw.profile_path || "",
        department: raw.known_for_department || "Acting",
        knownFor: Array.isArray(raw.known_for) ? raw.known_for.map((k) => k.title || k.name).filter(Boolean).slice(0, 3) : [],
        popularity: raw.popularity || 0
      };
    }

    const genresList = Array.isArray(raw.genres)
      ? raw.genres
      : (raw.genre_ids || []).map((id) => ({ id, name: Config.GENRES_RU[id] || "Кино" }));

    const countries = Array.isArray(raw.production_countries) && raw.production_countries.length
      ? raw.production_countries.map((c) => c.iso_3166_1)
      : (raw.origin_country || raw.countries || []);

    return {
      id: raw.id,
      mediaType,
      title: raw.title || raw.name || raw.original_title || raw.original_name || "Без названия",
      originalTitle: raw.original_title || raw.original_name || "",
      posterPath: raw.poster_path || raw.posterPath || "",
      backdropPath: raw.backdrop_path || raw.backdropPath || "",
      releaseDate: raw.release_date || raw.first_air_date || raw.releaseDate || "",
      voteAverage: Number(raw.vote_average ?? raw.voteAverage ?? 0),
      voteCount: Number(raw.vote_count ?? 0),
      popularity: Number(raw.popularity ?? 0),
      genreIds: raw.genre_ids || genresList.map((g) => g.id),
      genres: genresList,
      countries,
      runtime: raw.runtime || (Array.isArray(raw.episode_run_time) && raw.episode_run_time[0]) || null,
      seasonsCount: raw.number_of_seasons || raw.seasonsCount || null,
      overview: raw.overview || "",
      credits: raw.credits || null,
      videos: raw.videos || null,
      recommendations: raw.recommendations || null,
      seasons: raw.seasons || null
    };
  }

  async function fetchShelf(shelf) {
    if (!hasLiveCredentials()) {
      updateStatus("demo", "Ключ TMDB API не указан — активен встроенный демонстрационный каталог реальных фильмов.");
      return FallbackData.getShelfItems(shelf).map((item) => normalizeItem(item, shelf.mediaType));
    }
    try {
      const data = await request(shelf.endpoint, {
        page: 1,
        ...(shelf.params || {})
      });
      return (data.results || []).map((r) => normalizeItem(r, shelf.mediaType));
    } catch {
      return FallbackData.getShelfItems(shelf).map((item) => normalizeItem(item, shelf.mediaType));
    }
  }

  async function fetchCatalog({ type = "movie", genre = "", year = "", minRating = "", sort = "popularity.desc", page = 1 } = {}) {
    if (!hasLiveCredentials()) {
      const fb = FallbackData.getCatalog({ type, genre, year, minRating, sort, page });
      return {
        results: fb.results.map((r) => normalizeItem(r)),
        totalResults: fb.totalResults,
        totalPages: fb.totalPages,
        page: fb.page,
        isDemo: true
      };
    }

    try {
      // If "all", query movie discover primarily or combine page results
      if (type === "all") {
        const [movies, tvs] = await Promise.all([
          request("discover/movie", {
            page,
            sort_by: sort,
            with_genres: genre,
            primary_release_year: year,
            "vote_average.gte": minRating,
            "vote_count.gte": minRating ? 50 : 20
          }),
          request("discover/tv", {
            page,
            sort_by: sort === "primary_release_date.desc" ? "first_air_date.desc" : sort,
            with_genres: genre,
            first_air_date_year: year,
            "vote_average.gte": minRating,
            "vote_count.gte": minRating ? 50 : 20
          })
        ]);
        const merged = [
          ...(movies.results || []).map((r) => normalizeItem(r, "movie")),
          ...(tvs.results || []).map((r) => normalizeItem(r, "tv"))
        ];
        if (sort === "vote_average.desc") merged.sort((a, b) => b.voteAverage - a.voteAverage);
        else if (sort.includes("date")) merged.sort((a, b) => (b.releaseDate || "").localeCompare(a.releaseDate || ""));
        else merged.sort((a, b) => b.popularity - a.popularity);

        return {
          results: merged,
          totalResults: Math.min(20000, (movies.total_results || 0) + (tvs.total_results || 0)),
          totalPages: Math.min(500, Math.max(movies.total_pages || 1, tvs.total_pages || 1)),
          page,
          isDemo: false
        };
      }

      const endpoint = type === "tv" ? "discover/tv" : "discover/movie";
      const params = {
        page,
        sort_by: type === "tv" && sort === "primary_release_date.desc" ? "first_air_date.desc" : sort,
        with_genres: genre,
        "vote_average.gte": minRating,
        "vote_count.gte": minRating ? 40 : 15
      };
      if (year) {
        params[type === "tv" ? "first_air_date_year" : "primary_release_year"] = year;
      }

      const data = await request(endpoint, params);
      return {
        results: (data.results || []).map((r) => normalizeItem(r, type)),
        totalResults: data.total_results || 0,
        totalPages: Math.min(500, data.total_pages || 1),
        page: data.page || page,
        isDemo: false
      };
    } catch {
      const fb = FallbackData.getCatalog({ type, genre, year, minRating, sort, page });
      return {
        results: fb.results.map((r) => normalizeItem(r)),
        totalResults: fb.totalResults,
        totalPages: fb.totalPages,
        page: 1,
        isDemo: true
      };
    }
  }

  async function searchMulti(query, page = 1) {
    const clean = (query || "").trim();
    if (!clean) return { results: [], totalResults: 0, totalPages: 1 };

    if (!hasLiveCredentials()) {
      const res = FallbackData.searchAll(clean).map((r) => normalizeItem(r));
      return { results: res, totalResults: res.length, totalPages: 1 };
    }

    try {
      const data = await request("search/multi", { query: clean, page, include_adult: false });
      const filtered = (data.results || [])
        .filter((r) => r.media_type === "movie" || r.media_type === "tv" || r.media_type === "person")
        .map((r) => normalizeItem(r));
      return {
        results: filtered,
        totalResults: data.total_results || filtered.length,
        totalPages: Math.min(500, data.total_pages || 1)
      };
    } catch {
      const res = FallbackData.searchAll(clean).map((r) => normalizeItem(r));
      return { results: res, totalResults: res.length, totalPages: 1 };
    }
  }

  async function fetchDetail(mediaType, id) {
    if (!hasLiveCredentials()) {
      const fb = FallbackData.getDetail(mediaType, id);
      return fb ? normalizeItem(fb, mediaType) : null;
    }

    try {
      const data = await request(`${mediaType}/${id}`, {
        append_to_response: "credits,videos,recommendations"
      });
      // If Russian overview or videos are empty, fetch English fallback metadata silently
      if (!data.overview || !(data.videos?.results?.length)) {
        try {
          const enData = await request(`${mediaType}/${id}`, {
            language: "en-US",
            append_to_response: "videos"
          });
          if (!data.overview && enData.overview) data.overview = enData.overview;
          if (!(data.videos?.results?.length) && enData.videos?.results?.length) {
            data.videos = enData.videos;
          }
        } catch {
          // Ignore optional English enrichment error
        }
      }
      return normalizeItem(data, mediaType);
    } catch {
      const fb = FallbackData.getDetail(mediaType, id);
      return fb ? normalizeItem(fb, mediaType) : null;
    }
  }

  async function fetchSeasonEpisodes(tvId, seasonNumber) {
    if (!hasLiveCredentials()) {
      return FallbackData.getSeasonEpisodes(tvId, seasonNumber);
    }
    try {
      return await request(`tv/${tvId}/season/${seasonNumber}`);
    } catch {
      return FallbackData.getSeasonEpisodes(tvId, seasonNumber);
    }
  }

  async function fetchPerson(personId) {
    if (!hasLiveCredentials()) {
      return FallbackData.getPerson(personId);
    }
    try {
      const data = await request(`person/${personId}`, {
        append_to_response: "combined_credits"
      });
      if (!data.biography) {
        try {
          const en = await request(`person/${personId}`, { language: "en-US" });
          if (en.biography) data.biography = en.biography;
        } catch {
          // ignore
        }
      }
      return data;
    } catch {
      return FallbackData.getPerson(personId);
    }
  }

  async function testConnection(customSettings) {
    const prev = Storage.getSettings();
    const merged = { ...prev, ...customSettings };
    const queryParams = new URLSearchParams({ language: merged.language || "ru-RU" });
    if (merged.tmdbApiKey && !merged.tmdbReadToken) {
      queryParams.set("api_key", merged.tmdbApiKey.trim());
    }
    const base = merged.tmdbProxyBase ? `${merged.tmdbProxyBase.trim().replace(/\/+$/, "")}/3` : Config.TMDB_API_BASE;
    const headers = { Accept: "application/json" };
    if (merged.tmdbReadToken) headers.Authorization = `Bearer ${merged.tmdbReadToken.trim()}`;

    const res = await fetch(`${base}/configuration?${queryParams.toString()}`, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  return {
    hasLiveCredentials,
    getStatus,
    getImageUrl,
    normalizeItem,
    fetchShelf,
    fetchCatalog,
    searchMulti,
    fetchDetail,
    fetchSeasonEpisodes,
    fetchPerson,
    testConnection
  };
})();
