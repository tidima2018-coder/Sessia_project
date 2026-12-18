/* ==========================================================================
   GadCinema — Movie & Series Detail Page
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.Detail = (function () {
  const { Config, Storage, API, UI, Player, Reviews } = window.GadCinema;

  function buildAudienceTags(item) {
    const gids = new Set(item.genreIds || []);
    const tags = [];

    if (gids.has(28) || gids.has(10759)) tags.push("Любителям динамичных боевиков");
    if (gids.has(12)) tags.push("Поклонникам приключений и масштабных путешествий");
    if (gids.has(878) || gids.has(10765)) tags.push("Ценителям научной фантастики и футуристических миров");
    if (gids.has(18)) tags.push("Любителям сильных драматических историй");
    if (gids.has(53) || gids.has(9648)) tags.push("Тем, кто ищет напряжённые триллеры и загадки");
    if (gids.has(35)) tags.push("Для лёгкого настроения и ярких комедий");
    if (gids.has(80)) tags.push("Поклонникам криминальных историй и детективов");
    if (gids.has(36) || gids.has(10752)) tags.push("Интересующимся историями по реальным событиям");
    if (gids.has(10751) || gids.has(16)) tags.push("Для уютного семейного просмотра");
    if (gids.has(14)) tags.push("Любителям фэнтези и авторских вселенных");

    if (item.voteAverage >= 8.0) {
      tags.push("Ценителям признанных шедевров с высоким рейтингом");
    }
    if (item.mediaType === "tv") {
      tags.push("Любителям сериалов с глубоким развитием сюжета");
    } else if (item.runtime && item.runtime <= 115) {
      tags.push("Для комфортного вечернего просмотра");
    } else if (item.runtime && item.runtime >= 145) {
      tags.push("Для погружения в масштабное эпическое кино");
    }

    if (!tags.length) {
      tags.push("Для вечернего просмотра в хорошем качестве");
    }
    return [...new Set(tags)].slice(0, 6);
  }

  function buildCollectionsMatches(item) {
    const gids = new Set(item.genreIds || []);
    return Config.CURATED_COLLECTIONS.map((col) => {
      const genreMatch = col.genres.some((g) => gids.has(g));
      const ratingOk = (item.voteAverage || 0) >= col.minRating;
      const matched = genreMatch && ratingOk;
      const catalogUrl = `#/catalog?type=${item.mediaType}&genre=${col.genres[0]}&minRating=${Math.floor(col.minRating)}`;
      return { ...col, matched, catalogUrl };
    });
  }

  function getTrailerKey(item) {
    const trailer = getVideoMoments(item).find((video) => video.type === "Trailer");
    return trailer ? trailer.key : "";
  }

  function getVideoMoments(item) {
    const supportedTypes = new Set(["Trailer", "Teaser", "Clip", "Featurette"]);
    const seen = new Set();
    return (item.videos?.results || []).filter((video) => {
      if (!video || video.site !== "YouTube" || !/^[A-Za-z0-9_-]{11}$/.test(video.key || "") || video.official !== true || !supportedTypes.has(video.type)) return false;
      const key = `${video.site}:${video.key}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 12);
  }

  function renderStillGallery(track, images, item) {
    if (!track?.isConnected) return;
    const uniqueImages = [...new Map(images.filter((image) => image?.filePath).map((image) => [image.filePath, image])).values()];
    if (!uniqueImages.length) {
      track.innerHTML = `<p class="media-gallery-empty">Кадры пока недоступны</p>`;
      return;
    }

    track.innerHTML = uniqueImages.map((image) => {
      const episodeCaption = image.source === "episode"
        ? `Сезон ${image.seasonNumber}, серия ${image.episodeNumber}`
        : item.mediaType === "tv" ? "Кадр из сериала" : "Кадр из фильма";
      const caption = `${item.title} — ${episodeCaption}`;
      return `
        <button type="button" class="media-still-button" data-original="${UI.escapeHtml(API.getImageUrl(image.filePath, "original"))}" data-title="${UI.escapeHtml(caption)}" aria-label="Увеличить кадр: ${UI.escapeHtml(caption)}">
          <img src="${UI.escapeHtml(API.getImageUrl(image.filePath, "w780"))}" alt="${UI.escapeHtml(caption)}" loading="lazy" decoding="async" />
          <span>${UI.escapeHtml(episodeCaption)}</span>
        </button>
      `;
    }).join("");

    track.querySelectorAll(".media-still-button").forEach((button) => {
      button.addEventListener("click", () => UI.openImageModal(button.dataset.title, button.dataset.original));
      button.querySelector("img")?.addEventListener("error", () => {
        button.remove();
        if (!track.querySelector(".media-still-button")) {
          track.innerHTML = `<p class="media-gallery-empty">Кадры пока недоступны</p>`;
        }
      }, { once: true });
    });
  }

  async function render(root, params, { mediaType, id }) {
    root.innerHTML = `
      <div class="container page-enter" style="padding-top:36px;">
        <div class="skeleton" style="height:420px; margin-bottom:28px;"></div>
        <div class="skeleton" style="height:360px;"></div>
      </div>
    `;

    const item = await API.fetchDetail(mediaType, id);
    if (!item) {
      root.innerHTML = `
        <div class="container page-enter" style="padding-top:48px;">
          <div class="empty-state glass-panel">
            <h3>Тайтл не найден</h3>
            <p>Не удалось загрузить информацию по этому фильму или сериалу. Проверьте адрес страницы и повторите попытку позже.</p>
            <a href="#/catalog" class="btn btn-gold">Вернуться в каталог</a>
          </div>
        </div>`;
      return;
    }

    Storage.addToHistory(item);

    const year = UI.formatYear(item.releaseDate);
    const genresText = UI.formatGenres(item);
    const countryText = UI.formatCountries(item.countries);
    const premiereText = UI.formatDateRu(item.releaseDate);
    const durationText = UI.formatDurationOrSeasons(item);
    const ratingText = item.voteAverage ? item.voteAverage.toFixed(1) : "—";
    const posterSrc = item.posterPath
      ? API.getImageUrl(item.posterPath, "w500")
      : UI.buildPosterFallbackSvg(item.title, year, ratingText);
    const posterFb = UI.buildPosterFallbackSvg(item.title, year, ratingText);
    const backdropSrc = item.backdropPath
      ? API.getImageUrl(item.backdropPath, "w1280")
      : posterSrc;

    const crew = item.credits?.crew || [];
    const director = crew.find((c) => c.job === "Director") || crew.find((c) => c.department === "Directing");
    const writer = crew.find((c) => c.job === "Screenplay" || c.job === "Writer" || c.department === "Writing");
    const cast = (item.credits?.cast || []).filter((actor) => actor && actor.id && actor.name).slice(0, 14);
    const mainCharacters = cast
      .filter((actor) => typeof actor.character === "string" && actor.character.trim())
      .slice(0, 6);
    const videoMoments = getVideoMoments(item);
    const trailerKey = getTrailerKey(item);
    const audienceTags = buildAudienceTags(item);
    const curatedCols = buildCollectionsMatches(item);
    const recommendations = API.dedupeItems(
      (item.recommendations?.results || []).map((r) => API.normalizeItem(r, r.media_type || item.mediaType))
    ).slice(0, 12);

    const userState = Storage.getItemState(item.mediaType, item.id);
    const inlineCastHtml = cast.slice(0, 6).map((actor) =>
      `<a href="#/person/${actor.id}" class="fact-link">${UI.escapeHtml(actor.name)}</a>`
    ).join(", ");

    root.innerHTML = `
      <div class="page-enter">
        <section class="detail-hero">
          <div class="detail-backdrop">
            <img src="${UI.escapeHtml(backdropSrc)}" alt="" onerror="this.onerror=null;this.src='${UI.escapeHtml(posterFb)}';" />
            <img class="detail-backdrop-poster" src="${UI.escapeHtml(posterSrc)}" alt="" aria-hidden="true" />
          </div>
          <div class="container">
            <div class="detail-hero-grid">
              <div class="detail-poster-card">
                <img src="${UI.escapeHtml(posterSrc)}" alt="${UI.escapeHtml(item.title)}" onerror="this.onerror=null;this.src='${UI.escapeHtml(posterFb)}';" />
              </div>

              <div>
                <h1 class="detail-title display-title">${UI.escapeHtml(item.title)}</h1>
                ${item.originalTitle && item.originalTitle !== item.title ? `<div class="detail-original-title">${UI.escapeHtml(item.originalTitle)}</div>` : ""}

                <div class="detail-meta-pills">
                  <span class="rating-pill">★ ${UI.escapeHtml(ratingText)} TMDB</span>
                  ${userState.personalRating ? `<span class="rating-pill">Моя оценка: ${userState.personalRating}/5 ★</span>` : ""}
                  <span class="meta-pill">${item.mediaType === "tv" ? "Сериал" : "Фильм"}</span>
                  <span class="meta-pill">${UI.escapeHtml(year)}</span>
                  <span class="meta-pill">${UI.escapeHtml(genresText)}</span>
                  <span class="meta-pill">${UI.escapeHtml(durationText)}</span>
                </div>

                <div class="detail-facts-grid glass-panel">
                  <div class="fact-item">
                    <span>Страна</span>
                    <strong>${UI.escapeHtml(countryText)}</strong>
                  </div>
                  <div class="fact-item">
                    <span>Дата премьеры</span>
                    <strong>${UI.escapeHtml(premiereText)}</strong>
                  </div>
                  <div class="fact-item">
                    <span>Режиссёр</span>
                    <strong>
                      ${
                        director
                          ? (director.id ? `<a href="#/person/${director.id}" class="fact-link">${UI.escapeHtml(director.name)}</a>` : UI.escapeHtml(director.name))
                          : "Сведения в каталоге отсутствуют"
                      }
                    </strong>
                  </div>
                  ${
                    writer
                      ? `<div class="fact-item"><span>Сценарист</span><strong>${writer.id ? `<a href="#/person/${writer.id}" class="fact-link">${UI.escapeHtml(writer.name)}</a>` : UI.escapeHtml(writer.name)}</strong></div>`
                      : ""
                  }
                  ${
                    inlineCastHtml
                      ? `<div class="fact-item" style="grid-column: 1 / -1;"><span>В ролях (актёры)</span><strong>${inlineCastHtml}</strong></div>`
                      : ""
                  }
                </div>

                <p class="detail-overview">${UI.escapeHtml(item.overview?.trim() || "Информация временно недоступна.")}</p>

                <div class="detail-cta-row">
                  <button type="button" class="btn btn-lg btn-gold" id="detail-watch-btn">
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                    Смотреть онлайн
                  </button>
                  <button
                    type="button"
                    class="btn btn-lg btn-glass"
                    id="detail-trailer-btn"
                    data-media-id="${item.id}"
                    data-media-type="${UI.escapeHtml(item.mediaType)}"
                    data-title="${UI.escapeHtml(item.title)}"
                    ${trailerKey ? `data-trailer-key="${UI.escapeHtml(trailerKey)}"` : ""}
                  >Смотреть трейлер</button>
                  <button type="button" class="btn btn-lg btn-ghost" id="detail-fav-btn">
                    ${userState.favorite ? "♥ В избранном" : "♡ В избранное"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div class="container">
          <!-- Audience & Curated Thematic Collections -->
          <section class="detail-section">
            <div class="insights-grid">
              <div class="insight-card glass-panel">
                <h3>Тематические подборки</h3>
                <div class="tag-cloud">
                  ${curatedCols.map((c) => `
                    <a href="${c.catalogUrl}" class="insight-tag ${c.matched ? "matched" : ""}">
                      ${c.matched ? "★ " : ""}${UI.escapeHtml(c.label)}
                    </a>
                  `).join("")}
                </div>
              </div>
              <div class="insight-card glass-panel">
                <h3>Кому понравится</h3>
                <div class="tag-cloud">
                  ${audienceTags.map((t) => `<span class="insight-tag">${UI.escapeHtml(t)}</span>`).join("")}
                </div>
              </div>
            </div>
          </section>

          <section class="detail-section">
            <h2 class="section-heading">&#1040;&#1082;&#1090;&#1105;&#1088;&#1099; &#1080; &#1087;&#1077;&#1088;&#1089;&#1086;&#1085;&#1072;&#1078;&#1080;</h2>
            ${cast.length ? `<div class="cast-track">${cast.map((actor) => {
              const photo = actor.profile_path ? API.getImageUrl(actor.profile_path, "w300") : "";
              return `<a href="#/person/${actor.id}" class="cast-card">
                ${photo ? `<img class="cast-photo" src="${UI.escapeHtml(photo)}" alt="${UI.escapeHtml(actor.name)}" loading="lazy" />` : `<div class="cast-photo cast-photo-unavailable">&#1060;&#1086;&#1090;&#1086; &#1074;&#1088;&#1077;&#1084;&#1077;&#1085;&#1085;&#1086; &#1085;&#1077;&#1076;&#1086;&#1089;&#1090;&#1091;&#1087;&#1085;&#1086;</div>`}
                <div class="cast-info"><div class="cast-name">${UI.escapeHtml(actor.name)}</div>
                  <div class="cast-role">&#1055;&#1077;&#1088;&#1089;&#1086;&#1085;&#1072;&#1078;: ${UI.escapeHtml(actor.character?.trim() || "Информация временно недоступна")}</div>
                  ${actor.character_overview ? `<p class="cast-character-description">${UI.escapeHtml(actor.character_overview)}</p>` : ""}
                </div></a>`;
            }).join("")}</div>` : `<p class="detail-overview">&#1048;&#1085;&#1092;&#1086;&#1088;&#1084;&#1072;&#1094;&#1080;&#1103; &#1074;&#1088;&#1077;&#1084;&#1077;&#1085;&#1085;&#1086; &#1085;&#1077;&#1076;&#1086;&#1089;&#1090;&#1091;&#1087;&#1085;&#1072;.</p>`}
          </section>

          <section class="detail-section">
            <h2 class="section-heading">&#1043;&#1083;&#1072;&#1074;&#1085;&#1099;&#1077; &#1075;&#1077;&#1088;&#1086;&#1080;</h2>
            ${mainCharacters.length ? `<div class="cast-track">${mainCharacters.map((actor) => {
              const photo = actor.profile_path ? API.getImageUrl(actor.profile_path, "w300") : "";
              return `<article class="cast-card">
                ${photo ? `<img class="cast-photo" src="${UI.escapeHtml(photo)}" alt="${UI.escapeHtml(actor.name)}" loading="lazy" />` : `<div class="cast-photo cast-photo-unavailable">&#1060;&#1086;&#1090;&#1086; &#1074;&#1088;&#1077;&#1084;&#1077;&#1085;&#1085;&#1086; &#1085;&#1077;&#1076;&#1086;&#1089;&#1090;&#1091;&#1087;&#1085;&#1086;</div>`}
                <div class="cast-info"><div class="cast-name">${UI.escapeHtml(actor.character)}</div>
                  <div class="cast-role">&#1040;&#1082;&#1090;&#1105;&#1088;: ${UI.escapeHtml(actor.name)}</div>
                  ${actor.character_overview ? `<p class="cast-character-description">${UI.escapeHtml(actor.character_overview)}</p>` : ""}
                </div></article>`;
            }).join("")}</div>` : `<p class="detail-overview">&#1057;&#1074;&#1077;&#1076;&#1077;&#1085;&#1080;&#1103; &#1086; &#1087;&#1077;&#1088;&#1089;&#1086;&#1085;&#1072;&#1078;&#1072;&#1093; &#1074;&#1088;&#1077;&#1084;&#1077;&#1085;&#1085;&#1086; &#1085;&#1077;&#1076;&#1086;&#1089;&#1090;&#1091;&#1087;&#1085;&#1099;.</p>`}
          </section>

          <section class="detail-section" id="media-stills-section">
            <h2 class="section-heading">${item.mediaType === "tv" ? "Кадры из сериала" : "Кадры из фильма"}</h2>
            <div class="media-stills-track" id="media-stills-track" aria-live="polite">
              <p class="media-gallery-empty">Загрузка кадров…</p>
            </div>
          </section>

          ${
            videoMoments.length
              ? `
                <section class="detail-section" id="video-moments-section">
                  <h2 class="section-heading">Видео и моменты</h2>
                  <div class="video-moments-grid" id="video-moments-grid">
                    ${videoMoments.map((video) => {
                      const typeLabel = {
                        Trailer: "Трейлер",
                        Teaser: "Тизер",
                        Clip: "Фрагмент",
                        Featurette: "О фильме"
                      }[video.type] || "Видео";
                      const videoTitle = video.name || `${item.title} — ${typeLabel}`;
                      return `
                        <button type="button" class="video-moment-card" data-video-key="${UI.escapeHtml(video.key)}" data-video-title="${UI.escapeHtml(videoTitle)}">
                          <span class="video-moment-thumbnail">
                            <img src="https://img.youtube.com/vi/${encodeURIComponent(video.key)}/hqdefault.jpg" alt="" loading="lazy" decoding="async" />
                            <span class="video-moment-play" aria-hidden="true">▶</span>
                          </span>
                          <span class="video-moment-info">
                            <strong>${UI.escapeHtml(videoTitle)}</strong>
                            <span>${typeLabel} · Официальное видео</span>
                          </span>
                        </button>`;
                    }).join("")}
                  </div>
                </section>
              `
              : `
                <section class="detail-section" id="video-moments-section">
                  <h2 class="section-heading">&#1054;&#1092;&#1080;&#1094;&#1080;&#1072;&#1083;&#1100;&#1085;&#1099;&#1077; &#1074;&#1080;&#1076;&#1077;&#1086;</h2>
                  <p class="media-gallery-empty">&#1054;&#1092;&#1080;&#1094;&#1080;&#1072;&#1083;&#1100;&#1085;&#1099;&#1077; &#1090;&#1088;&#1077;&#1081;&#1083;&#1077;&#1088;&#1099; &#1080; &#1076;&#1088;&#1091;&#1075;&#1080;&#1077; &#1088;&#1086;&#1083;&#1080;&#1082;&#1080; &#1076;&#1083;&#1103; &#1101;&#1090;&#1086;&#1075;&#1086; &#1087;&#1088;&#1086;&#1080;&#1079;&#1074;&#1077;&#1076;&#1077;&#1085;&#1080;&#1103; &#1087;&#1086;&#1082;&#1072; &#1085;&#1077; &#1085;&#1072;&#1081;&#1076;&#1077;&#1085;&#1099;.</p>
                </section>
              `
          }

          <!-- TV Series Seasons & Episodes -->
          ${
            item.mediaType === "tv"
              ? `
                <section class="detail-section" id="tv-seasons-section">
                  <h2 class="section-heading">Сезоны и серии (${item.seasonsCount || (item.seasons?.length || 1)})</h2>
                  <div class="season-tabs" id="season-tabs"></div>
                  <div class="episodes-list" id="episodes-list">
                    <div class="skeleton" style="height:110px;"></div>
                    <div class="skeleton" style="height:110px;"></div>
                  </div>
                </section>
              `
              : ""
          }

          <!-- Video Player (top voiceover bar + theater stage) -->
          <section class="detail-section" id="player-section">
            <h2 class="section-heading">Смотреть онлайн</h2>
            <div id="detail-player-mount"></div>

            <!-- Watch Statuses & Personal Rating right under the player -->
            <div class="status-panel glass-panel" style="margin-top:20px;">
              <div class="status-panel-header">
                <span class="status-panel-title">Статус просмотра и коллекция</span>
                <span id="status-current-label" style="font-size:0.84rem; color:var(--accent-gold);">
                  ${userState.status && userState.status !== "none" ? `Текущий: ${UI.getStatusLabel(userState.status)}` : "Не выбран"}
                </span>
              </div>
              <div class="status-buttons" id="detail-status-buttons">
                ${Config.WATCH_STATUSES.map((s) => `
                  <button type="button" class="status-btn ${userState.status === s.id ? "active" : ""}" data-status="${s.id}">
                    ${UI.escapeHtml(s.label)}
                  </button>
                `).join("")}
              </div>
              <div class="personal-rating-row">
                <span style="font-size:0.84rem; color:var(--text-secondary);">Ваша оценка:</span>
                <div class="star-picker" id="detail-personal-stars">
                  ${[1, 2, 3, 4, 5].map((n) => `
                    <button type="button" class="star-btn ${n <= (userState.personalRating || 0) ? "active" : ""}" data-star="${n}" aria-label="Оценка ${n} из 5">★</button>
                  `).join("")}
                </div>
                <span id="personal-rating-label" style="font-size:0.82rem; color:var(--accent-gold);">
                  ${userState.personalRating ? `${userState.personalRating} / 5` : "Не оценено"}
                </span>
              </div>
            </div>
          </section>

          <!-- Reviews directly under statuses/player -->
          <section class="detail-section" id="reviews-section"></section>

          <!-- Recommendations -->
          ${
            recommendations.length
              ? `
                <section class="detail-section">
                  <div class="shelf-header">
                    <h2 class="section-heading">Похожие фильмы и рекомендации</h2>
                    <div class="shelf-controls">
                      <button type="button" class="icon-btn detail-recs-prev" aria-label="Прокрутить рекомендации влево">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
                      </button>
                      <button type="button" class="icon-btn detail-recs-next" aria-label="Прокрутить рекомендации вправо">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>
                      </button>
                    </div>
                  </div>
                  <div class="shelf-track" id="detail-recs-track" tabindex="0" aria-label="Похожие произведения">
                    ${recommendations.map(UI.renderMediaCard).join("")}
                  </div>
                </section>
              `
              : ""
          }
        </div>
      </div>
    `;

    const stillTrack = document.getElementById("media-stills-track");
    let stillImages = [];
    let stillGalleryVisible = false;
    let titleImagesRequested = false;
    let pendingEpisodeBatch = null;
    const requestedEpisodes = new Set();

    function addStillImages(images) {
      if (!stillTrack?.isConnected || !images.length) return;
      const byPath = new Map(stillImages.map((image) => [image.filePath, image]));
      images.forEach((image) => {
        if (image?.filePath && !byPath.has(image.filePath)) byPath.set(image.filePath, image);
      });
      stillImages = [...byPath.values()];
      renderStillGallery(stillTrack, stillImages, item);
    }

    async function loadTitleStillImages() {
      if (titleImagesRequested || !stillGalleryVisible) return;
      titleImagesRequested = true;
      const images = await API.fetchTitleImages(item.mediaType, item.id);
      const detailBackdrop = item.backdropPath
        ? [{ filePath: item.backdropPath, source: "title" }]
        : [];
      if (images.length || detailBackdrop.length) addStillImages([...detailBackdrop, ...images]);
      else if (!stillImages.length) renderStillGallery(stillTrack, [], item);
    }

    async function loadEpisodeStillImages(seasonNumber, episodes) {
      if (!stillGalleryVisible) {
        pendingEpisodeBatch = { seasonNumber, episodes };
        return;
      }
      const selectedEpisodes = episodes.slice(0, 3).filter((episode) => {
        const key = `${seasonNumber}:${episode.episode_number}`;
        if (!episode.episode_number || requestedEpisodes.has(key)) return false;
        requestedEpisodes.add(key);
        return true;
      });
      const imageGroups = await Promise.all(selectedEpisodes.map((episode) =>
        API.fetchEpisodeImages(item.id, seasonNumber, episode.episode_number)
      ));
      addStillImages(imageGroups.flat());
    }

    function revealStillGallery() {
      if (stillGalleryVisible) return;
      stillGalleryVisible = true;
      void loadTitleStillImages();
      if (pendingEpisodeBatch) {
        const pending = pendingEpisodeBatch;
        pendingEpisodeBatch = null;
        void loadEpisodeStillImages(pending.seasonNumber, pending.episodes);
      }
    }

    const stillSection = document.getElementById("media-stills-section");
    if (stillSection && "IntersectionObserver" in window) {
      const stillObserver = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          stillObserver.disconnect();
          if (!stillSection.isConnected) return;
          revealStillGallery();
        }
      }, { rootMargin: "240px" });
      stillObserver.observe(stillSection);
    } else {
      revealStillGallery();
    }

    document.getElementById("video-moments-grid")?.querySelectorAll(".video-moment-card").forEach((button) => {
      button.addEventListener("click", () => {
        UI.openVideoModal(button.dataset.videoTitle, button.dataset.videoKey);
      });
    });

    // Bind Watch Statuses
    const statusBtns = root.querySelectorAll("#detail-status-buttons .status-btn");
    const statusLabelEl = document.getElementById("status-current-label");
    statusBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = btn.dataset.status;
        const saved = Storage.setWatchStatus(item.mediaType, item.id, chosen, item);
        if (!saved.persisted) {
          UI.showToast("Не удалось сохранить статус просмотра. Проверьте доступность хранилища браузера.", "error");
          return;
        }
        statusBtns.forEach((b) => b.classList.toggle("active", b.dataset.status === saved.status));
        if (statusLabelEl) {
          statusLabelEl.textContent = saved.status !== "none" ? `Текущий: ${UI.getStatusLabel(saved.status)}` : "Не выбран";
        }
        UI.showToast(
          saved.status !== "none"
            ? `Статус «${UI.getStatusLabel(saved.status)}» сохранён в коллекции`
            : "Статус просмотра снят",
          "success"
        );
      });
    });

    // Bind Favorite
    const favBtn = document.getElementById("detail-fav-btn");
    favBtn?.addEventListener("click", () => {
      const saved = Storage.toggleFavorite(item.mediaType, item.id, item);
      if (!saved.persisted) {
        UI.showToast("Не удалось обновить избранное. Проверьте доступность хранилища браузера.", "error");
        return;
      }
      favBtn.textContent = saved.favorite ? "♥ В избранном" : "♡ В избранное";
      UI.showToast(saved.favorite ? "Добавлено в избранное" : "Удалено из избранного", "success");
    });

    // Bind Personal Rating Stars
    const starBtns = root.querySelectorAll("#detail-personal-stars .star-btn");
    const ratingLabel = document.getElementById("personal-rating-label");
    starBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = Number(btn.dataset.star);
        const saved = Storage.setPersonalRating(item.mediaType, item.id, val, item);
        if (!saved.persisted) {
          UI.showToast("Не удалось сохранить личную оценку. Проверьте доступность хранилища браузера.", "error");
          return;
        }
        starBtns.forEach((b) => b.classList.toggle("active", Number(b.dataset.star) <= saved.personalRating));
        if (ratingLabel) ratingLabel.textContent = `${saved.personalRating} / 5`;
        UI.showToast(`Личная оценка ${saved.personalRating}/5 сохранена`, "success");
      });
    });

    // Mount Player strictly bound to this title (or initial S1E1 for TV)
    const playerMount = document.getElementById("detail-player-mount");
    const requestedSeason = Number(params.get("season")) || 1;
    const requestedEpisode = Number(params.get("episode")) || 1;
    const availableSeasonNumbers = (item.seasons || [])
      .filter((season) => Number(season.season_number) >= 1)
      .map((season) => Number(season.season_number));
    const maxSeason = Math.max(1, Number(item.seasonsCount) || 1);
    const validRequestedSeason = availableSeasonNumbers.length
      ? (availableSeasonNumbers.includes(requestedSeason) ? requestedSeason : availableSeasonNumbers[0])
      : (requestedSeason <= maxSeason ? requestedSeason : 1);
    const initialSeason = item.mediaType === "tv" ? validRequestedSeason : null;
    const initialEpisode = item.mediaType === "tv" ? requestedEpisode : null;
    Player.mount(playerMount, {
      item,
      trailerKey,
      seasonNumber: initialSeason,
      episodeNumber: initialEpisode,
      episodeLabel: item.mediaType === "tv" ? `Сезон ${initialSeason}, Серия ${initialEpisode}` : ""
    });

    // Watch button scrolls smoothly to the player section
    document.getElementById("detail-watch-btn")?.addEventListener("click", () => {
      document.getElementById("player-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
      const playBtn = document.getElementById("p-play-btn");
      if (playBtn) playBtn.click();
    });

    // Mount Reviews
    Reviews.mount(document.getElementById("reviews-section"), item);

    // Recommendations click binding
    const recommendationsTrack = document.getElementById("detail-recs-track");
    UI.bindCardClicks(recommendationsTrack);
    const scrollRecommendations = (direction) => {
      if (!recommendationsTrack) return;
      recommendationsTrack.scrollBy({ left: direction * Math.max(320, recommendationsTrack.clientWidth * 0.78), behavior: "smooth" });
    };
    root.querySelector(".detail-recs-prev")?.addEventListener("click", () => scrollRecommendations(-1));
    root.querySelector(".detail-recs-next")?.addEventListener("click", () => scrollRecommendations(1));

    // TV Seasons & Episodes loader
    if (item.mediaType === "tv") {
      initSeasonsSection(item, trailerKey, playerMount, loadEpisodeStillImages, initialSeason);
    }

    if (params.get("autoplay") === "1") {
      document.getElementById("player-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  async function initSeasonsSection(item, trailerKey, playerMount, loadEpisodeStillImages, requestedSeason = 1) {
    const tabsEl = document.getElementById("season-tabs");
    const listEl = document.getElementById("episodes-list");
    if (!tabsEl || !listEl) return;

    const validSeasons = (item.seasons || []).filter((s) => s.season_number >= 1);
    const totalSeasons = validSeasons.length
      ? validSeasons
      : Array.from({ length: item.seasonsCount || 1 }, (_, i) => ({
          season_number: i + 1,
          name: `Сезон ${i + 1}`
        }));

    const availableSeasonNumbers = totalSeasons.map((season) => Number(season.season_number));
    let currentSeason = availableSeasonNumbers.includes(Number(requestedSeason))
      ? Number(requestedSeason)
      : (totalSeasons[0]?.season_number || 1);

    function renderSeasonTabs() {
      tabsEl.innerHTML = totalSeasons
        .slice(0, 15)
        .map((s) => `
          <button type="button" class="tab-btn ${s.season_number === currentSeason ? "active" : ""}" data-season="${s.season_number}">
            ${UI.escapeHtml(s.name || `Сезон ${s.season_number}`)}
          </button>
        `)
        .join("");

      tabsEl.querySelectorAll(".tab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          currentSeason = Number(btn.dataset.season);
          renderSeasonTabs();
          loadEpisodes(currentSeason);
        });
      });
    }

    async function loadEpisodes(seasonNum) {
      listEl.innerHTML = `<div class="skeleton" style="height:110px;"></div><div class="skeleton" style="height:110px;"></div>`;
      const data = await API.fetchSeasonEpisodes(item.id, seasonNum);
      const episodes = data?.episodes || [];
      if (!episodes.length) {
        listEl.innerHTML = `<p style="color:var(--text-muted);">Список серий для этого сезона недоступен.</p>`;
        return;
      }
      void loadEpisodeStillImages(seasonNum, episodes);

      listEl.innerHTML = episodes.map((ep) => `
        <article class="episode-card" data-season="${seasonNum}" data-episode="${ep.episode_number}" data-ep-label="Сезон ${seasonNum}, Серия ${ep.episode_number}: ${UI.escapeHtml(ep.name || "")}">
          <div class="episode-head">
            <span class="episode-num">Сезон ${seasonNum} • Серия ${ep.episode_number}</span>
            <span class="episode-runtime">${ep.runtime ? `${ep.runtime} мин` : (ep.air_date ? UI.formatDateRu(ep.air_date) : "")}</span>
          </div>
          <div class="episode-name">${UI.escapeHtml(ep.name || `Серия ${ep.episode_number}`)}</div>
          <p class="episode-overview">${UI.escapeHtml(ep.overview || "Описание серии отсутствует.")}</p>
          <div style="margin-top:auto; padding-top:6px;">
            <button type="button" class="btn btn-sm btn-glass ep-watch-btn">Смотреть серию</button>
          </div>
        </article>
      `).join("");

      listEl.querySelectorAll(".ep-watch-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const card = btn.closest(".episode-card");
          const sNum = Number(card?.dataset.season || seasonNum);
          const eNum = Number(card?.dataset.episode || 1);
          const epLabel = card?.dataset.epLabel || `Сезон ${sNum}, Серия ${eNum}`;
          Player.mount(playerMount, {
            item,
            trailerKey,
            seasonNumber: sNum,
            episodeNumber: eNum,
            episodeLabel: epLabel
          });
          document.getElementById("player-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });
    }

    renderSeasonTabs();
    loadEpisodes(currentSeason);
  }

  return { render };
})();
