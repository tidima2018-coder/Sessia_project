/* ==========================================================================
   GadCinema — Custom HTML5 Video Player (Strict Per-Title / Per-Episode ID)
   NEVER plays random or unrelated videos. If a title or episode has no
   verified source in VIDEO_SOURCES_CONFIG, honestly displays
   "Видео временно недоступно" and offers the official TMDB trailer (if any).
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.Player = (function () {
  const { Config, Storage, UI } = window.GadCinema;

  let activeCleanup = null;
  let shakaLoadPromise = null;

  function loadShakaPlayer() {
    if (window.shaka?.Player) return Promise.resolve(window.shaka);
    if (!shakaLoadPromise) {
      shakaLoadPromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/npm/shaka-player@5.3.8/dist/shaka-player.compiled.js";
        script.onload = () => window.shaka?.Player
          ? resolve(window.shaka)
          : reject(new Error("Shaka Player did not initialize"));
        script.onerror = () => {
          shakaLoadPromise = null;
          reject(new Error("Shaka Player could not be loaded"));
        };
        document.head.appendChild(script);
      });
    }
    return shakaLoadPromise;
  }

  function isSecureUrl(value) {
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const total = Math.floor(sec);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function destroy() {
    if (typeof activeCleanup === "function") {
      activeCleanup();
      activeCleanup = null;
    }
  }

  function resolveSourceForTitle({ item, seasonNumber = null, episodeNumber = null }) {
    const reg = Config.VIDEO_SOURCES_CONFIG || {};
    if (item.mediaType === "tv") {
      if (seasonNumber !== null && episodeNumber !== null) {
        const epKey = `${item.id}:${seasonNumber}:${episodeNumber}`;
        const spec = reg.episodes?.[epKey] || null;
        return isVerifiedSourceSpec(spec) ? spec : null;
      }
      return null;
    }
    const spec = reg.movies?.[String(item.id)] || null;
    return isVerifiedSourceSpec(spec) ? spec : null;
  }

  function isVerifiedSourceSpec(spec) {
    if (!spec || typeof spec !== "object") return false;
    const hasManifest = isSecureUrl(spec.manifestUrl);
    const hasQuality = Object.values(spec.sources || {}).some(isSecureUrl);
    return hasManifest || hasQuality;
  }

  function mount(container, { item, trailerKey = "", seasonNumber = null, episodeNumber = null, episodeLabel = "" }) {
    destroy();
    if (!container || !item) return;

    const sourceSpec = resolveSourceForTitle({ item, seasonNumber, episodeNumber });
    const progressKey = item.mediaType === "tv"
      ? `tv:${item.id}:s${seasonNumber || 0}:e${episodeNumber || 0}`
      : `movie:${item.id}`;

    function renderUnavailableState() {
      if (!container.isConnected) return;
      const displayLabel = episodeLabel
        ? `${item.title} — ${episodeLabel}`
        : item.title;

      container.innerHTML = `
        <div class="player-shell">
          <div class="player-header-bar">
            <div class="player-now-playing">
              <span>${UI.escapeHtml(displayLabel)}</span>
              <span class="player-source-pill">ID: ${UI.escapeHtml(item.mediaType)}/${UI.escapeHtml(String(item.id))}${episodeNumber ? ` (S${seasonNumber}E${episodeNumber})` : ""}</span>
            </div>
          </div>
          <div class="video-unavailable-overlay" id="video-unavailable-stage">
            <div class="video-unavailable-box">
              <h3>Полное видео временно недоступно</h3>
              <p>
                Для ${item.mediaType === "tv" ? "этой серии" : "этого фильма"} («${UI.escapeHtml(displayLabel)}») не подключён легальный источник полного видео.
                ${trailerKey ? "Вы можете посмотреть официальный трейлер этого произведения." : ""}
              </p>
              <div class="video-unavailable-actions">
                ${
                  trailerKey
                    ? `<button type="button" class="btn btn-gold" id="player-play-trailer-inline-btn">Смотреть официальный трейлер</button>`
                    : ""
                }
              </div>
            </div>
          </div>
        </div>
      `;

      document.getElementById("player-play-trailer-inline-btn")?.addEventListener("click", () => {
        const stage = document.getElementById("video-unavailable-stage");
        if (!stage || !trailerKey) return;
        stage.style.padding = "0";
        stage.innerHTML = `
          <div class="trailer-frame-wrap" style="border-radius:0;">
            <iframe
              src="https://www.youtube.com/embed/${encodeURIComponent(trailerKey)}?autoplay=1&rel=0"
              title="${UI.escapeHtml(item.title)} — Официальный трейлер"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen
            ></iframe>
          </div>
        `;
      });
    }

    function mountActivePlayer(spec) {
      const hasManifest = isSecureUrl(spec.manifestUrl);
      const qualities = hasManifest ? [] : ["360p", "480p", "720p", "1080p"].filter((q) => isSecureUrl(spec.sources?.[q]));
      if (!qualities.length && !hasManifest) {
        renderUnavailableState();
        return;
      }

      let currentQuality = qualities.includes("720p") ? "720p" : qualities[0];
      const audioTracksList = Array.isArray(spec.audioTracks) && spec.audioTracks.length
        ? spec.audioTracks
        : [{ id: "orig", label: "Оригинальная дорожка" }];
      let selectedAudioIdx = 0;

      const qualitySelectHtml = qualities.length ? `
        <select id="p-quality" class="player-select" aria-label="Качество видео">
          ${qualities.map((q) => `<option value="${q}" ${q === currentQuality ? "selected" : ""}>${q}</option>`).join("")}
        </select>
      ` : `<span class="player-source-pill">Адаптивное качество</span>`;

      const topVoiceButtonsHtml = audioTracksList.map((a, idx) => `
        <button type="button" class="player-voice-pill ${idx === selectedAudioIdx ? "active" : ""}" data-audio-idx="${idx}">
          ${UI.escapeHtml(a.label)}
        </button>
      `).join("");

      const displayLabel = episodeLabel ? `${item.title} — ${episodeLabel}` : item.title;

      container.innerHTML = `
        <div class="player-shell">
          <div class="player-voice-bar">
            <div class="player-voice-group" id="p-voice-group">
              <span class="player-voice-label">Выбор озвучки / дорожки:</span>
              ${topVoiceButtonsHtml}
            </div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              ${trailerKey ? `<button type="button" class="btn btn-sm btn-ghost" id="p-trailer-btn">Трейлер</button>` : ""}
            </div>
          </div>

          <div class="player-header-bar">
            <div class="player-now-playing">
              <span>${UI.escapeHtml(displayLabel)}</span>
              <span class="player-source-pill">ID: ${UI.escapeHtml(item.mediaType)}/${UI.escapeHtml(String(item.id))}</span>
            </div>
          </div>

          <div class="video-stage" id="video-stage" tabindex="0">
            <video
              id="gc-video"
              class="video-element"
              preload="metadata"
              playsinline
              ${currentQuality ? `src="${UI.escapeHtml(spec.sources[currentQuality])}"` : ""}
            ></video>

            <div class="player-buffering-indicator" id="p-buffering" aria-live="polite">Загрузка видео…</div>

            <button type="button" class="player-center-play" id="p-center-play" aria-label="Воспроизвести">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            </button>

            <div class="player-controls" id="p-controls">
              <div class="player-progress-wrap" id="p-progress-wrap" role="slider" tabindex="0" aria-label="Позиция воспроизведения" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
                <div class="player-progress-track">
                  <div class="player-progress-buffered" id="p-buffered"></div>
                  <div class="player-progress-fill" id="p-fill"></div>
                </div>
                <div class="player-progress-tooltip" id="p-tooltip">0:00</div>
              </div>

              <div class="player-controls-row">
                <div class="player-controls-left">
                  <button type="button" class="p-btn" id="p-play-btn" title="Воспроизвести / Пауза (Space)" aria-label="Воспроизвести или пауза">
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                  </button>
                  <button type="button" class="p-btn" id="p-rw-btn" title="Назад 10 сек (←)" aria-label="Назад 10 секунд">-10</button>
                  <button type="button" class="p-btn" id="p-fw-btn" title="Вперёд 10 сек (→)" aria-label="Вперёд 10 секунд">+10</button>

                  <div class="volume-wrap">
                    <button type="button" class="p-btn" id="p-mute-btn" title="Звук (M)" aria-label="Отключить или включить звук">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>
                    </button>
                    <input type="range" id="p-volume" class="volume-slider" min="0" max="1" step="0.05" value="0.85" aria-label="Громкость" />
                  </div>

                  <span class="player-time" id="p-time">0:00 / 0:00</span>
                </div>

                <div class="player-controls-right">
                  ${qualitySelectHtml}
                  <button type="button" class="p-btn" id="p-fs-btn" title="Полный экран (F)" aria-label="Полноэкранный режим">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="player-shortcuts-hint">
            <span>Клавиатура: <strong>Space/K</strong> — пауза • <strong>← / →</strong> — перемотка ±10с • <strong>↑ / ↓</strong> — громкость • <strong>M</strong> — звук • <strong>F</strong> — полный экран</span>
          </div>
        </div>
      `;

      const stage = document.getElementById("video-stage");
      const video = document.getElementById("gc-video");
      const centerPlay = document.getElementById("p-center-play");
      const playBtn = document.getElementById("p-play-btn");
      const rwBtn = document.getElementById("p-rw-btn");
      const fwBtn = document.getElementById("p-fw-btn");
      const muteBtn = document.getElementById("p-mute-btn");
      const volumeSlider = document.getElementById("p-volume");
      const timeEl = document.getElementById("p-time");
      const progressWrap = document.getElementById("p-progress-wrap");
      const fillEl = document.getElementById("p-fill");
      const bufferedEl = document.getElementById("p-buffered");
      const tooltipEl = document.getElementById("p-tooltip");
      const qualityEl = document.getElementById("p-quality");
      const voiceGroupEl = document.getElementById("p-voice-group");
      const fsBtn = document.getElementById("p-fs-btn");
      const bufferingEl = document.getElementById("p-buffering");

      video.volume = 0.85;
      let hideControlsTimer = null;
      let lastSavedSec = -1;
      let shakaPlayer = null;
      let unavailableRendered = false;

      const PLAY_ICON = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;
      const PAUSE_ICON = `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>`;

      function syncPlayUi() {
        const paused = video.paused;
        playBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
        centerPlay.classList.toggle("hidden", !paused);
        if (paused) stage.classList.remove("controls-hidden");
        else scheduleHideControls();
      }

      function scheduleHideControls() {
        clearTimeout(hideControlsTimer);
        stage.classList.remove("controls-hidden");
        if (!video.paused) {
          hideControlsTimer = setTimeout(() => stage.classList.add("controls-hidden"), 2600);
        }
      }

      function togglePlay() {
        if (video.paused) {
          video.play().catch((err) => {
            UI.showToast("Не удалось запустить воспроизведение видеопотока.", "error");
            console.warn(err);
          });
        } else {
          video.pause();
        }
      }

      function seekBy(delta) {
        if (!Number.isFinite(video.duration) && !video.seekable.length) return;
        seekToTime(video.currentTime + delta);
      }

      function seekToTime(target) {
        if (!Number.isFinite(target)) return false;
        const ranges = video.seekable;
        if (ranges?.length) {
          let nearest = null;
          let distance = Infinity;
          for (let i = 0; i < ranges.length; i++) {
            const bounded = Math.max(ranges.start(i), Math.min(ranges.end(i), target));
            const gap = Math.abs(target - bounded);
            if (gap < distance) { nearest = bounded; distance = gap; }
          }
          if (nearest !== null) {
            try { video.currentTime = nearest; return true; } catch { return false; }
          }
        }
        if (!Number.isFinite(video.duration)) return false;
        try { video.currentTime = Math.max(0, Math.min(video.duration, target)); return true; } catch { return false; }
      }

      function seekFromPointer(event) {
        if (!Number.isFinite(video.duration) || video.duration <= 0) return;
        const rect = progressWrap.getBoundingClientRect();
        if (!rect.width) return;
        const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
        seekToTime(ratio * video.duration);
      }

      function syncVolumeIcon() {
        const muted = video.muted || video.volume === 0;
        muteBtn.innerHTML = muted
          ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
          : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>`;
      }

      function updateTimeUi() {
        const dur = video.duration || 0;
        const cur = video.currentTime || 0;
        const pct = dur > 0 ? (cur / dur) * 100 : 0;
        fillEl.style.width = `${pct}%`;
        progressWrap.setAttribute("aria-valuenow", String(Math.round(pct)));
        timeEl.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;

        if (video.buffered && video.buffered.length > 0 && dur > 0) {
          const bufEnd = video.buffered.end(video.buffered.length - 1);
          bufferedEl.style.width = `${Math.min(100, (bufEnd / dur) * 100)}%`;
        }

        const sec = Math.floor(cur);
        if (sec > 0 && Math.abs(sec - lastSavedSec) >= 5) {
          lastSavedSec = sec;
          Storage.savePlaybackProgress(progressKey, sec);
        }
      }

      video.addEventListener("loadedmetadata", () => {
        const saved = Storage.getPlaybackProgress(progressKey);
        if (saved > 5 && saved < (video.duration || 0) - 5) {
          video.currentTime = saved;
        }
        updateTimeUi();
      });

      video.addEventListener("play", syncPlayUi);
      video.addEventListener("pause", syncPlayUi);
      video.addEventListener("waiting", () => bufferingEl?.classList.add("visible"));
      video.addEventListener("playing", () => bufferingEl?.classList.remove("visible"));
      video.addEventListener("canplay", () => bufferingEl?.classList.remove("visible"));
      video.addEventListener("timeupdate", updateTimeUi);
      video.addEventListener("progress", updateTimeUi);
      video.addEventListener("durationchange", updateTimeUi);
      video.addEventListener("seeked", updateTimeUi);
      video.addEventListener("ended", () => {
        syncPlayUi();
        Storage.savePlaybackProgress(progressKey, 0);
      });
      video.addEventListener("error", () => {
        unavailableRendered = true;
        destroy();
        renderUnavailableState();
      });

      playBtn.addEventListener("click", togglePlay);
      centerPlay.addEventListener("click", togglePlay);
      video.addEventListener("click", togglePlay);
      rwBtn.addEventListener("click", () => seekBy(-10));
      fwBtn.addEventListener("click", () => seekBy(10));

      muteBtn.addEventListener("click", () => {
        video.muted = !video.muted;
        syncVolumeIcon();
      });

      volumeSlider.addEventListener("input", () => {
        video.volume = Number(volumeSlider.value);
        video.muted = video.volume === 0;
        syncVolumeIcon();
      });

      progressWrap.addEventListener("mousemove", (e) => {
        const rect = progressWrap.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        tooltipEl.style.left = `${ratio * 100}%`;
        tooltipEl.textContent = formatTime(ratio * (video.duration || 0));
      });

      progressWrap.addEventListener("click", (e) => {
        seekFromPointer(e);
        updateTimeUi();
      });
      progressWrap.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch") { seekFromPointer(e); updateTimeUi(); }
      });
      progressWrap.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault(); seekBy(e.key === "ArrowLeft" ? -5 : 5);
        } else if (e.key === "Home") { e.preventDefault(); seekToTime(0); }
        else if (e.key === "End" && Number.isFinite(video.duration)) { e.preventDefault(); seekToTime(video.duration); }
      });

      qualityEl?.addEventListener("change", () => {
        const nextQ = qualityEl.value;
        const nextSrc = spec.sources[nextQ];
        if (!nextSrc) return;
        const wasPlaying = !video.paused;
        const savedTime = video.currentTime;
        currentQuality = nextQ;
        video.src = nextSrc;
        video.addEventListener(
          "loadedmetadata",
          () => {
            video.currentTime = savedTime;
            if (wasPlaying) video.play().catch(() => {});
          },
          { once: true }
        );
        UI.showToast(`Качество переключено на ${nextQ}`, "success");
      });

      voiceGroupEl?.querySelectorAll(".player-voice-pill").forEach((pill) => {
        pill.addEventListener("click", () => {
          const idx = Number(pill.dataset.audioIdx);
          selectedAudioIdx = idx;
          voiceGroupEl.querySelectorAll(".player-voice-pill").forEach((p) => {
            p.classList.toggle("active", Number(p.dataset.audioIdx) === idx);
          });
          if (video.audioTracks && video.audioTracks.length) {
            for (let i = 0; i < video.audioTracks.length; i++) {
              video.audioTracks[i].enabled = i === idx;
            }
          }
          const track = audioTracksList[idx];
          if (track?.src) {
            const t = video.currentTime;
            const playing = !video.paused;
            video.src = track.src;
            video.addEventListener("loadedmetadata", () => {
              video.currentTime = t;
              if (playing) video.play().catch(() => {});
            }, { once: true });
          }
          UI.showToast(`Выбрана озвучка: ${track?.label || "Оригинальная"}`, "info");
        });
      });

      document.getElementById("p-trailer-btn")?.addEventListener("click", () => {
        video.pause();
        UI.openTrailerModal(item.title, trailerKey);
      });

      function toggleFullscreen() {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else if (stage.requestFullscreen) {
          stage.requestFullscreen().catch(() => {});
        }
      }
      fsBtn.addEventListener("click", toggleFullscreen);

      stage.addEventListener("mousemove", scheduleHideControls);
      stage.addEventListener("touchstart", scheduleHideControls, { passive: true });

      const onKeyDown = (e) => {
        const tag = (e.target?.tagName || "").toLowerCase();
        if (tag === "input" || tag === "textarea" || tag === "select") return;
        if (!document.getElementById("gc-video")) return;

        switch (e.key.toLowerCase()) {
          case " ":
          case "k":
            if (document.activeElement === stage || document.fullscreenElement || e.key.toLowerCase() === "k") {
              e.preventDefault();
              togglePlay();
            }
            break;
          case "arrowleft":
          case "j":
            e.preventDefault();
            seekBy(-10);
            break;
          case "arrowright":
          case "l":
            e.preventDefault();
            seekBy(10);
            break;
          case "arrowup":
            if (document.activeElement === stage || document.fullscreenElement) {
              e.preventDefault();
              video.volume = Math.min(1, video.volume + 0.1);
              volumeSlider.value = String(video.volume);
              video.muted = false;
              syncVolumeIcon();
            }
            break;
          case "arrowdown":
            if (document.activeElement === stage || document.fullscreenElement) {
              e.preventDefault();
              video.volume = Math.max(0, video.volume - 0.1);
              volumeSlider.value = String(video.volume);
              syncVolumeIcon();
            }
            break;
          case "m":
            video.muted = !video.muted;
            syncVolumeIcon();
            break;
          case "f":
            toggleFullscreen();
            break;
        }
      };

      document.addEventListener("keydown", onKeyDown);
      activeCleanup = () => {
        clearTimeout(hideControlsTimer);
        document.removeEventListener("keydown", onKeyDown);
        video.pause();
        if (shakaPlayer) shakaPlayer.destroy().catch((err) => console.warn("[GadCinema Player] Stream cleanup failed:", err));
      };

      if (spec.manifestUrl) {
        loadShakaPlayer().then(async (shaka) => {
          shaka.polyfill.installAll();
          if (!shaka.Player.isBrowserSupported()) throw new Error("Adaptive video is not supported in this browser");
          const instance = new shaka.Player();
          await instance.attach(video);
          if (!container.contains(video)) {
            await instance.destroy();
            return;
          }
          shakaPlayer = instance;
          instance.addEventListener("error", (event) => {
            if (unavailableRendered) return;
            unavailableRendered = true;
            console.warn("[GadCinema Player] Adaptive stream failed:", event.detail);
            destroy();
            renderUnavailableState();
          });
          await instance.load(spec.manifestUrl);
        }).catch((error) => {
          if (unavailableRendered || !container.contains(video)) return;
          unavailableRendered = true;
          console.warn("[GadCinema Player] Adaptive stream unavailable:", error);
          destroy();
          renderUnavailableState();
        });
      }
    }

    if (sourceSpec) {
      mountActivePlayer(sourceSpec);
    } else {
      renderUnavailableState();
    }
  }

  return { mount, destroy, resolveSourceForTitle };
})();
