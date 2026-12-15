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

  function renderHeroBanner(items) {
    const heroItems = (items || []).slice(0, 5);
    if (!heroItems.length) return;
    let activeIdx = 0;

    function buildSlide(item, idx) {
      const year = UI.formatYear(item.releaseDate);
      const genres = UI.formatGenres(item);
      const country = UI.formatCountries(item.countries);
      const rating = item.voteAverage ? item.voteAverage.toFixed(1) : "—";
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
            <p class="hero-overview">${UI.escapeHtml(item.overview || "Погрузитесь в атмосферу большого кино: актёрский состав, рекомендации и плеер ждут вас на странице фильма.")}</p>
            <div class="hero-actions">
              <a href="#/${item.mediaType}/${item.id}?autoplay=1" class="btn btn-lg btn-gold">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                Смотреть
              </a>
              <a href="#/${item.mediaType}/${item.id}" class="btn btn-lg btn-glass">Подробнее</a>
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

    const section = document.getElementById("home-hero");
    if (!section) return;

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
        favBtn.textContent = next.favorite ? "♥ В избранном" : "♡ В избранное";
        UI.showToast(next.favorite ? "Добавлено в избранное" : "Удалено из избранного", "success");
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

    listEl.innerHTML = items.slice(0, 12).map(UI.renderKinogoCard).join("");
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
        ${items.length ? items.map(UI.renderMediaCard).join("") : `<p style="color:var(--text-muted);">Нет доступных записей в этом разделе.</p>`}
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

    root.querySelectorAll("#kinogo-category-bar .tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => selectKinogoCategory(btn.dataset.shelfId));
    });

    const firstBatch = shelves.slice(0, 4);
    const firstResults = await Promise.all(firstBatch.map((s) => API.fetchShelf(s)));
    firstBatch.forEach((shelf, idx) => {
      shelfCache.set(shelf.id, firstResults[idx]);
      mountShelf(shelf, firstResults[idx]);
      if (idx === 0) renderHeroBanner(firstResults[0]);
      if (shelf.id === activeCategoryId) renderKinogoFeed(shelf, firstResults[idx]);
    });

    const restShelves = shelves.slice(4);
    const restResults = await Promise.all(restShelves.map((s) => API.fetchShelf(s)));
    restShelves.forEach((shelf, idx) => {
      shelfCache.set(shelf.id, restResults[idx]);
      mountShelf(shelf, restResults[idx]);
      if (shelf.id === activeCategoryId) renderKinogoFeed(shelf, restResults[idx]);
    });
  }

  function destroy() {
    clearInterval(heroRotationTimer);
  }

  return { render, destroy };
})();
