(() => {
  "use strict";

  const api = "/api/learner-overview";
  const welcomeKey = (userId) => `nxv-welcome-seen:${userId}`;
  let latest = null;
  let requestPending = false;
  let progressSaveTimer;
  let youtubeApiPromise;

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);

  const formatCount = (value) => Number(value || 0).toLocaleString("en-IN");
  const formatWatchTime = (seconds) => {
    const total = Math.max(0, Number(seconds) || 0);
    if (total < 3600) return `${Math.floor(total / 60)}m`;
    const hours = total / 3600;
    return `${hours.toFixed(hours < 10 ? 1 : 0)}h`;
  };

  function overviewMarkup(data) {
    const entries = Array.isArray(data.leaderboard) ? data.leaderboard : [];
    const leaderboard = entries.length
      ? `<ol class="learner-leaderboard-list">${entries.map((entry) => `
          <li class="${entry.user_id === data.user_id ? "is-you" : ""}">
            <span class="learner-rank">${escapeHtml(entry.rank)}</span>
            <span class="learner-leader-name">${escapeHtml(entry.display_name)}</span>
            <strong>${formatCount(entry.coins)} <small>coins</small></strong>
          </li>`).join("")}</ol>`
      : `<div class="learner-leaderboard-empty"><span class="leaderboard-empty-mark">✦</span><p>Be the first to join the learning leaderboard.</p></div>`;

    return `
      <section class="learner-overview" id="learner-overview" aria-label="Your learning overview">
        <div class="learner-overview-main">
          <div class="learner-overview-heading">
            <div><div class="eyebrow">YOUR LEARNING SNAPSHOT</div><h2>Your momentum</h2></div>
            <span class="learner-live-badge"><i></i> SYNCED TO YOUR ACCOUNT</span>
          </div>
          <div class="learner-metric-grid">
            <article class="learner-metric learner-metric-coins">
              <span class="learner-metric-icon" aria-hidden="true">✦</span>
              <div><strong>${formatCount(data.balance)}</strong><span>Total coins</span></div>
              <small>+50 joining bonus included</small>
            </article>
            <article class="learner-metric learner-metric-watch">
              <span class="learner-metric-icon" aria-hidden="true">▷</span>
              <div><strong>${formatWatchTime(data.watch_seconds)}</strong><span>Video study time</span></div>
              <small>Foreground watch-time estimate</small>
            </article>
            <article class="learner-metric learner-metric-tests">
              <span class="learner-metric-icon" aria-hidden="true">✓</span>
              <div><strong>${formatCount(data.tests_taken)}</strong><span>Checks attempted</span></div>
              <small>Unique knowledge checks</small>
            </article>
          </div>
        </div>
        <aside class="learner-leaderboard" aria-labelledby="learner-leaderboard-title">
          <div class="learner-leaderboard-head">
            <div><div class="eyebrow">LEARN TOGETHER</div><h3 id="learner-leaderboard-title">Coin leaderboard</h3></div>
            <span class="learner-trophy" aria-hidden="true">♛</span>
          </div>
          ${leaderboard}
          <button type="button" class="learner-leaderboard-open" data-open-leaderboard>View full leaderboard <span aria-hidden="true">↗</span></button>
          <button type="button" class="learner-leaderboard-toggle" data-leaderboard-optin="${data.show_on_leaderboard ? "false" : "true"}">
            ${data.show_on_leaderboard ? "Leave leaderboard" : "Join the leaderboard"}<span aria-hidden="true">→</span>
          </button>
          <p class="learner-leaderboard-privacy">Your name appears only while you choose to participate.</p>
        </aside>
      </section>`;
  }

  function renderOverview() {
    const hero = document.querySelector(".unified-hero");
    if (!hero) return;
    document.querySelector("#learner-overview-error")?.remove();
    document.querySelector("#learner-overview")?.remove();
    if (latest) hero.insertAdjacentHTML("afterend", overviewMarkup(latest));
  }

  function renderOverviewError(status) {
    const hero = document.querySelector(".unified-hero");
    if (!hero || document.querySelector("#learner-overview-error")) return;
    hero.insertAdjacentHTML("afterend", `
      <section class="learner-overview-error" id="learner-overview-error" role="status">
        <span>We couldn’t load your coins and leaderboard right now (${escapeHtml(status)}).</span>
        <button type="button" data-overview-retry>Try again</button>
      </section>`);
  }

  function renderLeaderboardRows(entries, userId) {
    return entries.map((entry) => `
      <li class="${entry.user_id === userId ? "is-you" : ""}">
        <span class="learner-rank">${escapeHtml(entry.rank)}</span>
        <span class="learner-leader-name">${escapeHtml(entry.display_name)}</span>
        <strong>${formatCount(entry.coins)} <small>coins</small></strong>
      </li>`).join("");
  }

  async function loadLeaderboardPage(dialog, offset) {
    const list = dialog.querySelector(".leaderboard-panel-list");
    const status = dialog.querySelector(".leaderboard-panel-status");
    const more = dialog.querySelector("[data-leaderboard-more]");
    more.disabled = true;
    more.textContent = "Loading…";
    status.textContent = offset === 0 ? "Loading the leaderboard…" : "";
    try {
      const url = new URL(api, window.location.origin);
      url.searchParams.set("leaderboard", "all");
      url.searchParams.set("offset", String(offset));
      const response = await fetch(url, { credentials: "same-origin", cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not load the leaderboard.");
      const entries = Array.isArray(result.leaderboard) ? result.leaderboard : [];
      list.insertAdjacentHTML("beforeend", renderLeaderboardRows(entries, result.user_id));
      status.textContent = offset === 0 && entries.length === 0 ? "No learners have joined the leaderboard yet." : "";
      more.dataset.leaderboardMore = String(offset + entries.length);
      more.hidden = entries.length < 100;
      more.textContent = "Load more learners";
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : "Could not load the leaderboard. Try again.";
      more.textContent = offset === 0 ? "Retry" : "Retry loading more";
      more.dataset.leaderboardMore = String(offset);
      more.hidden = false;
    } finally {
      more.disabled = false;
    }
  }

  function openLeaderboardPanel() {
    let dialog = document.querySelector("#full-leaderboard-panel");
    if (dialog) {
      if (!dialog.open) dialog.showModal();
      dialog.querySelector(".leaderboard-panel-list").replaceChildren();
      void loadLeaderboardPage(dialog, 0);
      void loadOverview();
      return;
    }
    dialog = document.createElement("dialog");
    dialog.id = "full-leaderboard-panel";
    dialog.className = "full-leaderboard-dialog";
    dialog.setAttribute("aria-labelledby", "full-leaderboard-title");
    dialog.innerHTML = `
      <section class="full-leaderboard-card">
        <header class="full-leaderboard-heading">
          <div><div class="eyebrow">LEARN TOGETHER</div><h2 id="full-leaderboard-title">Coin leaderboard</h2><p>Ranked by total coins earned.</p></div>
          <button type="button" class="full-leaderboard-close" aria-label="Close leaderboard">×</button>
        </header>
        <ol class="learner-leaderboard-list leaderboard-panel-list"></ol>
        <p class="leaderboard-panel-status" role="status" aria-live="polite"></p>
        <button type="button" class="learner-leaderboard-open leaderboard-panel-more" data-leaderboard-more="0">Load more learners</button>
      </section>`;
    document.body.append(dialog);
    dialog.querySelector(".full-leaderboard-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
    dialog.querySelector("[data-leaderboard-more]").addEventListener("click", (event) => {
      const button = event.currentTarget;
      void loadLeaderboardPage(dialog, Number(button.dataset.leaderboardMore || 0));
    });
    dialog.showModal();
    void loadLeaderboardPage(dialog, 0);
  }

  async function postActivity(payload) {
    try {
      const response = await fetch(api, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) return;
      const result = await response.json();
      if (latest && typeof result.balance === "number") latest.balance = result.balance;
      if (latest && typeof result.watch_seconds === "number") {
        latest.watch_seconds = result.watch_seconds;
        latest.tests_taken = result.tests_taken;
        renderOverview();
      }
    } catch {
      // A temporary network issue should not interrupt the learning activity.
    }
  }

  async function loadOverview() {
    if (requestPending) return;
    requestPending = true;
    try {
      const response = await fetch(api, { credentials: "same-origin", cache: "no-store" });
      if (!response.ok) {
        renderOverviewError(response.status);
        return;
      }
      latest = await response.json();
      renderOverview();
      window.dispatchEvent(new CustomEvent("nxv-progress-restored", {
        detail: { progress: latest.studio_progress, completions: latest.studio_completions || [] },
      }));
      if (!latest.welcome_seen) {
        let seenLocally = false;
        try { seenLocally = localStorage.getItem(welcomeKey(latest.user_id)) === "1"; } catch {}
        if (seenLocally) {
          latest.welcome_seen = true;
          void postActivity({ mark_welcome_seen: true });
        } else {
          showWelcome();
        }
      }
    } catch {
      // The rest of the learning studio remains usable if overview data is unavailable.
    } finally {
      requestPending = false;
    }
  }

  function showActivityToast(message) {
    const toast = document.querySelector("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showActivityToast.timer);
    showActivityToast.timer = window.setTimeout(() => toast.classList.remove("show"), 3200);
  }

  window.nxvRecordCompletion = async (activityType, activityKey) => {
    try {
      const response = await fetch(api, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completion: { activity_type: activityType, activity_key: activityKey } }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not save this completion.");
      if (latest && typeof result.balance === "number") {
        latest.balance = result.balance;
        renderOverview();
      }
      window.dispatchEvent(new CustomEvent("nxv-activity-completed", { detail: result }));
      showActivityToast(result.coins_awarded > 0
        ? `Completed! You earned ${result.coins_awarded} coins.`
        : "This activity is already completed; your progress is saved.");
      return result;
    } catch (error) {
      showActivityToast(error instanceof Error ? error.message : "Could not save this completion. Try again.");
      return null;
    }
  };

  window.addEventListener("nxv-progress-changed", (event) => {
    window.clearTimeout(progressSaveTimer);
    const progress = event.detail;
    progressSaveTimer = window.setTimeout(() => {
      void postActivity({ studio_progress: progress });
    }, 700);
  });

  function ensureYouTubeApi() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (youtubeApiPromise) return youtubeApiPromise;
    youtubeApiPromise = new Promise((resolve, reject) => {
      const previousReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof previousReady === "function") previousReady();
        if (window.YT?.Player) resolve(window.YT);
        else reject(new Error("YouTube player API did not initialize."));
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.onerror = () => reject(new Error("Could not load YouTube player controls."));
        document.head.append(script);
      }
    });
    return youtubeApiPromise;
  }

  function trackVideoCompletion() {
    const iframe = document.querySelector("#modal[open] iframe.video-frame[data-video-id]");
    if (!iframe || iframe.dataset.completionTracking) return;
    iframe.dataset.completionTracking = "loading";
    void ensureYouTubeApi().then((YT) => {
      if (!iframe.isConnected) return;
      iframe.dataset.completionTracking = "ready";
      new YT.Player(iframe, {
        events: {
          onStateChange: (event) => {
            if (event.data === YT.PlayerState.ENDED) {
              void window.nxvRecordCompletion("video", iframe.dataset.videoId);
            }
          },
        },
      });
    }).catch(() => {
      delete iframe.dataset.completionTracking;
    });
  }

  new MutationObserver(trackVideoCompletion).observe(document.querySelector("#modal-content"), {
    childList: true,
    subtree: true,
  });

  async function setLeaderboardPreference(toggle) {
    const previousLabel = toggle.textContent.trim();
    const shouldJoin = toggle.dataset.leaderboardOptin === "true";
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    toggle.disabled = true;
    toggle.textContent = shouldJoin ? "Joining…" : "Leaving…";
    document.querySelector(".learner-leaderboard-feedback")?.remove();

    try {
      const response = await fetch(api, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ show_on_leaderboard: shouldJoin }),
        signal: controller.signal,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || typeof result.show_on_leaderboard !== "boolean") {
        throw new Error(result.error || "Could not update your leaderboard setting.");
      }

      if (latest) {
        latest.show_on_leaderboard = result.show_on_leaderboard;
        renderOverview();
      }
      void loadOverview();
    } catch (error) {
      toggle.disabled = false;
      toggle.textContent = previousLabel;
      const feedback = document.createElement("p");
      feedback.className = "learner-leaderboard-feedback";
      feedback.setAttribute("role", "status");
      feedback.textContent = error instanceof Error && error.name === "AbortError"
        ? "That took too long. Check your connection and try again."
        : error instanceof Error ? error.message : "Could not update your leaderboard setting. Try again.";
      toggle.insertAdjacentElement("afterend", feedback);
    } finally {
      window.clearTimeout(timeout);
    }
  }

  function showWelcome() {
    if (document.querySelector("#welcome-bonus")) return;
    if (latest) {
      latest.welcome_seen = true;
      try { localStorage.setItem(welcomeKey(latest.user_id), "1"); } catch {}
      // Persist as soon as the welcome appears so a refresh or early tab close
      // cannot make the joining message show again.
      void postActivity({ mark_welcome_seen: true });
    }
    const firstName = String(latest?.name || "Learner").trim().split(/\s+/)[0];
    const dialog = document.createElement("dialog");
    dialog.id = "welcome-bonus";
    dialog.className = "welcome-bonus-dialog";
    dialog.setAttribute("aria-labelledby", "welcome-bonus-title");
    dialog.innerHTML = `
      <div class="welcome-bonus-card">
        <button class="welcome-bonus-close" type="button" aria-label="Close welcome message">×</button>
        <div class="welcome-logo-wrap"><img src="/studio/assets/nxgenvarsity-logo.png" alt="NxGenVarsity" /></div>
        <span class="welcome-kicker">YOUR NEXT CHAPTER STARTS HERE</span>
        <h2 id="welcome-bonus-title">Welcome, ${escapeHtml(firstName)}!</h2>
        <p>Your learning journey begins with a little extra momentum.</p>
        <div class="welcome-reward"><span aria-hidden="true">✦</span><strong>+50</strong><span>joining coins</span></div>
        <p class="welcome-note">Your joining bonus is already in your wallet. Earn more as you learn and complete checks.</p>
        <button class="welcome-bonus-continue" type="button">Start learning <span aria-hidden="true">→</span></button>
      </div>`;
    document.body.append(dialog);
    const close = () => { if (dialog.open) dialog.close(); };
    dialog.querySelector(".welcome-bonus-close").addEventListener("click", close);
    dialog.querySelector(".welcome-bonus-continue").addEventListener("click", close);
    dialog.showModal();
  }

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const answer = target?.closest("[data-answer], [data-bank-answer]");
    if (answer) {
      const activityKey = answer.hasAttribute("data-bank-answer")
        ? `quiz:${answer.dataset.bankModule}:${answer.dataset.bankIndex}`
        : `check:${answer.dataset.module}:${answer.dataset.lesson}`;
      void postActivity({ activity_key: activityKey });
      return;
    }

    const toggle = target?.closest("[data-leaderboard-optin]");
    if (toggle) {
      void setLeaderboardPreference(toggle);
      return;
    }
    if (target?.closest("[data-open-leaderboard]")) {
      openLeaderboardPanel();
      return;
    }
    if (target?.closest("[data-overview-retry]")) {
      document.querySelector("#learner-overview-error")?.remove();
      void loadOverview();
    }
  }, true);

  let watchTick = Date.now();
  window.setInterval(() => {
    const now = Date.now();
    const isWatching = document.visibilityState === "visible"
      && Boolean(document.querySelector("#modal[open] .video-frame"));
    const seconds = isWatching ? Math.min(30, Math.floor((now - watchTick) / 1000)) : 0;
    watchTick = now;
    if (seconds > 0) void postActivity({ watch_seconds: seconds });
  }, 10000);

  window.addEventListener("hashchange", () => window.setTimeout(() => {
    renderOverview();
    if (!latest) void loadOverview();
  }, 0));

  void loadOverview();
})();
