/* ==========================================================================
   GadCinema — Actor / Director Person Page
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.Person = (function () {
  const { API, UI } = window.GadCinema;

  function translateDepartment(dept) {
    const map = {
      Acting: "Актёр / Актриса",
      Directing: "Режиссёр",
      Writing: "Сценарист",
      Production: "Продюсер"
    };
    return map[dept] || dept || "Кинематографист";
  }

  async function render(root, params, { id }) {
    root.innerHTML = `
      <div class="container page-enter" style="padding-top:36px;">
        <div class="skeleton" style="height:320px; margin-bottom:24px;"></div>
        <div class="media-grid">${UI.renderSkeletonCards(6)}</div>
      </div>
    `;

    const person = await API.fetchPerson(id);
    if (!person) {
      root.innerHTML = `
        <div class="container page-enter" style="padding-top:48px;">
          <div class="empty-state glass-panel">
            <h3>Профиль персоны не найден</h3>
            <p>Не удалось получить данные об актёре или режиссёре.</p>
            <a href="#/" class="btn btn-gold">На главную</a>
          </div>
        </div>`;
      return;
    }

    const photo = person.profile_path
      ? API.getImageUrl(person.profile_path, "w500")
      : UI.buildPosterFallbackSvg(person.name, "", "", true);
    const fb = UI.buildPosterFallbackSvg(person.name, "", "", true);

    const castCredits = (person.combined_credits?.cast || []).map((c) => ({
      ...API.normalizeItem(c, c.media_type || (c.title ? "movie" : "tv")),
      creditRole: c.character ? `Роль: ${c.character}` : "Актёр"
    }));
    const crewCredits = (person.combined_credits?.crew || []).map((c) => ({
      ...API.normalizeItem(c, c.media_type || (c.title ? "movie" : "tv")),
      creditRole: c.job || "Съёмочная группа"
    }));

    // Deduplicate by mediaType+id for Known For and Filmography
    const combinedMap = new Map();
    for (const entry of [...castCredits, ...crewCredits]) {
      const k = `${entry.mediaType}:${entry.id}`;
      if (!combinedMap.has(k)) {
        combinedMap.set(k, entry);
      }
    }
    const allWorks = Array.from(combinedMap.values());
    const popularWorks = allWorks
      .slice()
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0) || (b.voteAverage || 0) - (a.voteAverage || 0))
      .slice(0, 12);

    const filmography = allWorks
      .slice()
      .sort((a, b) => (b.releaseDate || "").localeCompare(a.releaseDate || ""))
      .slice(0, 36);

    root.innerHTML = `
      <div class="container page-enter">
        <section class="person-hero">
          <div class="person-photo-wrap">
            <img src="${UI.escapeHtml(photo)}" alt="${UI.escapeHtml(person.name)}" onerror="this.onerror=null;this.src='${UI.escapeHtml(fb)}';" />
          </div>
          <div>
            <div class="hero-eyebrow">${UI.escapeHtml(translateDepartment(person.known_for_department))}</div>
            <h1 class="detail-title display-title">${UI.escapeHtml(person.name)}</h1>
            ${person.originalName && person.originalName !== person.name ? `<div class="detail-original-title">${UI.escapeHtml(person.originalName)}</div>` : ""}

            <div class="detail-facts-grid glass-panel" style="margin-top:16px;">
              <div class="fact-item">
                <span>Профессия</span>
                <strong>${UI.escapeHtml(translateDepartment(person.known_for_department))}</strong>
              </div>
              <div class="fact-item">
                <span>Дата рождения</span>
                <strong>${person.birthday ? UI.escapeHtml(UI.formatDateRu(person.birthday)) : "Не указана"}</strong>
              </div>
              <div class="fact-item">
                <span>Место рождения</span>
                <strong>${UI.escapeHtml(person.place_of_birth || "Не указано")}</strong>
              </div>
              <div class="fact-item">
                <span>Проектов в базе</span>
                <strong>${allWorks.length}</strong>
              </div>
            </div>

            <div class="person-bio">
              ${UI.escapeHtml(person.biography || "Биография на русском языке отсутствует в базе TMDB.")}
            </div>
          </div>
        </section>

        ${
          popularWorks.length
            ? `
              <section class="detail-section">
                <h2 class="section-heading">Популярные фильмы и сериалы</h2>
                <div class="shelf-track" id="person-popular-track">
                  ${popularWorks.map(UI.renderMediaCard).join("")}
                </div>
              </section>
            `
            : ""
        }

        ${
          filmography.length
            ? `
              <section class="detail-section">
                <h2 class="section-heading">Фильмография (${filmography.length})</h2>
                <div class="filmography-list">
                  ${filmography.map((w) => {
                    const y = UI.formatYear(w.releaseDate);
                    const r = w.voteAverage ? w.voteAverage.toFixed(1) : "—";
                    const thumb = w.posterPath ? API.getImageUrl(w.posterPath, "w185") : UI.buildPosterFallbackSvg(w.title, y, r);
                    const tFb = UI.buildPosterFallbackSvg(w.title, y, r);
                    return `
                      <a href="#/${w.mediaType}/${w.id}" class="filmography-row">
                        <img class="filmography-thumb" src="${UI.escapeHtml(thumb)}" alt="${UI.escapeHtml(w.title)}" loading="lazy" onerror="this.onerror=null;this.src='${UI.escapeHtml(tFb)}';" />
                        <div class="search-result-info">
                          <div class="search-result-title">${UI.escapeHtml(w.title)}</div>
                          <div class="search-result-meta">
                            <span>${UI.escapeHtml(y)}</span>
                            <span>•</span>
                            <span>${w.mediaType === "tv" ? "Сериал" : "Фильм"}</span>
                            <span class="search-result-rating">★ ${UI.escapeHtml(r)}</span>
                          </div>
                          <div style="font-size:0.75rem; color:var(--accent-bronze); margin-top:2px;">${UI.escapeHtml(w.creditRole)}</div>
                        </div>
                      </a>
                    `;
                  }).join("")}
                </div>
              </section>
            `
            : ""
        }
      </div>
    `;

    UI.bindCardClicks(document.getElementById("person-popular-track"));
  }

  return { render };
})();
