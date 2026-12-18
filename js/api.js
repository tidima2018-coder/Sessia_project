/* TMDB client API: prefer the server proxy; direct public-key access is optional. */
window.GadCinema = window.GadCinema || {};

window.GadCinema.API = (function () {
  const { Config, Storage, FallbackData } = window.GadCinema;
  const trailerLookups = new Map();

  let publicConfig = {
    tmdbAvailable: Boolean(Config.TMDB_API_KEY),
    tmdbProxyAvailable: false
  };
  let configLoaded = false;

  async function loadPublicConfig() {
    if (configLoaded) return publicConfig;
    try {
      const response = await fetch("/api/config", { signal: AbortSignal.timeout(2000) });
      const contentType = response.headers?.get("content-type") || "";
      if (response.ok && contentType.toLowerCase().includes("application/json")) {
        const serverConfig = await response.json();
        publicConfig.tmdbProxyAvailable = Boolean(serverConfig.tmdbAvailable);
      }
    } catch {
      // Static hosting and offline mode use the bundled catalog instead.
    }
    publicConfig.tmdbAvailable = publicConfig.tmdbProxyAvailable || Boolean(Config.TMDB_API_KEY);
    configLoaded = true;
    return publicConfig;
  }

  function getPublicConfig() {
    return publicConfig;
  }

  function getImageUrl(path, size = "w500") {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:")) return path;
    return `${Config.TMDB_IMG_BASE}/${size}${path}`;
  }

  function dedupeItems(items) {
    const seen = new Set();
    const out = [];
    for (const item of items) {
      if (!item || !item.id) continue;
      const key = `${item.mediaType}:${item.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
    return out;
  }

  async function request(endpoint, params = {}, options = {}) {
    await loadPublicConfig();

    const queryParams = new URLSearchParams({
      language: "ru-RU",
      ...Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""))
    });

    const cacheKey = `${endpoint}?${queryParams.toString()}`;
    if (!options.skipCache) {
      const cached = Storage.getCachedApi(cacheKey);
      if (cached) return cached;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      if (!publicConfig.tmdbProxyAvailable && !Config.TMDB_API_KEY) {
        throw Object.assign(new Error("TMDB_API_KEY_UNCONFIGURED"), { code: "TMDB_API_KEY_UNCONFIGURED" });
      }
      let requestUrl;
      if (publicConfig.tmdbProxyAvailable) {
        requestUrl = `/api/tmdb/${endpoint}?${queryParams.toString()}`;
      } else {
        queryParams.set("api_key", Config.TMDB_API_KEY);
        requestUrl = `${Config.TMDB_API_BASE}/${endpoint}?${queryParams.toString()}`;
      }
      const res = await fetch(requestUrl, {
        headers: { Accept: "application/json" },
        signal: controller.signal
      });
      clearTimeout(timer);

      if (!res.ok) {
        const err = new Error(`TMDB HTTP ${res.status}`);
        err.status = res.status;
        throw err;
      }

      const data = await res.json();
      if (data?.fallback) {
        throw new Error(data.error || "TMDB proxy fallback");
      }

      Storage.setCachedApi(cacheKey, data, options.ttlMs || 6 * 60 * 60 * 1000);
      return data;
    } catch (err) {
      clearTimeout(timer);
      const stale = Storage.getCachedApi(cacheKey, true);
      if (stale) return stale;
      throw err;
    }
  }

  function normalizeItem(raw, forcedMediaType) {
    if (!raw) return null;
    const mediaType = forcedMediaType || raw.media_type || raw.mediaType || (raw.name && !raw.title ? "tv" : "movie");
    if (mediaType === "person") {
      return {
        id: Number(raw.id),
        mediaType: "person",
        name: raw.name || "Без имени",
        profilePath: raw.profile_path || raw.profilePath || "",
        department: raw.known_for_department || "Acting",
        knownFor: Array.isArray(raw.known_for) ? raw.known_for.map((k) => k.title || k.name).filter(Boolean).slice(0, 3) : [],
        popularity: Number(raw.popularity || 0)
      };
    }

    const sourceTitle = raw.title || raw.name || raw.original_title || raw.original_name || "";
    if (raw.adult === true || /\b(?:xxx|porn|hentai|hooker)\b|\btits?\b|x[- ]rated|adult movies|adult film/i.test(sourceTitle)) return null;

    const genresList = Array.isArray(raw.genres)
      ? raw.genres
      : (raw.genre_ids || raw.genreIds || []).map((id) => ({ id, name: Config.GENRES_RU[id] || "Кино" }));

    const countries = Array.isArray(raw.production_countries) && raw.production_countries.length
      ? raw.production_countries.map((c) => c.iso_3166_1)
      : (raw.origin_country || raw.countries || []);

    return {
      id: Number(raw.id),
      mediaType,
      title: sourceTitle || "Без названия",
      originalTitle: raw.original_title || raw.original_name || raw.originalTitle || "",
      originalLanguage: raw.original_language || raw.originalLanguage || "",
      posterPath: raw.poster_path || raw.posterPath || "",
      backdropPath: raw.backdrop_path || raw.backdropPath || "",
      releaseDate: raw.release_date || raw.first_air_date || raw.releaseDate || "",
      voteAverage: Number(raw.vote_average ?? raw.voteAverage ?? 0),
      voteCount: Number(raw.vote_count ?? 0),
      popularity: Number(raw.popularity ?? 0),
      genreIds: raw.genre_ids || raw.genreIds || genresList.map((g) => g.id),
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
    try {
      const minItems = shelf.minItems || 20;
      const p1 = await request(shelf.endpoint, { page: 1, ...(shelf.params || {}) });
      let combined = (p1.results || []).map((r) => normalizeItem(r, shelf.mediaType));

      // Fetch page 2 when >20 cards requested and API has more pages
      if (minItems > 20 && (p1.total_pages || 1) >= 2 && combined.length < minItems) {
        try {
          const p2 = await request(shelf.endpoint, { page: 2, ...(shelf.params || {}) });
          combined = combined.concat((p2.results || []).map((r) => normalizeItem(r, shelf.mediaType)));
        } catch {
          // Page 1 already provides 20 items
        }
      }

      return dedupeItems(combined).slice(0, 30);
    } catch {
      return dedupeItems(FallbackData.getShelfItems(shelf).map((item) => normalizeItem(item, shelf.mediaType))).slice(0, 30);
    }
  }

  async function fetchCatalog({ type = "movie", genre = "", year = "", minRating = "", sort = "popularity.desc", page = 1 } = {}) {
    try {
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
        const merged = dedupeItems([
          ...(movies.results || []).map((r) => normalizeItem(r, "movie")),
          ...(tvs.results || []).map((r) => normalizeItem(r, "tv"))
        ]);
        if (sort === "vote_average.desc") merged.sort((a, b) => b.voteAverage - a.voteAverage);
        else if (sort.includes("date")) merged.sort((a, b) => (b.releaseDate || "").localeCompare(a.releaseDate || ""));
        else merged.sort((a, b) => b.popularity - a.popularity);

        return {
          results: merged,
          totalResults: Math.min(20000, (movies.total_results || 0) + (tvs.total_results || 0)),
          totalPages: Math.min(500, Math.max(movies.total_pages || 1, tvs.total_pages || 1)),
          page,
          source: "tmdb"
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
        results: dedupeItems((data.results || []).map((r) => normalizeItem(r, type))),
        totalResults: data.total_results || 0,
        totalPages: Math.min(500, data.total_pages || 1),
        page: data.page || page,
        source: "tmdb"
      };
    } catch {
      const fb = FallbackData.getCatalog({ type, genre, year, minRating, sort, page });
      return {
        results: dedupeItems(fb.results.map((r) => normalizeItem(r, r.mediaType))),
        totalResults: fb.totalResults,
        totalPages: fb.totalPages,
        page: Math.min(page, fb.totalPages),
        source: "fallback"
      };
    }
  }

  async function searchMulti(query, page = 1) {
    const clean = (query || "").trim();
    if (!clean) return { results: [], totalResults: 0, totalPages: 1 };

    try {
      const data = await request("search/multi", { query: clean, page, include_adult: false });
      const filtered = dedupeItems(
        (data.results || [])
          .filter((r) => r.media_type === "movie" || r.media_type === "tv" || r.media_type === "person")
          .map((r) => normalizeItem(r, r.media_type))
      );
      return {
        results: filtered,
        totalResults: data.total_results || filtered.length,
        totalPages: Math.min(500, data.total_pages || 1),
        source: "tmdb"
      };
    } catch {
      const all = dedupeItems(FallbackData.searchAll(clean).map((r) => normalizeItem(r, r.media_type || r.mediaType)));
      const pageSize = 20;
      return {
        results: all.slice((page - 1) * pageSize, page * pageSize),
        totalResults: all.length,
        totalPages: Math.max(1, Math.ceil(all.length / pageSize)),
        source: "fallback"
      };
    }
  }

  async function fetchDetail(mediaType, id) {
    const safeType = mediaType === "tv" ? "tv" : "movie";
    const numId = Number(id);
    if (!Number.isFinite(numId) || numId <= 0) return null;

    try {
      const data = await request(`${safeType}/${numId}`, {
        append_to_response: "credits,videos,recommendations"
      });
      // Enrich missing Russian overview or trailer from English TMDB record for the SAME mediaType & ID
      if (!data.overview || !(data.videos?.results?.length)) {
        try {
          const enData = await request(`${safeType}/${numId}`, {
            language: "en-US",
            append_to_response: "videos"
          });
          if (!data.overview && enData.overview) data.overview = enData.overview;
          if (!(data.videos?.results?.length) && enData.videos?.results?.length) {
            data.videos = enData.videos;
          }
        } catch {
          // Optional English enrichment
        }
      }
      const detail = normalizeItem(data, safeType);
      const verifiedVideos = normalizeOfficialVideos(detail.videos?.results || []);
      const hasOfficialVideo = verifiedVideos.length > 0;
      if (!hasOfficialVideo) {
        detail.videos = { results: await fetchTitleVideos(safeType, numId) };
      } else {
        detail.videos = { results: verifiedVideos };
      }
      return detail;
    } catch {
      const fb = FallbackData.getDetail(safeType, numId);
      if (!fb) return null;
      const fallbackDetail = normalizeItem(fb, safeType);
      // Local trailer keys are stored on the exact typed TMDB record in the bundled catalog.
      fallbackDetail.videos = { results: normalizeOfficialVideos(fallbackDetail.videos?.results || []) };
      return fallbackDetail;
    }
  }

  async function fetchSeasonEpisodes(tvId, seasonNumber) {
    const numId = Number(tvId);
    const numSeason = Number(seasonNumber);
    try {
      return await request(`tv/${numId}/season/${numSeason}`);
    } catch {
      return FallbackData.getSeasonEpisodes(numId, numSeason);
    }
  }

  async function fetchTitleVideos(mediaType, id) {
    if (mediaType !== "movie" && mediaType !== "tv") return [];
    const numId = Number(id);
    if (!Number.isInteger(numId) || numId <= 0) return [];
    const supportedTypes = new Set(["Trailer", "Teaser", "Clip", "Featurette"]);
    const seen = new Set();
    const results = [];
    const localizedResults = await Promise.all(["ru-RU", "en-US"].map(async (language) => {
      try {
        const data = await request(`${mediaType}/${numId}/videos`, { language });
        return data.results || [];
      } catch {
        // Russian and English metadata are optional sources for this same TMDB ID.
        return [];
      }
    }));
    for (const video of localizedResults.flat()) {
      if (!video || video.site !== "YouTube" || video.official !== true || !supportedTypes.has(video.type)
        || !/^[A-Za-z0-9_-]{11}$/.test(video.key || "") || seen.has(video.key)) continue;
      seen.add(video.key);
      results.push({ ...video, site: "YouTube", official: true });
    }
    return results;
  }

  function normalizeOfficialVideos(videos) {
    const supportedTypes = new Set(["Trailer", "Teaser", "Clip", "Featurette"]);
    const seen = new Set();
    return (Array.isArray(videos) ? videos : []).filter((video) => {
      if (!video || video.site !== "YouTube" || video.official !== true || !supportedTypes.has(video.type)
        || !/^[A-Za-z0-9_-]{11}$/.test(video.key || "") || seen.has(video.key)) return false;
      seen.add(video.key);
      return true;
    });
  }

  async function findTitleVideos(mediaType, id, knownVideos = []) {
    const safeType = mediaType === "tv" ? "tv" : mediaType === "movie" ? "movie" : "";
    const numId = Number(id);
    if (!safeType || !Number.isInteger(numId) || numId <= 0) return [];
    const cacheKey = `official-videos:${safeType}:${numId}`;
    const cached = Storage.getCachedApi(cacheKey);
    if (cached) {
      const cachedVideos = normalizeOfficialVideos(cached.videos || []);
      const combined = [...new Map([
        ...cachedVideos,
        ...normalizeOfficialVideos(knownVideos)
      ].map((video) => [video.key, video])).values()];
      if (combined.length > cachedVideos.length) {
        Storage.setCachedApi(cacheKey, { videos: combined }, 24 * 60 * 60 * 1000);
      }
      return combined;
    }
    if (trailerLookups.has(cacheKey)) return trailerLookups.get(cacheKey);

    const lookup = (async () => {
      const localDetail = FallbackData.getDetail(safeType, numId);
      const candidates = [
        ...normalizeOfficialVideos(knownVideos),
        ...normalizeOfficialVideos(await fetchTitleVideos(safeType, numId)),
        ...normalizeOfficialVideos(localDetail?.videos?.results || [])
      ];
      const seen = new Set();
      const videos = candidates.filter((video) => {
        if (seen.has(video.key)) return false;
        seen.add(video.key);
        return true;
      });
      Storage.setCachedApi(cacheKey, { videos }, videos.length ? 24 * 60 * 60 * 1000 : 60 * 60 * 1000);
      return videos;
    })();
    trailerLookups.set(cacheKey, lookup);
    try {
      return await lookup;
    } finally {
      trailerLookups.delete(cacheKey);
    }
  }

  function getOfficialTrailer(videos) {
    const trailer = (videos || []).find((video) =>
      video?.site === "YouTube" &&
      video.official === true &&
      video.type === "Trailer" &&
      /^[A-Za-z0-9_-]{11}$/.test(video.key || "")
    );
    return trailer ? {
      key: trailer.key,
      name: trailer.name || "",
      site: "YouTube",
      type: "Trailer",
      official: true
    } : null;
  }

  async function findTitleTrailer(mediaType, id, knownVideos = []) {
    const safeType = mediaType === "tv" ? "tv" : mediaType === "movie" ? "movie" : "";
    const numId = Number(id);
    if (!safeType || !Number.isInteger(numId) || numId <= 0) return null;

    const cacheKey = `official-trailer:${safeType}:${numId}`;
    const cached = Storage.getCachedApi(cacheKey);
    if (cached) return cached.trailer || null;
    if (trailerLookups.has(cacheKey)) return trailerLookups.get(cacheKey);

    const lookup = (async () => {
      const knownTrailer = getOfficialTrailer(knownVideos);
      let trailer = knownTrailer;

      if (!trailer) {
        trailer = getOfficialTrailer(await findTitleVideos(safeType, numId));
      }

      Storage.setCachedApi(cacheKey, { trailer }, trailer ? 24 * 60 * 60 * 1000 : 60 * 60 * 1000);
      return trailer;
    })();

    trailerLookups.set(cacheKey, lookup);
    try {
      return await lookup;
    } finally {
      trailerLookups.delete(cacheKey);
    }
  }

  async function fetchTitleImages(mediaType, id) {
    if (mediaType !== "movie" && mediaType !== "tv") return [];
    const numId = Number(id);
    if (!Number.isInteger(numId) || numId <= 0) return [];
    try {
      const data = await request(`${mediaType}/${numId}/images`, { include_image_language: "en,null" });
      return (data.backdrops || [])
        .filter((image) => image?.file_path)
        .sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0) || (b.width || 0) - (a.width || 0))
        .slice(0, 24)
        .map((image) => ({
          filePath: image.file_path,
          width: Number(image.width || 0),
          height: Number(image.height || 0),
          voteAverage: Number(image.vote_average || 0),
          aspectRatio: Number(image.aspect_ratio || 0),
          language: image.iso_639_1 || null,
          source: "title"
        }));
    } catch {
      return [];
    }
  }

  async function fetchEpisodeImages(tvId, seasonNumber, episodeNumber) {
    const numId = Number(tvId);
    const numSeason = Number(seasonNumber);
    const numEpisode = Number(episodeNumber);
    if (![numId, numSeason, numEpisode].every(Number.isInteger) || numId <= 0 || numSeason < 0 || numEpisode <= 0) return [];
    try {
      const data = await request(`tv/${numId}/season/${numSeason}/episode/${numEpisode}/images`, {
        include_image_language: "en,null"
      });
      return (data.stills || [])
        .filter((image) => image?.file_path)
        .sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0) || (b.width || 0) - (a.width || 0))
        .slice(0, 4)
        .map((image) => ({
          filePath: image.file_path,
          width: Number(image.width || 0),
          height: Number(image.height || 0),
          voteAverage: Number(image.vote_average || 0),
          aspectRatio: Number(image.aspect_ratio || 0),
          language: image.iso_639_1 || null,
          seasonNumber: numSeason,
          episodeNumber: numEpisode,
          source: "episode"
        }));
    } catch {
      return [];
    }
  }

  async function fetchPerson(personId) {
    const numId = Number(personId);
    try {
      const data = await request(`person/${numId}`, {
        append_to_response: "combined_credits"
      });
      if (!data.biography) {
        try {
          const en = await request(`person/${numId}`, { language: "en-US" });
          if (en.biography) data.biography = en.biography;
        } catch {
          // ignore
        }
      }
      return data;
    } catch {
      return FallbackData.getPerson(numId);
    }
  }

  return {
    loadPublicConfig,
    getPublicConfig,
    getImageUrl,
    dedupeItems,
    normalizeItem,
    fetchShelf,
    fetchCatalog,
    searchMulti,
    fetchDetail,
    fetchTitleVideos,
    findTitleVideos,
    findTitleTrailer,
    fetchTitleImages,
    fetchEpisodeImages,
    fetchSeasonEpisodes,
    fetchPerson
  };
})();
