/* ==========================================================================
   GadCinema — Debounced Live Multi-Search (Movies, TV, Actors, Directors)
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.Search = (function () {
  const { API, UI } = window.GadCinema;

  let debounceTimer = null;
  let lastQuery = "";

  function init() {
    const input = document.getElementById("global-search-input");
    const clearBtn = document.getElementById("search-clear-btn");
    const dropdown = document.getElementById("search-dropdown");
    const searchBox = document.getElementById("header-search-box");
    if (!input || !dropdown) return;

    input.addEventListener("input", () => {
      const q = input.value.trim();
      clearBtn.hidden = !q;
      lastQuery = q;
      clearTimeout(debounceTimer);
      if (!q) {
        dropdown.hidden = true;
        dropdown.innerHTML = "";
        return;
      }
      dropdown.hidden = false;
      dropdown.innerHTML = `<div class="search-empty">Поиск по каталогу «${UI.escapeHtml(q)}»...</div>`;
      debounceTimer = setTimeout(() => runLiveSearch(q), 340);
    });

    input.addEventListener("focus", () => {
      if (input.value.trim() && dropdown.innerHTML.trim()) {
        dropdown.hidden = false;
      }
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const q = input.value.trim();
        if (q) {
          clearTimeout(debounceTimer);
          lastQuery = "";
          dropdown.hidden = true;
          window.location.hash = `#/search?q=${encodeURIComponent(q)}`;
        }
      } else if (e.key === "Escape") {
        dropdown.hidden = true;
        input.blur();
      }
    });

    clearBtn?.addEventListener("click", () => {
      clearTimeout(debounceTimer);
      lastQuery = "";
      input.value = "";
      clearBtn.hidden = true;
      dropdown.hidden = true;
      dropdown.innerHTML = "";
      input.focus();
    });

    document.addEventListener("click", (e) => {
      if (searchBox && !searchBox.contains(e.target)) {
        dropdown.hidden = true;
      }
    });
  }

  async function runLiveSearch(query) {
    const dropdown = document.getElementById("search-dropdown");
    if (!dropdown) return;
    lastQuery = query;
    dropdown.hidden = false;
    dropdown.innerHTML = `<div class="search-empty">Поиск по каталогу «${UI.escapeHtml(query)}»...</div>`;

    try {
      const { results } = await API.searchMulti(query, 1);
      if (lastQuery !== query) return;

      if (!results.length) {
        dropdown.innerHTML = `
          <div class="search-empty">
            По запросу «<strong>${UI.escapeHtml(query)}</strong>» ничего не найдено.<br/>
            <span style="font-size:0.8rem; color:var(--text-muted);">Попробуйте ввести название на русском или английском, либо имя актёра.</span>
          </div>`;
        return;
      }

      const moviesAndTv = results.filter((r) => r.mediaType === "movie" || r.mediaType === "tv").slice(0, 6);
      const people = results.filter((r) => r.mediaType === "person").slice(0, 4);

      let html = "";
      if (moviesAndTv.length) {
        html += `<div class="search-dropdown-group"><div class="search-dropdown-label">Фильмы и сериалы</div>`;
        html += moviesAndTv.map((item) => {
          const year = UI.formatYear(item.releaseDate);
          const rating = item.voteAverage ? item.voteAverage.toFixed(1) : "—";
          const thumb = item.posterPath
            ? API.getImageUrl(item.posterPath, "w185")
            : UI.buildPosterFallbackSvg(item.title, year, rating);
          const fb = UI.buildPosterFallbackSvg(item.title, year, rating);
          return `
            <a href="#/${item.mediaType}/${item.id}" class="search-result-item" role="option">
              <img class="search-result-thumb" src="${UI.escapeHtml(thumb)}" alt="${UI.escapeHtml(item.title)}" onerror="this.onerror=null;this.src='${UI.escapeHtml(fb)}';" />
              <div class="search-result-info">
                <div class="search-result-title">${UI.escapeHtml(item.title)}</div>
                <div class="search-result-meta">
                  <span>${item.mediaType === "tv" ? "Сериал" : "Фильм"}</span>
                  <span>•</span>
                  <span>${UI.escapeHtml(year)}</span>
                  <span class="search-result-rating">★ ${UI.escapeHtml(rating)}</span>
                </div>
              </div>
            </a>`;
        }).join("");
        html += `</div>`;
      }

      if (people.length) {
        html += `<div class="search-dropdown-group"><div class="search-dropdown-label">Актёры и режиссёры</div>`;
        html += people.map((p) => {
          const role = p.department === "Directing" ? "Режиссёр" : "Актёр / Кинематографист";
          const thumb = p.profilePath
            ? API.getImageUrl(p.profilePath, "w185")
            : UI.buildPosterFallbackSvg(p.name, "", "", true);
          const fb = UI.buildPosterFallbackSvg(p.name, "", "", true);
          return `
            <a href="#/person/${p.id}" class="search-result-item" role="option">
              <img class="search-result-thumb person" src="${UI.escapeHtml(thumb)}" alt="${UI.escapeHtml(p.name)}" onerror="this.onerror=null;this.src='${UI.escapeHtml(fb)}';" />
              <div class="search-result-info">
                <div class="search-result-title">${UI.escapeHtml(p.name)}</div>
                <div class="search-result-meta">
                  <span>${role}</span>
                  ${p.knownFor?.length ? `<span>• ${UI.escapeHtml(p.knownFor.join(", "))}</span>` : ""}
                </div>
              </div>
            </a>`;
        }).join("");
        html += `</div>`;
      }

      html += `
        <div class="search-dropdown-footer">
          <a href="#/search?q=${encodeURIComponent(query)}" class="btn btn-sm btn-glass">Показать все результаты</a>
        </div>`;

      dropdown.innerHTML = html;
      dropdown.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => {
          dropdown.hidden = true;
        });
      });
    } catch {
      if (lastQuery !== query) return;
      dropdown.innerHTML = `<div class="search-empty">Ошибка при выполнении поиска. Попробуйте ещё раз.</div>`;
    }
  }

  async function renderSearchPage(root, params) {
    const query = (params.get("q") || "").trim();
    root.innerHTML = `
      <div class="container page-enter">
        <div class="page-header">
          <h1 class="page-title display-title">Результаты поиска</h1>
          <p class="page-subtitle">${query ? `Запрос: «${UI.escapeHtml(query)}»` : "Введите название фильма, сериала или имя актёра в строке поиска."}</p>
        </div>
        <div id="search-page-content">${query ? `<div class="media-grid">${UI.renderSkeletonCards(8)}</div>` : ""}</div>
      </div>
    `;

    if (!query) return;

    const contentEl = document.getElementById("search-page-content");
    if (!contentEl) return;

    let page = 1;
    let totalPages = 1;
    let totalResults = 0;
    let results = [];
    let loading = false;

    async function loadPage(append) {
      if (loading || !contentEl.isConnected) return;
      loading = true;
      if (!append) contentEl.innerHTML = `<div class="media-grid">${UI.renderSkeletonCards(8)}</div>`;
      const response = await API.searchMulti(query, page);
      if (!contentEl.isConnected) return;
      totalPages = response.totalPages;
      totalResults = response.totalResults;
      results = API.dedupeItems(append ? [...results, ...response.results] : response.results);

      if (!results.length) {
        contentEl.innerHTML = `
          <div class="empty-state glass-panel">
            <h3>Ничего не найдено</h3>
            <p>По запросу «${UI.escapeHtml(query)}» не найдено фильмов, сериалов или персон. Проверьте написание или попробуйте английское название.</p>
            <a href="#/catalog" class="btn btn-gold">Перейти в каталог</a>
          </div>`;
        loading = false;
        return;
      }

      const people = results.filter((item) => item.mediaType === "person");
      const media = results.filter((item) => item.mediaType !== "person");
      let html = `<p class="catalog-status-row">Найдено: ${Number(totalResults).toLocaleString("ru-RU")} • показано ${results.length}${response.source === "tmdb" ? "" : " • офлайн демонстрационный каталог"}</p>`;
      if (people.length) {
        html += `
          <section style="margin-bottom:32px;">
            <h2 class="section-heading">Актёры и режиссёры</h2>
            <div class="cast-track">
              ${people.map((person) => {
                const photo = person.profilePath ? API.getImageUrl(person.profilePath, "w300") : UI.buildPosterFallbackSvg(person.name, "", "", true);
                const fallback = UI.buildPosterFallbackSvg(person.name, "", "", true);
                return `
                  <a href="#/person/${person.id}" class="cast-card">
                    <img class="cast-photo" src="${UI.escapeHtml(photo)}" alt="${UI.escapeHtml(person.name)}" loading="lazy" onerror="this.onerror=null;this.src='${UI.escapeHtml(fallback)}';" />
                    <div class="cast-info">
                      <div class="cast-name">${UI.escapeHtml(person.name)}</div>
                      <div class="cast-role">${person.department === "Directing" ? "Режиссёр" : "Актёр"}</div>
                    </div>
                  </a>`;
              }).join("")}
            </div>
          </section>`;
      }
      if (media.length) {
        html += `
          <section>
            <h2 class="section-heading">Фильмы и сериалы (${media.length})</h2>
            <div class="media-grid" id="search-media-grid">${media.map(UI.renderMediaCard).join("")}</div>
          </section>`;
      }
      html += `
        <div class="load-more-wrap">
          <button type="button" class="btn btn-lg btn-gold" id="search-load-more" ${page >= totalPages ? "hidden" : ""}>
            Загрузить ещё (стр. ${page + 1} из ${totalPages})
          </button>
        </div>`;
      contentEl.innerHTML = html;
      UI.bindCardClicks(contentEl);
      contentEl.querySelector("#search-load-more")?.addEventListener("click", async (event) => {
        page += 1;
        event.currentTarget.disabled = true;
        event.currentTarget.textContent = "Загрузка...";
        await loadPage(true);
      });
      loading = false;
    }

    await loadPage(false);
  }

  return { init, renderSearchPage };
})();
