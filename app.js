/* ===== 合力·注意力引力场 — 交互引擎 ===== */

// ===== 状态管理 =====
const State = {
  points: 3260,
  pet: {
    name: '小龙虾·金甲',
    level: 7,
    stage: 3, // 0=蛋 1=幼虫 2=龙虾 3=金甲 4=龙王
    hunger: 72,
    mood: 85,
    growth: 45,
    xp: 1460,
    xpMax: 2000,
    lastFeed: 0,
    lastPlay: 0,
  },
  spin: { used: 0, max: 1, spinning: false },
  vote: { 1: null, 2: null, 3: null },
  quiz: { voted: false },
  blindbox: { collected: 3, total: 24 },
  rank: { tab: 'daily', position: 4 },
};

// 持久化
function saveState() {
  try { localStorage.setItem('heli_az', JSON.stringify(State)); } catch(e) {}
}
function loadState() {
  try {
    const s = localStorage.getItem('heli_az');
    if (s) Object.assign(State, JSON.parse(s));
  } catch(e) {}
}
loadState();

// ===== 工具函数 =====
function $(id) { return document.getElementById(id); }
function fmtNum(n) { return n.toLocaleString('zh-CN'); }
function updatePoints() { $('pointsNum').textContent = fmtNum(State.points); }

function toast(msg, type='') {
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  $('toastContainer').appendChild(el);
  setTimeout(() => el.remove(), 2000);
}

function flyCoin(x, y, count=1) {
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'fly-coin';
    el.textContent = '🪙';
    el.style.left = (x + (Math.random()-0.5)*40) + 'px';
    el.style.top = y + 'px';
    el.style.animationDelay = (i * 0.08) + 's';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }
}

function confetti(count=30) {
  const colors = ['#c9a84c','#e2c97e','#8b5cf6','#ec4899','#10b981','#f97316','#3b82f6'];
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-piece';
    el.style.left = Math.random() * 100 + 'vw';
    el.style.top = '-10px';
    el.style.background = colors[Math.floor(Math.random()*colors.length)];
    el.style.borderRadius = Math.random() > 0.5 ? '50%' : '0';
    el.style.animationDelay = (Math.random() * 0.5) + 's';
    el.style.animationDuration = (1.5 + Math.random()) + 's';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2500);
  }
}

// ===== 弹窗 =====
function showModal(icon, title, sub, rewardIcon, rewardName, rarityText, rarityColor) {
  $('modalIcon').textContent = icon;
  $('modalTitle').textContent = title;
  $('modalSub').textContent = sub;
  $('rewardIcon').textContent = rewardIcon;
  $('rewardName').textContent = rewardName;
  $('rewardRarity').textContent = rarityText;
  $('rewardRarity').style.color = rarityColor;
  $('modalOverlay').classList.add('show');
}
function closeModal(e) {
  if (e && e.target !== $('modalOverlay') && e !== undefined && e.target) {
    if (e.target.id !== 'modalOverlay') return;
  }
  $('modalOverlay').classList.remove('show');
}

// ===== 龙虾养成 =====
function updatePetDisplay() {
  const p = State.pet;
  $('barHunger').style.width = p.hunger + '%';
  $('barMood').style.width = p.mood + '%';
  $('barGrowth').style.width = p.growth + '%';

  const svg = $('petSvg');
  const mouth = $('petMouth');
  const bubble = $('moodBubble');

  // 根据情绪切换表情
  svg.classList.remove('happy', 'sad');
  if (p.mood > 70) {
    svg.classList.add('happy');
    mouth.setAttribute('d', 'M90 112 Q100 125 110 112');
    bubble.textContent = '心情超好！';
    bubble.style.background = '#fff';
  } else if (p.mood > 40) {
    mouth.setAttribute('d', 'M92 115 Q100 122 108 115');
    bubble.textContent = '还不错~';
    bubble.style.background = '#fff';
  } else {
    svg.classList.add('sad');
    mouth.setAttribute('d', 'M92 118 Q100 110 108 118');
    bubble.textContent = '我饿了...😭';
    bubble.style.background = '#fee2e2';
    bubble.style.color = '#dc2626';
  }

  // 饱腹度随时间下降
  if (p.hunger < 20) {
    bubble.textContent = '快喂我吃东西！';
    bubble.style.background = '#fee2e2';
    bubble.style.color = '#dc2626';
  }
}

function feedPet() {
  if (State.points < 10) { toast('积分不足！', ''); return; }
  const p = State.pet;
  State.points -= 10;
  p.hunger = Math.min(100, p.hunger + 20);
  p.mood = Math.min(100, p.mood + 8);
  p.growth = Math.min(100, p.growth + 3);
  p.xp = Math.min(p.xpMax, p.xp + 15);

  updatePoints();
  updatePetDisplay();
  saveState();

  // 飞积分动画
  const rect = event.target.getBoundingClientRect();
  flyCoin(rect.left + rect.width/2, rect.top, 3);
  toast('🦞 小龙虾吃得好开心！+15 XP', 'gold');
  checkLevelUp();
}

function petPlay() {
  const p = State.pet;
  const now = Date.now();
  if (now - p.lastPlay < 5000) { toast('龙虾正在玩耍中，稍等一下~', ''); return; }
  p.lastPlay = now;
  p.mood = Math.min(100, p.mood + 15);
  p.hunger = Math.max(0, p.hunger - 5);
  p.xp = Math.min(p.xpMax, p.xp + 10);

  updatePetDisplay();
  saveState();
  toast('🎾 和龙虾玩耍了！情绪+15', 'gold');
  checkLevelUp();

  // 龙虾摇摆
  $('petSvg').style.transform = 'rotate(-5deg)';
  setTimeout(() => { $('petSvg').style.transform = 'rotate(5deg)'; }, 200);
  setTimeout(() => { $('petSvg').style.transform = ''; }, 400);
}

function watchContent() {
  const p = State.pet;
  State.points += 15;
  p.mood = Math.min(100, p.mood + 5);
  p.xp = Math.min(p.xpMax, p.xp + 20);

  updatePoints();
  updatePetDisplay();
  saveState();

  const rect = event.target.getBoundingClientRect();
  flyCoin(rect.left + rect.width/2, rect.top, 2);
  toast('📺 看完内容！+15 🪙 +20 XP', 'gold');
  checkLevelUp();
}

function evolvePet() {
  const p = State.pet;
  if (p.level < 10) {
    toast('需要 Lv.10 才能进化到下一阶段！', '');
    return;
  }
  if (p.growth < 80) {
    toast('成长值需达到 80% 才能进化！', '');
    return;
  }

  p.stage++;
  p.growth = 0;
  p.level = 1;
  p.xp = 0;
  p.xpMax = 3000;

  const names = ['', '小龙虾·幼体', '小龙虾·成体', '小龙虾·金甲', '龙王·金螯'];
  const stages = ['', '🥚', '🦐', '🦞', '🐉'];

  p.name = names[Math.min(p.stage, 4)] || '龙王·金螯';
  $('petName').textContent = p.name;

  // 更新进化路径
  const nodes = document.querySelectorAll('.evo-node');
  const lines = document.querySelectorAll('.evo-line');
  nodes.forEach((n, i) => {
    n.classList.remove('active');
    if (i < p.stage) { n.classList.add('done'); }
    else if (i === p.stage) { n.classList.add('active'); }
  });
  lines.forEach((l, i) => { if (i < p.stage) l.classList.add('done'); });

  confetti(50);
  showModal('✨', '进化成功！', '你的龙虾完成了进化！',
    stages[Math.min(p.stage, 4)], names[Math.min(p.stage, 4)],
    '传说级进化', 'var(--orange-legend)');
  saveState();
}

function checkLevelUp() {
  const p = State.pet;
  if (p.xp >= p.xpMax) {
    p.level++;
    p.xp = 0;
    p.xpMax = Math.floor(p.xpMax * 1.3);
    $('pet-level') && ($('pet-level').textContent = `Lv.${p.level} · 注意力捕手`);

    // 更新等级条
    const levelIcon = document.querySelector('.level-icon');
    if (levelIcon) levelIcon.textContent = p.level;
    const levelNum = document.querySelector('.level-num');
    if (levelNum) levelNum.textContent = `Lv.${p.level} 注意力捕手`;
    const levelXp = document.querySelector('.level-xp .gold');
    if (levelXp) levelXp.textContent = fmtNum(p.xp);
    const xpText = document.querySelector('.level-xp');
    if (xpText) xpText.innerHTML = `<span class="gold">${fmtNum(p.xp)}</span> / ${fmtNum(p.xpMax)} XP`;
    const barFill = document.querySelector('.level-bar-fill');
    if (barFill) barFill.style.width = (p.xp / p.xpMax * 100) + '%';

    State.points += 100;
    updatePoints();
    confetti(30);
    toast(`🎉 升级！Lv.${p.level}！奖励 100 🪙`, 'gold');
  }
}

// ===== 幸运转盘 =====
const wheelPrizes = [
  { icon:'🪙', name:'+50 积分', rarity:'普通', color:'var(--gold-dark)', points:50 },
  { icon:'⚡', name:'算力体验券', rarity:'稀有', color:'var(--blue-info)', points:0 },
  { icon:'🪙', name:'+20 积分', rarity:'普通', color:'var(--gold-dark)', points:20 },
  { icon:'🎫', name:'《智造者》录制门票', rarity:'史诗', color:'var(--orange-legend)', points:0 },
  { icon:'🪙', name:'+100 积分', rarity:'稀有', color:'var(--gold-dark)', points:100 },
  { icon:'🎁', name:'稀有盲盒×1', rarity:'稀有', color:'var(--purple-rare)', points:0 },
  { icon:'🪙', name:'+30 积分', rarity:'普通', color:'var(--gold-dark)', points:30 },
  { icon:'📚', name:'企业家签名书', rarity:'传说', color:'var(--purple-rare)', points:0 },
];

function spinWheel() {
  if (State.spin.spinning) return;
  if (State.spin.used >= State.spin.max) {
    toast('今日转盘次数已用完！明天再来~', '');
    return;
  }

  State.spin.spinning = true;
  State.spin.used++;
  $('spinBtn').disabled = true;
  $('spinBtn').textContent = '转盘中...';
  $('spinCount').textContent = '今日剩余 ' + (State.spin.max - State.spin.used) + ' 次';

  // 隐藏badge
  const badge = $('spinBadge');
  if (badge && State.spin.used >= State.spin.max) badge.style.display = 'none';

  // 随机选择奖品 (权重调整)
  const weights = [25, 12, 20, 4, 8, 12, 15, 4]; // 总100
  let rand = Math.random() * 100;
  let prizeIndex = 0;
  let cumWeight = 0;
  for (let i = 0; i < weights.length; i++) {
    cumWeight += weights[i];
    if (rand < cumWeight) { prizeIndex = i; break; }
  }

  // 计算旋转角度
  const segmentAngle = 360 / 8;
  const targetAngle = 360 * 5 + (360 - prizeIndex * segmentAngle - segmentAngle/2);

  const wheel = $('wheel');
  wheel.style.transition = 'transform 4s cubic-bezier(0.17,0.67,0.12,0.99)';
  wheel.style.transform = 'rotate(' + targetAngle + 'deg)';

  setTimeout(() => {
    State.spin.spinning = false;
    $('spinBtn').disabled = false;
    $('spinBtn').textContent = '再转一次 (需200🪙)';

    const prize = wheelPrizes[prizeIndex];
    State.points += prize.points;
    updatePoints();
    saveState();

    confetti(prize.rarity === '传说' ? 60 : prize.rarity === '史诗' ? 40 : 20);

    showModal(
      prize.rarity === '传说' ? '🌟' : prize.rarity === '史诗' ? '🎊' : '🎉',
      prize.rarity === '传说' ? '传说级奖品！' : prize.rarity === '史诗' ? '史诗级奖品！' : '恭喜中奖！',
      '你转到了以下奖励',
      prize.icon,
      prize.name,
      prize.rarity + '奖励',
      prize.color
    );

    // 更新次数显示
    if (State.spin.used >= State.spin.max) {
      $('spinCount').textContent = '今日已用完';
    }
  }, 4200);
}

// ===== 盲盒系统 =====
const blindboxPools = {
  common: [
    { icon:'🏷️', name:'龙虾贴纸', rarity:'普通', color:'var(--text-secondary)' },
    { icon:'🪙', name:'+20积分', rarity:'普通', color:'var(--gold-dark)', points:20 },
    { icon:'🪙', name:'+30积分', rarity:'普通', color:'var(--gold-dark)', points:30 },
    { icon:'🍫', name:'能量零食', rarity:'普通', color:'var(--text-secondary)' },
    { icon:'🎵', name:'背景音效', rarity:'普通', color:'var(--text-secondary)' },
  ],
  rare: [
    { icon:'🎨', name:'龙虾皮肤·星空蓝', rarity:'稀有', color:'var(--purple-rare)' },
    { icon:'🪙', name:'+100积分', rarity:'稀有', color:'var(--gold-dark)', points:100 },
    { icon:'⚡', name:'算力体验券', rarity:'稀有', color:'var(--blue-info)' },
    { icon:'🎮', name:'龙虾家园装饰', rarity:'稀有', color:'var(--purple-rare)' },
    { icon:'📺', name:'《智造者》番外篇', rarity:'稀有', color:'var(--purple-rare)' },
  ],
  legend: [
    { icon:'🎫', name:'《智造者》录制门票', rarity:'史诗', color:'var(--orange-legend)' },
    { icon:'👑', name:'龙虾皮肤·金龙王', rarity:'传说', color:'var(--orange-legend)' },
    { icon:'📚', name:'企业家签名书', rarity:'传说', color:'var(--purple-rare)' },
    { icon:'🏆', name:'合力指数观察员勋章', rarity:'传说', color:'var(--gold-dark)' },
    { icon:'🚀', name:'上市公司参访权益', rarity:'传说', color:'var(--orange-legend)' },
  ],
};

const blindboxCosts = { common: 50, rare: 200, legend: 500 };
const blindboxNames = { common: '基础盲盒', rare: '稀有盲盒', legend: '传说盲盒' };

function openBlindbox(type, cost) {
  if (State.points < cost) {
    toast('积分不足！还需要 ' + (cost - State.points) + ' 🪙', '');
    return;
  }

  State.points -= cost;
  updatePoints();

  const pool = blindboxPools[type];
  // 不同稀有度的掉率
  let rarityRoll = Math.random();
  let item;
  if (type === 'common') {
    item = rarityRoll < 0.7 ? pool[0] : rarityRoll < 0.9 ? pool[1] : pool[Math.floor(Math.random()*pool.length)];
  } else if (type === 'rare') {
    item = rarityRoll < 0.6 ? pool[Math.floor(Math.random()*3)] : pool[Math.floor(Math.random()*pool.length)];
  } else {
    item = rarityRoll < 0.3 ? pool[0] : rarityRoll < 0.6 ? pool[1] : pool[Math.floor(Math.random()*pool.length)];
  }

  if (item.points) {
    State.points += item.points;
    updatePoints();
  }

  State.blindbox.collected++;
  saveState();

  // 更新已收集显示
  const collectedEl = document.querySelector('#blindboxSection .section-more');
  if (collectedEl) collectedEl.textContent = `已收集 ${State.blindbox.collected}/24`;

  confetti(item.rarity === '传说' ? 60 : item.rarity === '史诗' ? 40 : 20);

  showModal(
    item.rarity === '传说' ? '🌟🌟' : item.rarity === '史诗' ? '🎊' : '🎁',
    item.rarity === '传说' ? '传说级！太幸运了！' : item.rarity === '史诗' ? '史诗级开箱！' : '开箱成功！',
    `来自${blindboxNames[type]}的奖励`,
    item.icon,
    item.name,
    item.rarity + '物品',
    item.color
  );
}

// ===== 共识辩论投票 =====
function castVote(direction, cardId) {
  if (State.vote[cardId]) {
    toast('你已经投过票了！', '');
    return;
  }
  State.vote[cardId] = direction;

  const btnId = direction === 'bull' ? 'voteBull' + cardId : 'voteBear' + cardId;
  const btn = $(btnId);
  if (btn) {
    btn.classList.add('active');
  }

  // 对面按钮禁用
  const oppId = direction === 'bull' ? 'voteBear' + cardId : 'voteBull' + cardId;
  const oppBtn = $(oppId);
  if (oppBtn) {
    oppBtn.style.opacity = '0.4';
    oppBtn.style.pointerEvents = 'none';
  }

  // 奖励
  State.points += 20;
  State.pet.xp = Math.min(State.pet.xpMax, State.pet.xp + 10);
  updatePoints();
  saveState();

  toast(`✅ 投票成功！+20 🪙 +10 XP（${direction === 'bull' ? '看多' : '看空'}）`, 'gold');
  checkLevelUp();
}

// ===== 综艺竞猜 =====
function submitGuess(answer) {
  if (State.quiz.voted) {
    toast('你已经押注了！等待结果揭晓~', '');
    return;
  }
  if (State.points < 100) {
    toast('积分不足100！', '');
    return;
  }

  State.quiz.voted = true;
  State.points -= 100;
  updatePoints();
  saveState();

  const btns = document.querySelectorAll('#quizSection button');
  btns.forEach(b => { b.style.opacity = '0.5'; b.style.pointerEvents = 'none'; });
  event.target.closest('button').style.opacity = '1';
  event.target.closest('button').style.borderColor = 'var(--gold)';

  toast(`🎯 已押注 ${answer === 'yes' ? '能完成' : '不能完成'}！扣除 100 🪙，猜中赔 ${answer === 'yes' ? '180' : '220'} 🪙`, 'gold');
}

// ===== 排行榜 =====
const rankData = {
  daily: [
    { name:'张投资达人', guild:'合力先锋队', points:8420, avatar:'张', color:'linear-gradient(135deg,#c9a84c,#9a7b2f)' },
    { name:'李分析师', guild:'共识探索者', points:6230, avatar:'李', color:'linear-gradient(135deg,#8b5cf6,#6d28d9)' },
    { name:'王工·产业专家', guild:'硬核观察团', points:5180, avatar:'王', color:'linear-gradient(135deg,#10b981,#059669)' },
    { name:'你（Nebula）', guild:'合力先锋队', points:3260, avatar:'N', color:'linear-gradient(135deg,#ec4899,#be185d)', me:true },
    { name:'赵观察员', guild:'共识探索者', points:2980, avatar:'赵', color:'linear-gradient(135deg,#f97316,#ea580c)' },
    { name:'钱学长', guild:'学研联盟', points:2150, avatar:'钱', color:'linear-gradient(135deg,#3b82f6,#1d4ed8)' },
    { name:'孙工', guild:'硬核观察团', points:1890, avatar:'孙', color:'linear-gradient(135deg,#6366f1,#4338ca)' },
  ],
  weekly: [
    { name:'李分析师', guild:'共识探索者', points:42100, avatar:'李', color:'linear-gradient(135deg,#8b5cf6,#6d28d9)' },
    { name:'张投资达人', guild:'合力先锋队', points:38600, avatar:'张', color:'linear-gradient(135deg,#c9a84c,#9a7b2f)' },
    { name:'王工·产业专家', guild:'硬核观察团', points:35200, avatar:'王', color:'linear-gradient(135deg,#10b981,#059669)' },
    { name:'赵观察员', guild:'共识探索者', points:28900, avatar:'赵', color:'linear-gradient(135deg,#f97316,#ea580c)' },
    { name:'你（Nebula）', guild:'合力先锋队', points:22600, avatar:'N', color:'linear-gradient(135deg,#ec4899,#be185d)', me:true },
    { name:'孙工', guild:'硬核观察团', points:19500, avatar:'孙', color:'linear-gradient(135deg,#6366f1,#4338ca)' },
    { name:'钱学长', guild:'学研联盟', points:18200, avatar:'钱', color:'linear-gradient(135deg,#3b82f6,#1d4ed8)' },
  ],
  season: [
    { name:'张投资达人', guild:'合力先锋队', points:158420, avatar:'张', color:'linear-gradient(135deg,#c9a84c,#9a7b2f)' },
    { name:'李分析师', guild:'共识探索者', points:142300, avatar:'李', color:'linear-gradient(135deg,#8b5cf6,#6d28d9)' },
    { name:'王工·产业专家', guild:'硬核观察团', points:128900, avatar:'王', color:'linear-gradient(135deg,#10b981,#059669)' },
    { name:'赵观察员', guild:'共识探索者', points:108600, avatar:'赵', color:'linear-gradient(135deg,#f97316,#ea580c)' },
    { name:'孙工', guild:'硬核观察团', points:95800, avatar:'孙', color:'linear-gradient(135deg,#6366f1,#4338ca)' },
    { name:'钱学长', guild:'学研联盟', points:89200, avatar:'钱', color:'linear-gradient(135deg,#3b82f6,#1d4ed8)' },
    { name:'你（Nebula）', guild:'合力先锋队', points:82600, avatar:'N', color:'linear-gradient(135deg,#ec4899,#be185d)', me:true },
  ],
};

function renderRank(tab) {
  const data = rankData[tab];
  const html = data.map((u, i) => {
    const rank = i + 1;
    let cls = '';
    if (rank === 1) cls = 'top1';
    else if (rank === 2) cls = 'top2';
    else if (rank === 3) cls = 'top3';
    if (u.me) cls += ' me';
    return `
      <div class="rank-item ${cls}">
        <div class="rank-num">${rank <= 3 ? ['🥇','🥈','🥉'][rank-1] : rank}</div>
        <div class="rank-avatar" style="background:${u.color}">${u.avatar}</div>
        <div class="rank-info">
          <div class="rank-name">${u.name}</div>
          <div class="rank-guild">${u.guild}</div>
        </div>
        <div class="rank-points"><span class="coin">🪙</span> ${fmtNum(u.points)}</div>
      </div>
    `;
  }).join('');
  $('rankList').innerHTML = html;
}

function switchRankTab(el, tab) {
  document.querySelectorAll('.rank-tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  State.rank.tab = tab;
  renderRank(tab);
}

// ===== 滚动到区块 =====
function scrollToSection(id) {
  document.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
  event.currentTarget.classList.add('active');
  const el = $(id);
  if (el) {
    const offset = 60;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: 'smooth' });
  }
}

// ===== 饱腹度自然衰减 =====
function decayLoop() {
  const p = State.pet;
  // 每30秒衰减1%饱腹度
  p.hunger = Math.max(0, p.hunger - 1);
  if (p.hunger < 20 && p.mood > 20) {
    p.mood = Math.max(0, p.mood - 1);
  }
  updatePetDisplay();
  saveState();
}

// ===== 初始化 =====
function init() {
  updatePoints();
  updatePetDisplay();
  renderRank('daily');

  // 启动衰减循环
  setInterval(decayLoop, 30000);

  // 监听滚动高亮tab
  const sections = ['petSection','spinSection','identitySection','debateSection','rankSection'];
  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY + 120;
    let activeIdx = 0;
    sections.forEach((id, i) => {
      const el = $(id);
      if (el && el.offsetTop <= scrollY) activeIdx = i;
    });
    // 只在用户没手动点的时候更新
    document.querySelectorAll('.tab-item').forEach((t, i) => {
      t.classList.toggle('active', i === activeIdx);
    });
  });
}

document.addEventListener('DOMContentLoaded', init);
