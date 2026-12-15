/* ==========================================================================
   GadCinema — Configuration, Constants & Open-License Video Config
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.Config = {
  APP_NAME: "GadCinema",
  TMDB_API_BASE: "https://api.themoviedb.org/3",
  TMDB_IMG_BASE: "https://image.tmdb.org/t/p",

  // Status definitions (mutually exclusive)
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
    { id: "favorites", label: "Избранное" }
  ],

  // TMDB Genre maps (Movie + TV unified & specific)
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

  // 13 required Home shelves
  HOME_SHELVES: [
    { id: "popular-movies", title: "Популярные фильмы", subtitle: "Выбор зрителей прямо сейчас", endpoint: "movie/popular", mediaType: "movie", catalogLink: "#/catalog?type=movie&sort=popularity.desc" },
    { id: "popular-tv", title: "Популярные сериалы", subtitle: "Захватывающие истории на несколько вечеров", endpoint: "tv/popular", mediaType: "tv", catalogLink: "#/catalog?type=tv&sort=popularity.desc" },
    { id: "new-releases", title: "Новинки", subtitle: "Свежие кинопремьеры и актуальные релизы", endpoint: "movie/now_playing", mediaType: "movie", catalogLink: "#/catalog?type=movie&sort=primary_release_date.desc" },
    { id: "top-rated", title: "Высокий рейтинг", subtitle: "Признанная классика и шедевры", endpoint: "movie/top_rated", mediaType: "movie", catalogLink: "#/catalog?type=movie&sort=vote_average.desc" },
    { id: "action", title: "Боевики", subtitle: "Динамика, трюки и адреналин", endpoint: "discover/movie", params: { with_genres: "28" }, mediaType: "movie", catalogLink: "#/catalog?type=movie&genre=28" },
    { id: "comedy", title: "Комедии", subtitle: "Лёгкое настроение и остроумие", endpoint: "discover/movie", params: { with_genres: "35" }, mediaType: "movie", catalogLink: "#/catalog?type=movie&genre=35" },
    { id: "drama", title: "Драмы", subtitle: "Глубокие характеры и сильные эмоции", endpoint: "discover/movie", params: { with_genres: "18" }, mediaType: "movie", catalogLink: "#/catalog?type=movie&genre=18" },
    { id: "thriller", title: "Триллеры", subtitle: "Напряжение до финальных титров", endpoint: "discover/movie", params: { with_genres: "53" }, mediaType: "movie", catalogLink: "#/catalog?type=movie&genre=53" },
    { id: "scifi", title: "Фантастика", subtitle: "Космос, будущее и технологии", endpoint: "discover/movie", params: { with_genres: "878" }, mediaType: "movie", catalogLink: "#/catalog?type=movie&genre=878" },
    { id: "adventure", title: "Приключения", subtitle: "Дальние дороги и открытия", endpoint: "discover/movie", params: { with_genres: "12" }, mediaType: "movie", catalogLink: "#/catalog?type=movie&genre=12" },
    { id: "actor-dicaprio", title: "Фильмы с Леонардо ДиКаприо", subtitle: "Культовые роли лауреата «Оскара»", endpoint: "discover/movie", params: { with_cast: "6193", sort_by: "popularity.desc" }, personId: 6193, mediaType: "movie" },
    { id: "actor-pitt", title: "Фильмы с Брэдом Питтом", subtitle: "От криминальных драм до боевиков", endpoint: "discover/movie", params: { with_cast: "287", sort_by: "popularity.desc" }, personId: 287, mediaType: "movie" },
    { id: "actor-wahlberg", title: "Фильмы с Марком Уолбергом", subtitle: "Экшен, драмы и криминальные истории", endpoint: "discover/movie", params: { with_cast: "13240", sort_by: "popularity.desc" }, personId: 13240, mediaType: "movie" }
  ],

  // Collections taxonomy for Detail page & Catalog filters
  CURATED_COLLECTIONS: [
    { id: "youth", label: "Для молодёжи", genres: [28, 12, 35, 878, 10759], minRating: 6.5 },
    { id: "family", label: "Для семейного просмотра", genres: [10751, 16, 12, 14, 35], minRating: 6.5 },
    { id: "evening", label: "На вечер", genres: [18, 53, 35, 80, 9648], minRating: 7.0 },
    { id: "true_story", label: "По реальным событиям", genres: [36, 18, 80, 10752], minRating: 7.2 },
    { id: "scifi", label: "Для любителей фантастики", genres: [878, 14, 10765], minRating: 6.8 }
  ],

  // Roulette moods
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
   * Legal Open-License Video Sources Configuration
   * ------------------------------------------------
   * Вы можете подключить собственные прямые ссылки на MP4/HLS для любых TMDB ID
   * в разделе customTitles. По умолчанию для демонстрации HTML5-плеера используются
   * открытые демонстрационные ролики с лицензией Creative Commons (Blender / Google Sample).
   * Если для конкретного фильма видеофайл не подключён, плеер честно сообщает об этом
   * и предлагает посмотреть официальный трейлер или запустить открытый демо-ролик.
   */
  VIDEO_SOURCES_CONFIG: {
    customTitles: {
      // Пример: "movie:27205": { label: "...", sources: { "720p": "...", "1080p": "..." }, audioTracks: [...] }
    },
    openLicenseSamples: [
      {
        id: "sintel",
        title: "Sintel (Blender Open Movie — CC BY 3.0)",
        note: "Открытый короткометражный фильм Blender Foundation с несколькими разрешениями",
        sources: {
          "360p": "https://media.w3.org/2010/05/sintel/trailer.mp4",
          "480p": "https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4",
          "720p": "https://download.blender.org/durian/trailer/sintel_trailer-720p.mp4",
          "1080p": "https://download.blender.org/durian/trailer/sintel_trailer-1080p.mp4"
        },
        audioTracks: [
          { id: "orig-en", label: "English (Original Stereo)" }
        ]
      },
      {
        id: "big-buck-bunny",
        title: "Big Buck Bunny (Blender Foundation — CC BY 3.0)",
        note: "Открытый анимационный фильм для тестирования воспроизведения и перемотки",
        sources: {
          "480p": "https://media.w3.org/2010/05/bunny/trailer.mp4",
          "720p": "https://media.w3.org/2010/05/bunny/movie.mp4"
        },
        audioTracks: [
          { id: "orig", label: "Original Stereo" }
        ]
      },
      {
        id: "flower-cc0",
        title: "Nature Short (MDN CC0 Public Domain)",
        note: "Демонстрационное видео в общественном достоянии (CC0)",
        sources: {
          "480p": "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
        },
        audioTracks: [
          { id: "orig", label: "Ambient Track" }
        ]
      }
    ]
  }
};
