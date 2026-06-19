// store.js — Central state: votes, tiers, history, localStorage
const Store = (() => {
  let pets = [];
  let votes = {};       // {petId: count} — global vote counts
  let candidates = {};  // {petId: true} — manually added to 备选区
  let history = [];     // [{petId, action:'vote'|'cancel', time}]
  let daily = {};       // {date, count}

  function init() {
    pets = window.PET_DATA || [];
    votes = ls('vote_votes', {});
    candidates = ls('vote_candidates', {});
    history = ls('vote_history', []);
    daily = ls('vote_daily', { date: today(), count: 0 });
    if (daily.date !== today()) daily = { date: today(), count: 0 };
  }

  function today() { return new Date().toISOString().slice(0,10); }
  function ls(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch(e) { return d; } }
  function save(k, v) { localStorage.setItem(k, JSON.stringify(v)); }

  // Getters
  function getPets() { return pets; }
  function getVotes(id) { return votes[id] || 0; }
  function isCandidate(id) { return !!candidates[id]; }
  function getHistory() { return history; }
  function getDailyRemaining() { return Math.max(0, 999999 - daily.count); }

  // Voting — each click +1
  function vote(petId) {
    if (getDailyRemaining() <= 0) return { ok: false, msg: '今日投票次数已用完 (999999次/天)' };
    const pet = pets.find(p => p.id === petId);
    if (!pet) return { ok: false, msg: '精灵不存在' };

    votes[petId] = (votes[petId] || 0) + 1;
    daily.count++;
    history.unshift({ petId, action: 'vote', time: Date.now() });
    if (history.length > 200) history = history.slice(0, 200);

    save('vote_votes', votes);
    save('vote_history', history);
    save('vote_daily', daily);

    return { ok: true, msg: '投票成功！' };
  }

  // Cancel — each click -1 (floor 0)
  function cancelVote(petId) {
    if ((votes[petId] || 0) <= 0) return { ok: false, msg: '票数已为0，无法再减' };

    votes[petId] = (votes[petId] || 0) - 1;
    daily.count = Math.max(0, daily.count - 1);
    history.unshift({ petId, action: 'cancel', time: Date.now() });
    if (history.length > 200) history = history.slice(0, 200);

    save('vote_votes', votes);
    save('vote_history', history);
    save('vote_daily', daily);

    return { ok: true, msg: '已取消投票' };
  }

  // Tier computation
  function getTiers() {
    const enriched = pets.map(p => ({
      ...p,
      votes: getVotes(p.id),
    }));

    const sorted = [...enriched].sort((a, b) => b.votes - a.votes || a.id - b.id);

    // T0: top 3 (must have votes)
    const t0 = sorted.filter(p => p.votes > 0).slice(0, TIERS[0].slots);
    const t0Ids = new Set(t0.map(p => p.id));

    // T1: next 4
    const rest1 = sorted.filter(p => !t0Ids.has(p.id) && p.votes > 0);
    const t1 = rest1.slice(0, TIERS[1].slots);
    const t1Ids = new Set(t1.map(p => p.id));

    // T2: next 4
    const rest2 = sorted.filter(p => !t0Ids.has(p.id) && !t1Ids.has(p.id) && p.votes > 0);
    const t2 = rest2.slice(0, TIERS[2].slots);
    const t2Ids = new Set(t2.map(p => p.id));

    // Candidates: manually added, not in T0/T1/T2
    const candidatePets = sorted.filter(p =>
      !t0Ids.has(p.id) && !t1Ids.has(p.id) && !t2Ids.has(p.id) && isCandidate(p.id)
    );
    const candidateIds = new Set(candidatePets.map(p => p.id));

    // Others: remaining
    const others = sorted.filter(p =>
      !t0Ids.has(p.id) && !t1Ids.has(p.id) && !t2Ids.has(p.id) && !candidateIds.has(p.id)
    );

    return { t0, t1, t2, candidate: candidatePets, others };
  }

  // Filter pets by search query and element
  function filterPets(query, element) {
    let result = pets;
    if (query) {
      const q = query.toLowerCase();
      result = result.filter(p => p.name.toLowerCase().includes(q));
    }
    if (element && element !== '全部') {
      const dk = getDataKey(element);
      if (dk) result = result.filter(p => p.element.some(e => dk.includes(e)));
    }
    return result;
  }

  // Stats
  function getStats() {
    let totalVotes = 0;
    Object.values(votes).forEach(v => { totalVotes += v; });
    return { totalPets: pets.length, totalVotes, dailyRemaining: getDailyRemaining() };
  }

  // Candidate management
  function addToCandidate(petId) {
    if (isCandidate(petId)) return { ok: false, msg: '已在备选区' };
    candidates[petId] = true;
    save('vote_candidates', candidates);
    return { ok: true, msg: '已加入备选区' };
  }
  function removeFromCandidate(petId) {
    if (!isCandidate(petId)) return { ok: false, msg: '不在备选区' };
    delete candidates[petId];
    save('vote_candidates', candidates);
    return { ok: true, msg: '已移出备选区' };
  }

  // Clear all votes
  function clearAll() {
    votes = {};
    candidates = {};
    daily = { date: today(), count: 0 };
    history = [];
    save('vote_votes', votes);
    save('vote_candidates', candidates);
    save('vote_history', history);
    save('vote_daily', daily);
    return { ok: true, msg: '已清除全部投票数据' };
  }

  // Theme
  function getTheme() { return ls('vote_theme', 'light'); }
  function setTheme(t) { save('vote_theme', t); }

  return {
    init, getPets, getVotes, isCandidate, getHistory, getDailyRemaining,
    vote, cancelVote, addToCandidate, removeFromCandidate, clearAll,
    getTiers, filterPets, getStats, getTheme, setTheme
  };
})();
