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
