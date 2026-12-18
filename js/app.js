window.GadCinema = window.GadCinema || {};

window.GadCinema.App = (() => {
  const { Storage, Search, Router, UI } = window.GadCinema;

  function updateCollectionBadge() {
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
    const mobileBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-nav-drawer");
    mobileBtn?.addEventListener("click", () => {
      drawer.hidden = !drawer.hidden;
      mobileBtn.setAttribute("aria-expanded", String(!drawer.hidden));
    });
    document.getElementById("modal-close-btn")?.addEventListener("click", UI.closeModal);
    document.getElementById("modal-backdrop")?.addEventListener("click", (event) => {
      if (event.target.id === "modal-backdrop") UI.closeModal();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") UI.closeModal();
    });
    document.getElementById("app-root")?.addEventListener("click", (event) => {
      const infoButton = event.target.closest(".media-info-open-btn");
      if (infoButton) {
        event.preventDefault();
        event.stopPropagation();
        void UI.openMediaInfoModal(
          infoButton.dataset.mediaType,
          infoButton.dataset.mediaId,
          infoButton.dataset.title
        );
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
      const retryButton = event.target.closest(".media-info-retry-btn");
      if (retryButton) {
        event.preventDefault();
        void UI.openMediaInfoModal(
          retryButton.dataset.mediaType,
          retryButton.dataset.mediaId,
          retryButton.dataset.title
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
