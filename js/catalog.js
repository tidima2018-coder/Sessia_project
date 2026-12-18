/* ==========================================================================
   GadCinema — Catalog Page (Filters, Sorting, Pagination for 10,000+ Titles)
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.Catalog = (function () {
  const { Config, API, UI } = window.GadCinema;

  let state = {
    type: "movie",
    genre: "",
    year: "",
    minRating: "",
    sort: "popularity.desc",
    page: 1,
    totalPages: 1,
    totalResults: 0,
    items: [],
    loading: false
  };

  function getYearOptions() {
    const currentYear = new Date().getFullYear();
    const opts = [`<option value="">Все годы</option>`];
    for (let y = currentYear; y >= 1970; y--) {
      opts.push(`<option value="${y}" ${String(state.year) === String(y) ? "selected" : ""}>${y}</option>`);
    }
    return opts.join("");
  }

  function getGenreOptions() {
    const commonGenres = [28, 12, 16, 35, 80, 99, 18, 10751, 14, 36, 27, 9648, 10749, 878, 53, 10752, 37, 10765, 10759];
    const opts = [`<option value="">Все жанры</option>`];
    for (const id of commonGenres) {
      opts.push(`<option value="${id}" ${String(state.genre) === String(id) ? "selected" : ""}>${UI.escapeHtml(Config.GENRES_RU[id])}</option>`);
    }
    return opts.join("");
  }

  function updateActiveFilterCount() {
    const count = [
      state.type !== "movie",
      Boolean(state.genre),
      Boolean(state.year),
      Boolean(state.minRating),
      state.sort !== "popularity.desc"
    ].filter(Boolean).length;
    const badge = document.getElementById("catalog-filter-count");
    if (!badge) return;
    badge.textContent = String(count);
    badge.hidden = count === 0;
  }

  async function loadPage(append = false) {
    if (state.loading) return;
    state.loading = true;
    const grid = document.getElementById("catalog-grid");
    const loadMoreBtn = document.getElementById("catalog-load-more");
    const statusText = document.getElementById("catalog-count-text");

    if (!append && grid) {
      grid.innerHTML = UI.renderSkeletonCards(12);
    }
    if (loadMoreBtn) {
      loadMoreBtn.disabled = true;
      loadMoreBtn.textContent = "Загрузка...";
    }

    try {
      const res = await API.fetchCatalog({
        type: state.type,
        genre: state.genre,
        year: state.year,
        minRating: state.minRating,
        sort: state.sort,
        page: state.page
      });

      state.totalPages = res.totalPages;
      state.totalResults = res.totalResults;
      state.items = append ? API.dedupeItems([...state.items, ...res.results]) : API.dedupeItems(res.results);

      if (grid) {
        if (!state.items.length) {
          grid.innerHTML = `
            <div class="empty-state glass-panel" style="grid-column:1 / -1;">
              <h3>Ничего не найдено</h3>
              <p>Попробуйте смягчить фильтры года, жанра или минимального рейтинга.</p>
              <button type="button" class="btn btn-gold" id="catalog-reset-empty-btn">Сбросить фильтры</button>
            </div>`;
          document.getElementById("catalog-reset-empty-btn")?.addEventListener("click", resetFilters);
        } else {
          grid.innerHTML = state.items.map(UI.renderMediaCard).join("");
          UI.bindCardClicks(grid);
        }
      }

      if (statusText) {
        statusText.textContent = `Найдено: ${state.totalResults.toLocaleString("ru-RU")} • показано ${state.items.length}${res.source === "tmdb" ? "" : " • офлайн демонстрационный каталог"}`;
      }

      if (loadMoreBtn) {
        const hasMore = state.page < state.totalPages;
        loadMoreBtn.hidden = !hasMore;
        loadMoreBtn.disabled = false;
        loadMoreBtn.textContent = `Загрузить ещё (стр. ${state.page + 1} из ${state.totalPages})`;
      }
    } finally {
      state.loading = false;
    }
  }

  function resetFilters() {
    state = {
      ...state,
      type: "movie",
      genre: "",
      year: "",
      minRating: "",
      sort: "popularity.desc",
      page: 1,
      items: []
    };
    syncFilterInputs();
    updateActiveFilterCount();
    loadPage(false);
  }

  function syncFilterInputs() {
    const map = {
      "cat-type": state.type,
      "cat-genre": state.genre,
      "cat-year": state.year,
      "cat-rating": state.minRating,
      "cat-sort": state.sort
    };
    Object.entries(map).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.value = val;
    });
  }

  async function render(root, params) {
    state = {
      type: params.get("type") || "movie",
      genre: params.get("genre") || "",
      year: params.get("year") || "",
      minRating: params.get("minRating") || "",
      sort: params.get("sort") || "popularity.desc",
      page: 1,
      totalPages: 1,
      totalResults: 0,
      items: [],
      loading: false
    };

    root.innerHTML = `
      <div class="container page-enter">
        <div class="page-header">
          <h1 class="page-title display-title">Каталог кино и сериалов</h1>
          <p class="page-subtitle">Фильтруйте фильмы и сериалы по жанру, году и рейтингу. Результаты TMDB загружаются постепенно по страницам.</p>
        </div>

        <button type="button" class="btn btn-glass catalog-filters-toggle" id="catalog-filter-toggle" aria-controls="catalog-filter-panel" aria-expanded="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 6h16M7 12h10m-7 6h4"/><circle cx="8" cy="6" r="1.5" fill="currentColor"/><circle cx="15" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="18" r="1.5" fill="currentColor"/></svg>
          <span>Фильтры</span>
          <span class="catalog-filter-count" id="catalog-filter-count" hidden>0</span>
        </button>
        <button type="button" class="catalog-filter-backdrop" id="catalog-filter-backdrop" aria-label="Закрыть фильтры" tabindex="-1" hidden></button>
        <section class="filter-panel glass-panel" id="catalog-filter-panel" aria-label="Фильтры каталога">
          <div class="filter-panel-heading">
            <div>
              <h2>Фильтры каталога</h2>
              <p>Настройте подборку под себя</p>
            </div>
            <button type="button" class="icon-btn filter-sheet-close" id="catalog-filter-close" aria-label="Закрыть фильтры">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <div class="filter-group">
            <label class="filter-label" for="cat-type">Тип</label>
            <select id="cat-type" class="form-control">
              <option value="movie" ${state.type === "movie" ? "selected" : ""}>Фильмы</option>
              <option value="tv" ${state.type === "tv" ? "selected" : ""}>Сериалы</option>
              <option value="all" ${state.type === "all" ? "selected" : ""}>Фильмы и сериалы</option>
            </select>
          </div>

          <div class="filter-group">
            <label class="filter-label" for="cat-genre">Жанр</label>
            <select id="cat-genre" class="form-control">${getGenreOptions()}</select>
          </div>

          <div class="filter-group">
            <label class="filter-label" for="cat-year">Год выпуска</label>
            <select id="cat-year" class="form-control">${getYearOptions()}</select>
          </div>

          <div class="filter-group">
            <label class="filter-label" for="cat-rating">Рейтинг от</label>
            <select id="cat-rating" class="form-control">
              <option value="">Любой</option>
              <option value="6" ${state.minRating === "6" ? "selected" : ""}>6.0+</option>
              <option value="7" ${state.minRating === "7" ? "selected" : ""}>7.0+</option>
              <option value="7.5" ${state.minRating === "7.5" ? "selected" : ""}>7.5+</option>
              <option value="8" ${state.minRating === "8" ? "selected" : ""}>8.0+</option>
            </select>
          </div>

          <div class="filter-group">
            <label class="filter-label" for="cat-sort">Сортировка</label>
            <select id="cat-sort" class="form-control">
              <option value="popularity.desc" ${state.sort === "popularity.desc" ? "selected" : ""}>По популярности</option>
              <option value="vote_average.desc" ${state.sort === "vote_average.desc" ? "selected" : ""}>По рейтингу</option>
              <option value="primary_release_date.desc" ${state.sort === "primary_release_date.desc" ? "selected" : ""}>По дате выхода</option>
            </select>
          </div>

          <div class="filter-group filter-reset-group">
            <button type="button" class="btn btn-ghost" id="cat-reset-btn" style="height:42px;">Сбросить</button>
          </div>
          <div class="filter-panel-actions">
            <button type="button" class="btn btn-lg btn-gold" id="catalog-filter-apply">Показать результаты</button>
          </div>
        </section>

        <div class="catalog-status-row">
          <span id="catalog-count-text">Загрузка каталога...</span>
        </div>

        <div class="media-grid" id="catalog-grid"></div>

        <div class="load-more-wrap">
          <button type="button" class="btn btn-lg btn-gold" id="catalog-load-more" hidden>Загрузить ещё</button>
        </div>
      </div>
    `;

    const filterPanel = document.getElementById("catalog-filter-panel");
    const filterBackdrop = document.getElementById("catalog-filter-backdrop");
    const filterToggle = document.getElementById("catalog-filter-toggle");
    const filterClose = document.getElementById("catalog-filter-close");

    function closeFilterSheet(restoreFocus = true) {
      if (!filterPanel?.classList.contains("is-open")) return;
      filterPanel.classList.remove("is-open");
      filterPanel.removeAttribute("role");
      filterPanel.removeAttribute("aria-modal");
      filterBackdrop.hidden = true;
      filterToggle.setAttribute("aria-expanded", "false");
      if (restoreFocus) filterToggle.focus({ preventScroll: true });
    }

    filterToggle?.addEventListener("click", () => {
      if (!window.matchMedia("(max-width: 720px)").matches) return;
      filterPanel.classList.add("is-open");
      filterPanel.setAttribute("role", "dialog");
      filterPanel.setAttribute("aria-modal", "true");
      filterBackdrop.hidden = false;
      filterToggle.setAttribute("aria-expanded", "true");
      window.setTimeout(() => {
        if (filterPanel.classList.contains("is-open")) {
          filterClose.focus({ preventScroll: true });
        }
      }, 50);
    });
    filterToggle?.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && filterPanel.classList.contains("is-open")) {
        event.preventDefault();
        closeFilterSheet();
      }
    });
    filterClose?.addEventListener("click", () => closeFilterSheet());
    filterBackdrop?.addEventListener("click", () => closeFilterSheet());
    document.getElementById("catalog-filter-apply")?.addEventListener("click", () => closeFilterSheet());
    filterPanel?.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeFilterSheet();
        return;
      }
      if (event.key !== "Tab" || !filterPanel.classList.contains("is-open")) return;
      const focusable = [...filterPanel.querySelectorAll("button:not([disabled]), select:not([disabled])")];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    });

    updateActiveFilterCount();

    const onFilterChange = () => {
      state.type = document.getElementById("cat-type").value;
      state.genre = document.getElementById("cat-genre").value;
      state.year = document.getElementById("cat-year").value;
      state.minRating = document.getElementById("cat-rating").value;
      state.sort = document.getElementById("cat-sort").value;
      state.page = 1;
      updateActiveFilterCount();
      loadPage(false);
    };

    ["cat-type", "cat-genre", "cat-year", "cat-rating", "cat-sort"].forEach((id) => {
      document.getElementById(id)?.addEventListener("change", onFilterChange);
    });
    document.getElementById("cat-reset-btn")?.addEventListener("click", resetFilters);
    document.getElementById("catalog-load-more")?.addEventListener("click", () => {
      if (state.page < state.totalPages) {
        state.page += 1;
        loadPage(true);
      }
    });

    await loadPage(false);
  }

  return { render };
})();
