// vote.js — renders the ballot and handles casting / changing votes.

const user = Session.requireRole('voter');
if (user) {
  document.getElementById('userLabel').textContent = `${user.full_name} · ${user.index_number}`;
}

const container = document.getElementById('categoriesContainer');

// Tracks the candidate the voter currently has selected in the UI for each
// category (separate from what's actually saved on the server).
const uiSelection = {};

async function loadBallot() {
  try {
    const [categories, myVotes] = await Promise.all([
      apiRequest('/api/categories'),
      apiRequest('/api/votes/me'),
    ]);

    const votesByCategory = {};
    myVotes.forEach((v) => { votesByCategory[v.category_id] = v; });

    if (categories.length === 0) {
      container.innerHTML = '<p class="empty-note">No categories have been set up for voting yet. Please check back later.</p>';
      return;
    }

    container.innerHTML = categories.map((cat) => renderCategory(cat, votesByCategory[cat.id])).join('');

    categories.forEach((cat) => {
      const existing = votesByCategory[cat.id];
      uiSelection[cat.id] = existing ? existing.candidate_id : null;
    });

    attachHandlers(categories, votesByCategory);
  } catch (err) {
    container.innerHTML = `<p class="empty-note">Could not load your ballot: ${escapeHtml(err.message)}</p>`;
  }
}

function renderCategory(cat, existingVote) {
  const locked = existingVote && existingVote.change_used === 1;
  const voted = !!existingVote;

  let pill = '<span class="status-pill">Not voted</span>';
  if (voted && !locked) pill = '<span class="status-pill voted">Voted · 1 change available</span>';
  if (locked) pill = '<span class="status-pill locked">Final · no more changes</span>';

  const candidatesHtml = cat.candidates.map((c) => {
    const checked = existingVote && existingVote.candidate_id === c.id ? 'checked' : '';
    return `
      <label class="candidate-radio" data-candidate="${c.id}">
        <input type="radio" name="cat_${cat.id}" value="${c.id}" ${checked} ${locked ? 'disabled' : ''}>
        <div>
          <div class="candidate-name">${escapeHtml(c.name)}</div>
          ${c.manifesto ? `<div class="candidate-manifesto">${escapeHtml(c.manifesto)}</div>` : ''}
        </div>
      </label>`;
  }).join('');

  const footerNote = locked
    ? 'This vote is final and cannot be changed further.'
    : voted
      ? 'Selecting a different candidate below will use your one allowed change.'
      : 'Select a candidate, then cast your vote.';

  return `
    <section class="category-block" data-category="${cat.id}">
      <div class="category-header">
        <div>
          <h2>${escapeHtml(cat.name)}</h2>
          ${cat.description ? `<div class="category-desc">${escapeHtml(cat.description)}</div>` : ''}
        </div>
        ${pill}
      </div>
      <div class="candidate-list">${candidatesHtml}</div>
      <div class="category-footer">
        <span class="inline-note">${footerNote}</span>
        ${locked ? '' : `<button class="btn" style="width:auto" data-action="submit" data-category="${cat.id}">${voted ? 'Change Vote' : 'Cast Vote'}</button>`}
      </div>
    </section>`;
}

function attachHandlers(categories, votesByCategory) {
  categories.forEach((cat) => {
    const block = container.querySelector(`[data-category="${cat.id}"]`);
    if (!block) return;

    block.querySelectorAll('.candidate-radio').forEach((label) => {
      label.addEventListener('click', () => {
        const input = label.querySelector('input');
        if (input.disabled) return;
        uiSelection[cat.id] = Number(label.dataset.candidate);
        block.querySelectorAll('.candidate-radio').forEach((l) => l.classList.remove('selected'));
        label.classList.add('selected');
      });
      if (label.querySelector('input').checked) label.classList.add('selected');
    });

    const submitBtn = block.querySelector('[data-action="submit"]');
    if (submitBtn) {
      submitBtn.addEventListener('click', () => castVote(cat.id, submitBtn));
    }
  });
}

async function castVote(categoryId, btn) {
  const candidateId = uiSelection[categoryId];
  if (!candidateId) {
    alert('Please select a candidate before submitting.');
    return;
  }

  btn.disabled = true;
  const originalText = btn.textContent;
  btn.textContent = 'Submitting…';

  try {
    await apiRequest('/api/votes', {
      method: 'POST',
      body: { category_id: categoryId, candidate_id: candidateId },
    });
    await loadBallot(); // re-render to reflect new locked/voted state
  } catch (err) {
    alert(err.message);
    btn.disabled = false;
    btn.textContent = originalText;
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

loadBallot();
