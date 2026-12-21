// 撤回：我撤回最近 5 条 + 联系人按状态随机撤回（1~2 条）
// 依赖：01-state.js / 02-core.js；联系人数据按需动态引入
import { state, uid } from './01-state.js';
import { $, dbGet, dbPut, now, toast } from './02-core.js';

const CFG_PREFIX = 'recall_cfg_';
const BATCH_MIN = 3;                  // 一组「联系人自己发出的消息」的条数下限
const BATCH_MAX = 5;                  // 上限；开组时随机定下，这一组内不再变
const DEFAULT_ENABLED = true;         // 默认允许对方撤回（与旧行为一致）
const DEFAULT_CHANCE = 3;             // 默认概率 3%（读设置里「撤回概率」这一项）
// 判定后到真正生效的延时（毫秒）
const DELAY = { present: 1500, leisure: 5000, event: 12000, sleep: 0 };
const ALLOW_TYPES = ['text', 'image', 'sticker', 'card', 'voice', 'video'];
// 计入「联系人自己发出的消息」的类型：系统提示（未接来电/来信提醒/提醒等，带 sysKey）不计
const COUNT_TYPES = ['text', 'image', 'sticker', 'card', 'voice', 'video', 'redpacket', 'transfer', 'choice'];

// 计入条数统计的「联系人自己发出的消息」：系统提示（未接来电/来信提醒/提醒等，带 sysKey）不计；
// 已经被撤回的那几条仍留在列表里，不影响条数统计
function authoredMessages(c) {
  return (c.messages || []).filter(m => m && m.from === 'other' && !m.sysKey && COUNT_TYPES.indexOf(m.type) !== -1);
}
function countContactAuthored(c) {
  return authoredMessages(c).length;
}
// 下一批的条数：3~5 之间随机（含两端）
function randBatch() {
  return BATCH_MIN + Math.floor(Math.random() * (BATCH_MAX - BATCH_MIN + 1));
}
function validBatch(v) {
  return typeof v === 'number' && Number.isInteger(v) && v >= BATCH_MIN && v <= BATCH_MAX;
}

const chains = new Map();
function serialized(key, fn) {
  const prev = chains.get(key) || Promise.resolve();
  const next = prev.catch(() => {}).then(fn);
  chains.set(key, next);
  next.catch(() => {}).then(() => { if (chains.get(key) === next) chains.delete(key); });
  return next;
}
async function waitChain(key) {
  const p = chains.get(key);
  if (p) { try { await p; } catch (e) {} }
}
function clampChance(v) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return DEFAULT_CHANCE;
  return Math.max(0, Math.min(100, n));
}

/* ============ 撤回配置（开关 + 概率，按联系人存 meta） ============ */
export async function getRecallConfig(cid) {
  if (!cid) return { enabled: DEFAULT_ENABLED, chance: DEFAULT_CHANCE, nextAt: 0, lastAt: 0 };
  const key = CFG_PREFIX + cid;
  await waitChain(key);
  const rec = await dbGet('meta', key);
  return {
    enabled: rec && typeof rec.enabled === 'boolean' ? rec.enabled : DEFAULT_ENABLED,
    chance: rec && rec.chance != null ? clampChance(rec.chance) : DEFAULT_CHANCE,
    counted: rec && typeof rec.counted === 'number' ? rec.counted : null,
    batch: rec && validBatch(rec.batch) ? rec.batch : null,
    nextAt: rec && rec.nextAt ? rec.nextAt : 0,
    lastAt: rec && rec.lastAt ? rec.lastAt : 0
  };
}

/* ============ 设置页片段（联系人设置「撤回」板块） ============ */
export async function getRecallSectionHtml(cid) {
  const cfg = await getRecallConfig(cid);
  return `
    <div class="cs-section">
      <div class="section-title"><svg class="i i-sm" style="margin-right:4px;"><use href="#icon-trash"/></svg> 撤回</div>
      <div class="cs-card">
        <div class="cs-row cs-row-switch">
          <span class="cs-label">允许对方撤回</span>
          <span class="cs-value">
            <div class="switch ${cfg.enabled ? 'on' : ''}" id="recall-switch" role="switch" aria-checked="${cfg.enabled ? 'true' : 'false'}" onclick="toggleRecallEnabled()"></div>
          </span>
        </div>
        <div class="cs-row">
          <span class="cs-label">撤回概率</span>
          <span class="cs-value">
            <div class="range-row" style="justify-content:flex-end;">
              <input type="number" min="0" max="100" step="1" value="${cfg.chance}" id="recall-chance" ${cfg.enabled ? '' : 'disabled style="opacity:.45;"'} onchange="recallSaveChance(this.value)">
              <span class="cs-unit">%</span>
            </div>
          </span>
        </div>
        <div class="cs-hint">对方发出的消息按组计：一组 3~5 条（开组时定下，这一组内不变；只算 Ta 自己发的，撤回过的仍计入条数）。满一组判定一次，从这一组里随机撤回 1~2 条（以 1 条为主），50% 概率再补发一条新消息（从字卡池抽取，不是恢复原文）。判定结果和组状态都会保存，刷新或重进不会重掷。睡觉类状态不会撤回。</div>
        <button class="btn" style="width:100%;margin-top:10px;" onclick="recallSaveSettings()"><svg class="i i-sm" style="margin-right:4px;stroke:#fff;"><use href="#icon-check"/></svg> 保存撤回设置</button>
      </div>
    </div>`;
}

export async function toggleRecallEnabled() {
  const cid = state.currentContactSettingId;
  if (!cid) return;
  const cfg = await getRecallConfig(cid);
  const next = !cfg.enabled;
  await updateCfg(cid, { enabled: next });
  const sw = $('recall-switch');
  if (sw) { sw.classList.toggle('on', next); sw.setAttribute('aria-checked', next ? 'true' : 'false'); }
  const inp = $('recall-chance');
  if (inp) {
    inp.disabled = !next;
    inp.style.opacity = next ? '' : '.45';
  }
  toast(next ? '已开启对方撤回' : '已关闭对方撤回');
}

export async function recallSaveChance(value) {
  const cid = state.currentContactSettingId;
  if (!cid) return;
  const n = clampChance(value);
  await updateCfg(cid, { chance: n });
  const el = $('recall-chance');
  if (el) el.value = String(n);
  toast(`对方撤回概率：${n}%`);
}

// 保存撤回设置：读取开关与概率输入 → 持久化 → 重排下一批（重新随机 3~5 条）
export async function recallSaveSettings() {
  const cid = state.currentContactSettingId;
  if (!cid) return;
  const { getContact } = await import('./03-data.js');
  const before = await getRecallConfig(cid);
  const inp = $('recall-chance');
  const chance = clampChance(inp ? inp.value : before.chance);
  const sw = $('recall-switch');
  const enabled = sw ? sw.classList.contains('on') : before.enabled;
  const c = await getContact(cid);
  const counted = typeof before.counted === 'number'
    ? before.counted
    : (c ? countContactAuthored(c) : 0);
  await updateCfg(cid, { enabled, chance, counted, batch: randBatch(), lastAt: 0 });
  if (inp) {
    inp.value = String(chance);
    inp.disabled = !enabled;
    inp.style.opacity = enabled ? '' : '.45';
  }
  if (sw) sw.setAttribute('aria-checked', enabled ? 'true' : 'false');
  const after = await getRecallConfig(cid);
  toast(`撤回设置已保存：${enabled ? '开启' : '关闭'} · ${chance}%`);
  return { before, after };
}

async function enqueue(fn) {
  if (typeof window.__enqueueTask === 'function') return window.__enqueueTask(fn);
  return fn();
}

/* ============ 我撤回：我发出的消息全部可撤回（不限条数、不限时间） ============ */
export async function recallMine(msgId) {
  const lp = $('lp-menu'); if (lp) lp.classList.add('hide');
  const cid = state.currentContactId;
  if (!cid || !msgId) return false;
  const ok = await enqueue(async () => {
    const { getContact, saveContact } = await import('./03-data.js');
    const c = await getContact(cid);
    if (!c) return false;
    const msgs = c.messages || [];
    const m = msgs.find(x => x.id === msgId);
    if (!m || m.from !== 'me' || m.type === 'poke' || m.recalled) return false;
    m.recalled = true;
    m.recalledAt = now();
    m.recalledBy = 'me';
    await saveContact(c);
    return true;
  });
  if (!ok) { toast('这条消息已无法撤回'); return false; }
  if (state.currentContactId === cid && typeof window.renderChatIncremental === 'function') {
    window.renderChatIncremental(cid, { animate: false });
  }
  return true;
}

/* ============ 联系人撤回：按组判定（一组 3~5 条，判一次就定住） ============ */
// 判定本身只产出结论、不改消息：命中概率 → 从「本组」里抽 1~2 条（以 1 条为主）+ 是否补发 + 生效时刻。
// 结论交给调用方与组状态一起落库（meta.pending），所以刷新/重进不会重掷，也不会丢。
async function judgeGroup(c, group) {
  const { getStatusPool, getStatusCategories } = await import('./03-data.js');
  const [pool, cats] = await Promise.all([getStatusPool(), getStatusCategories()]);
  const st = pool.find(s => s.id === c.statusId) || pool.find(s => s.name === c.status);
  const cat = st ? cats.find(x => x.id === st.category) : null;
  const catId = cat ? cat.id : 'present';
  if (catId === 'sleep') return null;   // 睡觉类状态不撤回（这一组照常判过、照常推进）
  const cfg = await getRecallConfig(c.id);
  if (cfg.chance <= 0) return null;
  const roll = Math.random() * 100;
  if (roll >= cfg.chance) return null;
  const candidates = (group || []).filter(m => m && !m.recalled && m.from === 'other' && !m.sysKey && ALLOW_TYPES.indexOf(m.type) !== -1);
  if (!candidates.length) return null;
  // 以 1 条为主，偶尔 2 条
  const want = Math.random() < 0.85 ? 1 : 2;
  const picked = candidates.slice().sort(() => Math.random() - 0.5).slice(0, Math.min(want, candidates.length));
  const delay = DELAY[catId] != null ? DELAY[catId] : DELAY.present;
  return {
    ids: picked.map(m => m.id),
    resent: Math.random() < 0.5,
    at: now() + delay,
    delay,
    chance: cfg.chance,
    roll
  };
}

// 落地一次已定下的判定：给仍然有效的那几条打撤回标记（正常显示「对方撤回了一条消息」），
// 并按判定时定下的 resent 决定要不要补发一条新消息（不是恢复原文）
async function applyRecall(cid, p) {
  const { getContact, getContactCardPool, saveContact } = await import('./03-data.js');
  return enqueue(async () => {
    const c = await getContact(cid);
    if (!c) return { n: 0, resent: false };
    const ids = Array.isArray(p.ids) ? p.ids : [];
    const t = now();
    let n = 0;
    for (const m of c.messages || []) {
      if (ids.indexOf(m.id) === -1) continue;
      if (m.from !== 'other' || m.recalled) continue;
      m.recalled = true;
      m.recalledAt = t;
      m.recalledBy = 'other';
      n++;
    }
    let resent = false;
    if (n && p.resent) {
      const cardPool = getContactCardPool(c);
      if (cardPool.length) {
        const card = cardPool[Math.floor(Math.random() * cardPool.length)];
        c.messages.push({
          id: uid(), from: 'other', type: 'text', content: card.content,
          time: now(), replyTo: null, snapshot: null,
          read: false, readAt: 0, replyAt: 0, replied: false
        });
        resent = true;
      }
    }
    if (n || resent) await saveContact(c);
    return { n, resent };
  });
}

// 把该联系人已判定、且到点的结果落地一次：pending 先清再执行，保证同一次判定只应用一次
async function resolvePending(cid) {
  const key = CFG_PREFIX + cid;
  return serialized(key, async () => {
    const rec = await dbGet('meta', key);
    const p = rec && rec.pending;
    if (!p || (p.at || 0) > now()) return { n: 0, resent: false };
    rec.pending = null;
    await dbPut('meta', rec);
    const r = await applyRecall(cid, p);
    if (r.n) {
      if (state.currentContactId === cid && $('page-chat') && $('page-chat').classList.contains('active')) {
        if (typeof window.renderChatIncremental === 'function') window.renderChatIncremental(cid, { animate: false });
      } else {
        const { renderContacts } = await import('./03-data.js');
        renderContacts();
      }
    }
    return r;
  });
}

// 外部直接调用：按传入的本组消息（或该联系人最近 5 条）立即判定并落地，返回本次结论
export async function recallFromContact(cid, opts) {
  const o = opts || {};
  if (!cid) return { ok: false, reason: 'no-cid' };
  const { getContact } = await import('./03-data.js');
  const c = await getContact(cid);
  if (!c) return { ok: false, reason: 'no-contact' };
  const group = Array.isArray(o.group) ? o.group : authoredMessages(c).slice(-5);
  const pending = await judgeGroup(c, group);
  if (!pending) return { ok: false, reason: 'no-hit' };
  await updateCfg(cid, { pending });
  const r = await resolvePending(cid);
  return { ok: true, pending, ids: pending.ids, count: r.n, resent: r.resent, delay: pending.delay, chance: pending.chance, roll: pending.roll };
}

/* ============ 巡检：每满一组（3~5 条）判定一次，组容量开组时定下 ============ */
function updateCfg(cid, patch) {
  const key = CFG_PREFIX + cid;
  return serialized(key, async () => {
    const rec = (await dbGet('meta', key)) || { k: key };
    rec.k = key;
    Object.assign(rec, patch);
    await dbPut('meta', rec);
    return rec;
  });
}

let _checking = false;
export async function runRecallChecks() {
  if (_checking) return; // 上一轮还没跑完时本轮直接跳过，避免同一组被重复判定
  _checking = true;
  try {
    await runRecallChecksInner();
  } finally {
    _checking = false;
  }
}

async function runRecallChecksInner() {
  const { getAllContacts } = await import('./03-data.js');
  const list = await getAllContacts();
  for (const c of list) {
    const key = CFG_PREFIX + c.id;
    const busy = chains.get(key);
    if (busy) { try { await busy; } catch (e) {} }
    // 1) 上一次判定到了生效时间就落地（刷新/重进后由这里补上，不重掷也不会丢）
    await resolvePending(c.id);
    const rec = await dbGet('meta', key);
    const authored = authoredMessages(c);
    const total = authored.length;
    const batch = rec && validBatch(rec.batch) ? rec.batch : randBatch();
    // 首次接入（或旧数据没有 counted）：以当前条数为基线，不对历史消息补判
    if (!rec || typeof rec.counted !== 'number') {
      await updateCfg(c.id, { counted: total, batch });
      continue;
    }
    // 消息被删除后条数回退：重新对齐基线，不清零到负数
    if (total < rec.counted) { await updateCfg(c.id, { counted: total, batch }); continue; }
    // 上一次判定的结果还没生效：等它落地再判下一组，避免覆盖结论
    if (rec.pending) continue;
    // 未满一组：继续累计（余数保留，不清零）
    if (total - rec.counted < batch) continue;
    // 本组消息：从 counted 起、开组时定下的 batch 条（撤回过的那几条仍计入条数）
    const group = authored.slice(rec.counted, rec.counted + batch);
    // 一次判定：撤回哪 1~2 条、是否补发、何时生效；关闭撤回时只推进组、不判定
    const judged = rec.enabled === false ? null : await judgeGroup(c, group);
    // 判定结论与推进后的组状态一起落库；下一组从下一条消息重新开组并重新随机容量
    await updateCfg(c.id, { counted: rec.counted + batch, batch: randBatch(), lastAt: now(), pending: judged });
    // 到点就落地；有延时则挂个定时器（pending 已持久化，刷新后巡检也会补上）
    await resolvePending(c.id);
    if (judged && judged.at > now()) {
      setTimeout(() => { resolvePending(c.id).catch(() => {}); }, judged.at - now() + 60);
    }
  }
}

let _timer = null;
export function initRecallModule() {
  if (_timer) return;
  runRecallChecks().catch(() => {});
  _timer = setInterval(() => { runRecallChecks().catch(() => {}); }, 60000);
}

// 供测试/外部使用：把某联系人的组计数基线重置为当前消息条数并重新开组（不改消息、不清概率配置）
export async function resetRecallSchedule(cid) {
  if (!cid) return;
  const { getContact } = await import('./03-data.js');
  const c = await getContact(cid);
  await updateCfg(cid, { counted: c ? countContactAuthored(c) : 0, batch: randBatch(), pending: null });
}
