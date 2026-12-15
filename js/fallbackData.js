/* ==========================================================================
   GadCinema — Verified Real-Metadata Demo Catalog (Offline / No-Key Fallback)
   Contains real TMDB IDs, real titles (RU/EN), real release dates, genres,
   actors, directors, seasons/episodes, and official YouTube trailer keys.
   Used automatically when the server or network is unavailable.
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.FallbackData = (function () {
  const PEOPLE = {
    6193: {
      id: 6193,
      name: "Леонардо ДиКаприо",
      originalName: "Leonardo DiCaprio",
      known_for_department: "Acting",
      birthday: "1974-11-11",
      place_of_birth: "Лос-Анджелес, Калифорния, США",
      profile_path: "/wo2hJpn04vbtmh0B9utCFdsQhxM.jpg",
      biography: "Американский актёр, продюсер и общественный деятель. Лауреат премии «Оскар» за главную роль в фильме «Выживший», обладатель премий BAFTA, «Золотой глобус» и «Серебряный медведь». Известен многолетним сотрудничеством с режиссёрами Мартином Скорсезе и Кристофером Ноланом."
    },
    287: {
      id: 287,
      name: "Брэд Питт",
      originalName: "Brad Pitt",
      known_for_department: "Acting",
      birthday: "1963-12-18",
      place_of_birth: "Шони, Оклахома, США",
      profile_path: "/cckcYc2v0yh1tc9QjRelptcOBko.jpg",
      biography: "Американский актёр и кинопродюсер. Обладатель двух премий «Оскар» (как продюсер фильма «12 лет рабства» и за лучшую мужскую роль второго плана в фильме «Однажды в... Голливуде»). Снялся в культовых картинах «Бойцовский клуб», «Семь», «Бесславные ублюдки» и «Одиннадцать друзей Оушена»."
    },
    13240: {
      id: 13240,
      name: "Марк Уолберг",
      originalName: "Mark Wahlberg",
      known_for_department: "Acting",
      birthday: "1971-06-05",
      place_of_birth: "Бостон, Массачусетс, США",
      profile_path: "/bTEFpaWd7A6AZVWOqKKBWzKEUe8.jpg",
      biography: "Американский актёр, продюсер и филантроп. Номинант на премию «Оскар» за роль в криминальной драме Мартина Скорсезе «Отступники» и как продюсер фильма «Боец». Известен ролями в фильмах «Стрелок», «Уцелевший», «Ограбление по-итальянски» и «Третий лишний»."
    },
    85: {
      id: 85,
      name: "Джонни Депп",
      originalName: "Johnny Depp",
      known_for_department: "Acting",
      birthday: "1963-06-09",
      place_of_birth: "Оуэнсборо, Кентукки, США",
      profile_path: "/ilPBHd3r3ahlipNQtjr4E3G04jJ.jpg",
      biography: "Американский актёр, кинорежиссёр и музыкант. Трёхкратный номинант на премию «Оскар» и лауреат «Золотого глобуса». Прославился благодаря ролям капитана Джека Воробья в серии фильмов «Пираты Карибского моря», Эдварда Руки-ножницы, Вилли Вонки и Суини Тодда."
    },
    6384: {
      id: 6384,
      name: "Киану Ривз",
      originalName: "Keanu Reeves",
      known_for_department: "Acting",
      birthday: "1964-09-02",
      place_of_birth: "Бейрут, Ливан",
      profile_path: "/4D0PpNI0kmP58hgrwGC3wCjxhnm.jpg",
      biography: "Канадский актёр, кинопродюсер и музыкант. Исполнитель культовых ролей Нео в трилогии «Матрица», Джона Уика в одноимённой экшен-франшизе, Джона Константина и Джека Травена в боевике «Скорость»."
    },
    3223: {
      id: 3223,
      name: "Роберт Дауни-младший",
      originalName: "Robert Downey Jr.",
      known_for_department: "Acting",
      birthday: "1965-04-04",
      place_of_birth: "Нью-Йорк, США",
      profile_path: "/5qHNjhtjMD4YWH3UP0rm4tKwxCL.jpg",
      biography: "Американский актёр и продюсер. Лауреат премии «Оскар» за роль Льюиса Штрауса в фильме «Оппенгеймер». Всемирную популярность приобрёл благодаря роли Тони Старка / Железного человека в киновселенной Marvel и Шерлока Холмса в дилогии Гая Ричи."
    },
    3894: {
      id: 3894,
      name: "Кристиан Бейл",
      originalName: "Christian Bale",
      known_for_department: "Acting",
      birthday: "1974-01-30",
      place_of_birth: "Хаверфордуэст, Уэльс, Великобритания",
      profile_path: "/qCpZn2e3dimwbryLnqxZuI88PTi.jpg",
      biography: "Британский и американский актёр, лауреат премий «Оскар» и «Золотой глобус». Известен радикальными физическими трансформациями ради ролей в фильмах «Машинист», «Боец», трилогии «Тёмный рыцарь», «Престиж» и «Ford против Ferrari»."
    },
    500: {
      id: 500,
      name: "Том Круз",
      originalName: "Tom Cruise",
      known_for_department: "Acting",
      birthday: "1962-07-03",
      place_of_birth: "Сиракузы, Нью-Йорк, США",
      profile_path: "/8qBylBsQf4llkGrWR3qAsOtOU8O.jpg",
      biography: "Американский актёр и кинопродюсер, четырёхкратный номинант на премию «Оскар» и трёхкратный обладатель «Золотого глобуса». Известен исполнением сложных каскадёрских трюков без дублёров в фильмах «Миссия невыполнима» и «Топ Ган: Мэверик»."
    },
    525: {
      id: 525,
      name: "Кристофер Нолан",
      originalName: "Christopher Nolan",
      known_for_department: "Directing",
      birthday: "1970-07-30",
      place_of_birth: "Лондон, Великобритания",
      profile_path: "/xuAIuYSmsUzKlUMBFGVZaWsY3DZ.jpg",
      biography: "Британский и американский кинорежиссёр, сценарист и продюсер. Двукратный лауреат премии «Оскар» за фильм «Оппенгеймер». Автор фильмов «Начало», «Интерстеллар», «Тёмный рыцарь», «Престиж» и «Помни»."
    },
    1032: {
      id: 1032,
      name: "Мартин Скорсезе",
      originalName: "Martin Scorsese",
      known_for_department: "Directing",
      birthday: "1942-11-17",
      place_of_birth: "Нью-Йорк, США",
      profile_path: "/9U9Y5GQuWX3EZy39B8nkk4NY01S.jpg",
      biography: "Выдающийся американский кинорежиссёр, сценарист и продюсер. Лауреат премии «Оскар» за фильм «Отступники». Создатель шедевров «Славные парни», «Таксист», «Остров проклятых», «Волк с Уолл-стрит» и «Казино»."
    },
    138: {
      id: 138,
      name: "Квентин Тарантино",
      originalName: "Quentin Tarantino",
      known_for_department: "Directing",
      birthday: "1963-03-27",
      place_of_birth: "Ноксвилл, Теннесси, США",
      profile_path: "/1gjcpAa99FAOWGnrUvHEXXsRs7o.jpg",
      biography: "Американский кинорежиссёр, сценарист и актёр. Двукратный лауреат премии «Оскар» за сценарии к фильмам «Криминальное чтиво» и «Джанго освобождённый». Снял «Бесславные ублюдки» и «Однажды в... Голливуде»."
    },
    7467: {
      id: 7467,
      name: "Дэвид Финчер",
      originalName: "David Fincher",
      known_for_department: "Directing",
      birthday: "1962-08-28",
      place_of_birth: "Денвер, Колорадо, США",
      profile_path: "/tpEczFclQZeKAiCeKZZ0adRvtfz.jpg",
      biography: "Американский кинорежиссёр и продюсер, известный мрачной визуальной стилистикой и психологическими триллерами: «Семь», «Бойцовский клуб», «Зодиак», «Исчезнувшая» и «Социальная сеть»."
    },
    137427: {
      id: 137427,
      name: "Дени Вильнёв",
      originalName: "Denis Villeneuve",
      known_for_department: "Directing",
      birthday: "1967-10-03",
      place_of_birth: "Труа-Ривьер, Квебек, Канада",
      profile_path: "",
      biography: "Канадский кинорежиссёр и сценарист. Постановщик научно-фантастических блокбастеров «Дюна», «Дюна: Часть вторая», «Бегущий по лезвию 2049», «Прибытие» и триллера «Пленницы»."
    }
  };

  const TITLES = [
    {
      id: 27205,
      mediaType: "movie",
      title: "Начало",
      originalTitle: "Inception",
      releaseDate: "2010-07-16",
      genreIds: [28, 878, 12],
      countries: ["US", "GB"],
      voteAverage: 8.37,
      popularity: 165,
      runtime: 148,
      posterPath: "/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg",
      backdropPath: "/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg",
      trailerKey: "YoHD9XEInc0",
      directorId: 525,
      writer: "Кристофер Нолан",
      castIds: [6193],
      overview: "Кобб — талантливый вор, лучший из лучших в опасном искусстве извлечения: он крадёт ценные секреты из глубин подсознания во время сна, когда человеческий разум наиболее уязвим."
    },
    {
      id: 157336,
      mediaType: "movie",
      title: "Интерстеллар",
      originalTitle: "Interstellar",
      releaseDate: "2014-11-05",
      genreIds: [12, 18, 878],
      countries: ["US", "GB"],
      voteAverage: 8.44,
      popularity: 210,
      runtime: 169,
      posterPath: "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
      backdropPath: "/xJHokMbljvjADYdit5fK5VQsXEG.jpg",
      trailerKey: "zSWdZVtXT7E",
      directorId: 525,
      writer: "Джонатан Нолан, Кристофер Нолан",
      castIds: [],
      overview: "Когда засуха, пыльные бури и вымирание растений приводят человечество к продовольственному кризису, коллектив исследователей и учёных отправляется сквозь червоточину в поисках новой пригодной для жизни планеты."
    },
    {
      id: 11324,
      mediaType: "movie",
      title: "Остров проклятых",
      originalTitle: "Shutter Island",
      releaseDate: "2010-02-14",
      genreIds: [18, 53, 9648],
      countries: ["US"],
      voteAverage: 8.20,
      popularity: 122,
      runtime: 138,
      posterPath: "/4GDy0PHYX3VRXUtwK5ysFbg3kEx.jpg",
      backdropPath: "",
      trailerKey: "5iaYLCiq5RM",
      directorId: 1032,
      writer: "Лаэта Калогридис",
      castIds: [6193],
      overview: "Два американских судебных пристава отправляются на один из островов в штате Массачусетс, чтобы расследовать исчезновение пациентки клиники для умалишённых преступников."
    },
    {
      id: 106646,
      mediaType: "movie",
      title: "Волк с Уолл-стрит",
      originalTitle: "The Wolf of Wall Street",
      releaseDate: "2013-12-25",
      genreIds: [80, 18, 35],
      countries: ["US"],
      voteAverage: 8.04,
      popularity: 158,
      runtime: 180,
      posterPath: "/34m2tygAYBGqA9MXKhRDtzYd4MR.jpg",
      backdropPath: "/cWUOv3H7YFwvKeaQhoAQTLLpo9Z.jpg",
      trailerKey: "iszwuX1AK6A",
      directorId: 1032,
      writer: "Теренс Уинтер",
      castIds: [6193],
      overview: "1987 год. Джордан Белфорт становится брокером в успешном инвестиционном банке. Вскоре банк закрывается после внезапного обвала индекса Доу-Джонса, и Джордан открывает собственную фирму."
    },
    {
      id: 1422,
      mediaType: "movie",
      title: "Отступники",
      originalTitle: "The Departed",
      releaseDate: "2006-10-04",
      genreIds: [18, 53, 80],
      countries: ["US"],
      voteAverage: 8.17,
      popularity: 118,
      runtime: 151,
      posterPath: "/nT97ifVT2J1yMQmeq20Qblg61T.jpg",
      backdropPath: "",
      trailerKey: "iojhqm0JTW4",
      directorId: 1032,
      writer: "Уильям Монахан",
      castIds: [6193, 13240],
      overview: "Два лучших выпускника полицейской академии оказались по разные стороны баррикады: один из них — агент мафии в рядах правоохранительных органов, другой — «крот», внедрённый в мафию."
    },
    {
      id: 550,
      mediaType: "movie",
      title: "Бойцовский клуб",
      originalTitle: "Fight Club",
      releaseDate: "1999-10-15",
      genreIds: [18, 53],
      countries: ["US", "DE"],
      voteAverage: 8.44,
      popularity: 168,
      runtime: 139,
      posterPath: "/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg",
      backdropPath: "/hZkgoQYus5vegHoetLkCJzb17zJ.jpg",
      trailerKey: "qtRKdVHc-cE",
      directorId: 7467,
      writer: "Джим Улс",
      castIds: [287],
      overview: "Страдающий от хронической бессонницы клерк встречает загадочного торговца мылом Тайлера Дёрдена и вместе с ним основывает подпольный бойцовский клуб."
    },
    {
      id: 807,
      mediaType: "movie",
      title: "Семь",
      originalTitle: "Se7en",
      releaseDate: "1995-09-22",
      genreIds: [80, 9648, 53],
      countries: ["US"],
      voteAverage: 8.37,
      popularity: 142,
      runtime: 127,
      posterPath: "/6yoghtyTpznpBik8EngEmJskVUO.jpg",
      backdropPath: "",
      trailerKey: "znmZoVkCjpI",
      directorId: 7467,
      writer: "Эндрю Кевин Уокер",
      castIds: [287],
      overview: "Детектив Уильям Сомерсет за семь дней до пенсии вместе с молодым напарником Дэвидом Миллсом расследует серию изощрённых убийств, основанных на семи смертных грехах."
    },
    {
      id: 16869,
      mediaType: "movie",
      title: "Бесславные ублюдки",
      originalTitle: "Inglourious Basterds",
      releaseDate: "2009-08-02",
      genreIds: [18, 53, 10752],
      countries: ["US", "DE"],
      voteAverage: 8.22,
      popularity: 134,
      runtime: 153,
      posterPath: "/7sfbEnaARXDDhKm0CZ7D7uc2sbo.jpg",
      backdropPath: "",
      trailerKey: "KnrRy6kSFF0",
      directorId: 138,
      writer: "Квентин Тарантино",
      castIds: [287],
      overview: "Во время Второй мировой войны в оккупированной Франции отряд американских солдат под предводительством лейтенанта Альдо Рейна наводит ужас на офицеров Третьего рейха."
    },
    {
      id: 466272,
      mediaType: "movie",
      title: "Однажды в... Голливуде",
      originalTitle: "Once Upon a Time… in Hollywood",
      releaseDate: "2019-07-24",
      genreIds: [35, 18, 53],
      countries: ["US", "GB"],
      voteAverage: 7.44,
      popularity: 112,
      runtime: 161,
      posterPath: "/8j58iEBw9pOXFD2L0nt0ZXeHviB.jpg",
      backdropPath: "",
      trailerKey: "ELeMaP8EPAA",
      directorId: 138,
      writer: "Квентин Тарантино",
      castIds: [6193, 287],
      overview: "Лос-Анджелес, 1969 год. Известный телевизионный актёр Рик Далтон и его верный дублёр Клифф Бут пытаются найти своё место в стремительно меняющемся Голливуде."
    },
    {
      id: 7485,
      mediaType: "movie",
      title: "Стрелок",
      originalTitle: "Shooter",
      releaseDate: "2007-03-22",
      genreIds: [28, 18, 53],
      countries: ["US"],
      voteAverage: 7.12,
      popularity: 92,
      runtime: 124,
      posterPath: "/uy2trYgO8MOQfQXlvMaLhBnkUqg.jpg",
      backdropPath: "",
      trailerKey: "i63STOtAL2g",
      directorId: null,
      writer: "Джонатан Лемкин",
      castIds: [13240],
      overview: "Опытный снайпер Боб Ли Суэггер уходит в отставку, но его втягивают в заговор с покушением на президента. Оказавшись подставленным, он вынужден скрываться и искать настоящих организаторов."
    },
    {
      id: 72105,
      mediaType: "movie",
      title: "Третий лишний",
      originalTitle: "Ted",
      releaseDate: "2012-06-29",
      genreIds: [35, 14],
      countries: ["US"],
      voteAverage: 6.43,
      popularity: 88,
      runtime: 106,
      posterPath: "",
      backdropPath: "",
      trailerKey: "9fbo_pQvU7M",
      directorId: null,
      writer: "Сет Макфарлейн",
      castIds: [13240],
      overview: "Джон влюбился в красивую и успешную девушку, но у них есть одна необычная проблема — лучший друг Джона, грубоватый плюшевый медведь Тед, который ожил в детстве."
    },
    {
      id: 193756,
      mediaType: "movie",
      title: "Уцелевший",
      originalTitle: "Lone Survivor",
      releaseDate: "2013-12-24",
      genreIds: [28, 18, 10752],
      countries: ["US"],
      voteAverage: 7.45,
      popularity: 85,
      runtime: 121,
      posterPath: "",
      backdropPath: "",
      trailerKey: "yoLFk4JK_RM",
      directorId: null,
      writer: "Питер Берг",
      castIds: [13240],
      overview: "Основанная на реальных событиях история четырёх морских котиков, попавших в засаду в горах Афганистана во время разведывательной операции «Красные крылья»."
    },
    {
      id: 22,
      mediaType: "movie",
      title: "Пираты Карибского моря: Проклятие Чёрной жемчужины",
      originalTitle: "Pirates of the Caribbean: The Curse of the Black Pearl",
      releaseDate: "2003-07-09",
      genreIds: [12, 14, 28],
      countries: ["US"],
      voteAverage: 7.80,
      popularity: 152,
      runtime: 143,
      posterPath: "/z8onk7LV9Mmw6zKz4hT6pzzvmvl.jpg",
      backdropPath: "",
      trailerKey: "naQr0uTrH_s",
      directorId: null,
      writer: "Тед Эллиот, Терри Россио",
      castIds: [85],
      overview: "Жизнь харизматичного авантюриста капитана Джека Воробья меняется, когда его злейший враг капитан Барбосса похищает корабль «Чёрная жемчужина» и прекрасную Элизабет Суонн."
    },
    {
      id: 603,
      mediaType: "movie",
      title: "Матрица",
      originalTitle: "The Matrix",
      releaseDate: "1999-03-31",
      genreIds: [28, 878],
      countries: ["US", "AU"],
      voteAverage: 8.22,
      popularity: 162,
      runtime: 136,
      posterPath: "/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg",
      backdropPath: "/icmmSD4vTTDKOq2vvdulafOGw93.jpg",
      trailerKey: "vKQi3bBA1y8",
      directorId: null,
      writer: "Лана и Лилли Вачовски",
      castIds: [6384],
      overview: "Хакер Нео узнаёт шокирующую правду: привычный ему мир — это компьютерная симуляция, созданная машинами для порабощения человечества."
    },
    {
      id: 245891,
      mediaType: "movie",
      title: "Джон Уик",
      originalTitle: "John Wick",
      releaseDate: "2014-10-22",
      genreIds: [28, 53],
      countries: ["US"],
      voteAverage: 7.44,
      popularity: 138,
      runtime: 101,
      posterPath: "/fZPSd91yGE9fCcCe6OoQr6E3Bev.jpg",
      backdropPath: "",
      trailerKey: "C0BMx-qxsP4",
      directorId: null,
      writer: "Дерек Колстад",
      castIds: [6384],
      overview: "Бывший наёмный убийца Джон Уик ведёт тихую жизнь, пока бандиты не угоняют его любимый Ford Mustang 1969 года и не забирают последнее, что осталось от покойной жены."
    },
    {
      id: 1726,
      mediaType: "movie",
      title: "Железный человек",
      originalTitle: "Iron Man",
      releaseDate: "2008-04-30",
      genreIds: [28, 878, 12],
      countries: ["US"],
      voteAverage: 7.64,
      popularity: 140,
      runtime: 126,
      posterPath: "/78lPtwv72eTNqFW9COBYI0dWDJa.jpg",
      backdropPath: "/cyecB7godJ6kNHGONFjUyVN9OX5.jpg",
      trailerKey: "8ugaeA-nMTc",
      directorId: null,
      writer: "Марк Фергус, Хоук Остби",
      castIds: [3223],
      overview: "Миллиардер-изобретатель Тони Старк попадает в плен в Афганистане, где конструирует высокотехнологичный бронекостюм для побега и решает посвятить себя борьбе со злом."
    },
    {
      id: 872585,
      mediaType: "movie",
      title: "Оппенгеймер",
      originalTitle: "Oppenheimer",
      releaseDate: "2023-07-19",
      genreIds: [18, 36],
      countries: ["US", "GB"],
      voteAverage: 8.09,
      popularity: 195,
      runtime: 181,
      posterPath: "/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",
      backdropPath: "/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg",
      trailerKey: "uYPbbksJxIg",
      directorId: 525,
      writer: "Кристофер Нолан",
      castIds: [3223],
      overview: "История жизни американского физика-теоретика Роберта Оппенгеймера, возглавившего Манхэттенский проект по созданию первого ядерного оружия."
    },
    {
      id: 155,
      mediaType: "movie",
      title: "Тёмный рыцарь",
      originalTitle: "The Dark Knight",
      releaseDate: "2008-07-16",
      genreIds: [18, 28, 80, 53],
      countries: ["US", "GB"],
      voteAverage: 8.52,
      popularity: 186,
      runtime: 152,
      posterPath: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
      backdropPath: "/dqK9Hag1054tghRQSqLSfrkvQnA.jpg",
      trailerKey: "EXeTwQWrcwY",
      directorId: 525,
      writer: "Джонатан Нолан, Кристофер Нолан",
      castIds: [3894],
      overview: "Бэтмен поднимает ставки в войне с криминалом. Вместе с лейтенантом Джимом Гордоном и прокурором Харви Дентом он намерен очистить Готэм от преступности, но город захватывает Джокер."
    },
    {
      id: 359724,
      mediaType: "movie",
      title: "Ford против Ferrari",
      originalTitle: "Ford v Ferrari",
      releaseDate: "2019-11-13",
      genreIds: [18, 28, 36],
      countries: ["US"],
      voteAverage: 8.00,
      popularity: 115,
      runtime: 152,
      posterPath: "/dR1Ju50iudrOh3YgfwkAU1g2HZe.jpg",
      backdropPath: "",
      trailerKey: "zyYgDtY2AMY",
      directorId: null,
      writer: "Джез Баттеруорт",
      castIds: [3894],
      overview: "Конструктор Кэрролл Шелби и бесстрашный британский гонщик Кен Майлс объединяют усилия, чтобы создать для концерна Ford революционный спорткар и бросить вызов Ferrari на гонке в Ле-Мане 1966 года."
    },
    {
      id: 361743,
      mediaType: "movie",
      title: "Топ Ган: Мэверик",
      originalTitle: "Top Gun: Maverick",
      releaseDate: "2022-05-24",
      genreIds: [28, 18],
      countries: ["US"],
      voteAverage: 8.21,
      popularity: 175,
      runtime: 131,
      posterPath: "/62HCnUTziyWcpDaBO2i1DX17ljH.jpg",
      backdropPath: "/AaV1YIdWKnjAIAOe8UUKBFm327v.jpg",
      trailerKey: "giXco2jaZ_4",
      directorId: null,
      writer: "Эрен Крюгер, Эрик Уоррен Сингер",
      castIds: [500],
      overview: "Спустя более 30 лет службы Пит «Мэверик» Митчелл остаётся одним из лучших пилотов ВМС США. Ему предстоит подготовить отряд выпускников «Топ Ган» к смертельно опасной миссии."
    },
    {
      id: 693134,
      mediaType: "movie",
      title: "Дюна: Часть вторая",
      originalTitle: "Dune: Part Two",
      releaseDate: "2024-02-27",
      genreIds: [878, 12],
      countries: ["US", "CA"],
      voteAverage: 8.16,
      popularity: 245,
      runtime: 166,
      posterPath: "/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg",
      backdropPath: "/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg",
      trailerKey: "Way9Dexny3w",
      directorId: 137427,
      writer: "Дени Вильнёв, Джон Спэйтс",
      castIds: [],
      overview: "Пол Атрейдес объединяется с Чани и фрименами, чтобы отомстить заговорщикам, уничтожившим его семью, и предотвратить страшное будущее, которое видит лишь он."
    },
    {
      id: 533535,
      mediaType: "movie",
      title: "Дэдпул и Росомаха",
      originalTitle: "Deadpool & Wolverine",
      releaseDate: "2024-07-24",
      genreIds: [28, 35, 878],
      countries: ["US"],
      voteAverage: 7.72,
      popularity: 260,
      runtime: 128,
      posterPath: "/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg",
      backdropPath: "/yDHYTfA3R0jFYba16jBB1ef8oIt.jpg",
      trailerKey: "73_1biulkYk",
      directorId: null,
      writer: "Райан Рейнольдс, Ретт Риз",
      castIds: [],
      overview: "Уэйд Уилсон оставляет прошлое наёмника позади, но когда его мир оказывается под угрозой исчезновения, он вынужден снова надеть костюм Дэдпула и убедить скептичного Росомаху помочь ему."
    },
    // TV SERIES
    {
      id: 1396,
      mediaType: "tv",
      title: "Во все тяжкие",
      originalTitle: "Breaking Bad",
      releaseDate: "2008-01-20",
      genreIds: [18, 80],
      countries: ["US"],
      voteAverage: 8.91,
      popularity: 230,
      runtime: 47,
      seasonsCount: 5,
      posterPath: "/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg",
      backdropPath: "/9faGSFi5jam6pDWGNd0p8JcJgXQ.jpg",
      trailerKey: "HhesaQXLuRY",
      directorId: null,
      writer: "Винс Гиллиган",
      castIds: [],
      overview: "Школьный учитель химии Уолтер Уайт узнаёт, что болен неоперабельным раком лёгких. Чтобы обеспечить будущее своей семьи, он начинает производить метамфетамин вместе со своим бывшим учеником.",
      seasons: [
        {
          season_number: 1,
          name: "Сезон 1",
          episodes: [
            { episode_number: 1, name: "Пилотная серия", air_date: "2008-01-20", runtime: 58, overview: "Уолтер Уайт узнаёт страшный диагноз и решает изменить свою жизнь." },
            { episode_number: 2, name: "Кот в мешке...", air_date: "2008-01-27", runtime: 48, overview: "Уолтер и Джесси сталкиваются с первыми опасными последствиями своего бизнеса." },
            { episode_number: 3, name: "...и мешок в реке", air_date: "2008-02-10", runtime: 48, overview: "Уолт вынужден принять тяжёлое решение по поводу пленника в подвале." }
          ]
        },
        {
          season_number: 2,
          name: "Сезон 2",
          episodes: [
            { episode_number: 1, name: "Семьсот тридцать семь", air_date: "2009-03-08", runtime: 47, overview: "Уолтер и Джесси понимают, насколько опасен Туко Саламанка." },
            { episode_number: 2, name: "Гриль", air_date: "2009-03-15", runtime: 47, overview: "Уолт и Джесси попадают в ловушку в пустыне." }
          ]
        }
      ]
    },
    {
      id: 66732,
      mediaType: "tv",
      title: "Очень странные дела",
      originalTitle: "Stranger Things",
      releaseDate: "2016-07-15",
      genreIds: [18, 10765, 9648],
      countries: ["US"],
      voteAverage: 8.61,
      popularity: 205,
      runtime: 52,
      seasonsCount: 4,
      posterPath: "/49WJfeN0moxb9IPfGn8AIqMGskD.jpg",
      backdropPath: "/56v2KjBlU4XaOv9rVYEQypROD7P.jpg",
      trailerKey: "b9EkMc79ZSU",
      directorId: null,
      writer: "Братья Даффер",
      castIds: [],
      overview: "1980-е годы, тихий провинциальный городок Хоукинс. Благоприятное течение местной жизни нарушает загадочное исчезновение подростка по имени Уилл.",
      seasons: [
        {
          season_number: 1,
          name: "Сезон 1",
          episodes: [
            { episode_number: 1, name: "Глава первая: Исчезновение Уилла Байерса", air_date: "2016-07-15", runtime: 49, overview: "По дороге домой мальчик бесследно исчезает, а в городке появляется странная девочка." },
            { episode_number: 2, name: "Глава вторая: Чудачка на Мейпл-стрит", air_date: "2016-07-15", runtime: 56, overview: "Майк, Лукас и Дастин пытаются выяснить, кто такая Одиннадцать." }
          ]
        }
      ]
    },
    {
      id: 100088,
      mediaType: "tv",
      title: "Одни из нас",
      originalTitle: "The Last of Us",
      releaseDate: "2023-01-15",
      genreIds: [18, 10765],
      countries: ["US"],
      voteAverage: 8.60,
      popularity: 198,
      runtime: 58,
      seasonsCount: 2,
      posterPath: "/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg",
      backdropPath: "/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg",
      trailerKey: "uLtkt8BonwM",
      directorId: null,
      writer: "Крэйг Мэйзин, Нил Дракманн",
      castIds: [],
      overview: "Спустя двадцать лет после разрушения современной цивилизации закалённый в боях Джоэл нанимается перевезти 14-летнюю Элли за пределы карантинной зоны.",
      seasons: [
        {
          season_number: 1,
          name: "Сезон 1",
          episodes: [
            { episode_number: 1, name: "Когда ты потерялся в темноте", air_date: "2023-01-15", runtime: 81, overview: "Вспышка грибковой инфекции в 2003 году и новая жизнь Джоэла 20 лет спустя." },
            { episode_number: 2, name: "Заражённые", air_date: "2023-01-22", runtime: 53, overview: "Джоэл, Тесс и Элли пробираются через разрушенный Бостон." }
          ]
        }
      ]
    },
    {
      id: 94997,
      mediaType: "tv",
      title: "Дом Дракона",
      originalTitle: "House of the Dragon",
      releaseDate: "2022-08-21",
      genreIds: [10765, 18, 10759],
      countries: ["US"],
      voteAverage: 8.40,
      popularity: 185,
      runtime: 60,
      seasonsCount: 2,
      posterPath: "/7QMsOTMUswlwxJP0rTTZfmz2tX2.jpg",
      backdropPath: "/etj8E2o0Bud0HkONVQPjyCkIvpv.jpg",
      trailerKey: "DotnJ7tTA34",
      directorId: null,
      writer: "Райан Кондал, Джордж Р. Р. Мартин",
      castIds: [],
      overview: "События развиваются за 200 лет до «Игры престолов» и рассказывают историю расцвета и заката дома Таргариенов.",
      seasons: [
        {
          season_number: 1,
          name: "Сезон 1",
          episodes: [
            { episode_number: 1, name: "Наследники Дракона", air_date: "2022-08-21", runtime: 66, overview: "Король Визерис проводит рыцарский турнир в честь рождения наследника." }
          ]
        }
      ]
    },
    {
      id: 76479,
      mediaType: "tv",
      title: "Пацаны",
      originalTitle: "The Boys",
      releaseDate: "2019-07-25",
      genreIds: [10765, 10759, 35],
      countries: ["US"],
      voteAverage: 8.47,
      popularity: 215,
      runtime: 60,
      seasonsCount: 4,
      posterPath: "/2zmTngn1tYC1AvfnrFLhxeD82hz.jpg",
      backdropPath: "/7cqKGQMnNabzOpi7qaIgZvQ7NGV.jpg",
      trailerKey: "M1bhOaLV4FU",
      directorId: null,
      writer: "Эрик Крипке",
      castIds: [],
      overview: "В мире, где супергерои злоупотребляют своей властью и работают на могущественную корпорацию, отряд обычных людей решает вывести их на чистую воду.",
      seasons: [
        {
          season_number: 1,
          name: "Сезон 1",
          episodes: [
            { episode_number: 1, name: "Правила игры", air_date: "2019-07-25", runtime: 61, overview: "Трагедия сталкивает Хьюи Кэмпбелла с харизматичным Билли Бутчером." }
          ]
        }
      ]
    }
  ];

  const knownKeys = new Set(TITLES.map((item) => `${item.mediaType}:${item.id}`));
  for (const item of window.GadCinema.DemoCatalog || []) {
    const key = `${item.mediaType}:${item.id}`;
    if (!knownKeys.has(key) && !/\b(?:xxx|porn|hentai|hooker)\b|\btits?\b|x[- ]rated|adult movies|adult film/i.test(item.title || "")) {
      knownKeys.add(key);
      TITLES.push(item);
    }
  }
  for (let i = TITLES.length - 1; i >= 0; i--) {
    if (/\b(?:xxx|porn|hentai|hooker)\b|\btits?\b|x[- ]rated|adult movies|adult film/i.test(TITLES[i].title || "")) TITLES.splice(i, 1);
  }

  function toCard(t) {
    return {
      ...t,
      media_type: t.mediaType,
      vote_average: t.voteAverage,
      release_date: t.releaseDate,
      poster_path: t.posterPath,
      backdrop_path: t.backdropPath,
      genre_ids: t.genreIds,
      origin_country: t.countries
    };
  }

  function dedupeList(items) {
    const seen = new Set();
    return items.filter((item) => {
      const k = `${item.mediaType}:${item.id}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  function getShelfItems(shelf) {
    let list = TITLES.filter((t) => t.mediaType === shelf.mediaType);
    const today = new Date().toISOString().slice(0, 10);
    const thisYear = new Date().getFullYear();

    if (shelf.id === "now-playing") {
      list = list.filter((t) => t.releaseDate >= `${thisYear}-01-01` && t.releaseDate <= today);
      if (list.length < 20) list = TITLES.filter((t) => t.mediaType === shelf.mediaType && t.releaseDate >= `${thisYear - 1}-01-01` && t.releaseDate <= today);
      list.sort((a, b) => b.popularity - a.popularity);
    } else if (shelf.id === "upcoming") {
      list = list.filter((t) => t.releaseDate > today);
      list.sort((a, b) => (a.releaseDate || "").localeCompare(b.releaseDate || ""));
    } else if (shelf.id === "new-releases") {
      list = list.filter((t) => t.releaseDate >= `${thisYear - 2}-01-01` && t.releaseDate <= today);
      list.sort((a, b) => (b.releaseDate || "").localeCompare(a.releaseDate || ""));
    } else if (shelf.id === "top-rated") {
      list = list.filter((t) => (t.voteCount || 0) >= 100);
      list.sort((a, b) => b.voteAverage - a.voteAverage || b.voteCount - a.voteCount);
    } else if (shelf.id === "era-2020s") {
      list = list.filter((t) => (t.releaseDate || "") >= "2020-01-01");
      list.sort((a, b) => b.popularity - a.popularity);
    } else if (shelf.id === "era-2000s") {
      list = list.filter((t) => (t.releaseDate || "") >= "2000-01-01" && (t.releaseDate || "") <= "2009-12-31");
      list.sort((a, b) => b.voteAverage - a.voteAverage);
    } else if (shelf.id === "miniseries") {
      list = list.filter((t) => t.genreIds.includes(18) && t.seasonsCount > 0 && t.seasonsCount <= 2 && t.voteCount >= 20);
      list.sort((a, b) => b.popularity - a.popularity);
    } else if (shelf.id === "anime") {
      list = list.filter((t) => t.genreIds.includes(16) && t.originalLanguage === "ja");
      list.sort((a, b) => b.popularity - a.popularity);
    } else if (shelf.personId) {
      list = list.filter((t) => (t.castIds || []).includes(shelf.personId));
    } else if (shelf.params?.with_genres) {
      const gid = Number(shelf.params.with_genres);
      list = list.filter((t) => t.genreIds.includes(gid));
    } else {
      list.sort((a, b) => b.popularity - a.popularity);
    }

    return dedupeList(list).map(toCard);
  }

  function getCatalog(filters = {}) {
    let list = TITLES.slice();
    if (filters.type && filters.type !== "all") {
      list = list.filter((t) => t.mediaType === filters.type);
    }
    if (filters.genre) {
      const gid = Number(filters.genre);
      const mappedGenre = filters.type === "tv" && gid === 878 ? 10765 : filters.type === "tv" && gid === 28 ? 10759 : null;
      list = list.filter((t) => t.genreIds.includes(gid) || (mappedGenre !== null && t.genreIds.includes(mappedGenre)) || (filters.type === "all" && gid === 878 && t.genreIds.includes(10765)) || (filters.type === "all" && gid === 28 && t.genreIds.includes(10759)));
    }
    if (filters.year) {
      list = list.filter((t) => (t.releaseDate || "").startsWith(String(filters.year)));
    }
    if (filters.minRating) {
      list = list.filter((t) => t.voteAverage >= Number(filters.minRating));
    }
    const sort = filters.sort || "popularity.desc";
    if (sort === "vote_average.desc") {
      list = list.filter((t) => (t.voteCount || 0) >= 100);
      list.sort((a, b) => b.voteAverage - a.voteAverage || b.voteCount - a.voteCount);
    } else if (sort === "primary_release_date.desc" || sort === "first_air_date.desc") {
      list.sort((a, b) => (b.releaseDate || "").localeCompare(a.releaseDate || ""));
    } else {
      list.sort((a, b) => b.popularity - a.popularity);
    }
    const page = Math.max(1, Number(filters.page) || 1);
    const pageSize = 20;
    return {
      results: list.slice((page - 1) * pageSize, page * pageSize).map(toCard),
      totalResults: list.length,
      totalPages: Math.max(1, Math.ceil(list.length / pageSize)),
      page
    };
  }

  function searchAll(query) {
    const q = (query || "").trim().toLowerCase();
    if (!q) return [];
    const results = [];

    for (const p of Object.values(PEOPLE)) {
      if (p.name.toLowerCase().includes(q) || p.originalName.toLowerCase().includes(q)) {
        results.push({
          ...p,
          media_type: "person",
          popularity: 100
        });
      }
    }

    for (const t of TITLES) {
      const actorNames = (t.castIds || []).map((id) => PEOPLE[id] ? `${PEOPLE[id].name} ${PEOPLE[id].originalName}` : "").join(" ").toLowerCase();
      const dirName = t.directorId && PEOPLE[t.directorId] ? `${PEOPLE[t.directorId].name} ${PEOPLE[t.directorId].originalName}`.toLowerCase() : "";
      if (
        t.title.toLowerCase().includes(q) ||
        t.originalTitle.toLowerCase().includes(q) ||
        actorNames.includes(q) ||
        dirName.includes(q)
      ) {
        results.push(toCard(t));
      }
    }
    return results;
  }

  function getDetail(mediaType, id) {
    const numId = Number(id);
    // Strict match on BOTH mediaType and id so a movie ID never resolves to a TV series (and vice versa)
    const t = TITLES.find((item) => item.id === numId && item.mediaType === mediaType);
    if (!t) return null;

    const genres = t.genreIds.map((gid) => ({
      id: gid,
      name: window.GadCinema.Config.GENRES_RU[gid] || "Кино"
    }));
    const cast = (t.castIds || []).map((pid) => {
      const p = PEOPLE[pid];
      return p ? { id: p.id, name: p.name, original_name: p.originalName, profile_path: p.profile_path, character: "Главная роль" } : null;
    }).filter(Boolean);

    const crew = [];
    if (t.directorId && PEOPLE[t.directorId]) {
      const d = PEOPLE[t.directorId];
      crew.push({ id: d.id, name: d.name, job: "Director", department: "Directing", profile_path: d.profile_path });
    }
    if (t.writer) {
      crew.push({ id: t.directorId || 0, name: t.writer, job: "Writer", department: "Writing" });
    }

    const recommendations = TITLES
      .filter((other) => other.id !== t.id && other.genreIds.some((g) => t.genreIds.includes(g)))
      .slice(0, 8)
      .map(toCard);

    return {
      ...toCard(t),
      genres,
      production_countries: t.countries.map((iso) => ({ iso_3166_1: iso, name: window.GadCinema.Config.COUNTRY_RU[iso] || iso })),
      number_of_seasons: t.seasonsCount || (t.seasons ? t.seasons.length : null),
      episode_run_time: t.mediaType === "tv" ? [t.runtime || 50] : [],
      credits: { cast, crew },
      videos: {
        results: t.trailerKey ? [{ key: t.trailerKey, site: "YouTube", type: "Trailer", official: true, name: `${t.title} — Официальный трейлер` }] : []
      },
      recommendations: { results: recommendations },
      seasons: t.seasons || []
    };
  }

  function getSeasonEpisodes(tvId, seasonNumber) {
    const t = TITLES.find((item) => item.id === Number(tvId) && item.mediaType === "tv");
    if (!t || !t.seasons) return { episodes: [] };
    const found = t.seasons.find((s) => s.season_number === Number(seasonNumber)) || t.seasons[0];
    return found || { episodes: [] };
  }

  function getPerson(id) {
    const p = PEOPLE[Number(id)];
    if (!p) return null;
    const cast = TITLES
      .filter((t) => (t.castIds || []).includes(p.id))
      .map((t) => ({ ...toCard(t), character: "Главная роль" }));
    const crew = TITLES
      .filter((t) => t.directorId === p.id)
      .map((t) => ({ ...toCard(t), job: "Режиссёр" }));

    return {
      ...p,
      combined_credits: { cast, crew }
    };
  }

  return {
    PEOPLE,
    TITLES,
    getShelfItems,
    getCatalog,
    searchAll,
    getDetail,
    getSeasonEpisodes,
    getPerson
  };
})();
