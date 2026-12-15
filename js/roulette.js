/* ==========================================================================
   GadCinema — Kinoroulette (Random Real-Catalog Movie/Series Selector)
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.Roulette = (function () {
  const { Config, API, UI } = window.GadCinema;

  let isSpinning = false;

  function render(root) {
    const genreOpts = [28, 12, 16, 35, 80, 18, 14, 27, 9648, 10749, 878, 53, 10751, 10765]
      .map((id) => `<option value="${id}">${UI.escapeHtml(Config.GENRES_RU[id])}</option>`)
      .join("");

    const moodOpts = Config.ROULETTE_MOODS
      .map((m) => `<option value="${m.id}">${UI.escapeHtml(m.label)}</option>`)
      .join("");

    const currentYear = new Date().getFullYear();
    const yearOpts = [`<option value="">Любой год</option>`];
    for (let y = currentYear; y >= 1980; y--) {
      yearOpts.push(`<option value="${y}">${y}</option>`);
    }

    root.innerHTML = `
      <div class="container page-enter">
        <div class="page-header">
          <h1 class="page-title display-title">Кинорулетка GadCinema</h1>
          <p class="page-subtitle">Не знаете, что посмотреть сегодня? Выберите параметры — рулетка подберёт фильм или сериал из реального каталога.</p>
        </div>

        <div class="roulette-layout">
          <section class="roulette-controls-card glass-panel">
            <div class="filter-group">
              <label class="filter-label" for="r-type">Формат</label>
              <select id="r-type" class="form-control">
                <option value="movie">Фильм</option>
                <option value="tv">Сериал</option>
                <option value="all">Фильм или сериал</option>
              </select>
            </div>

            <div class="filter-group">
              <label class="filter-label" for="r-genre">Жанр</label>
              <select id="r-genre" class="form-control">
                <option value="">Любой жанр</option>
                ${genreOpts}
              </select>
            </div>

            <div class="filter-group">
              <label class="filter-label" for="r-mood">Настроение</label>
              <select id="r-mood" class="form-control">${moodOpts}</select>
            </div>

            <div class="filter-group">
              <label class="filter-label" for="r-rating">Минимальный рейтинг</label>
              <select id="r-rating" class="form-control">
                <option value="6">6.0+</option>
                <option value="7" selected>7.0+</option>
                <option value="7.5">7.5+</option>
                <option value="8">8.0+</option>
              </select>
            </div>

            <div class="filter-group">
              <label class="filter-label" for="r-year">Год выпуска (необязательно)</label>
              <select id="r-year" class="form-control">${yearOpts.join("")}</select>
            </div>

            <button type="button" class="btn btn-lg btn-gold" id="roulette-spin-btn" style="margin-top:6px;">
              Подобрать фильм
            </button>
          </section>

          <section class="roulette-stage glass-panel" id="roulette-stage">
            <div style="max-width:460px;">
              <div style="font-size:2.4rem; margin-bottom:10px; color:var(--accent-gold);">✦</div>
              <h2 style="margin-bottom:10px;">Готовы к случайному выбору?</h2>
              <p style="color:var(--text-secondary); margin:0;">
                Настройте фильтры слева и нажмите «Подобрать фильм». Мы запустим киноленту и выберем лучший вариант под ваше настроение.
              </p>
            </div>
          </section>
        </div>
      </div>
    `;

    document.getElementById("roulette-spin-btn")?.addEventListener("click", () => spinRoulette());
  }

  async function spinRoulette() {
    if (isSpinning) return;
    isSpinning = true;

    const btn = document.getElementById("roulette-spin-btn");
    const stage = document.getElementById("roulette-stage");
    if (!stage) {
      isSpinning = false;
      return;
    }

    const type = document.getElementById("r-type")?.value || "movie";
    const explicitGenre = document.getElementById("r-genre")?.value || "";
    const moodId = document.getElementById("r-mood")?.value || "any";
    const minRating = document.getElementById("r-rating")?.value || "7";
    const year = document.getElementById("r-year")?.value || "";

    const mood = Config.ROULETTE_MOODS.find((m) => m.id === moodId);
    let genreParam = explicitGenre;
    if (!genreParam && mood && mood.genres.length) {
      genreParam = mood.genres[Math.floor(Math.random() * mood.genres.length)];
    }

    if (btn) {
      btn.disabled = true;
      btn.textContent = "Крутим киноплёнку...";
    }

    try {
      // Pick random page (1..4 in live mode, 1 in demo mode)
      const randomPage = API.hasLiveCredentials() ? Math.floor(Math.random() * 4) + 1 : 1;
      let res = await API.fetchCatalog({
        type,
        genre: genreParam,
        year,
        minRating,
        sort: "popularity.desc",
        page: randomPage
      });

      let pool = res.results || [];
      if (!pool.length) {
        // Fallback retry on page 1 without strict year/mood if narrow filter returned empty
        res = await API.fetchCatalog({ type, genre: explicitGenre, minRating, sort: "popularity.desc", page: 1 });
        pool = res.results || [];
      }

      if (!pool.length) {
        stage.innerHTML = `
          <div style="max-width:440px;">
            <h3>Подходящих вариантов не найдено</h3>
            <p style="color:var(--text-secondary);">Попробуйте выбрать другой год или снизить минимальный рейтинг.</p>
          </div>`;
        return;
      }

      // Reel animation with real candidate posters
      const reelHtml = `
        <div>
          <div class="roulette-reel" id="roulette-reel">
            ${[0, 1, 2].map((i) => {
              const sample = pool[i % pool.length];
              const pSrc = sample.posterPath
                ? API.getImageUrl(sample.posterPath, "w342")
                : UI.buildPosterFallbackSvg(sample.title);
              return `<img class="reel-poster spinning" src="${UI.escapeHtml(pSrc)}" alt="" />`;
            }).join("")}
          </div>
          <p style="color:var(--accent-gold); font-weight:700;">Подбираем идеальный вариант...</p>
        </div>
      `;
      stage.innerHTML = reelHtml;

      const reelImgs = stage.querySelectorAll(".reel-poster");
      let ticks = 0;
      await new Promise((resolve) => {
        const iv = setInterval(() => {
          ticks += 1;
          reelImgs.forEach((img) => {
            const rnd = pool[Math.floor(Math.random() * pool.length)];
            img.src = rnd.posterPath
              ? API.getImageUrl(rnd.posterPath, "w342")
              : UI.buildPosterFallbackSvg(rnd.title);
          });
          if (ticks >= 11) {
            clearInterval(iv);
            resolve();
          }
        }, 125);
      });

      const winner = pool[Math.floor(Math.random() * pool.length)];
      const yearText = UI.formatYear(winner.releaseDate);
      const ratingText = winner.voteAverage ? winner.voteAverage.toFixed(1) : "—";
      const genresText = UI.formatGenres(winner);
      const poster = winner.posterPath
        ? API.getImageUrl(winner.posterPath, "w500")
        : UI.buildPosterFallbackSvg(winner.title, yearText, ratingText);
      const fb = UI.buildPosterFallbackSvg(winner.title, yearText, ratingText);

      stage.innerHTML = `
        <div class="roulette-result-card">
          <img class="roulette-result-poster" src="${UI.escapeHtml(poster)}" alt="${UI.escapeHtml(winner.title)}" onerror="this.onerror=null;this.src='${UI.escapeHtml(fb)}';" />
          <div>
            <div class="hero-eyebrow" style="margin-bottom:10px;">✦ Выбор кинорулетки</div>
            <h2 class="display-title" style="font-size:2rem; margin-bottom:8px;">${UI.escapeHtml(winner.title)}</h2>
            <div class="detail-meta-pills" style="margin-bottom:14px;">
              <span class="rating-pill">★ ${UI.escapeHtml(ratingText)}</span>
              <span class="meta-pill">${winner.mediaType === "tv" ? "Сериал" : "Фильм"}</span>
              <span class="meta-pill">${UI.escapeHtml(yearText)}</span>
              <span class="meta-pill">${UI.escapeHtml(genresText)}</span>
            </div>
            <p style="color:var(--text-secondary); margin:0 0 22px; line-height:1.6;">
              ${UI.escapeHtml(winner.overview || "Отличный вариант для просмотра. Откройте страницу тайтла для подробностей и запуска плеера.")}
            </p>
            <div style="display:flex; flex-wrap:wrap; gap:10px;">
              <a href="#/${winner.mediaType}/${winner.id}" class="btn btn-gold">Открыть фильм</a>
              <button type="button" class="btn btn-glass" id="roulette-retry-btn">Попробовать ещё</button>
            </div>
          </div>
        </div>
      `;

      document.getElementById("roulette-retry-btn")?.addEventListener("click", () => spinRoulette());
    } finally {
      isSpinning = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Подобрать фильм";
      }
    }
  }

  return { render };
})();
