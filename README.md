# GadCinema

GadCinema is a static Russian-language movie and series catalog. It uses the TMDB client API directly from the browser and stores the user's collection and API cache in LocalStorage. No database or application backend is required.

## Offline demonstration catalog

The app bundles a static snapshot of 4,566 movie records and 2,984 TV records with real TMDB IDs, poster paths, genres, dates, and ratings. Adult IDs were filtered against TMDB's public daily exports dated 2026-12-14. This snapshot powers category shelves, search, filters, pagination, and detail pages when the API key is empty or the API cannot be reached. Supplemental movie descriptions are from the CC BY 4.0 [CrawlFeeds TMDB sample](https://github.com/CrawlFeeds/movies-datasets). The underlying snapshot came from [mariimao/csc316-project](https://github.com/mariimao/csc316-project), which identifies TMDB/Kaggle as its data source. Descriptions and episode lists are not present for most snapshot rows, so the UI leaves those fields unavailable instead of inventing them. This is a fixed demonstration sample, not a live TMDB feed.

## Set up TMDB once

Create a TMDB API key in your TMDB account, then set `TMDB_API_KEY` in `js/config.js`. The key is a public client credential: visitors can inspect it in browser network requests. Do not use a private read token here. TMDB metadata, posters, ratings, search, credits, and per-title trailers require a valid key and a static host that permits browser requests to TMDB.

Open `index.html` through any static web host. With the key configured, catalog pages load on demand from TMDB; movies and series use separate discovery endpoints and items are deduplicated by media type and TMDB ID. Search uses TMDB's multi-search API. Results and detail requests are cached in LocalStorage, including expired entries as an offline fallback. TMDB paginates discovery results (normally 20 per page); browse or search additional pages rather than downloading the whole catalog at startup.

TMDB provides metadata, artwork, ratings, cast, and trailer references. It does not provide full movies or grant streaming rights. A trailer is selected only from the Videos response for the exact movie/TV ID. If none is available, the detail page says “Трейлер недоступен”.

## Detail galleries

Movie and TV detail pages lazily request TMDB backdrops for the exact title ID. TV pages also request stills for up to three episodes from the currently selected season. Images are deduplicated by TMDB file path, cached with the API response in LocalStorage, loaded lazily, and open at original resolution in a modal. The “Видео и моменты” section only includes official YouTube trailers, teasers, clips, and featurettes returned for that same title; it is omitted when TMDB has no matching videos.

## Video

No movie or series video files are stored in this project. The player only accepts HTTPS sources explicitly registered for the exact TMDB movie ID or TV episode key in `Config.VIDEO_SOURCES_CONFIG` (`js/config.js`). The registry is empty by default. Direct sources can list fixed qualities; HLS/DASH manifests use Shaka Player. A missing or failed full-video source produces “Полное видео временно недоступно”; a trailer is offered as a separate action. Register a stream only after confirming its provider and rights.

The HTML5 controls support playback, pause, seeking, volume, and fullscreen. LocalStorage stores favorites, watch statuses, personal ratings, reviews, profile, history, and playback progress on the current browser/device. There is no cloud synchronization.

The project retains its hash router, filters, paginated catalog and search, title and actor pages, TV seasons/episodes, roulette, local collections, and responsive styling.
