// =============================================================================
// Tokens at Work — Site Scripts
// Version: 2.21 (2026-12-01)
//
// Changelog:
//   v2.21 2026-12-01  Combined ▶ SHORT badge (bottom-center of video thumbnail).
//                     "Listen ↗" → "Listen here ↗" for clarity.
//                     Removed date from episode rows.
//   v2.20 2026-12-01  Episode cards: ▶ video badge on logo (cross-references
//                     report.videoUrl via ep.reportUrl).
//   v2.19 2026-12-01  Always-visible ▶ badge on video thumbnail (no hover).
//                     Replaced circular ↗ with "Read report →" text link.
//   v2.18 2026-12-01  Play overlay (▶) on report card video thumbnail.
//                     "Read full report" tooltip on card-arrow.
//   v2.17 2026-12-01  Episode sort: use .number (week) as primary key
//                     instead of .date (which is always "today" on publish).
//   v2.16 2026-11-30  Report card logo is now a link to the short-form video
//                     when report.videoUrl is present in catalog.json.
//   v2.15 2026-11-29  Topic reports now use reportRow (flat .episode-row
//                     style) instead of boxed reportCard grid.
//                     Matches LATEST PODCAST BRIEFING layout.
//   v2.14 2026-11-29  Added .episode-content class to middle div in
//                     episodeCard so CSS can control flex sizing.
//                     Fixes first episode wrapping to multiple rows.
//   v2.13 2026-11-29  Archive entries: wrapped row-top + summary in
//                     .archive-content div for proper alignment.
//   v2.12 2026-11-29  Added Spotify + Amazon platform links on podcast
//                     and topic pages (replaces "Listen ↗" when player
//                     is inline).
//   v2.11 2026-11-29  Added inline audio players on podcast page
//                     (data-podcast-player flag on episode list).
//   v2.10 2026-11-29  "Listen ↗" in episode cards now links to topic page
//                     (has embedded player) instead of raw MP3.
//   v2.9  2026-11-29  Added inline audio player on topic pages
//                     (data-topic-audio).
//   v2.8  2026-11-29  Topics grid shows topic name, "Covers:" focus line,
//                     and metadata (sources, articles, report count).
//   v2.7  2026-11-29  Added "Covers: " prefix to topic tagline.
//   v2.6  2026-11-29  Added data-topic-logo filler (topic page hero image).
//   v2.5  2026-11-29  Topic auto-detection from URL path. Dynamic kicker,
//                     name, tagline. Dynamic topics grid. Sources count.
//                     data-latest-episodes (one per topic, up to 2).
//   v2.4  2026-11-29  Replaced data-latest-episode with data-latest-episodes.
//   v2.3  2026-11-29  Added report/episode logo (from catalog .logo field).
//   v2.2  2026-11-29  Archive entries show report summary.
//   v2.1  2026-11-29  Report/episode card titles clickable.
//   v2.0  2026-11-27  Aligned with multi-report config.
//   v1.0  2026-11-22  Initial release.
//
// Depends on: /data/tokens-at-work/data/catalog.json
//   Required fields: topics, reports[], episodes[], metrics{}
//   Optional: topicFocus{}, topicIndex{}, reportMetrics{}
//   Report optional: videoUrl (path to short-form MP4, relative to site root)
//   Episode optional: reportUrl (used to cross-reference report.videoUrl)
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

  // v2.5: Auto-detect topic from URL path
  const pathParts = window.location.pathname.split('/').filter(Boolean);
  const detectedTopic = pathParts.length >= 2 ? pathParts[0] : null;

  // --- Load catalog ---
  let catalog;
  try {
    const response = await fetch(new URL('data/catalog.json', siteRoot));
    if (!response.ok) throw new Error(`Catalog request failed: ${response.status}`);
    catalog = await response.json();
  } catch (error) {
    document.querySelectorAll('[data-report-list], [data-archive], [data-topic-reports], [data-episode-list], [data-latest-episodes], [data-topic-episode]').forEach((el) => {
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

  // v2.5: Dynamic page title
  if (detectedTopic && topicName(detectedTopic)) {
    document.title = topicName(detectedTopic) + ' — Tokens at Work';
  }

  // --- Data ---
  const reports = [...(Array.isArray(catalog.reports) ? catalog.reports : [])]
    .filter((r) => r && r.week && r.url && r.title)
    .sort((a, b) => b.week.localeCompare(a.week) || String(a.topic).localeCompare(String(b.topic)));

  // v2.17: Sort by episode number (week) descending, date as tiebreaker
  const episodes = [...(Array.isArray(catalog.episodes) ? catalog.episodes : [])]
    .filter((ep) => ep && ep.title)
    .sort((a, b) => (b.number || 0) - (a.number || 0) || String(b.date || '').localeCompare(String(a.date || '')));

  // --- Renderers ---
  // v2.21: Combined ▶ SHORT badge + "Read report →"
  const reportCard = (report) => {
    const logo = report.videoUrl
      ? `<a href="${escapeHtml(siteUrl(report.videoUrl))}" target="_blank" class="card-logo-link" aria-label="Watch short video">${logoImg(report.logo)}<span class="video-badge">▶ SHORT</span></a>`
      : logoImg(report.logo);
    return `<article class="report-card">${logo}<div class="card-topline"><span class="topic-tag ${tagClass(report.topic)}">${escapeHtml(topicName(report.topic).toUpperCase())}</span><span class="mono">${escapeHtml(report.week)}</span></div><h3><a href="${escapeHtml(siteUrl(report.url))}" class="card-title-link">${escapeHtml(report.title)}</a></h3><p>${escapeHtml(report.summary || '')}</p><div class="card-footer"><span>${report.minutes ? `${escapeHtml(report.minutes)} MIN READ · ` : ''}WEEKLY INTELLIGENCE</span><a href="${escapeHtml(siteUrl(report.url))}" class="card-read-link">Read report →</a></div></article>`;
  };

  // v2.15: Flat row style for topic page reports (matches episode-row layout)
  const reportRow = (report) => `<article class="episode-row">${logoImg(report.logo)}<span class="mono">${escapeHtml(report.week)}</span><div class="episode-content"><div class="card-topline"><span class="topic-tag ${tagClass(report.topic)}">${escapeHtml(topicName(report.topic).toUpperCase())}</span>${report.minutes ? `<span class="mono">${escapeHtml(report.minutes)} MIN READ</span>` : ''}</div><h3><a href="${escapeHtml(siteUrl(report.url))}" class="card-title-link">${escapeHtml(report.title)}</a></h3><p>${escapeHtml(report.summary || '')}</p></div><a class="text-link" href="${escapeHtml(siteUrl(report.url))}">Read ↗</a></article>`;

  // v2.21: Episode card with ▶ SHORT badge + "Listen here ↗" (no date)
  const episodeCard = (ep) => {
    const topic = (Array.isArray(ep.topics) && ep.topics.length) ? ep.topics[0] : 'default';
    const listenHref = topic !== 'default' ? topic + '/index.html' : (ep.url || 'podcast/index.html');
    const matchReport = reports.find(r => r.url === ep.reportUrl);
    const logo = matchReport && matchReport.videoUrl
      ? `<a href="${escapeHtml(siteUrl(matchReport.videoUrl))}" target="_blank" class="card-logo-link" aria-label="Watch short video">${logoImg(ep.logo)}<span class="video-badge">▶ SHORT</span></a>`
      : logoImg(ep.logo);
    return `<article class="episode-row">${logo}<div class="episode-content"><div class="card-topline"><span class="topic-tag ${tagClass(topic)}">${escapeHtml(topicName(topic).toUpperCase())}</span></div><h3><a href="${escapeHtml(siteUrl(ep.reportUrl ? ep.reportUrl : ep.url))}" class="card-title-link">${escapeHtml(ep.title)}</a></h3><p>${escapeHtml(ep.summary || '')}</p></div>${ep.url ? `<a class="text-link" href="${escapeHtml(siteUrl(listenHref))}">Listen here ↗</a>` : ''}</article>`;
  };

  // v2.12: Platform links helper
  const platformLinks = () => `<div class="episode-platforms"><a href="https://open.spotify.com/show/3bOcmE7u4HKrQO4NXwn1r5" target="_blank" rel="noopener">Spotify ↗</a><a href="https://music.amazon.com/podcasts/a71db7b2-f0c7-4c31-a400-b7e5cb474611/tokens-at-work" target="_blank" rel="noopener">Amazon ↗</a></div>`;

  // --- Metrics ---
  document.querySelectorAll('[data-metric]').forEach((el) => {
    const key = el.dataset.metric;
    if (catalog.metrics && catalog.metrics[key] !== undefined) el.textContent = String(catalog.metrics[key]);
  });

  // v2.4: Dynamic sources count
  document.querySelectorAll('[data-sources-count]').forEach((el) => {
    el.textContent = catalog.metrics && catalog.metrics.sources ? catalog.metrics.sources + '+' : '';
  });

  // v2.5: Dynamic topic kicker
  document.querySelectorAll('[data-topic-kicker]').forEach((el) => {
    const idx = (catalog.topicIndex || {})[detectedTopic] || 1;
    el.textContent = 'COVERAGE AREA / ' + String(idx).padStart(2, '0');
  });

  // v2.5: Dynamic topic name
  document.querySelectorAll('[data-topic-name]').forEach((el) => {
    el.textContent = topicName(detectedTopic) || '';
  });

  // v2.7: Dynamic topic tagline (with "Covers: " prefix)
  document.querySelectorAll('[data-topic-tagline]').forEach((el) => {
    const focus = (catalog.topicFocus || {})[detectedTopic] || '';
    el.textContent = focus ? 'Covers: ' + focus : '';
  });

  // v2.6: Dynamic topic logo (topic page hero image)
  document.querySelectorAll('[data-topic-logo]').forEach((el) => {
    if (detectedTopic) {
      el.src = siteUrl('assets/images/' + detectedTopic + '-logo.png');
      el.alt = topicName(detectedTopic);
    }
  });

  // v2.5: Per-report metrics (topic pages)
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

  // v2.15: Per-topic reports (topic pages) — now uses reportRow (flat style)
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
                <a class="archive-row" href="${escapeHtml(siteUrl(r.url))}">
                  ${logoImg(r.logo)}
                  <div class="archive-content">
                    <span class="archive-row-top">
                      <span class="topic-tag ${tagClass(r.topic)}">${escapeHtml(topicName(r.topic))}</span>
                      <span class="archive-title">${escapeHtml(r.title)}</span>
                    </span>
                    ${r.summary ? `<p class="archive-summary">${escapeHtml(r.summary)}</p>` : ''}
                  </div>
                  <span class="card-arrow" aria-hidden="true">↗</span>
                </a>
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

    // v2.11: Inject inline audio players + v2.12: platform links (podcast page only)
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

  // v2.4: Latest episodes (homepage, one per topic, up to 2)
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

  // v2.5: Per-topic episode (topic pages, auto-detected)
  document.querySelectorAll('[data-topic-episode]').forEach((el) => {
    const topic = el.dataset.topicEpisode || detectedTopic;
    const episode = episodes.find((ep) => (Array.isArray(ep.topics) ? ep.topics : []).includes(topic));
    el.innerHTML = episode
      ? episodeCard(episode)
      : `<div class="episode-preview"><strong>First topic briefing in preparation</strong><p>Opening briefings cover ${Object.values(topics).join(' and ')}.</p><a class="text-link" href="${escapeHtml(siteUrl('archive/index.html'))}">View published episodes →</a></div>`;
  });

  // v2.9: Inline audio player + v2.12: platform links (topic pages)
  document.querySelectorAll('[data-topic-audio]').forEach((el) => {
    const topic = el.dataset.topicAudio || detectedTopic;
    if (!topic) return;
    const episode = episodes.find((ep) => (Array.isArray(ep.topics) ? ep.topics : []).includes(topic));
    if (episode && episode.url) {
      el.innerHTML = `<audio controls preload="metadata" class="topic-audio" src="${escapeHtml(siteUrl(episode.url))}"></audio>` + platformLinks();
    }
  });

  // v2.8: Dynamic topics grid with metadata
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