// app.js — Tier voting UI rendering & interactions

let globalRanks = {}; // {petId: rank}

// ---- Init ----
(function () {
  Store.init();
  renderFilterOptions();
  renderAll();
  applyTheme();
  document.getElementById('searchInput').addEventListener('input', debounce(renderAll, 250));
  document.getElementById('filterEl').addEventListener('change', renderAll);
})();

// ---- Compute global ranks (across ALL pets) ----
function computeGlobalRanks() {
  const all = Store.getPets().map(p => ({ id: p.id, votes: Store.getVotes(p.id) }));
  all.sort((a, b) => b.votes - a.votes || a.id - b.id);
  globalRanks = {};
  all.forEach((p, i) => { globalRanks[p.id] = i + 1; });
}

// ---- Render Filter Options ----
function renderFilterOptions() {
  const sel = document.getElementById('filterEl');
  USER_ELEMENTS.forEach(el => {
    const opt = document.createElement('option');
    opt.value = el;
    opt.textContent = el;
    sel.appendChild(opt);
  });
}

// ---- Render Everything ----
function renderAll() {
  const query = document.getElementById('searchInput').value.trim();
  const elFilter = document.getElementById('filterEl').value;
  const filtered = Store.filterPets(query, elFilter);

  computeGlobalRanks();
  // Left panel: ALWAYS show global tiers (all pets), unaffected by search/filter
  const tiers = computeTiersFromAll();
  renderTiers(tiers);
  // Right sidebar: responds to search/filter
  renderSidebar(filtered);
  updateRemaining();
}

// ---- Tier computation from ALL pets (static left panel) ----
function computeTiersFromAll() {
  const all = Store.getPets().map(p => ({
    ...p,
    votes: Store.getVotes(p.id),
  }));
  const sorted = [...all].sort((a, b) => b.votes - a.votes || a.id - b.id);

  const t0 = sorted.filter(p => p.votes > 0).slice(0, TIERS[0].slots);
  const t0Ids = new Set(t0.map(p => p.id));
  const rest1 = sorted.filter(p => !t0Ids.has(p.id) && p.votes > 0);
  const t1 = rest1.slice(0, TIERS[1].slots);
  const t1Ids = new Set(t1.map(p => p.id));
  const rest2 = sorted.filter(p => !t0Ids.has(p.id) && !t1Ids.has(p.id) && p.votes > 0);
  const t2 = rest2.slice(0, TIERS[2].slots);
  const t2Ids = new Set(t2.map(p => p.id));

  const candidatePets = sorted.filter(p =>
    !t0Ids.has(p.id) && !t1Ids.has(p.id) && !t2Ids.has(p.id) && Store.isCandidate(p.id)
  );
  const candidateIds = new Set(candidatePets.map(p => p.id));

  const others = sorted.filter(p =>
    !t0Ids.has(p.id) && !t1Ids.has(p.id) && !t2Ids.has(p.id) && !candidateIds.has(p.id)
  );

  return { t0, t1, t2, candidate: candidatePets, others };
}

// ---- Render Tier Sections ----
function renderTiers(tiers) {
  const container = document.getElementById('tierContainer');
  const tierDefs = [
    { key: 't0', data: tiers.t0, ...TIERS[0] },
    { key: 't1', data: tiers.t1, ...TIERS[1] },
    { key: 't2', data: tiers.t2, ...TIERS[2] },
    { key: 'candidate', data: tiers.candidate, ...TIERS[3] },
    { key: 'others', data: tiers.others, ...TIERS[4] },
  ];

  container.innerHTML = tierDefs.map(t => `
    <div class="tier-section" style="--row-h:120px">
      <div class="tier-label" style="background:${t.color}">
        <div class="tier-name">${t.name}</div>
        <div class="tier-desc">${t.desc}</div>
      </div>
      <div class="tier-cards-row">
        ${t.data.length === 0 ? '<div class="text-gray-300 text-xs flex items-center justify-center w-full" style="min-height:120px">暂无精灵在此梯队</div>' : t.data.map(p => renderPetCard(p, t.color)).join('')}
      </div>
    </div>
  `).join('');
}

// ---- Render Single Pet Card ----
function renderPetCard(pet, tierColor) {
  const img = pet.imageFile ? `images/${pet.imageFile}` : '';
  const rank = globalRanks[pet.id] || '-';
  const v = Store.getVotes(pet.id);

  return `
    <div class="pet-card" onclick="openImageModal(${pet.id})">
      <div class="card-rank">#${rank}</div>
      <div class="card-votes">${v}</div>
      <div class="avatar-wrap">
        <img class="avatar" src="${img}" alt="${pet.name}" loading="lazy"
             onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2280%22 height=%2280%22><rect fill=%22%23f0f4ff%22 width=%2280%22 height=%2280%22/><text fill=%22%23999%22 font-size=%2214%22 x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22>${pet.name[0]}</text></svg>'">
      </div>
      <div class="name">${pet.name}</div>
    </div>
  `;
}

// ---- Right Sidebar: Filtered Pet List ----
function renderSidebar(filtered) {
  const container = document.getElementById('sidebarContainer');
  const sorted = [...filtered].sort((a, b) => {
    const va = Store.getVotes(a.id), vb = Store.getVotes(b.id);
    return vb - va || a.id - b.id;
  });

  container.innerHTML = `
    <div class="bg-white sidebar-inner p-2 h-full flex flex-col">
      <h3 class="text-xs font-extrabold text-[#1565C0] mb-1 flex-shrink-0 flex items-center justify-between">
        <span>📋 精灵列表</span>
        <span class="text-[10px] text-gray-400 font-normal">${sorted.length}只</span>
      </h3>
      <div class="flex flex-col gap-0 flex-1 overflow-y-auto sidebar-list">
        ${sorted.length === 0 ? '<p class="text-gray-300 text-xs text-center py-4">无匹配结果</p>' : sorted.map(p => {
          const v = Store.getVotes(p.id);
          const cand = Store.isCandidate(p.id);
          const img = p.imageFile ? `images/${p.imageFile}` : '';
          return `
            <div class="flex items-center gap-1 px-1 py-2 hover:bg-gray-50 transition text-xs ${cand ? 'bg-purple-50' : ''}">
              <span class="text-gray-300 w-4 text-right flex-shrink-0 text-[9px]">#${globalRanks[p.id] || '-'}</span>
              <img class="w-5 h-5 rounded object-cover bg-gray-100 flex-shrink-0" src="${img}" alt="${p.name}"
                   onerror="this.style.display='none'">
              <span class="flex-1 truncate font-medium text-[10px] cursor-pointer hover:text-[#1565C0] transition" onclick="openImageModal(${p.id})" title="${p.name}">${p.name}</span>
              <span class="text-[9px] text-gray-400 w-5 text-right flex-shrink-0">${v}</span>
              <button onclick="event.stopPropagation();doVote(${p.id})" class="px-1 py-0.5 rounded text-[9px] bg-[#1565C0] text-white hover:bg-[#0D47A1] transition flex-shrink-0 leading-none">投票</button>
              <button onclick="event.stopPropagation();cancelVote(${p.id})" class="px-1 py-0.5 rounded text-[9px] bg-red-50 text-red-500 hover:bg-red-100 transition flex-shrink-0 leading-none">取消</button>
              ${cand ?
                `<button onclick="event.stopPropagation();removeCandidate(${p.id})" class="px-1 py-0.5 rounded text-[9px] bg-purple-100 text-purple-600 hover:bg-purple-200 transition flex-shrink-0 leading-none" title="移出备选区">📋</button>` :
                `<button onclick="event.stopPropagation();addCandidate(${p.id})" class="px-1 py-0.5 rounded text-[9px] bg-gray-100 text-gray-500 hover:bg-purple-100 hover:text-purple-600 transition flex-shrink-0 leading-none" title="加入备选区">加入备选</button>`
              }
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

// ---- Image Enlarge Modal ----
function openImageModal(petId) {
  const pet = Store.getPets().find(p => p.id === petId);
  if (!pet) return;
  const img = pet.imageFile ? `images/${pet.imageFile}` : '';
  const v = Store.getVotes(petId);
  const elements = pet.element || [];
  const rank = globalRanks[petId] || '-';

  document.getElementById('imageModalContent').innerHTML = `
    <button onclick="closeImageModal()" class="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl leading-none z-10">&times;</button>
    <div class="flex flex-col sm:flex-row gap-5">
      <!-- Image -->
      <div class="flex-shrink-0 text-center">
        <div class="w-48 h-48 sm:w-56 sm:h-56 rounded-2xl p-1.5 bg-gradient-to-br from-[#42A5F5] to-[#1565C0] mx-auto">
          <img class="w-full h-full object-cover rounded-2xl" src="${img}" alt="${pet.name}"
               onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22224%22 height=%22224%22><rect fill=%22%23f0f4ff%22 width=%22224%22 height=%22224%22/><text fill=%22%23999%22 font-size=%2224%22 x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22>${pet.name}</text></svg>'">
        </div>
        <div class="flex flex-wrap gap-1 mt-2 justify-center">
          ${elements.map(e => `<span class="text-xs px-2 py-0.5 rounded-full text-white" style="background:${getElColor(e)}">${getElDisplay(e)}</span>`).join('')}
        </div>
      </div>
      <!-- Info -->
      <div class="flex-1 min-w-[180px]">
        <h3 class="text-xl font-extrabold mb-1">${pet.name} <span class="text-sm text-gray-400 font-normal">#${pet.id} · 排名 #${rank}</span></h3>
        <p class="text-sm text-gray-500 mb-3">${pet.description || '暂无简介'}</p>
        ${pet.trait && pet.trait.name ? `<p class="text-xs text-gray-400 mb-2"><b>特性：</b>${pet.trait.name} — ${pet.trait.desc}</p>` : ''}
        <p class="text-xs text-gray-400 mb-3"><b>种族值：</b>${pet.total} | ${pet.stage || ''}</p>
        <div class="flex items-center gap-3 mb-4">
          <div class="bg-blue-50 rounded-xl px-4 py-2 text-center">
            <div class="text-xl font-extrabold text-[#1565C0]">${v}</div>
            <div class="text-[10px] text-gray-400">总票数</div>
          </div>
          <div class="bg-yellow-50 rounded-xl px-4 py-2 text-center">
            <div class="text-xl font-extrabold text-[#FFD600]">#${rank}</div>
            <div class="text-[10px] text-gray-400">全服排名</div>
          </div>
        </div>
        <div class="flex gap-2">
          <button onclick="doVote(${pet.id})" class="px-5 py-2 rounded-xl bg-[#1565C0] text-white font-bold text-sm hover:bg-[#0D47A1] transition">👍 投票</button>
          <button onclick="cancelVote(${pet.id})" class="px-5 py-2 rounded-xl bg-red-400 text-white font-bold text-sm hover:bg-red-500 transition">🗑 取消</button>
        </div>
        ${pet.skills && pet.skills.length > 0 ? `
        <details class="mt-3">
          <summary class="text-xs font-bold text-gray-400 cursor-pointer">技能列表 (${pet.skills.length})</summary>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1 mt-1 max-h-32 overflow-y-auto">
            ${pet.skills.map(s => `
              <div class="bg-gray-50 rounded p-1.5 text-[10px]">
                <span class="font-bold">${s.name}</span>
                <span class="text-gray-400">${s.element}·${s.type}</span>
                <span class="text-orange-400">威力${s.power}</span>
              </div>
            `).join('')}
          </div>
        </details>` : ''}
      </div>
    </div>
  `;
  document.getElementById('imageModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeImageModal() {
  document.getElementById('imageModal').classList.add('hidden');
  document.body.style.overflow = '';
}

// ---- Vote Actions ----
function doVote(petId) {
  const result = Store.vote(petId);
  showToast(result.msg, result.ok ? 'success' : 'error');
  if (result.ok) {
    if (!document.getElementById('imageModal').classList.contains('hidden')) {
      openImageModal(petId);
    }
    renderAll();
  }
}

function cancelVote(petId) {
  const result = Store.cancelVote(petId);
  showToast(result.msg, result.ok ? 'success' : 'error');
  if (result.ok) {
    if (!document.getElementById('imageModal').classList.contains('hidden')) {
      openImageModal(petId);
    }
    renderAll();
  }
}

// ---- History Modal ----
function openHistory() {
  const h = Store.getHistory();
  const pets = Store.getPets();

  document.getElementById('historyContent').innerHTML = `
    <div class="flex items-center gap-2 mb-4">
      <button onclick="closeHistory()" class="text-gray-400 hover:text-gray-600 text-xl">&larr;</button>
      <h3 class="text-lg font-extrabold">📋 我的投票记录</h3>
    </div>
    <div class="text-xs text-gray-400 mb-2">今日剩余 <b class="text-[#FFD600]">${Store.getDailyRemaining()}</b> 票</div>
    <div class="max-h-64 overflow-y-auto">
      ${h.length === 0 ? '<p class="text-gray-300 text-center py-8">暂无投票记录</p>' :
        h.slice(0, 100).map(r => {
          const p = pets.find(x => x.id === r.petId);
          const name = p ? p.name : '未知';
          const isVote = r.action === 'vote';
          return `<div class="flex items-center justify-between py-1.5 border-b border-gray-100 text-sm">
            <span class="font-medium">${name}</span>
            <span class="${isVote ? 'text-green-500' : 'text-red-500'} text-xs">${isVote ? '👍 投票' : '🗑 取消'}</span>
            <span class="text-gray-400 text-xs">${new Date(r.time).toLocaleString('zh-CN')}</span>
          </div>`;
        }).join('')
      }
    </div>
  `;
  document.getElementById('historyModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeHistory() {
  document.getElementById('historyModal').classList.add('hidden');
  document.body.style.overflow = '';
}

// ---- Theme Toggle ----
function toggleTheme() {
  document.body.classList.toggle('dark');
  Store.setTheme(document.body.classList.contains('dark') ? 'dark' : 'light');
}

function applyTheme() {
  if (Store.getTheme() === 'dark') {
    document.body.classList.add('dark');
  }
}

// ---- Update remaining count ----
function updateRemaining() {
  document.getElementById('remainCount').textContent = Store.getDailyRemaining();
}

// ---- Toast ----
function showToast(msg, type) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'fixed bottom-6 left-1/2 -translate-x-1/2 z-[1000] px-6 py-3 rounded-2xl text-sm font-bold shadow-lg transition-all ' +
    (type === 'error' ? 'bg-red-500 text-white' : 'bg-[#66BB6A] text-white');
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 2500);
}

// ---- Util: debounce ----
function debounce(fn, ms) {
  let t;
  return function (...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), ms); };
}

// ---- Candidate Management ----
function addCandidate(petId) {
  const result = Store.addToCandidate(petId);
  showToast(result.msg, result.ok ? 'success' : 'error');
  if (result.ok) renderAll();
}

function removeCandidate(petId) {
  const result = Store.removeFromCandidate(petId);
  showToast(result.msg, result.ok ? 'success' : 'error');
  if (result.ok) renderAll();
}

// ---- Clear All Votes ----
function clearAllVotes() {
  if (!confirm('确定要清除全部投票数据吗？此操作不可恢复！')) return;
  const result = Store.clearAll();
  showToast(result.msg, 'success');
  renderAll();
}

// ---- Keyboard: ESC to close modals ----
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeImageModal(); closeHistory(); }
});
