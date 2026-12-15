window.GadCinema = window.GadCinema || {};

window.GadCinema.Reviews = (function () {
  const { Storage, UI } = window.GadCinema;

  function renderStars(count) {
    const value = Math.max(1, Math.min(5, Number(count) || 5));
    return "★".repeat(value) + "☆".repeat(5 - value);
  }

  function getInitials(name) {
    return (name || "Г")
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() || "")
      .join("");
  }

  function mount(container, item) {
    if (!container || !item) return;
    const profile = Storage.getProfile();
    let selectedRating = 5;

    function renderSection() {
      const reviews = Storage.getLocalReviews(item.mediaType, item.id).map((review) => ({
        ...review,
        canDelete: true
      }));
      const average = reviews.length
        ? (reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length).toFixed(1)
        : "—";

      container.innerHTML = `
        <h2 class="section-heading">Ваши отзывы</h2>
        <div class="reviews-layout">
          <div class="review-form-card glass-panel">
            <div class="review-summary-box">
              <div class="review-avg-score">${average}</div>
              <div>
                <div class="review-stars">${reviews.length ? renderStars(Math.round(Number(average))) : "☆☆☆☆☆"}</div>
                <div style="font-size:0.82rem; color:var(--text-secondary);">
                  ${reviews.length ? `Локальные отзывы (${reviews.length})` : "Отзывов пока нет — будьте первым"}
                </div>
              </div>
            </div>
            <p class="review-meta">Отзывы сохраняются только в этом браузере и не публикуются для других пользователей.</p>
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
                <textarea id="rev-text" class="form-control" rows="4" placeholder="Поделитесь впечатлениями..." required maxlength="800"></textarea>
              </div>
              <button type="submit" class="btn btn-gold">Сохранить отзыв в браузере</button>
            </form>
          </div>
          <div class="reviews-list" id="reviews-list">
            ${reviews.length ? reviews.map((review) => `
              <article class="review-card">
                <div class="review-head">
                  <div class="review-author">
                    <div class="review-avatar">${UI.escapeHtml(getInitials(review.author))}</div>
                    <div>
                      <div class="review-author-name">${UI.escapeHtml(review.author)}</div>
                      <div class="review-meta">${UI.escapeHtml(review.language === "EN" ? "EN" : "RU")} • ${UI.escapeHtml(UI.formatDateRu(review.createdAt))} • Только у вас</div>
                    </div>
                  </div>
                  <div style="display:flex; align-items:center; gap:10px;">
                    <div class="review-stars" aria-label="Оценка ${review.rating} из 5">${renderStars(review.rating)}</div>
                    <button type="button" class="btn btn-sm btn-danger rev-delete-btn" data-rev-id="${UI.escapeHtml(review.id)}">Удалить</button>
                  </div>
                </div>
                <p class="review-body">${UI.escapeHtml(review.text)}</p>
              </article>
            `).join("") : `
              <div class="empty-state glass-panel" style="padding:32px 20px;">
                <h3>Пока нет отзывов</h3>
                <p style="margin-bottom:0;">Сохраните первый отзыв в браузере.</p>
              </div>
            `}
          </div>
        </div>
      `;

      container.querySelectorAll("#rev-star-picker .star-btn").forEach((button) => {
        button.addEventListener("click", () => {
          selectedRating = Number(button.dataset.star);
          container.querySelectorAll("#rev-star-picker .star-btn").forEach((star) => {
            star.classList.toggle("active", Number(star.dataset.star) <= selectedRating);
          });
        });
      });

      document.getElementById("review-submit-form")?.addEventListener("submit", (event) => {
        event.preventDefault();
        const author = document.getElementById("rev-author").value.trim() || "Гость";
        const text = document.getElementById("rev-text").value.trim();
        if (!text) return;
        Storage.addLocalReview(item.mediaType, item.id, {
          author,
          rating: selectedRating,
          text,
          language: /[а-яА-ЯёЁ]/.test(text) ? "RU" : "EN"
        });
        UI.showToast("Отзыв сохранён в этом браузере.", "success");
        renderSection();
      });

      container.querySelectorAll(".rev-delete-btn").forEach((button) => {
        button.addEventListener("click", () => {
          Storage.deleteLocalReview(item.mediaType, item.id, button.dataset.revId);
          UI.showToast("Отзыв удалён.");
          renderSection();
        });
      });
    }

    renderSection();
  }

  return { mount };
})();
