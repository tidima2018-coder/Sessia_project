/* ==========================================================================
   GadCinema — Reviews & Ratings Module (Bilingual Demo + LocalStorage User Reviews)
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.Reviews = (function () {
  const { Storage, UI } = window.GadCinema;

  function buildDemoReviews(item) {
    const title = item.title || "this title";
    const enTitle = item.originalTitle || title;
    return [
      {
        id: "demo_ru_1",
        author: "Алексей Соколов",
        country: "Россия (RU)",
        rating: 5,
        text: `Сильная атмосфера и отличная постановка. «${title}» уверенно держит внимание с первых минут и оставляет яркое послевкусие после финала.`,
        createdAt: "2026-10-14",
        isDemo: true
      },
      {
        id: "demo_en_1",
        author: "Emily Carter",
        country: "USA (EN)",
        rating: 4,
        text: `Great pacing, memorable soundtrack, and strong performances throughout ${enTitle}. Definitely worth adding to an evening watchlist.`,
        createdAt: "2026-11-02",
        isDemo: true
      },
      {
        id: "demo_ru_2",
        author: "Марина Крылова",
        country: "Россия (RU)",
        rating: 5,
        text: `Прекрасная операторская работа и живые диалоги. Пересматриваю уже не первый раз — детали раскрываются по-новому.`,
        createdAt: "2026-11-19",
        isDemo: true
      },
      {
        id: "demo_en_2",
        author: "Daniel Brooks",
        country: "UK (EN)",
        rating: 4,
        text: `Solid cinematography and engaging story arc. A few slower moments in the middle, but the payoff makes up for it.`,
        createdAt: "2026-12-01",
        isDemo: true
      }
    ];
  }

  function renderStars(count) {
    const n = Math.max(1, Math.min(5, Number(count) || 5));
    return "★".repeat(n) + "☆".repeat(5 - n);
  }

  function getInitials(name) {
    return (name || "Г")
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("");
  }

  function mount(container, item) {
    if (!container || !item) return;

    const demoReviews = buildDemoReviews(item);
    const profile = Storage.getProfile();
    let selectedRating = 5;

    function renderSection() {
      const userReviews = Storage.getUserReviews(item.mediaType, item.id);
      const allReviews = [...userReviews, ...demoReviews];
      const avg = allReviews.length
        ? (allReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / allReviews.length).toFixed(1)
        : "—";

      container.innerHTML = `
        <h2 class="section-heading">Отзывы зрителей и рейтинг</h2>
        <div class="reviews-layout">
          <div class="review-form-card glass-panel">
            <div class="review-summary-box">
              <div class="review-avg-score">${avg}</div>
              <div>
                <div class="review-stars">${renderStars(Math.round(Number(avg) || 5))}</div>
                <div style="font-size:0.82rem; color:var(--text-secondary);">
                  Средний пользовательский рейтинг (${allReviews.length} отзывов)
                </div>
              </div>
            </div>

            <form id="review-submit-form" class="review-form">
              <div class="filter-group">
                <label class="filter-label" for="rev-author">Ваше имя</label>
                <input type="text" id="rev-author" class="form-control" value="${UI.escapeHtml(profile.name)}" required maxlength="60" />
              </div>

              <div class="filter-group">
                <span class="filter-label">Ваша оценка</span>
                <div class="star-picker" id="rev-star-picker" role="radiogroup" aria-label="Оценка от 1 до 5 звёзд">
                  ${[1, 2, 3, 4, 5].map((n) => `
                    <button type="button" class="star-btn ${n <= selectedRating ? "active" : ""}" data-star="${n}" aria-label="${n} из 5">★</button>
                  `).join("")}
                </div>
              </div>

              <div class="filter-group">
                <label class="filter-label" for="rev-text">Текст отзыва</label>
                <textarea id="rev-text" class="form-control" rows="4" placeholder="Поделитесь впечатлениями о фильме..." required maxlength="800"></textarea>
              </div>

              <button type="submit" class="btn btn-gold">Опубликовать отзыв</button>
            </form>
          </div>

          <div class="reviews-list" id="reviews-list">
            ${allReviews.map((rev) => {
              const dateLabel = UI.formatDateRu(rev.createdAt);
              const badge = rev.isDemo
                ? `<span class="demo-review-badge">Демо-отзыв</span>`
                : `<span class="user-review-badge">Ваш отзыв</span>`;
              const countryLabel = rev.country || (rev.language === "EN" ? "EN" : "RU");
              return `
                <article class="review-card">
                  <div class="review-head">
                    <div class="review-author">
                      <div class="review-avatar">${UI.escapeHtml(getInitials(rev.author))}</div>
                      <div>
                        <div class="review-author-name">${UI.escapeHtml(rev.author)}</div>
                        <div class="review-meta">
                          <span>${UI.escapeHtml(countryLabel)}</span>
                          <span>•</span>
                          <span>${UI.escapeHtml(dateLabel)}</span>
                          ${badge}
                        </div>
                      </div>
                    </div>
                    <div style="display:flex; align-items:center; gap:10px;">
                      <div class="review-stars" aria-label="Оценка ${rev.rating} из 5">${renderStars(rev.rating)}</div>
                      ${
                        rev.isUser
                          ? `<button type="button" class="btn btn-sm btn-danger rev-delete-btn" data-rev-id="${UI.escapeHtml(rev.id)}">Удалить</button>`
                          : ""
                      }
                    </div>
                  </div>
                  <p class="review-body">${UI.escapeHtml(rev.text)}</p>
                </article>
              `;
            }).join("")}
          </div>
        </div>
      `;

      container.querySelectorAll("#rev-star-picker .star-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedRating = Number(btn.dataset.star);
          container.querySelectorAll("#rev-star-picker .star-btn").forEach((b) => {
            b.classList.toggle("active", Number(b.dataset.star) <= selectedRating);
          });
        });
      });

      document.getElementById("review-submit-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const author = document.getElementById("rev-author").value.trim() || "Гость";
        const text = document.getElementById("rev-text").value.trim();
        if (!text) return;
        const hasCyrillic = /[а-яА-ЯёЁ]/.test(text);
        Storage.addUserReview(item.mediaType, item.id, {
          author,
          rating: selectedRating,
          text,
          language: hasCyrillic ? "RU" : "EN"
        });
        UI.showToast("Ваш отзыв опубликован и сохранён!", "success");
        renderSection();
      });

      container.querySelectorAll(".rev-delete-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          Storage.deleteUserReview(item.mediaType, item.id, btn.dataset.revId);
          UI.showToast("Отзыв удалён.");
          renderSection();
        });
      });
    }

    renderSection();
  }

  return { mount };
})();
