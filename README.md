# GadCinema

GadCinema is a Russian-language movie and series catalog. It supports both static hosting and the existing Node.js server proxy, and stores the user's collection and API cache in LocalStorage. No database is required.

## Offline demonstration catalog

The app bundles a static snapshot of 4,566 movie records and 2,984 TV records with real TMDB IDs, poster paths, genres, dates, and ratings. Adult IDs were filtered against TMDB's public daily exports dated 2026-12-14. This snapshot powers category shelves, search, filters, pagination, and detail pages when the API key is empty or the API cannot be reached. Supplemental movie descriptions are from the CC BY 4.0 [CrawlFeeds TMDB sample](https://github.com/CrawlFeeds/movies-datasets). The underlying snapshot came from [mariimao/csc316-project](https://github.com/mariimao/csc316-project), which identifies TMDB/Kaggle as its data source. Descriptions and episode lists are not present for most snapshot rows, so the UI leaves those fields unavailable instead of inventing them. This is a fixed demonstration sample, not a live TMDB feed.

After merging and filtering the bundled data, the app exposes 4,554 movies and 2,983 series. 1,131 records have a plot summary. The offline snapshot contains actor associations for 19 titles and no verified character names; the separate character section therefore reports unavailable until a live TMDB credits response supplies character names.

## TMDB access

Visitors never need to enter an API key. When hosted with the Node.js server, the client automatically uses its TMDB proxy; set `TMDB_API_KEY` or `TMDB_READ_TOKEN` only in the server environment (see `.env.example`). The server keeps this credential private. For static hosting without the proxy, a public TMDB API key can optionally be set in `js/config.js`, where it will be visible to visitors; never put a private read token there.

Without a TMDB credential, the app still runs from its bundled catalog and 19 verified trailer links (15 movies and 4 series). Each link was checked against the video title and the distributor or platform's official YouTube channel, then attached to its exact local TMDB ID. Live TMDB videos remain unavailable for other titles on the static host, which has no `/api/config` proxy response or public API key. Deploying the existing Node proxy with a server-side TMDB credential enables wider on-demand coverage without requiring visitors to enter a key. TMDB metadata, search, and title videos are fetched on demand and cached; the app does not fetch trailer data for every card.

TMDB provides metadata, artwork, ratings, cast, and trailer references. It does not provide full movies or grant streaming rights.

## Trailers

The “Смотреть трейлер” button on a catalog card or title page looks up the exact `movie/{id}/videos` or `tv/{id}/videos` endpoint, then accepts only an official YouTube `Trailer`. Lookups are cached per media type and TMDB ID in LocalStorage, and concurrent clicks share a request. Without a live API response, the app falls back only to a short list of verified, exact-ID trailer records; if no matching official trailer is available, it displays “Трейлер пока недоступен”. Closing the modal removes the YouTube iframe to stop playback.

## Detail galleries

Movie and TV detail pages lazily request TMDB backdrops for the exact title ID. TV pages also request stills for up to three episodes from the currently selected season. Images are deduplicated by TMDB file path, cached with the API response in LocalStorage, loaded lazily, and open at original resolution in a modal. The “Видео и моменты” section only includes official YouTube trailers, teasers, clips, and featurettes returned for that same title; it is omitted when TMDB has no matching videos.

## Video

No movie or series video files are stored in this project. The player only accepts HTTPS sources explicitly registered for the exact TMDB movie ID or TV episode key in `Config.VIDEO_SOURCES_CONFIG` (`js/config.js`). The registry is empty by default. Direct sources can list fixed qualities; HLS/DASH manifests use Shaka Player. A missing or failed full-video source produces “Полное видео временно недоступно”; a trailer is offered as a separate action. Register a stream only after confirming its provider and rights.

The HTML5 controls support playback, pause, seeking, volume, and fullscreen. LocalStorage stores favorites, watch statuses, personal ratings, reviews, profile, history, and playback progress on the current browser/device. There is no cloud synchronization.

The project retains its hash router, filters, paginated catalog and search, title and actor pages, TV seasons/episodes, roulette, local collections, and responsive styling.
