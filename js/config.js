/* ==========================================================================
   GadCinema — Configuration, Catalog Shelves & Per-Title Video Registry
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.Config = {
  APP_NAME: "GadCinema",
  // Optional key for static hosting only; prefer the private server-side proxy.
  TMDB_API_KEY: "",
  TMDB_API_BASE: "https://api.themoviedb.org/3",
  TMDB_IMG_BASE: "https://image.tmdb.org/t/p",

  WATCH_STATUSES: [
    { id: "planned", label: "Буду смотреть" },
    { id: "watching", label: "Смотрю" },
    { id: "watched", label: "Просмотрено" },
    { id: "dropped", label: "Бросил" },
    { id: "none", label: "Не смотрел" }
  ],

  COLLECTION_TABS: [
    { id: "planned", label: "Буду смотреть" },
    { id: "watching", label: "Смотрю" },
    { id: "watched", label: "Просмотрено" },
    { id: "dropped", label: "Бросил" },
    { id: "rated", label: "Оценено" },
    { id: "favorites", label: "Избранное" }
  ],

  GENRES_RU: {
    28: "Боевик",
    12: "Приключения",
    16: "Мультфильм",
    35: "Комедия",
    80: "Криминал",
    99: "Документальный",
    18: "Драма",
    10751: "Семейный",
    14: "Фэнтези",
    36: "История",
    27: "Ужасы",
    10402: "Музыка",
    9648: "Детектив",
    10749: "Мелодрама",
    878: "Фантастика",
    10770: "Телефильм",
    53: "Триллер",
    10752: "Военный",
    37: "Вестерн",
    10759: "Экшен и приключения",
    10762: "Детский",
    10763: "Новости",
    10764: "Реалити",
    10765: "Фантастика и фэнтези",
    10766: "Мыльная опера",
    10767: "Ток-шоу",
    10768: "Война и политика"
  },

  COUNTRY_RU: {
    US: "США",
    GB: "Великобритания",
    CA: "Канада",
    FR: "Франция",
    DE: "Германия",
    JP: "Япония",
    KR: "Южная Корея",
    RU: "Россия",
    IT: "Италия",
    ES: "Испания",
    AU: "Австралия",
    NZ: "Новая Зеландия",
    SE: "Швеция",
    DK: "Дания",
    IN: "Индия",
    CN: "Китай"
  },

  HOME_SHELVES: [
    { id: "popular-movies", title: "Популярные фильмы", subtitle: "Главные кинохиты прямо сейчас", endpoint: "movie/popular", mediaType: "movie", minItems: 24, catalogLink: "#/catalog?type=movie&sort=popularity.desc" },
    { id: "popular-tv", title: "Популярные сериалы", subtitle: "Захватывающие сериалы со всего мира", endpoint: "tv/popular", mediaType: "tv", minItems: 24, catalogLink: "#/catalog?type=tv&sort=popularity.desc" },
    { id: "now-playing", title: "Свежие релизы", subtitle: "Недавно вышедшие фильмы из офлайн-каталога", endpoint: "movie/now_playing", mediaType: "movie", minItems: 20, catalogLink: "#/catalog?type=movie&sort=primary_release_date.desc" },
    { id: "upcoming", title: "Ожидаемые фильмы", subtitle: "Скоро на больших экранах", endpoint: "movie/upcoming", mediaType: "movie", minItems: 20, catalogLink: "#/catalog?type=movie&sort=primary_release_date.desc" },
    { id: "top-rated", title: "Высокий рейтинг", subtitle: "Признанные шедевры по оценкам зрителей", endpoint: "movie/top_rated", mediaType: "movie", minItems: 24, catalogLink: "#/catalog?type=movie&sort=vote_average.desc" },
    { id: "action", title: "Популярные боевики", subtitle: "Динамика, трюки и адреналин", endpoint: "discover/movie", params: { with_genres: "28", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 20, catalogLink: "#/catalog?type=movie&genre=28" },
    { id: "comedy", title: "Комедии", subtitle: "Лёгкое настроение и юмор", endpoint: "discover/movie", params: { with_genres: "35", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 20, catalogLink: "#/catalog?type=movie&genre=35" },
    { id: "scifi", title: "Фантастика", subtitle: "Космос, будущее и технологии", endpoint: "discover/movie", params: { with_genres: "878", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 20, catalogLink: "#/catalog?type=movie&genre=878" },
    { id: "thriller", title: "Триллеры", subtitle: "Напряжение до финальных титров", endpoint: "discover/movie", params: { with_genres: "53", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 20, catalogLink: "#/catalog?type=movie&genre=53" },
    { id: "drama", title: "Драмы", subtitle: "Глубокие характеры и сильные эмоции", endpoint: "discover/movie", params: { with_genres: "18", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 20, catalogLink: "#/catalog?type=movie&genre=18" },
    { id: "horror", title: "Ужасы", subtitle: "Мистика, саспенс и острые ощущения", endpoint: "discover/movie", params: { with_genres: "27", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 20, catalogLink: "#/catalog?type=movie&genre=27" },
    { id: "adventure", title: "Приключения", subtitle: "Дальние дороги и открытия", endpoint: "discover/movie", params: { with_genres: "12", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 20, catalogLink: "#/catalog?type=movie&genre=12" },
    { id: "documentary", title: "Документальные фильмы", subtitle: "Реальные истории и исследования", endpoint: "discover/movie", params: { with_genres: "99", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 20, catalogLink: "#/catalog?type=movie&genre=99" },
    { id: "tv-drama", title: "Драматические сериалы", subtitle: "Лучшие многосерийные драмы", endpoint: "discover/tv", params: { with_genres: "18", sort_by: "popularity.desc" }, mediaType: "tv", minItems: 20, catalogLink: "#/catalog?type=tv&genre=18" },
    { id: "tv-scifi", title: "Фантастические сериалы", subtitle: "Фэнтези и научная фантастика", endpoint: "discover/tv", params: { with_genres: "10765", sort_by: "popularity.desc" }, mediaType: "tv", minItems: 20, catalogLink: "#/catalog?type=tv&genre=10765" },
    { id: "era-2020s", title: "Новое кино 2020-х", subtitle: "Лучшие фильмы последних лет", endpoint: "discover/movie", params: { "primary_release_date.gte": "2020-01-01", sort_by: "popularity.desc", "vote_count.gte": "100" }, mediaType: "movie", minItems: 20, catalogLink: "#/catalog?type=movie&sort=primary_release_date.desc" },
    { id: "crime", title: "Криминальные фильмы", subtitle: "Большие аферы и сложные расследования", endpoint: "discover/movie", params: { with_genres: "80", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 24, catalogLink: "#/catalog?type=movie&genre=80" },
    { id: "mystery", title: "Детективы", subtitle: "Тайны, улики и неожиданные развязки", endpoint: "discover/movie", params: { with_genres: "9648", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 24, catalogLink: "#/catalog?type=movie&genre=9648" },
    { id: "romance", title: "Мелодрамы", subtitle: "Истории о любви и отношениях", endpoint: "discover/movie", params: { with_genres: "10749", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 24, catalogLink: "#/catalog?type=movie&genre=10749" },
    { id: "war", title: "Военные фильмы", subtitle: "События и судьбы на фоне войн", endpoint: "discover/movie", params: { with_genres: "10752", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 24, catalogLink: "#/catalog?type=movie&genre=10752" },
    { id: "history", title: "Исторические фильмы", subtitle: "Эпохи, личности и переломные события", endpoint: "discover/movie", params: { with_genres: "36", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 24, catalogLink: "#/catalog?type=movie&genre=36" },
    { id: "anime", title: "Аниме", subtitle: "Анимационные истории из Японии", endpoint: "discover/movie", params: { with_genres: "16", with_original_language: "ja", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 24, catalogLink: "#/catalog?type=movie&genre=16" },
    { id: "animation", title: "Мультфильмы", subtitle: "Анимация для любого возраста", endpoint: "discover/movie", params: { with_genres: "16", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 24, catalogLink: "#/catalog?type=movie&genre=16" },
    { id: "family", title: "Семейное кино", subtitle: "Фильмы для совместного просмотра", endpoint: "discover/movie", params: { with_genres: "10751", sort_by: "popularity.desc" }, mediaType: "movie", minItems: 24, catalogLink: "#/catalog?type=movie&genre=10751" },
    { id: "miniseries", title: "Популярные мини-сериалы", subtitle: "Законченные истории на несколько вечеров", endpoint: "discover/tv", params: { with_genres: "18", sort_by: "popularity.desc", "vote_count.gte": "20" }, mediaType: "tv", minItems: 24, catalogLink: "#/catalog?type=tv&genre=18" },
    { id: "era-2000s", title: "Хиты 2000-х годов", subtitle: "Проверенная временем классика", endpoint: "discover/movie", params: { "primary_release_date.gte": "2000-01-01", "primary_release_date.lte": "2009-12-31", sort_by: "vote_average.desc", "vote_count.gte": "1500" }, mediaType: "movie", minItems: 20, catalogLink: "#/catalog?type=movie&sort=vote_average.desc" },
    { id: "actor-dicaprio", title: "Фильмы с Леонардо ДиКаприо", subtitle: "Культовые роли лауреата «Оскара»", endpoint: "discover/movie", params: { with_cast: "6193", sort_by: "popularity.desc" }, personId: 6193, mediaType: "movie", minItems: 20 },
    { id: "actor-pitt", title: "Фильмы с Брэдом Питтом", subtitle: "От криминальных драм до боевиков", endpoint: "discover/movie", params: { with_cast: "287", sort_by: "popularity.desc" }, personId: 287, mediaType: "movie", minItems: 20 },
    { id: "actor-wahlberg", title: "Фильмы с Марком Уолбергом", subtitle: "Экшен, драмы и криминальные истории", endpoint: "discover/movie", params: { with_cast: "13240", sort_by: "popularity.desc" }, personId: 13240, mediaType: "movie", minItems: 20 }
  ],

  CURATED_COLLECTIONS: [
    { id: "youth", label: "Для молодёжи", genres: [28, 12, 35, 878, 10759], minRating: 6.5 },
    { id: "family", label: "Для семейного просмотра", genres: [10751, 16, 12, 14, 35], minRating: 6.5 },
    { id: "evening", label: "На вечер", genres: [18, 53, 35, 80, 9648], minRating: 7.0 },
    { id: "true_story", label: "По реальным событиям", genres: [36, 18, 80, 10752, 99], minRating: 7.0 },
    { id: "scifi", label: "Для любителей фантастики", genres: [878, 14, 10765], minRating: 6.8 }
  ],

  ROULETTE_MOODS: [
    { id: "any", label: "Любое настроение", genres: [] },
    { id: "adrenaline", label: "Адреналин и экшен", genres: [28, 53, 80] },
    { id: "laugh", label: "Посмеяться и расслабиться", genres: [35, 10751] },
    { id: "think", label: "Глубокий смысл и драма", genres: [18, 9648, 36] },
    { id: "cozy", label: "Уютный вечер", genres: [10749, 12, 14, 35] },
    { id: "mindblow", label: "Фантастика и космос", genres: [878, 10765, 12] },
    { id: "chills", label: "Напряжение и мурашки", genres: [27, 53, 9648] }
  ],

  /*
   * Strict Per-Title & Per-Episode Legal Video Sources Registry
   * -----------------------------------------------------------
   * Плеер НИКОГДА не подставляет общий или чужой ролик, если для конкретного
   * фильма или серии нет проверенного источника.
   * Формат ключей:
   *   movies:   "<tmdbId>": { manifestUrl: "https://…", sources?: { "720p": "https://…" } }
   *   episodes: "<tvTmdbId>:<seasonNumber>:<episodeNumber>": { manifestUrl: "https://…" }
   * HLS/DASH manifests use adaptive quality; direct sources may list fixed qualities.
   */
  VIDEO_SOURCES_CONFIG: {
    movies: {},
    episodes: {}
  }
};
