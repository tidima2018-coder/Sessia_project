window.GadCinema = window.GadCinema || {};

window.GadCinema.App = (() => {
  const { Storage, Search, Router, UI } = window.GadCinema;

  function updateCollectionButtons() {
    const collection = Storage.getCollectionMap();
    document.querySelectorAll(".card-collection-btn").forEach((button) => {
      const key = `${button.dataset.mediaType === "tv" ? "tv" : "movie"}:${Number(button.dataset.mediaId)}`;
      const state = collection[key];
      const saved = Boolean(state && (state.status !== "none" || state.favorite));
      button.disabled = saved;
      button.setAttribute("aria-pressed", String(saved));
      button.textContent = saved ? "В коллекции" : "Сохранить";
    });
    document.querySelectorAll(".card-favorite-btn").forEach((button) => {
      const key = `${button.dataset.mediaType === "tv" ? "tv" : "movie"}:${Number(button.dataset.mediaId)}`;
      const favorite = Boolean(collection[key]?.favorite);
      button.setAttribute("aria-pressed", String(favorite));
      button.setAttribute("aria-label", favorite ? "Убрать из избранного" : "Добавить в избранное");
      button.title = favorite ? "Убрать из избранного" : "В избранное";
      button.textContent = favorite ? "♥" : "♡";
    });
  }

  function snapshotFromCardData(dataset) {
    return {
      id: Number(dataset.mediaId),
      mediaType: dataset.mediaType,
      title: dataset.title || "Без названия",
      overview: dataset.overview || "",
      posterPath: dataset.posterPath || "",
      backdropPath: dataset.backdropPath || "",
      releaseDate: dataset.releaseDate || "",
      voteAverage: Number(dataset.voteAverage) || 0,
      genreIds: dataset.genreIds
        ? dataset.genreIds.split(",").map(Number).filter(Number.isFinite)
        : [],
      countries: dataset.countries ? dataset.countries.split(",") : [],
      runtime: Number(dataset.runtime) || null,
      seasonsCount: Number(dataset.seasonsCount) || null
    };
  }

  function updateCollectionBadge() {
    updateCollectionButtons();
    const badge = document.getElementById("collection-count-badge");
    if (!badge) return;
    const count = Storage.getCollectionCounts().totalUnique;
    badge.textContent = String(count);
    badge.hidden = count === 0;
  }

  function init() {
    window.addEventListener("scroll", () => {
      document.getElementById("site-header")?.classList.toggle("scrolled", scrollY > 18);
    }, { passive: true });

    document.getElementById("footer-profile-btn")?.addEventListener("click", () => UI.openProfileModal());
    document.getElementById("header-profile-btn")?.addEventListener("click", () => UI.openProfileModal());
    document.getElementById("mobile-profile-btn")?.addEventListener("click", () => UI.openProfileModal());
    const mobileBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-nav-drawer");
    mobileBtn?.addEventListener("click", () => {
      drawer.hidden = !drawer.hidden;
      mobileBtn.setAttribute("aria-expanded", String(!drawer.hidden));
    });
    document.addEventListener("click", (event) => {
      if (!drawer || drawer.hidden || drawer.contains(event.target) || mobileBtn?.contains(event.target)) return;
      drawer.hidden = true;
      mobileBtn?.setAttribute("aria-expanded", "false");
    });
    document.getElementById("modal-close-btn")?.addEventListener("click", UI.closeModal);
    document.getElementById("modal-backdrop")?.addEventListener("click", (event) => {
      if (event.target.id === "modal-backdrop") UI.closeModal();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        UI.closeModal();
        if (drawer && !drawer.hidden) {
          drawer.hidden = true;
          mobileBtn?.setAttribute("aria-expanded", "false");
          mobileBtn?.focus();
        }
      }
    });
    document.getElementById("app-root")?.addEventListener("click", (event) => {
      const infoButton = event.target.closest(".media-info-open-btn");
      if (infoButton) {
        event.preventDefault();
        event.stopPropagation();
        void UI.openMediaInfoModal(
          infoButton.dataset.mediaType,
          infoButton.dataset.mediaId,
          infoButton.dataset.title,
          infoButton.dataset.overview
        );
        return;
      }

      const favoriteButton = event.target.closest(".card-favorite-btn");
      if (favoriteButton) {
        event.preventDefault();
        event.stopPropagation();
        const card = favoriteButton.closest(".media-card, .kinogo-card");
        const collectionButton = card?.querySelector(".card-collection-btn");
        const snapshot = collectionButton ? snapshotFromCardData(collectionButton.dataset) : undefined;
        const saved = Storage.toggleFavorite(
          favoriteButton.dataset.mediaType,
          favoriteButton.dataset.mediaId,
          snapshot
        );
        if (!saved.persisted) {
          UI.showToast("Не удалось обновить избранное. Проверьте доступность хранилища браузера.", "error");
          return;
        }
        UI.showToast(saved.favorite ? "Добавлено в избранное." : "Удалено из избранного.", "success");
        return;
      }

      const collectionButton = event.target.closest(".card-collection-btn");
      if (collectionButton) {
        event.preventDefault();
        event.stopPropagation();
        if (collectionButton.disabled) return;
        const snapshot = snapshotFromCardData(collectionButton.dataset);
        const saved = Storage.setWatchStatus(snapshot.mediaType, snapshot.id, "planned", snapshot);
        if (!saved.persisted || Storage.getItemState(snapshot.mediaType, snapshot.id).status !== "planned") {
          UI.showToast("Не удалось сохранить произведение в коллекции.", "error");
          return;
        }
        UI.showToast(`«${snapshot.title}» добавлен в список «Буду смотреть».`, "success");
        return;
      }

      const button = event.target.closest(".card-trailer-btn, #detail-trailer-btn");
      if (!button) return;
      event.preventDefault();
      event.stopPropagation();
      void UI.playTitleTrailer({
        mediaType: button.dataset.mediaType || button.closest("[data-type]")?.dataset.type,
        id: button.dataset.mediaId || button.closest("[data-id]")?.dataset.id,
        title: button.dataset.title || button.closest("[data-title]")?.dataset.title || "Произведение",
        knownVideos: button.dataset.trailerKey
          ? [{ site: "YouTube", type: "Trailer", official: true, key: button.dataset.trailerKey }]
          : [],
        button
      });
    });
    document.getElementById("modal-body")?.addEventListener("click", (event) => {
      const videoChoice = event.target.closest(".official-video-choice");
      if (videoChoice) {
        event.preventDefault();
        UI.playOfficialVideo(videoChoice.dataset.videoKey, videoChoice.dataset.videoTitle);
        return;
      }

      const retryButton = event.target.closest(".media-info-retry-btn");
      if (retryButton) {
        event.preventDefault();
        void UI.openMediaInfoModal(
          retryButton.dataset.mediaType,
          retryButton.dataset.mediaId,
          retryButton.dataset.title,
          retryButton.dataset.overview
        );
        return;
      }

      const trailerButton = event.target.closest(".media-info-trailer-btn");
      if (trailerButton) {
        event.preventDefault();
        void UI.playMediaInfoTrailer(trailerButton);
        return;
      }

      const collectionButton = event.target.closest(".media-info-collection-btn");
      if (collectionButton) {
        event.preventDefault();
        UI.addMediaInfoItemToCollection(collectionButton);
      }
    });
    window.addEventListener("gadcinema:collection-updated", updateCollectionBadge);
    Search.init();
  }

  async function bootstrap() {
    init();
    updateCollectionBadge();
    Router.init();
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
  return { bootstrap };
})();
