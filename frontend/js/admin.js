// admin.js — loads and renders the management-only results dashboard.

const user = Session.requireRole('management');
if (user) {
  document.getElementById('userLabel').textContent = `${user.full_name} · ${user.index_number}`;
}

async function loadDashboard() {
  try {
    const [summary, rejections] = await Promise.all([
      apiRequest('/api/admin/summary'),
      apiRequest('/api/admin/rejections'),
    ]);
    renderStats(summary);
    renderResults(summary.categories);
    renderRejections(rejections);
  } catch (err) {
    document.getElementById('resultsContainer').innerHTML =
      `<p class="empty-note">Could not load results: ${escapeHtml(err.message)}</p>`;
  }
}

function renderStats(summary) {
  const cards = document.querySelectorAll('#statRow .stat-card');
  cards[0].querySelector('.stat-number').textContent = summary.totalVotesCast;
  cards[1].querySelector('.stat-number').textContent = summary.totalRejected;
  cards[2].querySelector('.stat-number').textContent = summary.totalRegisteredVoters;
}

function renderResults(categories) {
  const container = document.getElementById('resultsContainer');
  if (!categories.length) {
    container.innerHTML = '<p class="empty-note">No categories have been created yet.</p>';
    return;
  }

  container.innerHTML = categories.map((cat) => {
    const max = Math.max(1, ...cat.candidates.map((c) => c.vote_count));
    const rows = cat.candidates.map((c) => {
      const pct = Math.round((c.vote_count / max) * 100);
      return `
        <tr>
          <td>
            ${escapeHtml(c.name)}
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          </td>
          <td style="text-align:right; font-family: var(--font-mono);">${c.vote_count}</td>
        </tr>`;
    }).join('');

    return `
      <section class="category-block">
        <div class="category-header">
          <div>
            <h2>${escapeHtml(cat.name)}</h2>
            ${cat.description ? `<div class="category-desc">${escapeHtml(cat.description)}</div>` : ''}
          </div>
          <span class="status-pill voted">${cat.totalVotesCast} votes cast</span>
        </div>
        <div style="padding: 4px 22px 20px;">
          <table class="results-table">
            <thead><tr><th>Candidate</th><th style="text-align:right;">Votes</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </section>`;
  }).join('');
}

function renderRejections(rejections) {
  const list = document.getElementById('rejectionsList');
  if (!rejections.length) {
    list.innerHTML = '<div>No rejected vote attempts recorded.</div>';
    return;
  }
  list.innerHTML = rejections.map((r) => `
    <div>
      [${r.attempted_at}] ${escapeHtml(r.index_number || 'unknown')} — ${escapeHtml(r.category_name || 'unknown category')} — ${escapeHtml(r.reason)}
    </div>
  `).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

loadDashboard();
