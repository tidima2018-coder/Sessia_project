/* ==========================================================================
   GadCinema — Home Page
   1. Hero Spotlight
   2. Primary Kinogo-style Vertical Movie & Series Feed (13 categories + detail rows)
   3. All 13 Horizontal Shelves with scroll buttons
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.Home = (function () {
  const { Config, API, UI, Storage } = window.GadCinema;
  let heroRotationTimer = null;
  let activeCategoryId = Config.HOME_SHELVES[0].id;
  const shelfCache = new Map();
  let collectionUpdateHandler = null;

  function mediaIdentity(item) {
    return `${item?.mediaType === "tv" ? "tv" : "movie"}:${Number(item?.id)}`;
  }

  function uniqueMedia(items) {
    const seen = new Set();
    return (items || []).filter((item) => {
      const id = Number(item?.id);
      const type = item?.mediaType;
      if (!Number.isInteger(id) || id <= 0 || (type !== "movie" && type !== "tv")) return false;
      const key = mediaIdentity(item);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function getContinueItems() {
    const progressMap = Storage.getPlaybackProgressMap();
    const collection = Storage.getCollectionMap();
    const history = Storage.getHistory().slice().sort((a, b) => (b.viewedAt || 0) - (a.viewedAt || 0));
    const output = [];
    const used = new Set();

    for (const item of history) {
      const id = Number(item.id);
      const type = item.mediaType === "tv" ? "tv" : "movie";
      const identity = `${type}:${id}`;
      if (!Number.isInteger(id) || id <= 0 || used.has(identity)) continue;
      if (collection[identity]?.status === "watched") continue;

      let seconds = 0;
      let season = null;
      let episode = null;
      if (type === "movie") {
        const movieSeconds = Number(progressMap[`movie:${id}`]);
        seconds = Number.isFinite(movieSeconds) && movieSeconds > 0 ? movieSeconds : 0;
      } else {
        const episodes = Object.entries(progressMap)
          .map(([key, value]) => {
            const match = key.match(new RegExp(`^tv:${id}:s(\\d+):e(\\d+)$`));
            return match ? {
              season: Number(match[1]),
              episode: Number(match[2]),
              seconds: Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : 0
            } : null;
          })
          .filter(Boolean)
          .sort((a, b) => b.season - a.season || b.episode - a.episode);
        const latest = episodes[0];
        if (latest) {
          seconds = latest.seconds;
          season = latest.season;
          episode = latest.episode;
        }
      }

      const runtime = Number(item.runtime);
      const runtimeSeconds = Number.isFinite(runtime) && runtime > 0 ? runtime * 60 : 0;
      if (seconds <= 5 || (runtimeSeconds && seconds >= runtimeSeconds - 5)) continue;
      const percent = type === "movie" && runtimeSeconds
        ? Math.floor((seconds / runtimeSeconds) * 100)
        : null;
      if (percent !== null && percent >= 98) continue;

      output.push({
        ...item,
        id,
        mediaType: type,
        seconds,
        percent,
        season,
        episode
      });
      used.add(identity);
      if (output.length >= 6) break;
    }
    return output;
  }

  function getGenreProfile() {
    const weights = new Map();
    let evidence = 0;
    const addGenres = (item, weight) => {
      const sourceGenres = Array.isArray(item?.genreIds) ? item.genreIds : [];
      const ids = sourceGenres.map(Number).filter((id) => Number.isInteger(id) && id > 0);
      if (!ids.length || !weight) return;
      evidence += 1;
      ids.forEach((id) => weights.set(id, (weights.get(id) || 0) + weight));
    };

    Storage.getHistory().forEach((item) => addGenres(item, 1.5));
    Object.values(Storage.getCollectionMap()).forEach((entry) => {
      const rawRating = Number(entry.personalRating);
      const rating = Number.isFinite(rawRating) && rawRating >= 1 && rawRating <= 5 ? rawRating : 0;
      const statusWeight = {
        planned: 1,
        watching: 2.5,
        watched: 1.5,
        dropped: -1.5
      }[entry.status] || 0;
      const weight = statusWeight + (entry.favorite === true ? 3 : 0)
        + (rating >= 4 ? (rating - 3) * 2 : rating > 0 && rating <= 2 ? -2 : 0);
      addGenres(entry.snapshot, weight);
    });

    return { weights, evidence };
  }

  function getShelfCandidates() {
    return uniqueMedia([...shelfCache.values()].flat());
  }

  function renderPersonalShelf(title, subtitle, items) {
    const uniqueItems = uniqueMedia(items).slice(0, 6);
    if (!uniqueItems.length) return "";
    return `
      <section class="home-personal-shelf shelf-section">
        <div class="shelf-header">
          <div class="shelf-title-wrap">
            <h2 class="shelf-title display-title">${UI.escapeHtml(title)}</h2>
            <span class="shelf-subtitle">${UI.escapeHtml(subtitle)}</span>
          </div>
          <div class="shelf-controls">
            <button type="button" class="icon-btn home-personal-prev" aria-label="Прокрутить подборку влево">‹</button>
            <button type="button" class="icon-btn home-personal-next" aria-label="Прокрутить подборку вправо">›</button>
          </div>
        </div>
        <div class="shelf-track home-personal-track">${uniqueItems.map(UI.renderMediaCard).join("")}</div>
      </section>
    `;
  }

  function renderHeroBanner(items) {
    const today = new Date().toISOString().slice(0, 10);
    const isHeroItem = (item) => {
      const releaseDate = String(item.releaseDate || "");
      const rating = Number(item.voteAverage);
      return Boolean(
        item.title?.trim()
        && /^\d{4}-\d{2}-\d{2}$/.test(releaseDate)
        && releaseDate <= today
        && Number.isFinite(rating) && rating > 0 && rating <= 10
        && Array.isArray(item.genreIds) && item.genreIds.length
        && item.overview?.trim()
        && Array.isArray(item.countries) && item.countries.length
        && (item.backdropPath || item.posterPath)
      );
    };
    const availableItems = uniqueMedia(items);
    let qualifiedItems = availableItems.filter(isHeroItem);
    if (!qualifiedItems.length) {
      const offline = window.GadCinema.FallbackData;
      const localShelves = ["popular-movies", "popular-tv"]
        .map((id) => Config.HOME_SHELVES.find((shelf) => shelf.id === id))
        .filter(Boolean);
      const localItems = localShelves.flatMap((shelf) => {
        try {
          return offline?.getShelfItems(shelf) || [];
        } catch {
          return [];
        }
      });
      qualifiedItems = uniqueMedia([...availableItems, ...localItems]).filter(isHeroItem);
    }
    const heroItems = qualifiedItems
      .sort((a, b) => String(b.releaseDate).localeCompare(String(a.releaseDate))
        || (Number(b.popularity) || 0) - (Number(a.popularity) || 0))
      .slice(0, 5);
    let activeIdx = 0;
    const section = document.getElementById("home-hero");
    if (!section) return;
    if (!heroItems.length) {
      section.innerHTML = '<div class="hero-overlay"></div><div class="container"><div class="hero-content home-hero-static"><div class="hero-eyebrow">GadCinema · ваша киноплатформа</div><h1 class="hero-title display-title">Ваше следующее любимое кино</h1><p class="hero-overview">Откройте каталог, соберите личную коллекцию и продолжите просмотр с сохранённого места.</p><div class="hero-actions"><a href="#/catalog" class="btn btn-lg btn-gold">Открыть каталог</a></div></div></div>';
      return;
    }

    function buildSlide(item, idx) {
      const year = UI.formatYear(item.releaseDate);
      const genres = UI.formatGenres(item);
      const country = UI.formatCountries(item.countries);
      const numericRating = Number(item.voteAverage);
      const rating = numericRating > 0 ? numericRating.toFixed(1) : "—";
      const bg = item.backdropPath
        ? API.getImageUrl(item.backdropPath, "w1280")
        : (item.posterPath ? API.getImageUrl(item.posterPath, "w780") : UI.buildPosterFallbackSvg(item.title, year, rating));
      const fb = UI.buildPosterFallbackSvg(item.title, year, rating);
      const state = Storage.getItemState(item.mediaType, item.id);

      return `
        <div class="hero-backdrop">
          <img src="${UI.escapeHtml(bg)}" alt="${UI.escapeHtml(item.title)}" onerror="this.onerror=null;this.src='${UI.escapeHtml(fb)}';" />
        </div>
        <div class="hero-overlay"></div>
        <div class="container">
          <div class="hero-content">
            <div class="hero-eyebrow">★ Премьерная витрина GadCinema</div>
            <h1 class="hero-title display-title">${UI.escapeHtml(item.title)}</h1>
            <div class="hero-meta">
              <span class="rating-pill">★ ${UI.escapeHtml(rating)} TMDB</span>
              <span>${UI.escapeHtml(year)}</span>
              <span>•</span>
              <span>${UI.escapeHtml(genres)}</span>
              <span>•</span>
              <span>${UI.escapeHtml(country)}</span>
            </div>
      <p class="hero-overview">${UI.escapeHtml(item.overview.trim())}</p>
            <div class="hero-actions">
              <a href="#/${item.mediaType}/${item.id}?autoplay=1" class="btn btn-lg btn-gold">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                Смотреть
              </a>
              <a href="#/${item.mediaType}/${item.id}" class="btn btn-lg btn-glass">Подробнее</a>
              <button type="button" class="btn btn-lg btn-ghost" id="hero-watchlist-btn">
                ${state.status !== "none" ? "Уже в коллекции" : "Буду смотреть"}
              </button>
              <button type="button" class="btn btn-lg btn-ghost" id="hero-fav-btn" data-id="${item.id}" data-type="${item.mediaType}">
                ${state.favorite ? "♥ В избранном" : "♡ В избранное"}
              </button>
            </div>
            <div class="hero-dots" aria-label="Слайды витрины">
              ${heroItems.map((_, i) => `<button type="button" class="hero-dot ${i === idx ? "active" : ""}" data-slide="${i}" aria-label="Слайд ${i + 1}"></button>`).join("")}
            </div>
          </div>
        </div>
      `;
    }

    function mountSlide(idx) {
      activeIdx = idx;
      const currentItem = heroItems[idx];
      section.innerHTML = buildSlide(currentItem, idx);
      section.querySelectorAll(".hero-dot").forEach((dot) => {
        dot.addEventListener("click", () => {
          clearInterval(heroRotationTimer);
          mountSlide(Number(dot.dataset.slide));
        });
      });
      const favBtn = document.getElementById("hero-fav-btn");
      favBtn?.addEventListener("click", () => {
        const next = Storage.toggleFavorite(currentItem.mediaType, currentItem.id, currentItem);
        if (!next.persisted) {
          UI.showToast("Не удалось обновить избранное. Проверьте доступность хранилища браузера.", "error");
          return;
        }
        favBtn.textContent = next.favorite ? "♥ В избранном" : "♡ В избранное";
        UI.showToast(next.favorite ? "Добавлено в избранное" : "Удалено из избранного", "success");
      });
      document.getElementById("hero-watchlist-btn")?.addEventListener("click", () => {
        const saved = Storage.setWatchStatus(currentItem.mediaType, currentItem.id, "planned", currentItem);
        if (!saved.persisted) {
          UI.showToast("Не удалось добавить фильм в коллекцию.", "error");
          return;
        }
        document.getElementById("hero-watchlist-btn").textContent = "Уже в коллекции";
        UI.showToast("Добавлено в список «Буду смотреть».", "success");
      });
    }

    mountSlide(0);
    clearInterval(heroRotationTimer);
    heroRotationTimer = setInterval(() => {
      if (!document.getElementById("home-hero")) {
        clearInterval(heroRotationTimer);
        return;
      }
      mountSlide((activeIdx + 1) % heroItems.length);
    }, 8500);
  }

  function renderKinogoFeed(shelf, items) {
    const listEl = document.getElementById("kinogo-main-list");
    const subtitleEl = document.getElementById("kinogo-feed-subtitle");
    const moreLinkEl = document.getElementById("kinogo-feed-more-link");
    if (!listEl) return;

    if (subtitleEl) subtitleEl.textContent = shelf.subtitle;
    if (moreLinkEl) {
      if (shelf.personId) {
        moreLinkEl.href = `#/person/${shelf.personId}`;
        moreLinkEl.textContent = "Страница актёра →";
        moreLinkEl.hidden = false;
      } else if (shelf.catalogLink) {
        moreLinkEl.href = shelf.catalogLink;
        moreLinkEl.textContent = "Открыть весь раздел в каталоге →";
        moreLinkEl.hidden = false;
      } else {
        moreLinkEl.hidden = true;
      }
    }

    if (!items || !items.length) {
      listEl.innerHTML = `
        <div class="empty-state glass-panel">
          <h3>Подборка пуста</h3>
          <p>Не удалось загрузить фильмы для этой категории.</p>
        </div>`;
      return;
    }

    listEl.innerHTML = items.slice(0, 15).map(UI.renderKinogoCard).join("");
  }

  async function selectKinogoCategory(shelfId) {
    activeCategoryId = shelfId;
    document.querySelectorAll("#kinogo-category-bar .tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.shelfId === shelfId);
    });

    const shelf = Config.HOME_SHELVES.find((s) => s.id === shelfId) || Config.HOME_SHELVES[0];
    const listEl = document.getElementById("kinogo-main-list");
    if (shelfCache.has(shelf.id)) {
      renderKinogoFeed(shelf, shelfCache.get(shelf.id));
      return;
    }
    if (listEl) {
      listEl.innerHTML = `<div class="skeleton" style="height:260px;"></div><div class="skeleton" style="height:260px;"></div>`;
    }
    const items = await API.fetchShelf(shelf);
    shelfCache.set(shelf.id, items);
    if (activeCategoryId === shelf.id) {
      renderKinogoFeed(shelf, items);
    }
  }

  function renderShelfSkeleton(shelf) {
    return `
      <section class="shelf-section container" id="shelf-${shelf.id}">
        <div class="shelf-header">
          <div class="shelf-title-wrap">
            <h2 class="shelf-title">${UI.escapeHtml(shelf.title)}</h2>
            <span class="shelf-subtitle">${UI.escapeHtml(shelf.subtitle)}</span>
          </div>
        </div>
        <div class="shelf-track">${UI.renderSkeletonCards(6)}</div>
      </section>
    `;
  }

  function mountShelf(shelf, items) {
    const el = document.getElementById(`shelf-${shelf.id}`);
    if (!el) return;

    const actionLink = shelf.personId
      ? `<a href="#/person/${shelf.personId}" class="shelf-more-link">Страница актёра →</a>`
      : (shelf.catalogLink ? `<a href="${shelf.catalogLink}" class="shelf-more-link">Все в каталоге →</a>` : "");

    el.innerHTML = `
      <div class="shelf-header">
        <div class="shelf-title-wrap">
          <h2 class="shelf-title">${UI.escapeHtml(shelf.title)}</h2>
          <span class="shelf-subtitle">${UI.escapeHtml(shelf.subtitle)}</span>
        </div>
        <div class="shelf-controls">
          ${actionLink}
          <button type="button" class="icon-btn shelf-prev" aria-label="Прокрутить влево">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
          </button>
          <button type="button" class="icon-btn shelf-next" aria-label="Прокрутить вправо">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>
          </button>
        </div>
      </div>
      <div class="shelf-track">
        ${items.length ? items.slice(0, 12).map(UI.renderMediaCard).join("") : `<p style="color:var(--text-muted);">Нет доступных записей в этом разделе.</p>`}
      </div>
    `;

    const track = el.querySelector(".shelf-track");
    const step = () => Math.max(320, track.clientWidth * 0.78);
    el.querySelector(".shelf-prev")?.addEventListener("click", () => {
      track.scrollBy({ left: -step(), behavior: "smooth" });
    });
    el.querySelector(".shelf-next")?.addEventListener("click", () => {
      track.scrollBy({ left: step(), behavior: "smooth" });
    });
    UI.bindCardClicks(track);
  }

  function renderContinueCard(item) {
    const title = item.title || "Без названия";
    const year = UI.formatYear(item.releaseDate);
    const poster = item.posterPath
      ? API.getImageUrl(item.posterPath, "w185")
      : UI.buildPosterFallbackSvg(title, year, item.voteAverage ? Number(item.voteAverage).toFixed(1) : "");
    const query = item.mediaType === "tv"
      ? "?autoplay=1&season=" + item.season + "&episode=" + item.episode
      : "?autoplay=1";
    const progress = item.percent !== null
      ? '<div class="home-progress-track" aria-label="Просмотрено ' + item.percent + '%"><span style="width:' + item.percent + '%"></span></div><small>' + item.percent + '% просмотрено</small>'
      : (item.season !== null ? '<small>Сезон ' + item.season + ' · серия ' + item.episode + '</small>' : '<small>Продолжить с сохранённого места</small>');

    return '<article class="home-continue-card">'
      + '<a class="home-continue-link" href="#/' + item.mediaType + '/' + item.id + query + '">'
      + '<img src="' + UI.escapeHtml(poster) + '" alt="" loading="lazy">'
      + '<span class="home-continue-info"><strong>' + UI.escapeHtml(title) + '</strong>' + progress + '</span>'
      + '</a>'
      + '<button type="button" class="home-history-remove" data-media-type="' + item.mediaType + '" data-media-id="' + item.id + '" aria-label="Убрать ' + UI.escapeHtml(title) + ' из истории">Убрать</button>'
      + '</article>';
  }

  function renderCollectionPreview() {
    const counts = Storage.getCollectionCounts();
    const entries = Object.values(Storage.getCollectionMap())
      .filter((entry) => {
        const rating = Number(entry.personalRating);
        const hasStatus = ["planned", "watching", "watched", "dropped"].includes(entry.status);
        return hasStatus || entry.favorite === true
          || (Number.isFinite(rating) && rating >= 1 && rating <= 5);
      })
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .slice(0, 3);
    const tabs = [
      ["planned", "Буду смотреть", counts.planned || 0],
      ["watching", "Смотрю", counts.watching || 0],
      ["watched", "Просмотрено", counts.watched || 0],
      ["favorites", "Избранное", counts.favorites || 0]
    ];
    const previews = entries.map((entry) => {
      const item = entry.snapshot || {};
      const title = item.title || "Без названия";
      const type = entry.mediaType === "tv" ? "tv" : "movie";
      const poster = item.posterPath
        ? API.getImageUrl(item.posterPath, "w185")
        : UI.buildPosterFallbackSvg(title, UI.formatYear(item.releaseDate), "");
      const status = ["planned", "watching", "watched", "dropped"].includes(entry.status)
        ? UI.getStatusLabel(entry.status)
        : (entry.favorite === true ? "Избранное" : "Моя оценка " + entry.personalRating + "/5");
      return '<a class="home-collection-item" href="#/' + type + '/' + Number(entry.id) + '">'
        + '<img src="' + UI.escapeHtml(poster) + '" alt="" loading="lazy">'
        + '<span><strong>' + UI.escapeHtml(title) + '</strong><small>' + UI.escapeHtml(status) + '</small></span>'
        + '</a>';
    }).join("");

    return '<section class="home-personal-panel glass-panel home-collection-panel">'
      + '<div class="home-personal-heading"><div><span class="hero-eyebrow">Ваши списки</span><h2>Моя коллекция</h2></div>'
      + '<a class="shelf-more-link" href="#/collection">Открыть коллекцию →</a></div>'
      + '<div class="home-collection-counts">' + tabs.map((tab) =>
        '<a href="#/collection?tab=' + tab[0] + '"><strong>' + tab[2] + '</strong><span>' + UI.escapeHtml(tab[1]) + '</span></a>'
      ).join("") + '</div>'
      + (previews ? '<div class="home-collection-recent">' + previews + '</div>'
        : '<p class="home-personal-empty">Добавляйте фильмы и сериалы — они появятся здесь.</p>')
      + '</section>';
  }

  function renderHistoryStats() {
    const collection = Object.values(Storage.getCollectionMap());
    const watched = Storage.getCollectionByTab("watched");
    const ratings = collection.map((entry) => Number(entry?.personalRating))
      .filter((rating) => Number.isFinite(rating) && rating >= 1 && rating <= 5);
    const average = ratings.length
      ? (ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1)
      : "—";
    const movies = watched.filter((entry) => entry.mediaType !== "tv").length;
    const series = watched.filter((entry) => entry.mediaType === "tv").length;
    const favorites = collection.filter((entry) => entry.favorite).length;
    const stats = [
      ["Просмотрено", watched.length],
      ["Фильмов", movies],
      ["Сериалов", series],
      ["Избранное", favorites],
      ["Средняя оценка", average]
    ];
    return '<section class="home-personal-panel glass-panel home-stats-panel">'
      + '<div class="home-personal-heading"><div><span class="hero-eyebrow">Только ваши данные</span><h2>Моя киноистория</h2></div></div>'
      + '<div class="home-stats-grid">' + stats.map((stat) =>
        '<div><strong>' + stat[1] + '</strong><span>' + UI.escapeHtml(stat[0]) + '</span></div>'
      ).join("") + '</div></section>';
  }

  function renderPersonalDashboard() {
    const dashboard = document.getElementById("home-personal-dashboard");
    if (!dashboard) return;

    const continueItems = getContinueItems();
    const candidatePool = getShelfCandidates();
    const collection = Storage.getCollectionMap();
    const profile = getGenreProfile();
    const eligible = (item) => {
      const key = mediaIdentity(item);
      return item.title?.trim()
        && Array.isArray(item.genreIds) && item.genreIds.length
        && Number(item.voteAverage) > 0
        && !collection[key];
    };
    const candidates = candidatePool.filter(eligible);
    const weightedGenres = [...profile.weights.entries()]
      .filter((entry) => entry[1] > 0)
      .sort((a, b) => b[1] - a[1]);
    const scored = candidates.map((item) => ({
      item,
      score: item.genreIds.reduce((sum, id) => sum + Math.max(0, profile.weights.get(Number(id)) || 0), 0)
    })).filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score
        || (Number(b.item.voteAverage) || 0) - (Number(a.item.voteAverage) || 0)
        || (Number(b.item.popularity) || 0) - (Number(a.item.popularity) || 0));

    const popularFallback = uniqueMedia([
      ...(shelfCache.get("popular-movies") || []),
      ...(shelfCache.get("popular-tv") || [])
    ]).filter(eligible).sort((a, b) =>
      (Number(b.popularity) || 0) - (Number(a.popularity) || 0)
      || (Number(b.voteAverage) || 0) - (Number(a.voteAverage) || 0)
    );
    const hasPersonalSignal = profile.evidence > 0 && weightedGenres.length > 0 && scored.length > 0;
    const recommended = hasPersonalSignal ? scored.map((entry) => entry.item) : popularFallback;
    const shelves = [];

    if (recommended.length) {
      shelves.push(renderPersonalShelf(
        hasPersonalSignal ? "Рекомендовано для вас" : "Популярно в каталоге",
        hasPersonalSignal ? "Подборка учитывает ваши жанры, статусы, оценки и избранное" : "Популярные фильмы и сериалы из уже загруженного каталога",
        recommended
      ));
    }

    if (hasPersonalSignal && weightedGenres.length) {
      const genreId = weightedGenres[0][0];
      const genreName = Config.GENRES_RU[genreId];
      if (genreName) {
        shelves.push(renderPersonalShelf(
          "Продолжить знакомство с жанром",
          "Ещё варианты в жанре «" + genreName + "»",
          candidates.filter((item) => item.genreIds.map(Number).includes(genreId))
        ));
      }
    }

    const popularity = candidates.map((item) => Number(item.popularity) || 0)
      .filter((value) => value > 0).sort((a, b) => a - b);
    const medianPopularity = popularity.length ? popularity[Math.floor(popularity.length / 2)] : 0;
    shelves.push(renderPersonalShelf(
      "Недооценённые фильмы",
      "Высокая оценка зрителей при умеренной популярности",
      candidates.filter((item) => item.mediaType === "movie"
        && Number(item.voteAverage) >= 7
        && Number(item.voteCount) >= 5
        && Number(item.popularity) > 0
        && Number(item.popularity) <= medianPopularity)
        .sort((a, b) => (Number(b.voteAverage) || 0) - (Number(a.voteAverage) || 0))
    ));
    shelves.push(renderPersonalShelf(
      "Короткие фильмы",
      "Фильмы с известной продолжительностью до 100 минут",
      candidates.filter((item) => item.mediaType === "movie"
        && Number(item.runtime) > 0 && Number(item.runtime) <= 100
        && Number(item.voteAverage) > 0)
        .sort((a, b) => (Number(b.voteAverage) || 0) - (Number(a.voteAverage) || 0))
    ));
    shelves.push(renderPersonalShelf(
      "Лёгкий вечер",
      "Комедии, приключения и семейные фильмы с рейтингом от 6.5",
      candidates.filter((item) => item.mediaType === "movie"
        && [12, 16, 35, 10751].some((genre) => item.genreIds.map(Number).includes(genre))
        && Number(item.voteAverage) >= 6.5)
        .sort((a, b) => (Number(b.voteAverage) || 0) - (Number(a.voteAverage) || 0))
    ));

    dashboard.innerHTML = (continueItems.length
      ? '<section class="home-personal-panel glass-panel home-continue-panel"><div class="home-personal-heading"><div><span class="hero-eyebrow">Сохранённый прогресс</span><h2>Продолжить просмотр</h2></div></div><div class="home-continue-list">'
        + continueItems.map(renderContinueCard).join("") + '</div></section>'
      : '')
      + '<div class="home-personal-overview">' + renderCollectionPreview() + renderHistoryStats() + '</div>'
      + shelves.join("");

    dashboard.querySelectorAll(".home-history-remove").forEach((button) => {
      button.addEventListener("click", () => {
        const removed = Storage.removeFromHistory(button.dataset.mediaType, button.dataset.mediaId);
        if (!removed) {
          UI.showToast("Не удалось удалить запись из истории.", "error");
          return;
        }
        UI.showToast("Запись удалена из истории.", "success");
        renderPersonalDashboard();
      });
    });

    dashboard.querySelectorAll(".home-personal-shelf").forEach((shelf) => {
      const track = shelf.querySelector(".home-personal-track");
      const step = () => Math.max(300, track.clientWidth * 0.8);
      shelf.querySelector(".home-personal-prev")?.addEventListener("click", () => {
        track.scrollBy({ left: -step(), behavior: "smooth" });
      });
      shelf.querySelector(".home-personal-next")?.addEventListener("click", () => {
        track.scrollBy({ left: step(), behavior: "smooth" });
      });
      UI.bindCardClicks(track);
    });
  }

  async function render(root) {
    clearInterval(heroRotationTimer);
    const shelves = Config.HOME_SHELVES;

    root.innerHTML = `
      <div class="page-enter">
        <section class="hero-section" id="home-hero">
          <div class="container">
            <div class="skeleton" style="height:260px; max-width:680px;"></div>
          </div>
        </section>

        <div id="home-personal-dashboard" class="home-personal-dashboard container"></div>

        <!-- Primary Kinogo-format vertical movie & series list -->
        <section class="kinogo-section container" aria-label="Основная лента фильмов">
          <div class="shelf-header">
            <div class="shelf-title-wrap">
              <h2 class="shelf-title display-title" style="font-size:1.85rem;">Лента кино и сериалов</h2>
              <span class="shelf-subtitle" id="kinogo-feed-subtitle">Выбор зрителей прямо сейчас</span>
            </div>
            <a href="#/catalog" class="shelf-more-link" id="kinogo-feed-more-link">Открыть весь раздел в каталоге →</a>
          </div>

          <div class="kinogo-category-bar" id="kinogo-category-bar">
            ${shelves.map((s) => `
              <button type="button" class="tab-btn ${s.id === activeCategoryId ? "active" : ""}" data-shelf-id="${s.id}">
                ${UI.escapeHtml(s.title)}
              </button>
            `).join("")}
          </div>

          <div class="kinogo-list" id="kinogo-main-list">
            <div class="skeleton" style="height:260px;"></div>
            <div class="skeleton" style="height:260px;"></div>
            <div class="skeleton" style="height:260px;"></div>
          </div>
        </section>

        <!-- All 13 Thematic Horizontal Shelves -->
        <div id="home-shelves" style="margin-top:46px;">
          ${shelves.map(renderShelfSkeleton).join("")}
        </div>
      </div>
    `;

    if (collectionUpdateHandler) {
      window.removeEventListener("gadcinema:collection-updated", collectionUpdateHandler);
    }
    collectionUpdateHandler = renderPersonalDashboard;
    window.addEventListener("gadcinema:collection-updated", collectionUpdateHandler);
    renderPersonalDashboard();

    root.querySelectorAll("#kinogo-category-bar .tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => selectKinogoCategory(btn.dataset.shelfId));
    });

    // Load shelves in batches of 4 so the page renders immediately without saturating connections
    for (let i = 0; i < shelves.length; i += 4) {
      if (!document.getElementById("home-shelves")) break;
      const batch = shelves.slice(i, i + 4);
      const results = await Promise.all(batch.map((s) => API.fetchShelf(s)));
      batch.forEach((shelf, idx) => {
        const items = API.dedupeItems(results[idx] || []);
        shelfCache.set(shelf.id, items);
        mountShelf(shelf, items);
        if (shelf.id === activeCategoryId) renderKinogoFeed(shelf, items);
      });
      if (i === 0) {
        renderHeroBanner(uniqueMedia([
          ...(shelfCache.get("now-playing") || []),
          ...(shelfCache.get("popular-movies") || [])
        ]));
      }
      renderPersonalDashboard();
    }
  }

  function destroy() {
    clearInterval(heroRotationTimer);
    if (collectionUpdateHandler) {
      window.removeEventListener("gadcinema:collection-updated", collectionUpdateHandler);
      collectionUpdateHandler = null;
    }
  }

  return { render, destroy };
})();
