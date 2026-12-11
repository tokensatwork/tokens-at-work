// =============================================================================
// Tokens at Work — Site Scripts
// Version: 2.31 (2026-12-16)
//
// Changelog:
//   v2.31 (2026-12-16)  episodeCard: added "Watch ↗" link to long-form
//                       YouTube video (from matched report's youtubeLongId).
//                       Wrapped action links in .row-links for consistent
//                       stacking (matches reportRow layout).
//   v2.30 (2026-12-11)  Fixed sandbox link path: sandbox/index.html →
//                       ../sandbox/index.html (resolves correctly from
//                       archive page).
//   v2.29 (2026-12-11)  Sandbox placeholder: clickable link to sandbox page
//                       with logo (replaces "+" placeholder).
//   v2.28 (2026-12-11)  Archive: "Watch ↗" link to long-form YouTube
//                       (from catalog youtubeLongId).
//   v2.27 (2026-12-11)  Report card/row: "Watch ↗" link to long-form
//                       YouTube video (from catalog youtubeLongId).
//                       reportRow: wrapped links in .row-links for stacking.
//   v2.26 (2026-12-06)  Report row: logo wraps in card-logo-link with
//                       ▶ SHORT badge (matches podcast area).
//   v2.25 (2026-12-06)  Report row: "Watch short ▶" link (video cross-ref).
//   v2.24 (2026-12-06)  Listen link anchors to #podcast on topic page.
//   v2.23 (2026-12-06)  Report card: "Listen here ▶" link (cross-ref to episode).
//   v2.22 (2026-12-02)  Fix Amazon URL. Add rel="noopener" to video links.
//                       SANDBOX placeholder week → "COMING SOON".
//   v2.21 (2026-12-01)  ▶ SHORT badge. "Read report →" / "Listen here ↗".
//                       Removed episode date. Featured cards (archive).
//                       Sandbox placeholder (3rd card, dashed border).
//   v2.17 (2026-12-01)  Episode sort by .number. Logo links to video.
//   v2.15 (2026-11-29)  Topic reports flat row. Episode content class.
//                       Archive alignment. Platform links. Inline audio.
//   v2.5  (2026-11-29)  Topic auto-detection. Dynamic fields. Topics grid.
//   v2.0  (2026-11-27)  Multi-report config.
//   v1.0  (2026-11-22)  Initial release.
//
// Depends on: /data/tokens-at-work/data/catalog.json
//   Required: topics, reports[], episodes[], metrics{}
//   Optional: topicFocus{}, topicIndex{}, reportMetrics{}
//   Report optional: videoUrl (path to short-form MP4, relative to site root)
//   Report optional: youtubeLongId (YouTube video ID for long-form)
//   Episode optional: reportUrl (cross-references report.videoUrl)
// =============================================================================

document.addEventListener('DOMContentLoaded', async () => {
  // --- Mobile nav toggle ---
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.primary-nav');
  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('is-open', !open);
    });
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) {
        menuButton.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
      }
    });
  }

  // --- Dynamic year ---
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  // --- Resolve site root ---
  const scriptElement = document.querySelector('script[src*="main.js"]');
  if (!scriptElement) return;
  const siteRoot = new URL('../../', scriptElement.src);

  // --- Auto-detect topic from URL path ---
  const pathParts = window.location.pathname.split('/').filter(Boolean);
  const detectedTopic = pathParts.length >= 2 ? pathParts[0] : null;

  // --- Load catalog ---
  let catalog;
  try {
    const response = await fetch(new URL('data/catalog.json', siteRoot));
    if (!response.ok) throw new Error(`Catalog request failed: ${response.status}`);
    catalog = await response.json();
  } catch (error) {
    document.querySelectorAll('[data-report-list], [data-archive], [data-topic-reports], [data-episode-list], [data-latest-episodes], [data-topic-episode], [data-latest-featured]').forEach((el) => {
      el.innerHTML = '<p class="empty-state">The publication index is temporarily unavailable.</p>';
    });
    console.error('Tokens at Work catalog could not be loaded.', error);
    return;
  }

  // --- Helpers ---
  const siteUrl = (path) => new URL(String(path || '').replace(/^\//, ''), siteRoot).href;
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const logoImg = (logoPath) => logoPath
    ? `<img class="card-logo" src="${escapeHtml(siteUrl(logoPath))}" alt="" width="96" height="96">`
    : '';

  const topics = catalog.topics || {};
  const topicName = (key) => topics[key] || key;
  const tagClass = (topic) => 'tag-' + (topic || 'default');

  // --- Dynamic page title ---
  if (detectedTopic && topicName(detectedTopic)) {
    document.title = topicName(detectedTopic) + ' — Tokens at Work';
  }

  // --- Data ---
  const reports = [...(Array.isArray(catalog.reports) ? catalog.reports : [])]
    .filter((r) => r && r.week && r.url && r.title)
    .sort((a, b) => b.week.localeCompare(a.week) || String(a.topic).localeCompare(String(b.topic)));

  const episodes = [...(Array.isArray(catalog.episodes) ? catalog.episodes : [])]
    .filter((ep) => ep && ep.title)
    .sort((a, b) => (b.number || 0) - (a.number || 0) || String(b.date || '').localeCompare(String(a.date || '')));

  // --- Renderers ---
  const reportCard = (report) => {
    const logo = report.videoUrl
      ? `<a href="${escapeHtml(siteUrl(report.videoUrl))}" target="_blank" rel="noopener" class="card-logo-link" aria-label="Watch short video">${logoImg(report.logo)}<span class="video-badge">▶ SHORT</span></a>`
      : logoImg(report.logo);
    const matchEpisode = episodes.find(ep => ep.reportUrl === report.url && ep.url);
    const listenLink = matchEpisode
      ? (() => {
          const topic = (Array.isArray(matchEpisode.topics) && matchEpisode.topics.length) ? matchEpisode.topics[0] : 'default';
          const href = topic !== 'default' ? topic + '/index.html#podcast' : (matchEpisode.url || 'podcast/index.html');
          return `<a href="${escapeHtml(siteUrl(href))}" class="card-read-link">Listen here ▶</a>`;
        })()
      : '';
    const watchLink = report.youtubeLongId
      ? `<a href="https://www.youtube.com/watch?v=${escapeHtml(report.youtubeLongId)}" target="_blank" rel="noopener" class="card-read-link">Watch ↗</a>`
      : '';
    return `<article class="report-card">${logo}<div class="card-topline"><span class="topic-tag ${tagClass(report.topic)}">${escapeHtml(topicName(report.topic).toUpperCase())}</span><span class="mono">${escapeHtml(report.week)}</span></div><h3><a href="${escapeHtml(siteUrl(report.url))}" class="card-title-link">${escapeHtml(report.title)}</a></h3><p>${escapeHtml(report.summary || '')}</p><div class="card-footer"><span>${report.minutes ? `${escapeHtml(report.minutes)} MIN READ · ` : ''}WEEKLY INTELLIGENCE</span><a href="${escapeHtml(siteUrl(report.url))}" class="card-read-link">Read report →</a>${listenLink}${watchLink}</div></article>`;
  };

  const reportRow = (report) => {
    const logo = report.videoUrl
      ? `<a href="${escapeHtml(siteUrl(report.videoUrl))}" target="_blank" rel="noopener" class="card-logo-link" aria-label="Watch short video">${logoImg(report.logo)}<span class="video-badge">▶ SHORT</span></a>`
      : logoImg(report.logo);
    const watchLink = report.youtubeLongId
      ? `<a href="https://www.youtube.com/watch?v=${escapeHtml(report.youtubeLongId)}" target="_blank" rel="noopener" class="card-read-link">Watch ↗</a>`
      : '';
    return `<article class="episode-row">${logo}<span class="mono">${escapeHtml(report.week)}</span><div class="episode-content"><div class="card-topline"><span class="topic-tag ${tagClass(report.topic)}">${escapeHtml(topicName(report.topic).toUpperCase())}</span>${report.minutes ? `<span class="mono">${escapeHtml(report.minutes)} MIN READ</span>` : ''}</div><h3><a href="${escapeHtml(siteUrl(report.url))}" class="card-title-link">${escapeHtml(report.title)}</a></h3><p>${escapeHtml(report.summary || '')}</p></div><div class="row-links"><a class="text-link" href="${escapeHtml(siteUrl(report.url))}">Read ↗</a>${watchLink}</div></article>`;
  };

  const episodeCard = (ep) => {
    const topic = (Array.isArray(ep.topics) && ep.topics.length) ? ep.topics[0] : 'default';
    const listenHref = topic !== 'default' ? topic + '/index.html' : (ep.url || 'podcast/index.html');
    const matchReport = reports.find(r => r.url === ep.reportUrl);
    const logo = matchReport && matchReport.videoUrl
      ? `<a href="${escapeHtml(siteUrl(matchReport.videoUrl))}" target="_blank" rel="noopener" class="card-logo-link" aria-label="Watch short video">${logoImg(ep.logo)}<span class="video-badge">▶ SHORT</span></a>`
      : logoImg(ep.logo);
    const watchLink = matchReport && matchReport.youtubeLongId
      ? `<a href="https://www.youtube.com/watch?v=${escapeHtml(matchReport.youtubeLongId)}" target="_blank" rel="noopener" class="text-link">Watch ↗</a>`
      : '';
    return `<article class="episode-row">${logo}<div class="episode-content"><div class="card-topline"><span class="topic-tag ${tagClass(topic)}">${escapeHtml(topicName(topic).toUpperCase())}</span></div><h3><a href="${escapeHtml(siteUrl(ep.reportUrl ? ep.reportUrl : ep.url))}" class="card-title-link">${escapeHtml(ep.title)}</a></h3><p>${escapeHtml(ep.summary || '')}</p></div><div class="row-links">${ep.url ? `<a class="text-link" href="${escapeHtml(siteUrl(listenHref))}">Listen here ↗</a>` : ''}${watchLink}</div></article>`;
  };

  const platformLinks = () => `<div class="episode-platforms"><a href="https://open.spotify.com/show/3bOcmE7u4HKrQO4NXwn1r5" target="_blank" rel="noopener">Spotify ↗</a><a href="https://music.amazon.com/podcasts/a71db7b2-f0c7-4c31-a400-b7e5cb474611/tokens-at-work" target="_blank" rel="noopener">Amazon ↗</a></div>`;

  // --- Metrics ---
  document.querySelectorAll('[data-metric]').forEach((el) => {
    const key = el.dataset.metric;
    if (catalog.metrics && catalog.metrics[key] !== undefined) el.textContent = String(catalog.metrics[key]);
  });

  document.querySelectorAll('[data-sources-count]').forEach((el) => {
    el.textContent = catalog.metrics && catalog.metrics.sources ? catalog.metrics.sources + '+' : '';
  });

  // --- Dynamic topic fields ---
  document.querySelectorAll('[data-topic-kicker]').forEach((el) => {
    const idx = (catalog.topicIndex || {})[detectedTopic] || 1;
    el.textContent = 'COVERAGE AREA / ' + String(idx).padStart(2, '0');
  });

  document.querySelectorAll('[data-topic-name]').forEach((el) => {
    el.textContent = topicName(detectedTopic) || '';
  });

  document.querySelectorAll('[data-topic-tagline]').forEach((el) => {
    const focus = (catalog.topicFocus || {})[detectedTopic] || '';
    el.textContent = focus ? 'Covers: ' + focus : '';
  });

  document.querySelectorAll('[data-topic-logo]').forEach((el) => {
    if (detectedTopic) {
      el.src = siteUrl('assets/images/' + detectedTopic + '-logo.png');
      el.alt = topicName(detectedTopic);
    }
  });

  document.querySelectorAll('[data-report-metrics]').forEach((el) => {
    const topic = el.dataset.reportMetrics || detectedTopic;
    const rm = catalog.reportMetrics && catalog.reportMetrics[topic];
    if (!rm) { el.innerHTML = ''; return; }
    el.innerHTML =
      '<div class="report-metrics">' +
        '<div class="report-metric"><strong>' + (rm.articlesCollected || 0).toLocaleString() + '</strong><span>ARTICLES REVIEWED</span></div>' +
      '</div>';
  });

  // --- Latest reports grid (homepage) ---
  document.querySelectorAll('[data-report-list]').forEach((el) => {
    const limit = Number(el.dataset.limit) || reports.length;
    const items = reports.slice(0, limit);
    el.innerHTML = items.length ? items.map(reportCard).join('') : '<p class="empty-state">The first weekly reports are in preparation.</p>';
  });

  // --- Featured latest (archive page — 2 reports + sandbox placeholder) ---
  document.querySelectorAll('[data-latest-featured]').forEach((el) => {
    const seen = new Set();
    const latest = reports.filter((r) => {
      if (seen.has(r.topic)) return false;
      seen.add(r.topic);
      return true;
    }).slice(0, 2);
    el.innerHTML = latest.length
      ? `<div class="featured-grid archive-featured-grid">${latest.map((r) =>
          `<div class="featured-card">
            <a href="${escapeHtml(siteUrl(r.videoUrl))}" target="_blank" rel="noopener" class="card-logo-link featured-logo-link" aria-label="Watch short video">${logoImg(r.logo)}<span class="video-badge featured-badge">▶ SHORT</span></a>
            <p class="featured-topic">${escapeHtml(topicName(r.topic).toUpperCase())}</p>
            <p class="featured-week mono">${escapeHtml(r.week)}</p>
            <a class="card-read-link" href="${escapeHtml(siteUrl(r.url))}">Read ↗</a>
          </div>`
        ).join('')}
        <a href="../sandbox/index.html" class="featured-card featured-placeholder" style="text-decoration:none">
          <img class="card-logo" src="${escapeHtml(siteUrl('assets/images/sandbox-logo.png'))}" alt="Sandbox" width="100" height="100">
          <p class="featured-topic">SANDBOX</p>
          <p class="featured-week mono">UNDER CONSTRUCTION</p>
          <p class="featured-coming">Testing ideas &amp; future directions…</p>
        </a></div>`
      : '<p class="empty-state">No reports published yet.</p>';
  });

  // --- Per-topic reports (topic pages) ---
  document.querySelectorAll('[data-topic-reports]').forEach((el) => {
    const topic = el.dataset.topicReports || detectedTopic;
    const items = reports.filter((r) => r.topic === topic);
    el.innerHTML = items.length ? items.map(reportRow).join('') : '<p class="empty-state">The first topic reports are in preparation.</p>';
  });

  // --- Archive ---
  const archive = document.querySelector('[data-archive]');
  if (archive) {
    const years = new Map();
    reports.forEach((r) => {
      const [year, week] = r.week.split('-');
      if (!/^\d{4}$/.test(year || '') || !/^W\d{2}$/.test(week || '')) return;
      if (!years.has(year)) years.set(year, new Map());
      const weeks = years.get(year);
      if (!weeks.has(week)) weeks.set(week, []);
      weeks.get(week).push(r);
    });
    archive.innerHTML = years.size
      ? [...years.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([year, weeks]) =>
          `<section class="archive-year"><h2>${escapeHtml(year)}</h2>${[...weeks.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([week, items]) =>
            `<div class="week-group"><h3>${escapeHtml(week)}</h3>${items.map((r) =>
              `<div class="archive-entry">
                <div class="archive-row">
                  ${r.videoUrl
                    ? `<a href="${escapeHtml(siteUrl(r.videoUrl))}" target="_blank" rel="noopener" class="card-logo-link" aria-label="Watch short video">${logoImg(r.logo)}<span class="video-badge">▶ SHORT</span></a>`
                    : logoImg(r.logo)}
                  <div class="archive-content">
                    <span class="archive-row-top">
                      <span class="topic-tag ${tagClass(r.topic)}">${escapeHtml(topicName(r.topic))}</span>
                      <a class="archive-title" href="${escapeHtml(siteUrl(r.url))}">${escapeHtml(r.title)}</a>
                    </span>
                    ${r.summary ? `<p class="archive-summary">${escapeHtml(r.summary)}</p>` : ''}
                  </div>
                  <div class="row-links"><a class="card-read-link" href="${escapeHtml(siteUrl(r.url))}">Read report →</a>${r.youtubeLongId ? `<a href="https://www.youtube.com/watch?v=${escapeHtml(r.youtubeLongId)}" target="_blank" rel="noopener" class="card-read-link">Watch ↗</a>` : ''}</div>
                </div>
              </div>`
            ).join('')}</div>`
          ).join('')}</section>`
        ).join('')
      : '<p class="empty-state">No reports have been published yet.</p>';
  }

  // --- Episode list (podcast page) ---
  const episodeList = document.querySelector('[data-episode-list]');
  if (episodeList) {
    episodeList.innerHTML = episodes.length
      ? `<div class="episode-list">${episodes.map(episodeCard).join('')}</div>`
      : '<p class="empty-state">The first weekly podcast briefings are in preparation.</p>';

    if (episodeList.hasAttribute('data-podcast-player')) {
      const rows = episodeList.querySelectorAll('.episode-row');
      rows.forEach((row, idx) => {
        const ep = episodes[idx];
        if (ep && ep.url) {
          const audio = document.createElement('audio');
          audio.controls = true;
          audio.preload = 'none';
          audio.className = 'topic-audio';
          audio.src = siteUrl(ep.url);
          row.appendChild(audio);
        }
        const links = document.createElement('div');
        links.innerHTML = platformLinks();
        row.appendChild(links);
      });
    }
  }

  // --- Latest episodes (homepage) ---
  const latestEpisodes = document.querySelector('[data-latest-episodes]');
  if (latestEpisodes) {
    const seen = new Set();
    const latest = episodes.filter((ep) => {
      const topic = (Array.isArray(ep.topics) && ep.topics.length) ? ep.topics[0] : 'default';
      if (seen.has(topic)) return false;
      seen.add(topic);
      return true;
    }).slice(0, 2);
    latestEpisodes.innerHTML = latest.length
      ? latest.map(episodeCard).join('')
      : '<p class="empty-state">Our first topic briefings are in preparation.</p>';
  }

  // --- Per-topic episode (topic pages) ---
  document.querySelectorAll('[data-topic-episode]').forEach((el) => {
    const topic = el.dataset.topicEpisode || detectedTopic;
    const episode = episodes.find((ep) => (Array.isArray(ep.topics) ? ep.topics : []).includes(topic));
    el.innerHTML = episode
      ? episodeCard(episode)
      : `<div class="episode-preview"><strong>First topic briefing in preparation</strong><p>Opening briefings cover ${Object.values(topics).join(' and ')}.</p><a class="text-link" href="${escapeHtml(siteUrl('archive/index.html'))}">View published episodes →</a></div>`;
  });

  // --- Inline audio + platform links (topic pages) ---
  document.querySelectorAll('[data-topic-audio]').forEach((el) => {
    const topic = el.dataset.topicAudio || detectedTopic;
    if (!topic) return;
    const episode = episodes.find((ep) => (Array.isArray(ep.topics) ? ep.topics : []).includes(topic));
    if (episode && episode.url) {
      el.innerHTML = `<audio controls preload="metadata" class="topic-audio" src="${escapeHtml(siteUrl(episode.url))}"></audio>` + platformLinks();
    }
  });

  // --- Topics grid with metadata ---
  const topicsGrid = document.querySelector('[data-topics-grid]');
  if (topicsGrid) {
    const topicFocus = catalog.topicFocus || {};
    const reportMetrics = catalog.reportMetrics || {};
    const topicKeys = Object.keys(topics);
    topicsGrid.innerHTML = topicKeys.map((key) => {
      const name = topicName(key);
      const focus = topicFocus[key] || '';
      const rm = reportMetrics[key] || {};
      const reportCount = reports.filter((r) => r.topic === key).length;
      const logo = 'assets/images/' + key + '-logo.png';
      const href = key + '/index.html';
      const meta = [
        rm.sourcesConfigured ? 'From ' + rm.sourcesConfigured + ' sources' : null,
        rm.articlesCollected ? rm.articlesCollected + ' articles this week' : null,
        reportCount ? reportCount + ' reports' : null
      ].filter(Boolean).join(' · ');
      return `<a class="topic-tile" href="${escapeHtml(href)}"><img class="topic-tile-img" src="${escapeHtml(logo)}" alt="${escapeHtml(name)}"><div class="topic-tile-text"><strong>${escapeHtml(name)}</strong><span class="topic-tile-focus">Covers: ${escapeHtml(focus)}</span>${meta ? `<span class="topic-tile-meta">${escapeHtml(meta)}</span>` : ''}</div></a>`;
    }).join('');
  }
});   