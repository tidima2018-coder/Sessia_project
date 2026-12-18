/* ==========================================================================
   GadCinema — My Collection Page (Statuses, Favorites, Personal Rating, Sort)
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.Collection = (function () {
  const { Config, Storage, API, UI } = window.GadCinema;

  let activeTab = "planned";
  let sortBy = "updatedAt";

  function sortItems(entries) {
    const copy = entries.slice();
    if (sortBy === "rating") {
      copy.sort((a, b) => (b.snapshot?.voteAverage || 0) - (a.snapshot?.voteAverage || 0));
    } else if (sortBy === "personalRating") {
      copy.sort((a, b) => (b.personalRating || 0) - (a.personalRating || 0));
    } else if (sortBy === "title") {
      copy.sort((a, b) => (a.snapshot?.title || "").localeCompare(b.snapshot?.title || "", "ru"));
    } else {
      copy.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    }
    return copy;
  }

  function renderTabs(counts) {
    return Config.COLLECTION_TABS.map((t) => {
      const cnt = counts[t.id] || 0;
      return `
        <button type="button" class="tab-btn ${activeTab === t.id ? "active" : ""}" data-tab="${t.id}">
          <span>${UI.escapeHtml(t.label)}</span>
          <span class="tab-count">${cnt}</span>
        </button>
      `;
    }).join("");
  }

  function renderCollectionCard(entry) {
    const snap = entry.snapshot || {
      id: entry.id,
      mediaType: entry.mediaType,
      title: `Тайтл #${entry.id}`,
      releaseDate: "",
      voteAverage: 0
    };
    const year = UI.formatYear(snap.releaseDate);
    const rating = snap.voteAverage ? snap.voteAverage.toFixed(1) : "—";
    const poster = snap.posterPath
      ? API.getImageUrl(snap.posterPath, "w500")
      : UI.buildPosterFallbackSvg(snap.title, year, rating);
    const fb = UI.buildPosterFallbackSvg(snap.title, year, rating);
    const detailUrl = `#/${entry.mediaType}/${entry.id}`;

    const statusOptions = Config.WATCH_STATUSES.map((s) => `
      <option value="${s.id}" ${entry.status === s.id ? "selected" : ""}>${UI.escapeHtml(s.label)}</option>
    `).join("");

    return `
      <article class="collection-card" data-id="${entry.id}" data-type="${entry.mediaType}">
        <a href="${detailUrl}" class="card-poster-wrap">
          <img class="card-poster" src="${UI.escapeHtml(poster)}" alt="${UI.escapeHtml(snap.title)}" loading="lazy" onerror="this.onerror=null;this.src='${UI.escapeHtml(fb)}';" />
          <div class="card-top-badges">
            <span class="card-badge rating">★ ${UI.escapeHtml(rating)}</span>
            ${entry.personalRating ? `<span class="card-badge status-pill">Моя: ${entry.personalRating}/5 ★</span>` : ""}
          </div>
        </a>
        <div class="card-body">
          <a href="${detailUrl}" class="card-title">${UI.escapeHtml(snap.title)}</a>
          <div class="card-meta-line">
            <span>${entry.mediaType === "tv" ? "Сериал" : "Фильм"}</span>
            <span>•</span>
            <span>${UI.escapeHtml(year)}</span>
          </div>
        </div>
        <div class="collection-card-controls">
          <select class="form-control col-status-select" aria-label="Изменить статус просмотра" style="height:36px; font-size:0.82rem;">
            ${statusOptions}
          </select>
          <div class="collection-card-actions">
            <a href="${detailUrl}" class="btn btn-sm btn-glass" style="flex:1;">Открыть</a>
            <button type="button" class="btn btn-sm btn-danger col-remove-btn" title="Удалить из текущего раздела">Удалить</button>
          </div>
        </div>
      </article>
    `;
  }

  function renderView(root) {
    const counts = Storage.getCollectionCounts();
    const entries = sortItems(Storage.getCollectionByTab(activeTab));

    root.innerHTML = `
      <div class="container page-enter">
        <div class="page-header">
          <h1 class="page-title display-title">Моя коллекция</h1>
          <p class="page-subtitle">Ваши списки просмотра, избранное и личные оценки автоматически сохраняются в браузере.</p>
        </div>

        <div class="collection-toolbar">
          <div class="collection-tabs" role="tablist">${renderTabs(counts)}</div>
          <div style="display:flex; align-items:center; gap:10px;">
            <label class="filter-label" for="col-sort-select" style="margin:0;">Сортировка:</label>
            <select id="col-sort-select" class="form-control" style="width:200px;">
              <option value="updatedAt" ${sortBy === "updatedAt" ? "selected" : ""}>По дате добавления</option>
              <option value="rating" ${sortBy === "rating" ? "selected" : ""}>По рейтингу TMDB</option>
              <option value="personalRating" ${sortBy === "personalRating" ? "selected" : ""}>По личной оценке</option>
              <option value="title" ${sortBy === "title" ? "selected" : ""}>По алфавиту</option>
            </select>
          </div>
        </div>

        <div id="collection-content">
          ${
            entries.length
              ? `<div class="media-grid">${entries.map(renderCollectionCard).join("")}</div>`
              : `
                <div class="empty-state glass-panel">
                  <h3>В этом разделе пока пусто</h3>
                  <p>Откройте любой фильм или сериал и выберите статус просмотра или добавьте его в избранное.</p>
                  <a href="#/catalog" class="btn btn-gold">Перейти в каталог</a>
                </div>
              `
          }
        </div>
      </div>
    `;

    root.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab;
        renderView(root);
      });
    });

    document.getElementById("col-sort-select")?.addEventListener("change", (e) => {
      sortBy = e.target.value;
      renderView(root);
    });

    root.querySelectorAll(".collection-card").forEach((card) => {
      const id = Number(card.dataset.id);
      const mediaType = card.dataset.type;

      card.querySelector(".col-status-select")?.addEventListener("change", (e) => {
        const nextStatus = e.target.value;
        const saved = Storage.setWatchStatus(mediaType, id, nextStatus);
        if (!saved.persisted) {
          e.target.value = Storage.getItemState(mediaType, id).status;
          UI.showToast("Не удалось сохранить статус просмотра. Проверьте доступность хранилища браузера.", "error");
          return;
        }
        UI.showToast(`Статус обновлён: ${UI.getStatusLabel(nextStatus)}`, "success");
        renderView(root);
      });

      card.querySelector(".col-remove-btn")?.addEventListener("click", () => {
        const mode = activeTab === "favorites" ? "favorites" : activeTab === "rated" ? "rating" : "status";
        const removed = Storage.removeFromCollection(mediaType, id, mode);
        if (!removed.persisted) {
          UI.showToast("Не удалось удалить произведение из коллекции.", "error");
          return;
        }
        UI.showToast("Удалено из текущего списка коллекции.");
        renderView(root);
      });
    });
  }

  function render(root, params) {
    const paramTab = params.get("tab");
    if (paramTab && Config.COLLECTION_TABS.some((t) => t.id === paramTab)) {
      activeTab = paramTab;
    }
    renderView(root);
  }

  return { render };
})();
