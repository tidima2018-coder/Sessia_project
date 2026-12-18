/* ==========================================================================
   GadCinema — Shared UI Components, Modals, Toasts & Fallback Artwork
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.UI = (function () {
  const { Config, Storage, API } = window.GadCinema;
  let activeMediaInfoItem = null;
  let mediaInfoRequestId = 0;
  let modalScrollState = null;

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatYear(dateStr) {
    return dateStr && dateStr.length >= 4 ? dateStr.slice(0, 4) : "—";
  }

  function getMediaOverview(item) {
    for (const field of ["overview", "description", "plot", "synopsis"]) {
      const value = item?.[field];
      if (typeof value === "string" && value.trim()) return value.trim();
    }
    return "";
  }

  function renderCollectionButton(item, state) {
    const saved = state.status !== "none" || state.favorite;
    const genreIds = Array.isArray(item.genreIds) ? item.genreIds.join(",") : "";
    const countries = Array.isArray(item.countries) ? item.countries.join(",") : "";
    return `
      <button
        type="button"
        class="btn btn-sm btn-glass card-collection-btn"
        data-media-id="${Number(item.id)}"
        data-media-type="${escapeHtml(item.mediaType)}"
        data-title="${escapeHtml(item.title)}"
        data-overview="${escapeHtml(getMediaOverview(item))}"
        data-poster-path="${escapeHtml(item.posterPath || "")}"
        data-backdrop-path="${escapeHtml(item.backdropPath || "")}"
        data-release-date="${escapeHtml(item.releaseDate || "")}"
        data-vote-average="${Number(item.voteAverage) || 0}"
        data-genre-ids="${escapeHtml(genreIds)}"
        data-countries="${escapeHtml(countries)}"
        data-runtime="${Number(item.runtime) || 0}"
        data-seasons-count="${Number(item.seasonsCount) || 0}"
        aria-pressed="${saved}"
        ${saved ? "disabled" : ""}
      >${saved ? "В коллекции" : "Сохранить"}</button>
    `;
  }

  function renderCardFavoriteButton(item, state) {
    const isFavorite = Boolean(state.favorite);
    const title = escapeHtml(item.title);
    return `
      <button type="button" class="card-favorite-btn" data-media-id="${Number(item.id)}"
        data-media-type="${escapeHtml(item.mediaType)}" aria-pressed="${isFavorite}"
        aria-label="${isFavorite ? "Убрать" : "Добавить"} «${title}» ${isFavorite ? "из избранного" : "в избранное"}"
        title="${isFavorite ? "Убрать из избранного" : "В избранное"}">${isFavorite ? "♥" : "♡"}</button>
    `;
  }

  function formatDateRu(dateStr) {
    if (!dateStr) return "Дата уточняется";
    try {
      return new Intl.DateTimeFormat("ru-RU", {
        day: "numeric",
        month: "short",
        year: "numeric"
      }).format(new Date(dateStr));
    } catch {
      return dateStr;
    }
  }

  function formatCountries(countries) {
    if (!countries || !countries.length) return "Международное";
    return countries
      .slice(0, 2)
      .map((c) => Config.COUNTRY_RU[c] || c)
      .join(", ");
  }

  function formatGenres(item) {
    if (Array.isArray(item.genres) && item.genres.length) {
      return item.genres.slice(0, 2).map((g) => g.name || Config.GENRES_RU[g.id] || "").filter(Boolean).join(", ");
    }
    if (Array.isArray(item.genreIds) && item.genreIds.length) {
      return item.genreIds.slice(0, 2).map((id) => Config.GENRES_RU[id]).filter(Boolean).join(", ");
    }
    return item.mediaType === "tv" ? "Сериал" : "Кино";
  }

  function formatDurationOrSeasons(item) {
    if (item.mediaType === "tv") {
      if (item.seasonsCount) {
        const n = item.seasonsCount;
        const word = n % 10 === 1 && n % 100 !== 11 ? "сезон" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "сезона" : "сезонов";
        return `${n} ${word}`;
      }
      return item.runtime ? `${item.runtime} мин/сер.` : "Сериал";
    }
    if (item.runtime) {
      const h = Math.floor(item.runtime / 60);
      const m = item.runtime % 60;
      return h > 0 ? `${h} ч ${m} мин` : `${m} мин`;
    }
    return "Полнометражный";
  }

  function getStatusLabel(statusId) {
    const found = Config.WATCH_STATUSES.find((s) => s.id === statusId);
    return found ? found.label : "";
  }

  // Stylized SVG fallback artwork so images never appear broken
  function buildPosterFallbackSvg(title, year = "", rating = "", isPerson = false) {
    const cleanTitle = (title || "GadCinema").slice(0, 34);
    const lines = [];
    const words = cleanTitle.split(" ");
    let current = "";
    for (const w of words) {
      if ((current + " " + w).trim().length > 15) {
        if (current) lines.push(current);
        current = w;
      } else {
        current = (current + " " + w).trim();
      }
    }
    if (current) lines.push(current);
    const titleSvg = lines
      .slice(0, 3)
      .map((line, i) => `<text x="200" y="${isPerson ? 360 + i * 28 : 290 + i * 32}" text-anchor="middle" fill="#f6efe8" font-family="Georgia, serif" font-size="24" font-weight="700">${escapeHtml(line)}</text>`)
      .join("");

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#2c2119"/>
            <stop offset="55%" stop-color="#19130f"/>
            <stop offset="100%" stop-color="#0d0a08"/>
          </linearGradient>
          <radialGradient id="glow" cx="50%" cy="35%" r="55%">
            <stop offset="0%" stop-color="#d4a373" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#d4a373" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="400" height="600" fill="url(#bg)"/>
        <rect width="400" height="600" fill="url(#glow)"/>
        <rect x="16" y="16" width="368" height="568" rx="18" fill="none" stroke="#d4a373" stroke-opacity="0.28" stroke-width="1.5"/>
        <circle cx="200" cy="185" r="52" fill="#d4a373" fill-opacity="0.14" stroke="#e9c46a" stroke-opacity="0.45" stroke-width="2"/>
        ${
          isPerson
            ? `<circle cx="200" cy="172" r="18" fill="#e9c46a" fill-opacity="0.7"/><path d="M168 220c6-20 58-20 64 0" fill="#e9c46a" fill-opacity="0.7"/>`
            : `<path d="M184 162l42 23-42 23z" fill="#e9c46a" fill-opacity="0.85"/>`
        }
        ${titleSvg}
        <text x="200" y="470" text-anchor="middle" fill="#d4a373" font-family="sans-serif" font-size="16" font-weight="600">${escapeHtml(year)}${rating ? `  •  ★ ${escapeHtml(rating)}` : ""}</text>
        <text x="200" y="546" text-anchor="middle" fill="#8f7e70" font-family="sans-serif" font-size="12" letter-spacing="4">GADCINEMA</text>
      </svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  function handleImgError(imgEl, title, year = "", rating = "", isPerson = false) {
    if (!imgEl || imgEl.dataset.fallbackApplied) return;
    imgEl.dataset.fallbackApplied = "1";
    imgEl.src = buildPosterFallbackSvg(title, year, rating, isPerson);
  }

  function renderMediaCard(item) {
    const year = formatYear(item.releaseDate);
    const genres = formatGenres(item);
    const country = formatCountries(item.countries);
    const duration = formatDurationOrSeasons(item);
    const premiere = formatDateRu(item.releaseDate);
    const rating = item.voteAverage ? item.voteAverage.toFixed(1) : "—";
    const posterSrc = item.posterPath
      ? API.getImageUrl(item.posterPath, "w500")
      : buildPosterFallbackSvg(item.title, year, rating);
    const fallbackDataUri = buildPosterFallbackSvg(item.title, year, rating);
    const state = Storage.getItemState(item.mediaType, item.id);
    const statusLabel = state.status && state.status !== "none" ? getStatusLabel(state.status) : "";
    const detailHash = `#/${item.mediaType}/${item.id}`;
    const watchHash = `#/${item.mediaType}/${item.id}?autoplay=1`;
    const shortDesc = getMediaOverview(item);

    return `
      <article class="media-card" data-id="${item.id}" data-type="${item.mediaType}">
        <div class="card-poster-wrap">
          <img
            class="card-poster"
            src="${escapeHtml(posterSrc)}"
            alt="${escapeHtml(item.title)}"
            loading="lazy"
            onerror="this.onerror=null;this.src='${escapeHtml(fallbackDataUri)}';"
          />
          <div class="card-top-badges">
            <span class="card-badge rating">★ ${escapeHtml(rating)}</span>
            ${statusLabel ? `<span class="card-badge status-pill">${escapeHtml(statusLabel)}</span>` : `<span class="card-badge">${item.mediaType === "tv" ? "Сериал" : "Фильм"}</span>`}
          </div>
          ${renderCardFavoriteButton(item, state)}
          <div class="card-hover-overlay">
            <div class="card-hover-facts">
              <div><strong>${escapeHtml(year)}</strong> • ${escapeHtml(country)} • ${escapeHtml(duration)}</div>
              <div>Премьера: ${escapeHtml(premiere)}</div>
            </div>
            ${shortDesc ? `<p class="card-hover-desc">${escapeHtml(shortDesc)}</p>` : ""}
            <div class="card-hover-actions">
              <a href="${detailHash}" class="btn btn-glass media-info-open-btn" data-media-id="${item.id}" data-media-type="${escapeHtml(item.mediaType)}" data-title="${escapeHtml(item.title)}" data-overview="${escapeHtml(getMediaOverview(item))}">Подробнее</a>
              <a href="${watchHash}" class="btn btn-gold">Смотреть</a>
            </div>
          </div>
        </div>
        <div class="card-body">
          <h3 class="card-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</h3>
          <div class="card-meta-line">
            <span>${escapeHtml(year)}</span>
            <span>•</span>
            <span>${escapeHtml(country)}</span>
            <span>•</span>
            <span>${escapeHtml(duration)}</span>
          </div>
          <div class="card-genre-line" title="${escapeHtml(genres)} • ${escapeHtml(premiere)}">
            ${escapeHtml(genres)} • ${escapeHtml(premiere)}
          </div>
          ${shortDesc ? `<p class="card-mobile-desc">${escapeHtml(shortDesc)}</p>` : ""}
          <button type="button" class="btn btn-sm btn-glass card-trailer-btn" data-media-id="${item.id}" data-media-type="${escapeHtml(item.mediaType)}" data-title="${escapeHtml(item.title)}">
            Смотреть трейлер
          </button>
          ${renderCollectionButton(item, state)}
        </div>
      </article>
    `;
  }

  function renderKinogoCard(item) {
    const year = formatYear(item.releaseDate);
    const genres = formatGenres(item);
    const country = formatCountries(item.countries);
    const duration = formatDurationOrSeasons(item);
    const premiere = formatDateRu(item.releaseDate);
    const rating = item.voteAverage ? item.voteAverage.toFixed(1) : "—";
    const posterSrc = item.posterPath
      ? API.getImageUrl(item.posterPath, "w500")
      : buildPosterFallbackSvg(item.title, year, rating);
    const fallbackDataUri = buildPosterFallbackSvg(item.title, year, rating);
    const state = Storage.getItemState(item.mediaType, item.id);
    const statusLabel = state.status && state.status !== "none" ? getStatusLabel(state.status) : "";
    const detailHash = `#/${item.mediaType}/${item.id}`;
    const watchHash = `#/${item.mediaType}/${item.id}?autoplay=1`;
    const shortDesc = getMediaOverview(item) || "Описание пока недоступно.";

    return `
      <article class="kinogo-card" data-id="${item.id}" data-type="${item.mediaType}">
        <a href="${detailHash}" class="kinogo-poster-col">
          <img
            src="${escapeHtml(posterSrc)}"
            alt="${escapeHtml(item.title)}"
            loading="lazy"
            onerror="this.onerror=null;this.src='${escapeHtml(fallbackDataUri)}';"
          />
          <div class="card-top-badges">
            <span class="card-badge">${item.mediaType === "tv" ? "Сериал" : "Фильм"}</span>
            ${statusLabel ? `<span class="card-badge status-pill">${escapeHtml(statusLabel)}</span>` : ""}
          </div>
        </a>

        <div class="kinogo-info-col">
          <div class="kinogo-top-row">
            <div style="min-width:0;">
              <a href="${detailHash}" class="kinogo-title-link">${escapeHtml(item.title)}</a>
              ${item.originalTitle && item.originalTitle !== item.title ? `<div class="kinogo-orig-title">${escapeHtml(item.originalTitle)}</div>` : ""}
            </div>
            <div class="kinogo-top-ratings">
              <span class="rating-pill">★ ${escapeHtml(rating)} TMDB</span>
              ${state.personalRating ? `<span class="card-badge status-pill">Моя: ${state.personalRating}/5</span>` : ""}
            </div>
          </div>

          <div class="kinogo-meta-table">
            <div class="kinogo-meta-row"><span>Год выпуска:</span><strong>${escapeHtml(year)}</strong></div>
            <div class="kinogo-meta-row"><span>Страна:</span><strong>${escapeHtml(country)}</strong></div>
            <div class="kinogo-meta-row"><span>Жанр:</span><strong>${escapeHtml(genres)}</strong></div>
            <div class="kinogo-meta-row"><span>Премьера:</span><strong>${escapeHtml(premiere)}</strong></div>
            <div class="kinogo-meta-row"><span>${item.mediaType === "tv" ? "Сезоны:" : "Длительность:"}</span><strong>${escapeHtml(duration)}</strong></div>
          </div>

          <p class="kinogo-desc">${escapeHtml(shortDesc)}</p>

          <div class="kinogo-actions">
            <a href="${watchHash}" class="btn btn-gold kinogo-watch-btn">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              Смотреть онлайн
            </a>
            <a href="${detailHash}" class="btn btn-glass media-info-open-btn" data-media-id="${item.id}" data-media-type="${escapeHtml(item.mediaType)}" data-title="${escapeHtml(item.title)}" data-overview="${escapeHtml(getMediaOverview(item))}">Подробнее</a>
            <button type="button" class="btn btn-glass card-trailer-btn" data-media-id="${item.id}" data-media-type="${escapeHtml(item.mediaType)}" data-title="${escapeHtml(item.title)}">
              Смотреть трейлер
            </button>
            ${renderCollectionButton(item, state)}
            ${renderCardFavoriteButton(item, state)}
          </div>
        </div>
      </article>
    `;
  }

  function bindCardClicks(container) {
    if (!container) return;
    container.querySelectorAll(".media-card").forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.target.closest("a, button, select")) return;
        const id = card.dataset.id;
        const type = card.dataset.type || "movie";
        window.location.hash = `#/${type}/${id}`;
      });
    });
  }

  function renderSkeletonCards(count = 8) {
    return Array.from({ length: count }, () => `<div class="skeleton skeleton-card"></div>`).join("");
  }

  function showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(-4px)";
      toast.style.transition = "all 0.22s ease";
      setTimeout(() => toast.remove(), 240);
    }, 3200);
  }

  // ---- Modal Controller ----
  function openModal(title, bodyHtml, { wide = false, mediaInfo = false } = {}) {
    const backdrop = document.getElementById("modal-backdrop");
    const dialog = document.getElementById("modal-dialog");
    const titleEl = document.getElementById("modal-title");
    const bodyEl = document.getElementById("modal-body");
    if (!backdrop || !dialog || !titleEl || !bodyEl) return;

    if (backdrop.hidden) {
      modalScrollState = {
        x: window.scrollX,
        y: window.scrollY,
        bodyOverflow: document.body.style.overflow
      };
    }

    dialog.classList.toggle("modal-wide", Boolean(wide));
    dialog.classList.toggle("media-info-dialog", Boolean(mediaInfo));
    backdrop.classList.toggle("media-info-backdrop", Boolean(mediaInfo));
    bodyEl.classList.toggle("media-info-body", Boolean(mediaInfo));
    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;
    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    const backdrop = document.getElementById("modal-backdrop");
    const bodyEl = document.getElementById("modal-body");
    if (!backdrop) return;
    const scrollState = modalScrollState;
    mediaInfoRequestId += 1;
    activeMediaInfoItem = null;
    backdrop.hidden = true;
    if (bodyEl) {
      bodyEl.querySelectorAll("iframe").forEach((frame) => {
        frame.src = "about:blank";
      });
      bodyEl.innerHTML = "";
      bodyEl.classList.remove("media-info-body");
    }
    document.getElementById("modal-dialog")?.classList.remove("media-info-dialog");
    backdrop.classList.remove("media-info-backdrop");
    document.body.style.overflow = scrollState?.bodyOverflow || "";
    modalScrollState = null;
    if (scrollState) window.scrollTo(scrollState.x, scrollState.y);
  }

  function getMediaInfoEpisodeCount(item) {
    const seasons = Array.isArray(item.seasons) ? item.seasons : [];
    if (!seasons.length) return null;

    const counts = seasons.map((season) => {
      if (season.episode_count === undefined || season.episode_count === null || season.episode_count === "") return null;
      const count = Number(season.episode_count);
      return Number.isInteger(count) && count >= 0 ? count : null;
    });

    return counts.every((count) => count !== null) ? counts.reduce((total, count) => total + count, 0) : null;
  }

  function renderMediaInfoModal(item) {
    const year = item.releaseDate ? formatYear(item.releaseDate) : "";
    const rating = Number(item.voteAverage) > 0 ? Number(item.voteAverage).toFixed(1) : "";
    const fallbackPoster = buildPosterFallbackSvg(item.title, year, rating);
    const posterUrl = item.posterPath ? API.getImageUrl(item.posterPath, "w500") : fallbackPoster;
    const backdropUrl = item.backdropPath ? API.getImageUrl(item.backdropPath, "w1280") : posterUrl;
    const genreNames = Array.isArray(item.genres)
      ? item.genres.map((genre) => genre?.name || Config.GENRES_RU[genre?.id] || "").filter(Boolean)
      : (item.genreIds || []).map((id) => Config.GENRES_RU[id]).filter(Boolean);
    const availableGenres = [...new Set(genreNames.filter((genre) => genre !== "Кино"))];
    const director = (item.credits?.crew || []).find((person) => person?.job === "Director")
      || (item.credits?.crew || []).find((person) => person?.department === "Directing");
    const cast = (item.credits?.cast || [])
      .filter((person) => person?.name)
      .slice(0, 8);
    const seasonCount = Number(item.seasonsCount) > 0 ? Number(item.seasonsCount) : null;
    const episodeCount = getMediaInfoEpisodeCount(item);
    const collectionState = Storage.getItemState(item.mediaType, item.id);
    const alreadyInCollection = collectionState.status !== "none"
      || collectionState.favorite;
    const overview = getMediaOverview(item) || "Описание пока недоступно.";
    const meta = [
      `<span class="media-info-type">${item.mediaType === "tv" ? "Сериал" : "Фильм"}</span>`,
      year ? `<span class="media-info-year">${escapeHtml(year)}</span>` : "",
      rating ? `<span class="media-info-rating">★ ${escapeHtml(rating)} TMDB</span>` : ""
    ].filter(Boolean).join("");
    const genresHtml = availableGenres.length
      ? `<div class="media-info-genres">${availableGenres.map((genre) => `<span class="media-info-genre">${escapeHtml(genre)}</span>`).join("")}</div>`
      : "";
    const facts = [];

    if (director?.name) {
      facts.push(`<div class="media-info-fact"><dt>Режиссёр</dt><dd>${escapeHtml(director.name)}</dd></div>`);
    }
    if (item.mediaType === "tv" && seasonCount) {
      facts.push(`<div class="media-info-fact"><dt>Сезоны</dt><dd>${seasonCount}</dd></div>`);
    }
    if (item.mediaType === "tv" && episodeCount !== null) {
      facts.push(`<div class="media-info-fact"><dt>Серии</dt><dd>${episodeCount}</dd></div>`);
    }
    if (item.mediaType === "movie" && Number(item.runtime) > 0) {
      facts.push(`<div class="media-info-fact"><dt>Длительность</dt><dd>${escapeHtml(formatDurationOrSeasons(item))}</dd></div>`);
    }

    const currentState = alreadyInCollection ? "Уже в коллекции" : "Добавить в коллекцию";
    return `
      <article class="media-info-panel" data-media-id="${Number(item.id)}" data-media-type="${escapeHtml(item.mediaType)}">
        <section class="media-info-hero">
          <img class="media-info-hero-image" src="${escapeHtml(backdropUrl)}" alt="" aria-hidden="true" />
          <div class="media-info-hero-content">
            <img class="media-info-poster" src="${escapeHtml(posterUrl)}" alt="Постер: ${escapeHtml(item.title)}" />
            <div class="media-info-summary">
              <h2 class="media-info-title">${escapeHtml(item.title)}</h2>
              ${item.originalTitle && item.originalTitle !== item.title ? `<p class="media-info-original-title">${escapeHtml(item.originalTitle)}</p>` : ""}
              <div class="media-info-meta">${meta}</div>
              ${genresHtml}
            </div>
          </div>
        </section>
        <div class="media-info-content">
          <section class="media-info-section">
            <h3 class="media-info-section-title">Описание</h3>
            <p class="media-info-overview">${escapeHtml(overview)}</p>
          </section>
          ${facts.length ? `<dl class="media-info-facts">${facts.join("")}</dl>` : ""}
          ${cast.length ? `
            <section class="media-info-section">
              <h3 class="media-info-section-title">В ролях</h3>
              <ul class="media-info-cast">${cast.map((person) => `<li>${escapeHtml(person.name)}</li>`).join("")}</ul>
            </section>
          ` : ""}
          <div class="media-info-actions">
            <button type="button" class="btn btn-gold media-info-trailer-btn" data-media-id="${Number(item.id)}" data-media-type="${escapeHtml(item.mediaType)}" data-title="${escapeHtml(item.title)}">Смотреть трейлер</button>
            <button type="button" class="btn btn-glass media-info-collection-btn" ${alreadyInCollection ? "disabled" : ""}>${currentState}</button>
          </div>
        </div>
      </article>
    `;
  }

  async function openMediaInfoModal(mediaType, id, cardTitle = "", cardOverview = "") {
    if (mediaType !== "movie" && mediaType !== "tv") {
      showToast("Не удалось определить тип произведения.", "error");
      return false;
    }
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      showToast("Не удалось определить произведение.", "error");
      return false;
    }

    const requestId = ++mediaInfoRequestId;
    const title = cardTitle || "Информация о произведении";
    activeMediaInfoItem = null;
    openModal(title, `
      <div class="media-info-state" data-media-info-request="${requestId}" role="status">
        <p>Загружаем информацию…</p>
      </div>
    `, { wide: true, mediaInfo: true });

    const isCurrentRequest = () => {
      const backdrop = document.getElementById("modal-backdrop");
      const bodyEl = document.getElementById("modal-body");
      return requestId === mediaInfoRequestId
        && backdrop
        && !backdrop.hidden
        && bodyEl?.querySelector(`[data-media-info-request="${requestId}"]`);
    };

    try {
      const item = await API.fetchDetail(mediaType, numericId);
      if (!isCurrentRequest()) return false;
      if (!item || Number(item.id) !== numericId || item.mediaType !== mediaType) {
        openModal(title, `
          <div class="media-info-state">
            <p>Информация об этом произведении пока недоступна.</p>
            <button type="button" class="btn btn-glass media-info-retry-btn" data-media-id="${numericId}" data-media-type="${escapeHtml(mediaType)}" data-title="${escapeHtml(title)}" data-overview="${escapeHtml(cardOverview)}">Попробовать ещё раз</button>
          </div>
        `, { wide: true, mediaInfo: true });
        return false;
      }

      const overview = getMediaOverview(item) || getMediaOverview({ overview: cardOverview });
      activeMediaInfoItem = overview ? { ...item, overview } : item;
      openModal(item.title, renderMediaInfoModal(activeMediaInfoItem), { wide: true, mediaInfo: true });
      return true;
    } catch (error) {
      console.error("[GadCinema] Failed to load media info modal:", error);
      if (!isCurrentRequest()) return false;
      openModal(title, `
        <div class="media-info-state">
          <p>Не удалось загрузить информацию. Проверьте соединение и попробуйте ещё раз.</p>
          <button type="button" class="btn btn-glass media-info-retry-btn" data-media-id="${numericId}" data-media-type="${escapeHtml(mediaType)}" data-title="${escapeHtml(title)}" data-overview="${escapeHtml(cardOverview)}">Повторить</button>
        </div>
      `, { wide: true, mediaInfo: true });
      return false;
    }
  }

  function playMediaInfoTrailer(button) {
    const item = activeMediaInfoItem;
    if (!item || Number(button?.dataset.mediaId) !== item.id || button.dataset.mediaType !== item.mediaType) return false;
    return playTitleTrailer({
      mediaType: item.mediaType,
      id: item.id,
      title: item.title,
      knownVideos: item.videos?.results || [],
      button
    });
  }

  function addMediaInfoItemToCollection(button) {
    const item = activeMediaInfoItem;
    if (!item || button?.disabled || !button) return false;

    const currentState = Storage.getItemState(item.mediaType, item.id);
    if (currentState.status !== "none" || currentState.favorite) {
      button.textContent = "Уже в коллекции";
      button.disabled = true;
      return false;
    }

    const saved = Storage.setWatchStatus(item.mediaType, item.id, "planned", item);
    if (!saved.persisted || Storage.getItemState(item.mediaType, item.id).status !== "planned") {
      showToast("Не удалось сохранить произведение в коллекции.", "error");
      return false;
    }

    button.textContent = "Добавлено в коллекцию";
    button.disabled = true;
    showToast(`«${item.title}» добавлен в список «Буду смотреть».`, "success");
    return true;
  }

  function openVideoModal(title, youtubeKey) {
    if (!/^[A-Za-z0-9_-]{11}$/.test(youtubeKey || "")) {
      showToast("Трейлер пока недоступен.", "info");
      return;
    }
    const html = `
      <div class="trailer-frame-wrap">
        <iframe
          src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeKey)}?autoplay=1&rel=0&playsinline=1"
          title="${escapeHtml(title)}"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
        ></iframe>
      </div>
    `;
    openModal(title, html, { wide: true });
  }

  function openOfficialVideoPicker(title, videos) {
    const typeLabels = { Trailer: "Трейлер", Teaser: "Тизер", Clip: "Фрагмент", Featurette: "О фильме" };
    const cards = videos.slice(0, 12).map((video) => {
      const videoTitle = video.name || `${title} — ${typeLabels[video.type] || "Видео"}`;
      return `
        <button type="button" class="official-video-choice" data-video-key="${escapeHtml(video.key)}" data-video-title="${escapeHtml(videoTitle)}">
          <span class="official-video-preview">
            <img src="https://img.youtube.com/vi/${encodeURIComponent(video.key)}/hqdefault.jpg" alt="" loading="lazy" decoding="async" />
            <span class="official-video-play" aria-hidden="true">▶</span>
          </span>
          <span class="official-video-copy"><strong>${escapeHtml(videoTitle)}</strong><span>${typeLabels[video.type] || "Видео"} · Официальное видео</span></span>
        </button>`;
    }).join("");
    openModal(`${title} — официальные видео`, `<div class="official-video-list">${cards}</div>`, { wide: true });
  }

  function playOfficialVideo(key, title) {
    openVideoModal(title || "Официальное видео", key);
  }

  async function playTitleTrailer({ mediaType, id, title, knownVideos = [], button = null }) {
    if (mediaType !== "movie" && mediaType !== "tv") {
      showToast("Не удалось определить тип произведения.", "error");
      return false;
    }
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      showToast("Не удалось определить произведение.", "error");
      return false;
    }
    const retrying = button?.dataset.trailerLookupFailed === "true";
    if (retrying) {
      const clearedTrailer = Storage.removeCachedApi(`official-trailer:${mediaType}:${numericId}`);
      const clearedVideoList = Storage.removeCachedApi(`official-videos:${mediaType}:${numericId}`);
      const clearedRuVideos = Storage.removeCachedApi(`${mediaType}/${numericId}/videos?language=ru-RU`);
      const clearedEnVideos = Storage.removeCachedApi(`${mediaType}/${numericId}/videos?language=en-US`);
      if (!clearedTrailer || !clearedVideoList || !clearedRuVideos || !clearedEnVideos) {
        showToast("Не удалось повторить поиск трейлера. Попробуйте позже.", "error");
        return false;
      }
    }

    if (button) {
      button.disabled = true;
      button.dataset.originalLabel = button.dataset.originalLabel || button.textContent;
      delete button.dataset.trailerLookupFailed;
      button.removeAttribute("title");
      button.removeAttribute("aria-label");
      button.textContent = "Ищем трейлер…";
    }

    try {
      const videos = await API.findTitleVideos(mediaType, numericId, knownVideos);
      if (!videos.length) {
        if (button) {
          button.textContent = "Трейлер пока недоступен";
          button.dataset.trailerLookupFailed = "true";
          button.title = "Нажмите, чтобы повторить поиск";
          button.setAttribute("aria-label", `Трейлер для «${title}» пока недоступен. Нажмите, чтобы повторить поиск.`);
        }
        showToast("Трейлер пока недоступен. Нажмите кнопку ещё раз, чтобы повторить поиск.", "info");
        return false;
      }

      if (videos.length === 1) {
        const video = videos[0];
        const typeLabel = { Trailer: "трейлер", Teaser: "тизер", Clip: "фрагмент", Featurette: "материал о фильме" }[video.type] || "видео";
        openVideoModal(video.name || `${title} — официальный ${typeLabel}`, video.key);
      } else {
        openOfficialVideoPicker(title, videos);
      }
      return true;
    } catch (error) {
      console.error("[GadCinema] Failed to find official trailer:", error);
      if (button) {
        button.textContent = "Не удалось найти трейлер";
        button.dataset.trailerLookupFailed = "true";
        button.title = "Нажмите, чтобы повторить поиск";
        button.setAttribute("aria-label", `Не удалось найти трейлер для «${title}». Нажмите, чтобы повторить поиск.`);
      }
      showToast("Не удалось выполнить поиск трейлера. Нажмите кнопку ещё раз, чтобы повторить.", "error");
      return false;
    } finally {
      if (button?.isConnected) {
        if (button.textContent === "Ищем трейлер…") {
          button.textContent = button.dataset.originalLabel || "Смотреть трейлер";
        }
        button.disabled = false;
      }
    }
  }

  function openImageModal(title, imageUrl) {
    try {
      if (new URL(imageUrl).protocol !== "https:") return;
    } catch {
      return;
    }
    openModal(title, `
      <div class="image-modal-frame">
        <img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(title)}" />
      </div>
    `, { wide: true });
  }

  function openTrailerModal(title, youtubeKey) {
    if (!youtubeKey) {
      showToast("Официальный трейлер для этого тайтла недоступен.", "error");
      return;
    }
    openVideoModal(`${title} — Трейлер`, youtubeKey);
  }

  function openProfileModal() {
    const profile = Storage.getProfile();
    const counts = Storage.getCollectionCounts();
    const history = Storage.getHistory();
    const reviewsCount = Storage.getTotalUserReviewsCount();

    const historyHtml = history.length
      ? history.slice(0, 6).map((h) => `
          <a href="#/${h.mediaType}/${h.id}" class="search-result-item" onclick="window.GadCinema.UI.closeModal()">
            <img class="search-result-thumb" src="${escapeHtml(h.posterPath ? API.getImageUrl(h.posterPath, "w185") : buildPosterFallbackSvg(h.title))}" alt="${escapeHtml(h.title)}" />
            <div class="search-result-info">
              <div class="search-result-title">${escapeHtml(h.title)}</div>
              <div class="search-result-meta">${h.mediaType === "tv" ? "Сериал" : "Фильм"} • ${formatYear(h.releaseDate)}</div>
            </div>
          </a>
        `).join("")
      : `<p style="color:var(--text-muted); font-size:0.88rem; margin:0;">История просмотров пока пуста.</p>`;

    const html = `
      <div class="modal-form-stack">
        <p class="review-meta">Профиль, коллекция, история и прогресс просмотра сохраняются только в LocalStorage этого браузера.</p>
        <div class="detail-facts-grid glass-panel" style="margin-bottom:4px;">
          <div class="fact-item"><span>В коллекции</span><strong>${counts.totalUnique} тайтлов</strong></div>
          <div class="fact-item"><span>Просмотрено</span><strong>${counts.watched}</strong></div>
          <div class="fact-item"><span>Избранное</span><strong>${counts.favorites}</strong></div>
          <div class="fact-item"><span>Ваших отзывов</span><strong>${reviewsCount}</strong></div>
        </div>

        <div class="filter-group">
          <label class="filter-label" for="prof-name">Имя в профиле и отзывах</label>
          <input type="text" id="prof-name" class="form-control" value="${escapeHtml(profile.name)}" />
        </div>
        <div class="filter-group"><label class="filter-label" for="prof-avatar">Ссылка на аватар</label><input type="url" id="prof-avatar" class="form-control" value="${escapeHtml(profile.avatarUrl || "")}" placeholder="https://…" /></div>
        <div class="filter-group">
          <label class="filter-label" for="prof-genre">Любимый жанр</label>
          <input type="text" id="prof-genre" class="form-control" value="${escapeHtml(profile.favoriteGenre)}" />
        </div>

        <div style="display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap;">
          <button type="button" class="btn btn-gold" id="save-profile-btn">Сохранить профиль</button>
          <button type="button" class="btn btn-danger" id="reset-data-btn">Сбросить локальные данные</button>
        </div>

        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span class="filter-label">Недавняя история просмотров</span>
            ${history.length ? `<button type="button" class="btn btn-sm btn-ghost" id="clear-history-btn">Очистить</button>` : ""}
          </div>
          <div style="display:flex; flex-direction:column; gap:4px;">${historyHtml}</div>
        </div>
      </div>
    `;
    openModal("Профиль зрителя", html);

    document.getElementById("save-profile-btn")?.addEventListener("click", () => {
      Storage.saveProfile({
        name: document.getElementById("prof-name").value.trim() || "Зритель GadCinema",
        avatarUrl: document.getElementById("prof-avatar").value.trim(),
        favoriteGenre: document.getElementById("prof-genre").value.trim() || "Кино"
      });
      closeModal();
      showToast("Профиль обновлён.", "success");
    });

    document.getElementById("clear-history-btn")?.addEventListener("click", () => {
      Storage.clearHistory();
      openProfileModal();
      showToast("История просмотров очищена.");
    });

    document.getElementById("reset-data-btn")?.addEventListener("click", () => {
      if (confirm("Удалить коллекцию, отзывы, оценки и историю из LocalStorage?")) {
        Storage.resetAllUserData();
        closeModal();
        showToast("Все пользовательские данные сброшены.");
        window.GadCinema.Router.refreshCurrent();
      }
    });
  }

  return {
    escapeHtml,
    formatYear,
    formatDateRu,
    formatCountries,
    formatGenres,
    formatDurationOrSeasons,
    getStatusLabel,
    buildPosterFallbackSvg,
    handleImgError,
    renderMediaCard,
    renderKinogoCard,
    bindCardClicks,
    renderSkeletonCards,
    showToast,
    openModal,
    closeModal,
    openMediaInfoModal,
    playMediaInfoTrailer,
    addMediaInfoItemToCollection,
    openTrailerModal,
    openVideoModal,
    playOfficialVideo,
    playTitleTrailer,
    openImageModal,

    openProfileModal
  };
})();
