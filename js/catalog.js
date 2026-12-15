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
      state.items = append ? [...state.items, ...res.results] : res.results;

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
        const totalLabel = res.isDemo
          ? `${state.totalResults} тайтлов (демо-режим; подключите TMDB API для доступа к 10 000+ записей)`
          : `${state.totalResults.toLocaleString("ru-RU")} доступных записей • показано ${state.items.length}`;
        statusText.textContent = totalLabel;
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
          <p class="page-subtitle">Гибкая фильтрация, сортировка и постраничная подгрузка из базы TMDB (поддержка 10 000+ записей).</p>
        </div>

        <section class="filter-panel glass-panel" aria-label="Фильтры каталога">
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

          <div class="filter-group">
            <button type="button" class="btn btn-ghost" id="cat-reset-btn" style="height:42px;">Сбросить</button>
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

    const onFilterChange = () => {
      state.type = document.getElementById("cat-type").value;
      state.genre = document.getElementById("cat-genre").value;
      state.year = document.getElementById("cat-year").value;
      state.minRating = document.getElementById("cat-rating").value;
      state.sort = document.getElementById("cat-sort").value;
      state.page = 1;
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
