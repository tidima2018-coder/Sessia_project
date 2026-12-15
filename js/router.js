/* ==========================================================================
   GadCinema — Hash-based SPA Router
   Routes:
     #/                   -> Home
     #/catalog            -> Catalog
     #/collection         -> My Collection
     #/roulette           -> Kinoroulette
     #/search?q=...       -> Search Results
     #/movie/:id          -> Movie Detail
     #/tv/:id             -> Series Detail
     #/person/:id         -> Person Detail
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.Router = (function () {
  const { Home, Catalog, Collection, Roulette, Search, Detail, Person, Player } = window.GadCinema;

  function parseHash() {
    const raw = window.location.hash || "#/";
    const withoutHash = raw.startsWith("#") ? raw.slice(1) : raw;
    const [pathPart, queryPart = ""] = withoutHash.split("?");
    const cleanPath = pathPart.startsWith("/") ? pathPart : `/${pathPart}`;
    const segments = cleanPath.split("/").filter(Boolean);
    const params = new URLSearchParams(queryPart);
    return { cleanPath, segments, params };
  }

  function updateActiveNav(routeName) {
    document.querySelectorAll(".nav-link, .mobile-nav-link").forEach((link) => {
      link.classList.toggle("active", link.dataset.route === routeName);
    });
  }

  async function resolveRoute() {
    const root = document.getElementById("app-root");
    if (!root) return;

    Player.destroy();
    Home.destroy();

    const { segments, params } = parseHash();
    const head = segments[0] || "";

    // Close mobile menu on navigation
    const mobileDrawer = document.getElementById("mobile-nav-drawer");
    const mobileBtn = document.getElementById("mobile-menu-btn");
    if (mobileDrawer && !mobileDrawer.hidden) {
      mobileDrawer.hidden = true;
      mobileBtn?.setAttribute("aria-expanded", "false");
    }

    window.scrollTo({ top: 0, behavior: "auto" });

    if (head === "" || head === "home") {
      updateActiveNav("home");
      await Home.render(root, params);
    } else if (head === "catalog") {
      updateActiveNav("catalog");
      await Catalog.render(root, params);
    } else if (head === "collection") {
      updateActiveNav("collection");
      Collection.render(root, params);
    } else if (head === "roulette") {
      updateActiveNav("roulette");
      Roulette.render(root, params);
    } else if (head === "search") {
      updateActiveNav("");
      await Search.renderSearchPage(root, params);
    } else if ((head === "movie" || head === "tv") && segments[1]) {
      updateActiveNav("");
      await Detail.render(root, params, { mediaType: head, id: segments[1] });
    } else if (head === "person" && segments[1]) {
      updateActiveNav("");
      await Person.render(root, params, { id: segments[1] });
    } else {
      updateActiveNav("home");
      await Home.render(root, params);
    }
  }

  function init() {
    window.addEventListener("hashchange", resolveRoute);
    resolveRoute();
  }

  function refreshCurrent() {
    resolveRoute();
  }

  return { init, refreshCurrent };
})();
