/* ==========================================================================
   GadCinema — Custom HTML5 Video Player
   Supports Play/Pause, Seek, Time Tooltip, Volume/Mute, Fullscreen,
   Real Available Quality Tiers, Audio Tracks, Keyboard Shortcuts,
   and Honest Open-License Demo Fallback.
   ========================================================================== */
window.GadCinema = window.GadCinema || {};

window.GadCinema.Player = (function () {
  const { Config, Storage, UI } = window.GadCinema;

  let activeCleanup = null;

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

  function mount(container, { item, trailerKey = "", episodeLabel = "", autoLaunchDemo = false }) {
    destroy();
    if (!container) return;

    const customKey = `${item.mediaType}:${item.id}`;
    const customConfig = Config.VIDEO_SOURCES_CONFIG.customTitles[customKey] || null;
    const samples = Config.VIDEO_SOURCES_CONFIG.openLicenseSamples;
    let activeDemoIdx = item.id % samples.length;

    function renderUnavailableState() {
      const sample = samples[activeDemoIdx];
      const tracks = sample.audioTracks || [{ id: "orig", label: "Original Stereo" }];
      container.innerHTML = `
        <div class="player-shell">
          <div class="player-voice-bar">
            <div class="player-voice-group">
              <span class="player-voice-label">Озвучка / Аудио:</span>
              ${tracks.map((a, idx) => `
                <button type="button" class="player-voice-pill ${idx === 0 ? "active" : ""}" disabled title="Запустите демо-видео или подключите поток">${UI.escapeHtml(a.label)}</button>
              `).join("")}
            </div>
            <span class="player-source-pill">Видеофайл не подключён</span>
          </div>
          <div class="player-header-bar">
            <div class="player-now-playing">
              <span>${UI.escapeHtml(item.title)}${episodeLabel ? ` — ${UI.escapeHtml(episodeLabel)}` : ""}</span>
            </div>
            <div style="font-size:0.8rem; color:var(--text-muted);">HTML5 Video API</div>
          </div>
          <div class="video-unavailable-overlay">
            <div class="video-unavailable-box">
              <h3>Полнометражный видеопоток недоступен в демо-конфигурации</h3>
              <p>
                GadCinema не имитирует пиратское воспроизведение фильмов. Для данного тайтла в
                <code>VIDEO_SOURCES_CONFIG</code> не подключена прямая видеоссылка. Вы можете посмотреть
                официальный трейлер или протестировать HTML5-плеер на легальном видео с открытой лицензией
                (<strong>${UI.escapeHtml(sample.title)}</strong>).
              </p>
              <div class="video-unavailable-actions">
                ${
                  trailerKey
                    ? `<button type="button" class="btn btn-gold" id="player-open-trailer-btn">Смотреть трейлер</button>`
                    : ""
                }
                <button type="button" class="btn btn-glass" id="player-launch-demo-btn">
                  Запустить демо-видео (открытая лицензия)
                </button>
              </div>
            </div>
          </div>
        </div>
      `;

      document.getElementById("player-open-trailer-btn")?.addEventListener("click", () => {
        UI.openTrailerModal(item.title, trailerKey);
      });
      document.getElementById("player-launch-demo-btn")?.addEventListener("click", () => {
        mountActivePlayer(samples[activeDemoIdx], true);
      });
    }

    function mountActivePlayer(sourceSpec, isOpenDemo = false) {
      const qualities = ["360p", "480p", "720p", "1080p"].filter((q) => Boolean(sourceSpec.sources?.[q]));
      let currentQuality = qualities.includes("720p") ? "720p" : qualities[0];
      const progressKey = `${customKey}:${sourceSpec.id || "custom"}${episodeLabel ? `:${episodeLabel}` : ""}`;
      const audioTracksList = Array.isArray(sourceSpec.audioTracks) && sourceSpec.audioTracks.length
        ? sourceSpec.audioTracks
        : [{ id: "orig", label: "Original Stereo" }];
      let selectedAudioIdx = 0;

      const qualitySelectHtml = qualities.length > 0
        ? `<select id="p-quality" class="player-select" aria-label="Качество видео">
            ${qualities.map((q) => `<option value="${q}" ${q === currentQuality ? "selected" : ""}>${q}</option>`).join("")}
          </select>`
        : "";

      const topVoiceButtonsHtml = audioTracksList.map((a, idx) => `
        <button type="button" class="player-voice-pill ${idx === selectedAudioIdx ? "active" : ""}" data-audio-idx="${idx}">
          ${UI.escapeHtml(a.label)}
        </button>
      `).join("");

      const demoSwitcherHtml = isOpenDemo
        ? `<select id="p-demo-sample" class="player-select" aria-label="Демонстрационный ролик">
            ${samples.map((s, i) => `<option value="${i}" ${i === activeDemoIdx ? "selected" : ""}>${UI.escapeHtml(s.title)}</option>`).join("")}
          </select>`
        : "";

      container.innerHTML = `
        <div class="player-shell">
          <div class="player-voice-bar">
            <div class="player-voice-group" id="p-voice-group">
              <span class="player-voice-label">Выбор озвучки / дорожки:</span>
              ${topVoiceButtonsHtml}
            </div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              ${demoSwitcherHtml}
              ${trailerKey ? `<button type="button" class="btn btn-sm btn-ghost" id="p-trailer-btn">Трейлер</button>` : ""}
              ${isOpenDemo ? `<button type="button" class="btn btn-sm btn-ghost" id="p-back-info-btn">Свернуть демо</button>` : ""}
            </div>
          </div>

          <div class="player-header-bar">
            <div class="player-now-playing">
              <span>${isOpenDemo ? UI.escapeHtml(sourceSpec.title) : `${UI.escapeHtml(item.title)}${episodeLabel ? ` — ${UI.escapeHtml(episodeLabel)}` : ""}`}</span>
              <span class="player-source-pill">${isOpenDemo ? "Открытая лицензия (CC BY)" : "Подключённый поток"}</span>
            </div>
          </div>

          <div class="video-stage" id="video-stage" tabindex="0">
            <video
              id="gc-video"
              class="video-element"
              preload="metadata"
              playsinline
              src="${UI.escapeHtml(sourceSpec.sources[currentQuality])}"
            ></video>

            <button type="button" class="player-center-play" id="p-center-play" aria-label="Воспроизвести">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            </button>

            <div class="player-controls" id="p-controls">
              <div class="player-progress-wrap" id="p-progress-wrap" role="slider" aria-label="Позиция воспроизведения" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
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
            <span>${UI.escapeHtml(sourceSpec.note || "")}</span>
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
      const demoSampleEl = document.getElementById("p-demo-sample");

      video.volume = 0.85;
      let hideControlsTimer = null;
      let lastSavedSec = -1;

      const PLAY_ICON = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;
      const PAUSE_ICON = `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>`;

      function syncPlayUi() {
        const paused = video.paused;
        playBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
        centerPlay.classList.toggle("hidden", !paused);
        if (paused) {
          stage.classList.remove("controls-hidden");
        } else {
          scheduleHideControls();
        }
      }

      function scheduleHideControls() {
        clearTimeout(hideControlsTimer);
        stage.classList.remove("controls-hidden");
        if (!video.paused) {
          hideControlsTimer = setTimeout(() => {
            stage.classList.add("controls-hidden");
          }, 2600);
        }
      }

      function togglePlay() {
        if (video.paused) {
          video.play().catch((err) => {
            UI.showToast("Не удалось запустить воспроизведение. Проверьте подключение к интернету.", "error");
            console.warn(err);
          });
        } else {
          video.pause();
        }
      }

      function seekBy(delta) {
        if (!Number.isFinite(video.duration)) return;
        video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + delta));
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
        if (video.audioTracks && video.audioTracks.length > 1 && voiceGroupEl) {
          voiceGroupEl.innerHTML = `<span class="player-voice-label">Выбор озвучки / дорожки:</span>` +
            Array.from(video.audioTracks).map((tr, i) => `
              <button type="button" class="player-voice-pill ${tr.enabled ? "active" : ""}" data-audio-idx="${i}">
                ${UI.escapeHtml(tr.label || tr.language || `Дорожка ${i + 1}`)}
              </button>
            `).join("");
        }
      });

      video.addEventListener("play", syncPlayUi);
      video.addEventListener("pause", syncPlayUi);
      video.addEventListener("timeupdate", updateTimeUi);
      video.addEventListener("progress", updateTimeUi);
      video.addEventListener("ended", () => {
        syncPlayUi();
        Storage.savePlaybackProgress(progressKey, 0);
      });
      video.addEventListener("error", () => {
        UI.showToast("Ошибка загрузки видеопотока (возможно, нет сети).", "error");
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
        if (!Number.isFinite(video.duration)) return;
        const rect = progressWrap.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        video.currentTime = ratio * video.duration;
        updateTimeUi();
      });

      qualityEl?.addEventListener("change", () => {
        const nextQ = qualityEl.value;
        const nextSrc = sourceSpec.sources[nextQ];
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
          UI.showToast(`Выбрана озвучка: ${track?.label || "Original"}`, "info");
        });
      });

      demoSampleEl?.addEventListener("change", () => {
        activeDemoIdx = Number(demoSampleEl.value);
        mountActivePlayer(samples[activeDemoIdx], true);
      });

      document.getElementById("p-trailer-btn")?.addEventListener("click", () => {
        video.pause();
        UI.openTrailerModal(item.title, trailerKey);
      });
      document.getElementById("p-back-info-btn")?.addEventListener("click", () => {
        video.pause();
        renderUnavailableState();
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
      };
    }

    if (customConfig) {
      mountActivePlayer(customConfig, false);
    } else if (autoLaunchDemo) {
      mountActivePlayer(samples[activeDemoIdx], true);
    } else {
      renderUnavailableState();
    }
  }

  return { mount, destroy };
})();
