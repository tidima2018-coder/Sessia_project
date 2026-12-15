/* ==========================================================================
   GadCinema — Application Bootstrap, Header Events & Global State Sync
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.App = (function () {
  const { Storage, API, UI, Search, Router } = window.GadCinema;

  function updateCollectionBadge() {
    const badge = document.getElementById("collection-count-badge");
    if (!badge) return;
    const counts = Storage.getCollectionCounts();
    if (counts.totalUnique > 0) {
      badge.textContent = String(counts.totalUnique);
      badge.hidden = false;
    } else {
      badge.hidden = true;
    }
  }

  function updateApiStatusBanner(detail) {
    const bar = document.getElementById("api-status-bar");
    const textEl = document.getElementById("api-status-text");
    if (!bar || !textEl) return;

    const settings = Storage.getSettings();
    if (detail.mode === "live" || settings.bannerDismissed) {
      bar.hidden = true;
      return;
    }

    bar.hidden = false;
    textEl.innerHTML = detail.mode === "error_fallback"
      ? `<strong>Резервный режим:</strong> ${UI.escapeHtml(detail.message)}`
      : `<strong>Демо-каталог реальных фильмов:</strong> подключите бесплатный ключ TMDB API в настройках, чтобы открыть доступ ко всей базе из 10 000+ фильмов и сериалов.`;
  }

  function initHeaderInteractions() {
    const header = document.getElementById("site-header");
    window.addEventListener("scroll", () => {
      header?.classList.toggle("scrolled", window.scrollY > 18);
    }, { passive: true });

    document.getElementById("settings-btn")?.addEventListener("click", UI.openSettingsModal);
    document.getElementById("footer-settings-btn")?.addEventListener("click", UI.openSettingsModal);
    document.getElementById("api-banner-connect-btn")?.addEventListener("click", UI.openSettingsModal);

    document.getElementById("profile-btn")?.addEventListener("click", UI.openProfileModal);
    document.getElementById("footer-profile-btn")?.addEventListener("click", UI.openProfileModal);

    document.getElementById("api-banner-dismiss-btn")?.addEventListener("click", () => {
      Storage.saveSettings({ bannerDismissed: true });
      const bar = document.getElementById("api-status-bar");
      if (bar) bar.hidden = true;
    });

    // Mobile drawer
    const mobileBtn = document.getElementById("mobile-menu-btn");
    const mobileDrawer = document.getElementById("mobile-nav-drawer");
    mobileBtn?.addEventListener("click", () => {
      if (!mobileDrawer) return;
      const nextHidden = !mobileDrawer.hidden;
      mobileDrawer.hidden = nextHidden;
      mobileBtn.setAttribute("aria-expanded", String(!nextHidden));
    });

    // Modal close handlers
    document.getElementById("modal-close-btn")?.addEventListener("click", UI.closeModal);
    document.getElementById("modal-backdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "modal-backdrop") UI.closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") UI.closeModal();
    });

    // Offline / Online listeners
    window.addEventListener("offline", () => {
      UI.showToast("Нет подключения к интернету — используется локальный каталог и LocalStorage.", "error");
    });
    window.addEventListener("online", () => {
      UI.showToast("Подключение к интернету восстановлено.", "success");
    });
  }

  function bootstrap() {
    initHeaderInteractions();
    Search.init();
    updateCollectionBadge();

    window.addEventListener("gadcinema:collection-updated", updateCollectionBadge);
    window.addEventListener("gadcinema:api-status", (e) => updateApiStatusBanner(e.detail));

    // Initial API banner check
    if (!API.hasLiveCredentials()) {
      updateApiStatusBanner({
        mode: "demo",
        message: ""
      });
    }

    Router.init();
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
  return { bootstrap };
})();
