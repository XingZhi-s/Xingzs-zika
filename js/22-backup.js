// 数据导出 / 导入（备份）
// 依赖：01-state.js / 02-core.js / 03-data.js / 07-diy-todo.js
import { state } from './01-state.js';
import { $, closeModal, dbAll, dbDel, dbGet, dbPut, escapeHtml, estimateSizeMB, formatTime, now, showModal, toast } from './02-core.js';
import { applyChatBg, applyTheme, createEmptyContact, getAllContacts, getContact, getMe, getTheme, isContactMuted, openPage, renderContacts, renderMeBrief, saveContact, saveMe, saveTheme } from './03-data.js';
import { applyDIYVariables, renderHomeAvatar, renderHomeSquareImg, renderStorageStats, renderTodos } from './07-diy-todo.js';
import { dataUrlToBlob, sumMediaBytes } from './24-media.js';

/* 备份格式版本：1 = 旧版（07-diy-todo 的导出），2 = 按类别导出（设置始终附带） */
const BACKUP_VERSION = 2;

const CATS = [
  { id: 'profile', name: '我的资料与美化（始终导出）', sub: '我的名字、主题色与背景、DIY 文字/代码/字号、待办、通知与保活开关、音乐音量与循环、经期天数/周期', locked: true },
  { id: 'contacts', name: '联系人与字卡', sub: '联系人资料与各项设置（含撤回）、字卡分组与文案、钱包与红包含流水、拍一拍文案与概率' },
  { id: 'chat', name: '聊天记录', sub: '文字与卡片消息；聊天图片、表情包不导出' },
  { id: 'letters', name: '信件与收信箱', sub: '我寄出的信与收到的回信' },
  { id: 'mood', name: '心情', sub: '每日心情记录与灵感随记' },
  { id: 'period', name: '经期', sub: '经期设置与历史记录' },
  { id: 'divine', name: '占卜', sub: '占卜历史记录' },
  { id: 'qa', name: '问答', sub: '问答游戏记录' },
];
const CAT_MAP = {};
CATS.forEach(c => { CAT_MAP[c.id] = c; });

const STATUS_POOL_KEY = 'status_pool_v1';
const STATUS_CAT_KEY = 'status_categories_v1';
const PERIOD_KEY = 'period_record_v1';
const DIVINE_KEY = 'divine_history';
const RECALL_PREFIX = 'recall_cfg_';
const POKE_MINE_KEY = 'poke_mine_v1';
const POKE_THEIRS_PREFIX = 'poke_theirs_';
const POKE_CFG_PREFIX = 'poke_cfg_';
const MOOD_PREFIX = 'mood:';
const INSP_KEY = 'inspirations';
const QA_PREFIX = 'qa_records_';
const NOTIFY_KEY = 'notify_enabled_v1';
const KEEPALIVE_KEY = 'keepalive_enabled_v1';
const MUSIC_SETTINGS_KEY = 'music_settings_v1';
const ME_KEYS = ['profile', 'theme'];
// 「我」在单个会话里的头像（meta 表，dataURL）
const MY_AVATAR_PREFIX = 'myAvatar_';

// 主题 / DIY 里以图片形式存储的键：备份不写入图片数据，导入时保留本机原图
const THEME_IMAGE_KEYS = [
  'homeBg', 'homeBanner', 'homeSquareImg', 'homeDecos',
  'icon_heart', 'icon_mail', 'icon_user', 'icon_cog', 'icon_plus',
  'img_send', 'img_smile', 'img_image', 'img_menu', 'img_phone', 'img_video',
  'bg_btn', 'bg_myBubble', 'bg_otBubble',
];
const THEME_MAYBE_IMAGE_KEYS = ['pageBg', 'frameBg', 'contentBg'];
function isImageValue(v) { return typeof v === 'string' && /^data:image\//i.test(v); }

let _importing = false;

/* ============ 页面 ============ */
export function openBackupPage() {
  renderBackupPage();
  openPage('page-export');
}
export function backFromBackupPage() {
  openPage('page-setting');
}

function renderBackupPage() {
  const box = $('backup-body');
  if (!box) return;
  box.innerHTML = `
    <div class="cs-card" style="margin:0 0 16px;">
      <div class="section-title">选择要导出的内容</div>
      <div class="export-options" id="backup-cats">
        ${CATS.map(c => `
          <label class="export-opt checked">
            <input type="checkbox" value="${c.id}" checked ${c.locked ? 'disabled' : ''} onchange="backupToggleCat(this)">
            <span class="opt-main"><span>${c.name}</span><span class="opt-sub">${c.sub}</span></span>
          </label>`).join('')}
      </div>
      <label class="export-opt" id="backup-opt-images" style="margin:0 0 12px;">
        <input type="checkbox" id="backup-include-media" onchange="backupToggleMedia(this)">
        <span class="opt-main"><span>包含图片（体积较大）</span><span class="opt-sub" id="backup-media-sub">表情包、头像、聊天图片与主题 / DIY 图片；开启后体积可能增加几十 MB</span></span>
      </label>
      <div class="backup-hint" id="backup-hint"></div>
      <div class="backup-hint" id="backup-progress" style="display:none;"></div>
      <button class="btn" id="backup-export-btn" style="width:100%;" onclick="backupDoExport()">
        <svg class="i i-sm" style="margin-right:6px;fill:none;stroke:#fff;"><use href="#icon-download"/></svg> 导出为 JSON 文件
      </button>
    </div>
    <div class="cs-card" style="margin:0 0 16px;" id="backup-import-card">
      <div class="section-title">从备份恢复</div>
      <div class="backup-hint" style="margin:0 0 12px;">选择备份文件后会先显示摘要（导出时间、版本、文件里实际含哪几类、各类条数），确认后才写入。文件里没有的类别保持原样。</div>
      <button class="btn-outline btn" style="width:100%;" onclick="document.getElementById('backup-import-file').click()">
        <svg class="i i-sm" style="margin-right:6px;"><use href="#icon-upload"/></svg> 选择备份文件
      </button>
      <input type="file" accept="application/json,.json" id="backup-import-file" class="hide" onchange="backupDoImport(this)">
    </div>
    <div class="backup-note">设置与美化（含各联系人概率、主题 / DIY 文字与代码、全局开关）始终包含在备份里。默认不导出图片类（头像、表情包、聊天图片、聊天背景图、主题 / DIY 图片）和音乐音频、字卡使用统计，导入后这些项保留本机原值或默认值；勾选「包含图片」后会把媒体表图片与头像、主题 / DIY 图片一并打包（体积较大）。导入失败会自动回滚，不会留下半套数据。</div>
    <div style="height:20px;"></div>`;
  updateExportBtn();
}

export function backupToggleCat(cb) {
  const label = cb.closest('.export-opt');
  if (label) label.classList.toggle('checked', cb.checked);
  updateExportBtn();
}

// 「包含图片」开关：只影响本次导出，默认关闭（关闭时导出行为与以前完全一致）
export function backupToggleMedia(cb) {
  const label = cb.closest('.export-opt');
  if (label) label.classList.toggle('checked', cb.checked);
  const sub = $('backup-media-sub');
  if (sub) sub.textContent = cb.checked
    ? '将打包媒体表图片与头像、主题 / DIY 图片；体积可能增加几十 MB'
    : '表情包、头像、聊天图片与主题 / DIY 图片；开启后体积可能增加几十 MB';
  updateExportBtn();
  if (!cb.checked) return;
  // 异步估算媒体表占用，仅用于提示，不参与导出逻辑
  sumMediaBytes().then(bytes => {
    const el = $('backup-include-media');
    if (!el || !el.checked || !bytes) return;
    const s = $('backup-media-sub');
    if (s) s.textContent = `媒体表约 ${(bytes / 1048576).toFixed(1)} MB，打包后文件还会更大（可能几十 MB）`;
  }).catch(() => {});
}

function setBackupProgress(text) {
  const el = $('backup-progress');
  if (!el) return;
  if (!text) { el.style.display = 'none'; el.textContent = ''; return; }
  el.style.display = '';
  el.textContent = text;
}
// 让浏览器有机会重绘进度文字（长任务之间主动让出一帧）
function yieldFrame() { return new Promise(r => setTimeout(r, 0)); }

function updateExportBtn() {
  const n = document.querySelectorAll('#backup-cats input[type=checkbox]:checked').length;
  const btn = $('backup-export-btn');
  const hint = $('backup-hint');
  const withMedia = !!($('backup-include-media') && $('backup-include-media').checked);
  if (btn) btn.disabled = n === 0;
  if (hint) hint.textContent = n
    ? `已选 ${n} 类（设置与美化始终包含${withMedia ? ' · 含图片' : ''}）`
    : '请至少勾选一类才能导出';
}

/* ============ 导出 ============ */
// includeCards=false 时仍导出联系人设置（概率 / 开关），只是不带字卡内容
// includeImages=false 时不导出头像 / 表情包 / 聊天背景图，导入时保留本机原值
function pickContactForBackup(c, includeCards, includeImages) {
  const settings = c.settings ? { ...c.settings } : {};
  // 图片不进备份：聊天背景为图片时移除此项，导入时保留本机背景
  if (!includeImages && settings.chatBackground && settings.chatBackground.type === 'image') delete settings.chatBackground;
  const out = {
    id: c.id,
    name: c.name,
    createdAt: c.createdAt,
    muted: isContactMuted(c),
    status: c.status,
    statusId: c.statusId,
    statusAuto: c.statusAuto,
    statusSince: c.statusSince,
    nextStatusAt: c.nextStatusAt,
    nextStatusChangeAt: c.nextStatusChangeAt,
    statusSchedule: Array.isArray(c.statusSchedule) ? c.statusSchedule.slice() : [],
    pendingReplies: Array.isArray(c.pendingReplies) ? c.pendingReplies.slice() : [],
    unread: c.unread || 0,
    letterDay: c.letterDay || null,
    manualSwitchAt: c.manualSwitchAt || 0,
    callSlots: c.callSlots || null,
    settings,
    anniversaries: Array.isArray(c.anniversaries) ? c.anniversaries.slice() : [],
    contactAnniId: c.contactAnniId || '',
    missedCalls: Array.isArray(c.missedCalls) ? c.missedCalls.slice() : [],
  };
  if (includeImages) {
    out.avatar = c.avatar || '';
    out.stickers = (c.stickers || []).map(s => ({ ...s }));
  }
  if (includeCards) {
    out.cardGroups = (c.cardGroups || []).map(g => ({
      id: g.id, name: g.name, collapsed: !!g.collapsed,
      cards: (g.cards || []).map(x => ({ id: x.id, content: x.content })),
    }));
  }
  return out;
}

// 主题只导出非图片项；带图备份则原样保留图片键
function pickThemeForBackup(thm, includeImages) {
  const out = {};
  for (const [k, v] of Object.entries(thm || {})) {
    if (k === 'k') continue;
    if (!includeImages) {
      if (THEME_IMAGE_KEYS.indexOf(k) !== -1) continue;
      if (THEME_MAYBE_IMAGE_KEYS.indexOf(k) !== -1 && isImageValue(v)) continue;
      if (k === 'background' && v && v.type === 'image') continue;
    }
    out[k] = v;
  }
  return out;
}

// 全局资料 / 美化 / 开关：始终随备份导出
async function buildProfileData(includeImages) {
  const [me, theme, notify, keepalive, music] = await Promise.all([
    getMe(), getTheme(),
    dbGet('meta', NOTIFY_KEY), dbGet('meta', KEEPALIVE_KEY), dbGet('meta', MUSIC_SETTINGS_KEY),
  ]);
  let musicPref = null;
  if (music) {
    musicPref = {};
    if (typeof music.volume === 'number') musicPref.volume = music.volume;
    if (typeof music.loop === 'boolean') musicPref.loop = music.loop;
    if (!Object.keys(musicPref).length) musicPref = null;
  }
  const meOut = { name: me.name || '我' };
  if (includeImages) {
    meOut.avatar = me.avatar || '';
    meOut.stickers = (me.stickers || []).map(s => ({ ...s }));
  }
  return {
    me: meOut,
    theme: pickThemeForBackup(theme, includeImages),
    prefs: {
      notify: notify && typeof notify.enabled === 'boolean' ? notify.enabled : null,
      keepalive: keepalive && typeof keepalive.enabled === 'boolean' ? keepalive.enabled : null,
      music: musicPref,
    },
  };
}

function pickMessageForBackup(m, includeImages) {
  const copy = { ...m };
  if (includeImages) return copy;
  // 图片 / 表情包只保留消息行，不含图片数据（二进制在 media 表，不随备份导出）
  if (copy.type === 'image' || copy.type === 'sticker') copy.content = null;
  return copy;
}

// 只读取 meta 的键（openKeyCursor 不反序列化 Blob），避免把音乐音频读进内存
function scanMetaKeys(pred) {
  return new Promise((resolve, reject) => {
    let tx;
    try { tx = state.db.transaction('meta', 'readonly'); } catch (e) { return reject(e); }
    const store = tx.objectStore('meta');
    const keys = [];
    const req = store.openKeyCursor();
    req.onsuccess = () => {
      const cur = req.result;
      if (!cur) return;
      if (typeof cur.key === 'string' && pred(cur.key)) keys.push(cur.key);
      cur.continue();
    };
    tx.oncomplete = () => resolve(keys);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function getMetaList(keys) {
  const out = [];
  for (const k of keys) {
    const v = await dbGet('meta', k);
    if (v) out.push(v);
  }
  return out;
}

/* ============ 图片媒体打包 / 还原 ============ */
function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || ''));
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(blob);
  });
}

// 导出媒体表全部 Blob（内容哈希为键）。onProgress(done,total,bytes) 用于界面进度。
async function collectMediaForBackup(onProgress) {
  const records = await dbAll('media');
  const items = [];
  let bytes = 0;
  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    if (r && r.k && r.blob && typeof r.blob.arrayBuffer === 'function') {
      try {
        const data = await blobToDataUrl(r.blob);
        if (/^data:/i.test(data)) {
          const size = Number(r.size) || r.blob.size || 0;
          items.push({ k: r.k, type: r.type || r.blob.type || '', size, data });
          bytes += size;
        }
      } catch (e) {
        console.warn('图片打包失败：' + r.k, e);
      }
    }
    if (onProgress && (i % 3 === 0 || i === records.length - 1)) onProgress(i + 1, records.length, bytes);
  }
  return { count: items.length, bytes, items };
}

// 写入媒体表：同哈希已存在则跳过，不重复写；写入异常直接抛出（由调用方整体回滚）
async function importMedia(media, onProgress) {
  const items = (media && Array.isArray(media.items)) ? media.items : [];
  let added = 0, skipped = 0, invalid = 0;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const k = it && it.k;
    if (!k || !/^[0-9a-f]{64}$/i.test(k) || typeof it.data !== 'string') { invalid++; continue; }
    let exist = null;
    try { exist = await dbGet('media', k); } catch (e) { exist = null; }
    if (exist) { skipped++; }
    else {
      const blob = dataUrlToBlob(it.data);
      if (!blob) { invalid++; }
      else {
        await dbPut('media', {
          k,
          blob,
          size: Number(it.size) || blob.size || 0,
          type: it.type || blob.type || '',
          at: Date.now(),
        });
        added++;
      }
    }
    if (onProgress && (i % 3 === 0 || i === items.length - 1)) {
      onProgress(i + 1, items.length, added);
      await yieldFrame();
    }
  }
  return { added, skipped, invalid };
}

async function buildBackup(cats, includeImages, onProgress) {
  const set = new Set(cats);
  set.add('profile'); // 资料 / 美化 / 全局开关始终导出
  const data = {};
  const contacts = await getAllContacts();
  const includeCards = set.has('contacts');

  // 联系人设置（概率、开关、状态、纪念日、钱包/撤回/拍一拍配置）始终导出；
  // 字卡属于可选内容，仅在勾选「联系人与字卡」时携带。
  {
    const pokeKeys = [POKE_MINE_KEY];
    const recallKeys = [];
    for (const c of contacts) {
      pokeKeys.push(POKE_THEIRS_PREFIX + c.id, POKE_CFG_PREFIX + c.id);
      recallKeys.push(RECALL_PREFIX + c.id);
    }
    const myAvatarsP = includeImages
      ? getMetaList(contacts.map(c => MY_AVATAR_PREFIX + c.id))
      : Promise.resolve(null);
    const [statusPool, statusCategories, poke, recall, wallet, profile, myAvatars] = await Promise.all([
      dbGet('meta', STATUS_POOL_KEY),
      dbGet('meta', STATUS_CAT_KEY),
      getMetaList(pokeKeys),
      getMetaList(recallKeys),
      dbAll('wallet'),
      buildProfileData(includeImages),
      myAvatarsP,
    ]);
    data.contacts = {
      list: contacts.map(c => pickContactForBackup(c, includeCards, includeImages)),
      statusPool: statusPool || null,
      statusCategories: statusCategories || null,
      poke,
      recall,
      wallet,
    };
    if (includeImages) data.contacts.myAvatars = myAvatars || [];
    data.profile = profile;
  }
  if (set.has('chat')) {
    data.chat = {
      list: contacts
        .map(c => ({ id: c.id, name: c.name, messages: (c.messages || []).map(m => pickMessageForBackup(m, includeImages)) }))
        .filter(x => x.messages.length),
    };
  }
  if (set.has('letters')) {
    data.letters = {
      list: contacts
        .filter(c => (c.letters || []).length)
        .map(c => ({ id: c.id, name: c.name, letters: (c.letters || []).map(l => ({ ...l })) })),
    };
  }
  if (set.has('mood')) {
    const keys = await scanMetaKeys(k => k.indexOf(MOOD_PREFIX) === 0);
    data.mood = { items: await getMetaList(keys), inspirations: (await dbGet('meta', INSP_KEY)) || null };
  }
  // 经期设置（天数 / 周期）属于全局设置，始终导出；历史记录仅在勾选「经期」时导出
  const periodRec = (await dbGet('meta', PERIOD_KEY)) || null;
  data.periodSettings = {
    periodDays: periodRec && typeof periodRec.periodDays === 'number' ? periodRec.periodDays : 5,
    cycleDays: periodRec && typeof periodRec.cycleDays === 'number' ? periodRec.cycleDays : 28,
  };
  if (set.has('period')) {
    data.period = { record: periodRec };
  }
  if (set.has('divine')) {
    data.divine = { record: (await dbGet('meta', DIVINE_KEY)) || null };
  }
  if (set.has('qa')) {
    const keys = await scanMetaKeys(k => k.indexOf(QA_PREFIX) === 0);
    data.qa = { list: await getMetaList(keys) };
  }
  // 勾选「包含图片」时才打包媒体表（表情包 / 聊天图片等 Blob）
  if (includeImages) data.media = await collectMediaForBackup(onProgress);

  return {
    app: '星之匙',
    format: 'xingz-backup',
    version: BACKUP_VERSION,
    exportTime: now(),
    categories: CATS.map(c => c.id).filter(id => set.has(id)),
    data,
  };
}

export async function backupDoExport() {
  const cats = Array.from(document.querySelectorAll('#backup-cats input[type=checkbox]:checked')).map(x => x.value);
  if (!cats.length) return toast('请至少勾选一类');
  const includeImages = !!($('backup-include-media') && $('backup-include-media').checked);
  const btn = $('backup-export-btn');
  if (btn) btn.disabled = true;
  toast(includeImages ? '正在整理导出数据（含图片，可能需要一会儿）…' : '正在整理导出数据…', 3000);
  try {
    const payload = await buildBackup(cats, includeImages, (done, total, bytes) => {
      setBackupProgress(`正在打包图片 ${done}/${total}（约 ${(bytes / 1048576).toFixed(1)} MB）…`);
    });
    setBackupProgress('正在生成备份文件…');
    await yieldFrame();
    let str;
    try {
      str = JSON.stringify(payload);
    } catch (e) {
      throw new Error('序列化失败：' + e.message);
    }
    const blob = new Blob([str], { type: 'application/json' });
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    const d = new Date();
    a.href = url;
    a.download = `星之匙备份_${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}_${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    const imgN = payload.data.media ? payload.data.media.count : 0;
    toast(`已导出 ${cats.length} 类（${estimateSizeMB(str)} MB${includeImages ? ` · 含图片 ${imgN} 张` : ''}）`, 2600);
  } catch (e) {
    console.error(e);
    toast('导出失败：' + (e.message || e));
  } finally {
    setBackupProgress('');
    updateExportBtn();
  }
}

/* ============ 导入：摘要 ============ */
function confirmSummary(html) {
  return new Promise(resolve => {
    let done = false;
    const finish = v => { if (done) return; done = true; closeModal(); resolve(v); };
    showModal('导入前确认', html, [
      { label: '取消', cls: 'btn-outline', onClick: () => finish(false) },
      { label: '开始导入', cls: 'btn', onClick: () => finish(true) },
    ], () => finish(false));
  });
}

function sumCards(category) {
  const list = (category && category.list) || [];
  return list.reduce((n, c) => n + (c.cardGroups || []).reduce((m, g) => m + ((g.cards || []).length), 0), 0);
}

function countText(id, category, hasMedia) {
  if (!category) return '无数据';
  if (id === 'profile') {
    const t = category.theme || {};
    const bits = [];
    if (t.themeColor) bits.push('主题色');
    if (t.customCSS) bits.push('自定义 CSS');
    if (t.fontSize) bits.push(`字号 ${t.fontSize}px`);
    if (Array.isArray(t.todos) && t.todos.length) bits.push(`待办 ${t.todos.length} 条`);
    const prefs = category.prefs || {};
    if (prefs.notify != null) bits.push(`通知${prefs.notify ? '开' : '关'}`);
    if (prefs.keepalive != null) bits.push(`保活${prefs.keepalive ? '开' : '关'}`);
    return `我的名字 / 美化${bits.length ? ' · ' + bits.join(' / ') : ''}`;
  }
  if (id === 'contacts') {
    const list = category.list || [];
    return `${list.length} 位联系人 · ${sumCards(category)} 张字卡`;
  }
  if (id === 'chat') {
    const list = category.list || [];
    const total = list.reduce((s, x) => s + (x.messages || []).length, 0);
    const noImg = hasMedia ? 0 : list.reduce((s, x) => s + (x.messages || []).filter(m => (m.type === 'image' || m.type === 'sticker') && m.content == null).length, 0);
    return noImg ? `${total} 条消息（${noImg} 条不含图片）` : `${total} 条消息`;
  }
  if (id === 'letters') {
    const n = (category.list || []).reduce((s, x) => s + ((x.letters || []).length), 0);
    return `${n} 封信`;
  }
  if (id === 'mood') {
    const days = (category.items || []).length;
    const insp = category.inspirations && Array.isArray(category.inspirations.list) ? category.inspirations.list.length : 0;
    return `${days} 天记录${insp ? ` · 灵感 ${insp} 条` : ''}`;
  }
  if (id === 'period') {
    const r = category.record || {};
    const n = Array.isArray(r.history) ? r.history.length : 0;
    return `${n} 条历史`;
  }
  if (id === 'divine') {
    const r = category.record || {};
    return `${Array.isArray(r.list) ? r.list.length : 0} 条记录`;
  }
  if (id === 'qa') {
    const n = (category.list || []).reduce((s, x) => s + (Array.isArray(x.list) ? x.list.length : 0), 0);
    return `${n} 条记录`;
  }
  return '无数据';
}

function summaryHtml(metaLine, riskyHtml, rows, hasMedia) {
  const note = hasMedia
    ? '文件包含图片媒体（表情包 / 聊天图片等），导入时会一并写入本机媒体表；同哈希的图片不会重复写入。文件里没有的类别不会被改动。导入前会记录快照，任一环节失败自动回滚。'
    : '文件里没有的类别不会被改动。图片类（头像、表情包、聊天背景图、主题 / DIY 图片）与音乐音频不在备份内，导入后保留本机原值或默认值。导入前会记录内存快照，任一环节失败自动回滚。';
  return `<div class="backup-sum">
    <div class="backup-sum-meta">${metaLine}</div>
    ${riskyHtml || ''}
    <div class="backup-sum-list">${rows.join('')}</div>
    <div class="backup-sum-note">${note}</div>
  </div>`;
}

function describeNew(obj) {
  const data = obj.data || {};
  const cats = (Array.isArray(obj.categories) ? obj.categories : []).filter(id => CAT_MAP[id] && data[id]);
  const mediaItems = (data.media && Array.isArray(data.media.items)) ? data.media.items : [];
  const hasMedia = mediaItems.length > 0;
  const rows = [];
  // 设置始终展示：老版本 v2 文件没有 profile / 联系人设置时不显示对应行
  if (data.profile) {
    rows.push(`<div class="backup-sum-row"><span>我的资料与美化</span><span>${escapeHtml(countText('profile', data.profile, hasMedia))}</span></div>`);
  }
  const contactList = (data.contacts && Array.isArray(data.contacts.list)) ? data.contacts.list : [];
  if (data.contacts) {
    rows.push(cats.includes('contacts')
      ? `<div class="backup-sum-row"><span>联系人与字卡</span><span>${escapeHtml(countText('contacts', data.contacts, hasMedia))}</span></div>`
      : `<div class="backup-sum-row"><span>联系人设置</span><span>${contactList.length} 位联系人的概率与开关</span></div>`);
  }
  if (data.periodSettings && !cats.includes('period')) {
    rows.push(`<div class="backup-sum-row"><span>经期设置</span><span>周期 ${escapeHtml(String(data.periodSettings.cycleDays))} 天 · 经期 ${escapeHtml(String(data.periodSettings.periodDays))} 天</span></div>`);
  }
  for (const id of cats) {
    if (id === 'contacts') continue;
    rows.push(`<div class="backup-sum-row"><span>${CAT_MAP[id].name}</span><span>${escapeHtml(countText(id, data[id], hasMedia))}</span></div>`);
  }
  if (hasMedia) {
    const bytes = mediaItems.reduce((n, x) => n + (Number(x && x.size) || 0), 0);
    rows.push(`<div class="backup-sum-row"><span>图片媒体</span><span>${mediaItems.length} 项 · 原始约 ${(bytes / 1048576).toFixed(2)} MB</span></div>`);
  }
  const version = Number(obj.version);
  const risky = version > BACKUP_VERSION
    ? `<div class="backup-warn">该文件版本为 v${escapeHtml(String(obj.version))}，高于本机 v${BACKUP_VERSION}，个别字段可能无法恢复，仍可继续。</div>`
    : (version !== BACKUP_VERSION
      ? `<div class="backup-warn">该文件版本为 v${escapeHtml(String(obj.version))}，与本机 v${BACKUP_VERSION} 不一致，缺失的设置项会用默认值补齐，仍可继续。</div>`
      : '');
  const when = obj.exportTime ? formatTime(obj.exportTime) : '未知';
  return summaryHtml(`导出时间：${escapeHtml(when)} · 版本 v${escapeHtml(String(obj.version))} · ${cats.length} 类`, risky, rows, hasMedia);
}

function describeLegacy(obj) {
  const scope = (obj.meta && Array.isArray(obj.meta.exportScope)) ? obj.meta.exportScope : [];
  const contacts = Array.isArray(obj.contacts) ? obj.contacts : [];
  const rows = [];
  rows.push(`<div class="backup-sum-row"><span>联系人与字卡</span><span>${contacts.length} 位联系人${scope.includes('cards') ? ` · ${contacts.reduce((n, c) => n + (c.cardGroups || []).reduce((m, g) => m + ((g.cards || []).length), 0), 0)} 张字卡` : ''}</span></div>`);
  if (scope.includes('chat')) {
    const n = contacts.reduce((s, c) => s + ((c.messages || []).length), 0);
    rows.push(`<div class="backup-sum-row"><span>聊天记录</span><span>${n} 条消息</span></div>`);
  }
  const letters = contacts.reduce((s, c) => s + ((c.letters || []).length), 0);
  if (letters) rows.push(`<div class="backup-sum-row"><span>信件与收信箱</span><span>${letters} 封信</span></div>`);
  const moodData = Array.isArray(obj.moodData) ? obj.moodData : (Array.isArray(obj.mood) ? obj.mood : []);
  if (moodData.length) rows.push(`<div class="backup-sum-row"><span>心情</span><span>${moodData.length} 天记录</span></div>`);
  if (scope.includes('stickers') || scope.includes('images')) {
    rows.push('<div class="backup-sum-row"><span>图片 / 表情包</span><span>旧版文件含图片数据，将一并恢复</span></div>');
  }
  const when = obj.meta && obj.meta.exportTime ? formatTime(obj.meta.exportTime) : '未知';
  const risky = '<div class="backup-warn">这是旧版备份（v1），将按兼容模式恢复联系人、聊天、字卡、心情与主题，部分新版设置可能缺失。</div>';
  return summaryHtml(`导出时间：${escapeHtml(when)} · 版本 v1（旧版格式）`, risky, rows);
}

/* ============ 导入：快照与回滚 ============ */
async function takeSnapshot(plan) {
  const snap = { contacts: null, meta: new Map(), wallet: new Map(), me: new Map(), media: new Map() };
  if (plan.contacts) snap.contacts = await dbAll('contacts');
  for (const k of plan.metaKeys) snap.meta.set(k, (await dbGet('meta', k)) || null);
  for (const k of plan.walletKeys) snap.wallet.set(k, (await dbGet('wallet', k)) || null);
  for (const k of plan.meKeys) snap.me.set(k, (await dbGet('me', k)) || null);
  // 媒体只新增不覆盖：记录导入前是否已存在，回滚时删除本次新增的键
  if (plan.mediaKeys && plan.mediaKeys.length) {
    const all = await dbAll('media');
    const have = new Set(all.map(r => r && r.k).filter(Boolean));
    for (const k of plan.mediaKeys) snap.media.set(k, have.has(k));
  }
  return snap;
}

async function restoreSnapshot(snap) {
  if (snap.contacts) {
    const cur = await dbAll('contacts');
    for (const c of cur) await dbDel('contacts', c.id);
    for (const c of snap.contacts) await dbPut('contacts', c);
  }
  for (const [k, v] of snap.meta) { if (v == null) await dbDel('meta', k); else await dbPut('meta', v); }
  for (const [k, v] of snap.wallet) { if (v == null) await dbDel('wallet', k); else await dbPut('wallet', v); }
  for (const [k, v] of snap.me) { if (v == null) await dbDel('me', k); else await dbPut('me', v); }
  for (const [k, existed] of snap.media) { if (!existed) await dbDel('media', k); }
}

function planFromNew(obj) {
  const data = obj.data || {};
  const cats = new Set((Array.isArray(obj.categories) ? obj.categories : []).filter(id => CAT_MAP[id] && data[id]));
  const plan = {
    contacts: !!data.contacts || cats.has('chat') || cats.has('letters'),
    metaKeys: [], walletKeys: [], meKeys: [], mediaKeys: [],
  };
  const c = data.contacts || {};
  if (data.contacts) {
    plan.metaKeys.push(STATUS_POOL_KEY, STATUS_CAT_KEY);
    (c.recall || []).forEach(r => r && r.k && plan.metaKeys.push(r.k));
    (c.poke || []).forEach(r => r && r.k && plan.metaKeys.push(r.k));
    (c.wallet || []).forEach(r => r && r.k && plan.walletKeys.push(r.k));
    (c.myAvatars || []).forEach(r => r && r.k && plan.metaKeys.push(r.k));
  }
  if (data.profile) {
    ME_KEYS.forEach(k => plan.meKeys.push(k));
    const prefs = data.profile.prefs || {};
    if (prefs.notify != null) plan.metaKeys.push(NOTIFY_KEY);
    if (prefs.keepalive != null) plan.metaKeys.push(KEEPALIVE_KEY);
    if (prefs.music) plan.metaKeys.push(MUSIC_SETTINGS_KEY);
  }
  if (data.periodSettings) plan.metaKeys.push(PERIOD_KEY);
  const m = data.mood || {};
  if (cats.has('mood')) {
    (m.items || []).forEach(r => r && r.k && plan.metaKeys.push(r.k));
    if (m.inspirations && m.inspirations.k) plan.metaKeys.push(m.inspirations.k);
  }
  if (cats.has('period')) plan.metaKeys.push(PERIOD_KEY);
  if (cats.has('divine')) plan.metaKeys.push(DIVINE_KEY);
  if (cats.has('qa')) (data.qa && data.qa.list || []).forEach(r => r && r.k && plan.metaKeys.push(r.k));
  (data.media && Array.isArray(data.media.items) ? data.media.items : []).forEach(x => {
    if (x && typeof x.k === 'string') plan.mediaKeys.push(x.k);
  });
  return plan;
}

function planFromLegacy(obj) {
  const moodData = Array.isArray(obj.moodData) ? obj.moodData : (Array.isArray(obj.mood) ? obj.mood : []);
  const plan = { contacts: true, metaKeys: [], walletKeys: [], meKeys: ['profile', 'theme'] };
  moodData.forEach(r => r && typeof r.k === 'string' && r.k.indexOf(MOOD_PREFIX) === 0 && plan.metaKeys.push(r.k));
  if (obj.inspirations && obj.inspirations.k) plan.metaKeys.push(obj.inspirations.k);
  return plan;
}

/* ============ 导入：写入 ============ */
function applyContactFields(cur, imp) {
  if (imp.name) cur.name = imp.name;
  for (const k of ['createdAt', 'muted', 'status', 'statusId', 'statusAuto', 'statusSince', 'nextStatusAt', 'nextStatusChangeAt', 'unread', 'letterDay', 'manualSwitchAt']) {
    if (imp[k] !== undefined) cur[k] = imp[k];
  }
  if (Array.isArray(imp.statusSchedule)) cur.statusSchedule = imp.statusSchedule.slice();
  if (Array.isArray(imp.pendingReplies)) cur.pendingReplies = imp.pendingReplies.slice();
  if (imp.settings) cur.settings = { ...cur.settings, ...imp.settings };
  if (Array.isArray(imp.cardGroups)) cur.cardGroups = imp.cardGroups.map(g => ({ ...g, cards: (g.cards || []).map(x => ({ ...x })) }));
  if (Array.isArray(imp.anniversaries)) cur.anniversaries = imp.anniversaries.slice();
  if (imp.contactAnniId !== undefined) cur.contactAnniId = imp.contactAnniId;
  if (Array.isArray(imp.missedCalls)) cur.missedCalls = imp.missedCalls.slice();
  if (imp.callSlots !== undefined) cur.callSlots = imp.callSlots;
  // 仅带图备份会包含头像 / 表情包；不带图时保留本机原值
  if (imp.avatar !== undefined) cur.avatar = imp.avatar;
  if (Array.isArray(imp.stickers)) cur.stickers = imp.stickers.map(s => ({ ...s }));
  // 未写入的字段保留原值；新建联系人由 createEmptyContact 给出默认值
}

// 主题合并：备份里的文字/颜色/代码类设置覆盖本机，图片类键保留本机原图
function mergeThemeForImport(curTheme, impTheme) {
  const merged = {
    themeColor: '#6b8aff',
    customCSS: '',
    ...(impTheme || {}),
  };
  for (const k of THEME_IMAGE_KEYS) {
    if (merged[k] === undefined && curTheme && curTheme[k] !== undefined) merged[k] = curTheme[k];
  }
  for (const k of THEME_MAYBE_IMAGE_KEYS) {
    if (merged[k] === undefined && curTheme && curTheme[k] !== undefined) merged[k] = curTheme[k];
  }
  // 备份里背景图被省略（图片不导出）：保留本机背景；否则使用备份的背景设置
  if (merged.background === undefined) {
    merged.background = (curTheme && curTheme.background) || { type: 'color', value: '#f5f6fa' };
  }
  // 待办是内容而非设置：备份里没有时保留本机
  if (merged.todos === undefined && curTheme && curTheme.todos !== undefined) merged.todos = curTheme.todos;
  return merged;
}

// 全局资料 / 美化 / 开关：写入并立即生效
async function applyProfileData(profile) {
  if (!profile) return;
  const me = await getMe();
  if (profile.me && typeof profile.me.name === 'string' && profile.me.name.trim()) me.name = profile.me.name;
  // 仅带图备份会包含我的头像与表情包库
  if (profile.me && typeof profile.me.avatar === 'string' && profile.me.avatar) me.avatar = profile.me.avatar;
  if (profile.me && Array.isArray(profile.me.stickers)) me.stickers = profile.me.stickers.map(s => ({ ...s }));
  await saveMe(me);
  if (profile.theme && typeof profile.theme === 'object') {
    const curTheme = await getTheme();
    const merged = mergeThemeForImport(curTheme, profile.theme);
    await saveTheme(merged);          // saveTheme 内部会 applyTheme
    applyDIYVariables(merged);
  }
  const prefs = profile.prefs || {};
  if (prefs.notify != null) await dbPut('meta', { k: NOTIFY_KEY, enabled: !!prefs.notify });
  if (prefs.keepalive != null) await dbPut('meta', { k: KEEPALIVE_KEY, enabled: !!prefs.keepalive });
  if (prefs.music) {
    const music = await dbGet('meta', MUSIC_SETTINGS_KEY) || { k: MUSIC_SETTINGS_KEY };
    if (typeof prefs.music.volume === 'number') music.volume = Math.max(0, Math.min(1, prefs.music.volume));
    if (typeof prefs.music.loop === 'boolean') music.loop = prefs.music.loop;
    music.k = MUSIC_SETTINGS_KEY;
    await dbPut('meta', music);
  }
  // 通知 / 保活 / 音乐模块的内存状态重新读取，保证开关真的生效
  if (typeof window.__applyBackgroundSettingsFromDB === 'function') await window.__applyBackgroundSettingsFromDB();
  if (typeof window.__applyMusicSettingsFromDB === 'function') await window.__applyMusicSettingsFromDB();
}

function mergeMessages(cur, incoming) {
  const oldById = new Map((cur.messages || []).map(m => [m.id, m]));
  const out = [];
  let written = 0;
  for (const m of incoming) {
    if ((m.type === 'image' || m.type === 'sticker') && m.content == null) {
      // 备份不含图片：本机已有同一条则保留原图；否则保留消息行，
      // 渲染时 mediaId 找不到对应媒体就显示文字占位（不裂图、不报错）
      const old = oldById.get(m.id);
      if (old) out.push(old);
      else out.push({ ...m, content: '' });
      written++;
      continue;
    }
    out.push(m);
    written++;
  }
  return { list: out, written };
}

async function executeNew(obj, onProgress) {
  const data = obj.data || {};
  const cats = new Set((Array.isArray(obj.categories) ? obj.categories : []).filter(id => CAT_MAP[id] && data[id]));
  const map = new Map((await getAllContacts()).map(c => [c.id, c]));
  const counts = {};

  // 图片媒体先写回（同哈希跳过），保证随后恢复的消息 / 表情包引用能直接显示
  if (data.media && Array.isArray(data.media.items) && data.media.items.length) {
    const r = await importMedia(data.media, onProgress);
    counts.mediaAdded = r.added;
    counts.mediaSkipped = r.skipped;
    if (r.invalid) counts.mediaInvalid = r.invalid;
  }

  // 联系人设置始终恢复（老版本 v2 文件没有 data.contacts 时跳过）
  if (data.contacts) {
    const c = data.contacts;
    const list = Array.isArray(c.list) ? c.list : [];
    for (const imp of list) {
      if (!imp || !imp.id) continue;
      let cur = map.get(imp.id);
      if (!cur) {
        cur = createEmptyContact(imp.name || '导入联系人');
        cur.id = imp.id;
        map.set(imp.id, cur);
      }
      applyContactFields(cur, imp);
      await saveContact(cur);
    }
    if (c.statusPool && c.statusPool.k) await dbPut('meta', c.statusPool);
    if (c.statusCategories && c.statusCategories.k) await dbPut('meta', c.statusCategories);
    for (const r of c.recall || []) if (r && r.k) await dbPut('meta', r);
    for (const r of c.poke || []) if (r && r.k) await dbPut('meta', r);
    for (const r of c.myAvatars || []) if (r && r.k) await dbPut('meta', r);
    for (const w of c.wallet || []) if (w && w.k) await dbPut('wallet', w);
    if (cats.has('contacts')) {
      counts.contacts = list.length;
      counts.cards = sumCards(c);
    } else {
      counts.settingsContacts = list.length;
    }
  }
  if (data.profile) await applyProfileData(data.profile);
  if (cats.has('chat')) {
    const list = (data.chat && data.chat.list) || [];
    let n = 0;
    for (const imp of list) {
      if (!imp || !imp.id) continue;
      let cur = map.get(imp.id);
      if (!cur) {
        cur = createEmptyContact(imp.name || '导入联系人');
        cur.id = imp.id;
        map.set(imp.id, cur);
      }
      const merged = mergeMessages(cur, Array.isArray(imp.messages) ? imp.messages : []);
      cur.messages = merged.list;
      await saveContact(cur);
      n += merged.written;
    }
    counts.messages = n;
  }
  if (cats.has('letters')) {
    const list = (data.letters && data.letters.list) || [];
    let n = 0;
    for (const imp of list) {
      if (!imp || !imp.id) continue;
      let cur = map.get(imp.id);
      if (!cur) {
        cur = createEmptyContact(imp.name || '导入联系人');
        cur.id = imp.id;
        map.set(imp.id, cur);
      }
      cur.letters = Array.isArray(imp.letters) ? imp.letters.map(l => ({ ...l })) : [];
      await saveContact(cur);
      n += cur.letters.length;
    }
    counts.letters = n;
  }
  if (cats.has('mood')) {
    const m = data.mood || {};
    let days = 0;
    for (const r of m.items || []) {
      if (!r || !r.k) continue;
      await dbPut('meta', r);
      days++;
    }
    if (m.inspirations && m.inspirations.k) await dbPut('meta', m.inspirations);
    counts.moodDays = days;
  }
  if (cats.has('period') && data.period && data.period.record && data.period.record.k) {
    await dbPut('meta', data.period.record);
    counts.period = Array.isArray(data.period.record.history) ? data.period.record.history.length : 0;
  }
  // 经期设置始终恢复；历史记录保持文件里带来的值（未勾选「经期」时保留本机历史）
  if (data.periodSettings) {
    const cur = (await dbGet('meta', PERIOD_KEY)) || { k: PERIOD_KEY };
    const next = { ...cur, k: PERIOD_KEY };
    const pd = Number(data.periodSettings.periodDays);
    const cd = Number(data.periodSettings.cycleDays);
    if (Number.isFinite(pd)) next.periodDays = Math.max(1, Math.min(15, Math.round(pd)));
    if (Number.isFinite(cd)) next.cycleDays = Math.max(15, Math.min(60, Math.round(cd)));
    await dbPut('meta', next);
    counts.periodSettings = 1;
  }
  if (cats.has('divine') && data.divine && data.divine.record && data.divine.record.k) {
    await dbPut('meta', data.divine.record);
    counts.divine = Array.isArray(data.divine.record.list) ? data.divine.record.list.length : 0;
  }
  if (cats.has('qa')) {
    let n = 0;
    for (const r of (data.qa && data.qa.list) || []) {
      if (!r || !r.k) continue;
      await dbPut('meta', r);
      n += Array.isArray(r.list) ? r.list.length : 0;
    }
    counts.qa = n;
  }
  return counts;
}

async function executeLegacy(obj) {
  const scope = (obj.meta && Array.isArray(obj.meta.exportScope)) ? obj.meta.exportScope : [];
  const needChat = scope.includes('chat');
  const needCards = scope.includes('cards');
  const needStickers = scope.includes('stickers');
  const needImages = scope.includes('images');
  const counts = {};

  if (obj.me) {
    const me = await getMe();
    if (obj.me.name != null) me.name = obj.me.name;
    if (needImages && obj.me.avatar) me.avatar = obj.me.avatar;
    if (needStickers && obj.me.stickers) me.stickers = obj.me.stickers.slice();
    await saveMe(me);
  }
  if (obj.me && obj.me.theme) {
    // 合并而非整体覆盖；桌面壁纸保持本机设置
    const currentTheme = await getTheme();
    const mergedTheme = { ...currentTheme, ...obj.me.theme };
    if (currentTheme.homeBg) mergedTheme.homeBg = currentTheme.homeBg;
    else delete mergedTheme.homeBg;
    await saveTheme(mergedTheme);
    applyDIYVariables(mergedTheme);
  }
  const moodData = Array.isArray(obj.moodData) ? obj.moodData : (Array.isArray(obj.mood) ? obj.mood : []);
  let moodCnt = 0;
  for (const item of moodData) {
    if (!item || typeof item.k !== 'string' || item.k.indexOf(MOOD_PREFIX) !== 0) continue;
    await dbPut('meta', item);
    moodCnt++;
  }
  if (obj.inspirations && obj.inspirations.k === INSP_KEY) await dbPut('meta', obj.inspirations);
  if (moodCnt) counts.moodDays = moodCnt;

  const map = new Map((await getAllContacts()).map(c => [c.id, c]));
  let add = 0, upd = 0, msgCnt = 0, letterCnt = 0;
  for (const imported of Array.isArray(obj.contacts) ? obj.contacts : []) {
    if (!imported || !imported.id) continue;
    let cur = map.get(imported.id);
    const isNew = !cur;
    if (isNew) {
      cur = createEmptyContact(imported.name || '导入联系人');
      cur.id = imported.id;
      map.set(imported.id, cur);
      add++;
    } else {
      upd++;
    }
    cur.name = imported.name || cur.name;
    if (typeof imported.muted === 'boolean') cur.muted = imported.muted;
    if (imported.callSlots !== undefined) cur.callSlots = imported.callSlots;
    if (needImages && imported.avatar) cur.avatar = imported.avatar;
    if (imported.status != null) cur.status = imported.status;
    if (imported.statusAuto != null) cur.statusAuto = imported.statusAuto;
    if (imported.nextStatusChangeAt) cur.nextStatusChangeAt = imported.nextStatusChangeAt;
    if (imported.statusList) cur.statusList = imported.statusList;
    if (imported.settings) {
      if (!needImages && imported.settings.chatBackground && imported.settings.chatBackground.type === 'image') {
        imported.settings = { ...imported.settings, chatBackground: cur.settings.chatBackground };
      }
      cur.settings = { ...cur.settings, ...imported.settings };
    }
    if (imported.anniversaries) cur.anniversaries = imported.anniversaries.slice();
    if (imported.contactAnniId !== undefined) cur.contactAnniId = imported.contactAnniId;
    if (imported.letters) {
      cur.letters = imported.letters.slice();
      letterCnt += cur.letters.length;
    }
    if (imported.missedCalls) cur.missedCalls = imported.missedCalls.slice();
    if (needChat && imported.messages) {
      const merged = mergeMessages(cur, imported.messages);
      cur.messages = merged.list;
      msgCnt += merged.written;
    }
    if (needCards && imported.cardGroups) cur.cardGroups = imported.cardGroups.map(g => ({ ...g, cards: (g.cards || []).slice() }));
    if (needStickers && imported.stickers) cur.stickers = imported.stickers.slice();
    await saveContact(cur);
  }
  counts.contacts = add + upd;
  counts.messages = msgCnt;
  counts.letters = letterCnt;
  return counts;
}

/* ============ 导入：入口 ============ */
function runQueued(fn) {
  if (typeof window.__enqueueTask === 'function') return window.__enqueueTask(fn);
  return fn();
}

function detectFormat(obj) {
  if (!obj || typeof obj !== 'object') return null;
  if (obj.format === 'xingz-backup' && obj.data && typeof obj.data === 'object') return 'new';
  if (obj.meta && Array.isArray(obj.contacts)) return 'legacy';
  return null;
}

function readFileText(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || ''));
    fr.onerror = () => reject(fr.error);
    fr.readAsText(file);
  });
}

function resultText(counts) {
  const parts = [];
  if (counts.contacts) parts.push(`联系人 ${counts.contacts} 位`);
  if (counts.settingsContacts) parts.push(`设置 ${counts.settingsContacts} 位联系人`);
  if (counts.cards) parts.push(`字卡 ${counts.cards} 张`);
  if (counts.messages) parts.push(`聊天 ${counts.messages} 条`);
  if (counts.letters) parts.push(`信件 ${counts.letters} 封`);
  if (counts.moodDays) parts.push(`心情 ${counts.moodDays} 天`);
  if (counts.period) parts.push(`经期 ${counts.period} 条`);
  if (counts.periodSettings) parts.push('经期设置');
  if (counts.divine) parts.push(`占卜 ${counts.divine} 条`);
  if (counts.qa) parts.push(`问答 ${counts.qa} 条`);
  if (counts.mediaAdded || counts.mediaSkipped) {
    parts.push(`图片 ${counts.mediaAdded || 0} 张${counts.mediaSkipped ? `（已有 ${counts.mediaSkipped} 张跳过）` : ''}`);
  }
  return parts.length ? parts.join(' · ') : '文件里没有可恢复的数据';
}

async function refreshAfterImport() {
  try {
    renderMeBrief();
    await renderContacts();
    renderStorageStats();
    // 美化 / 待办 / 首页头像按新数据重绘
    const thm = await getTheme();
    renderHomeAvatar();
    renderHomeSquareImg(thm);
    renderTodos();
    if (typeof window.renderNotifyState === 'function') window.renderNotifyState();
    if (typeof window.renderKeepAliveState === 'function') window.renderKeepAliveState();
    // 当前若停在某个会话，聊天背景按新设置重新上屏
    if (state.currentContactId) {
      const c = await getContact(state.currentContactId);
      if (c) applyChatBg(c);
    }
  } catch (e) {
    console.error(e);
  }
}

// 回滚后把主题重新应用到当前页面，避免 DB 已还原但画面仍是导入后的样式
async function reapplyThemeLive() {
  try {
    const thm = await getTheme();
    applyTheme(thm);
    applyDIYVariables(thm);
  } catch (e) { console.error(e); }
}

function shortError(e) {
  const msg = String((e && e.message) || e || '');
  if (/not a valid key|DataError/i.test(msg)) return '数据格式异常（存在无效键值）';
  if (/quota|QuotaExceeded/i.test(msg)) return '存储空间不足';
  return msg.length > 50 ? msg.slice(0, 50) + '…' : msg;
}

export async function backupDoImport(input) {
  if (!input.files || !input.files.length) return;
  const file = input.files[0];
  input.value = '';
  if (_importing) return toast('正在导入，请稍候');
  let text;
  try {
    text = await readFileText(file);
  } catch (e) {
    return toast('读取文件失败');
  }
  let obj;
  try {
    setBackupProgress(`正在解析备份文件（${(file.size / 1048576).toFixed(2)} MB）…`);
    await yieldFrame();
    obj = JSON.parse(text);
  } catch (e) {
    setBackupProgress('');
    return toast('文件不是有效的 JSON');
  }
  setBackupProgress('');
  const kind = detectFormat(obj);
  if (!kind) return toast('不是可识别的备份文件');

  _importing = true;
  try {
    const html = kind === 'new' ? describeNew(obj) : describeLegacy(obj);
    if (!await confirmSummary(html)) return;

    toast('正在导入，请稍候…', 4000);
    setBackupProgress('正在写入数据…');
    const counts = await runQueued(async () => {
      const plan = kind === 'new' ? planFromNew(obj) : planFromLegacy(obj);
      const snap = await takeSnapshot(plan);
      try {
        return kind === 'new'
          ? await executeNew(obj, (done, total, added) => setBackupProgress(`正在写入图片 ${done}/${total}（新增 ${added} 张）…`))
          : await executeLegacy(obj);
      } catch (e) {
        try { await restoreSnapshot(snap); } catch (e2) { console.error('回滚失败', e2); }
        await reapplyThemeLive();
        throw e;
      }
    });
    setBackupProgress('');
    await refreshAfterImport();
    openPage('page-me');
    toast('导入完成：' + resultText(counts), 3600);
  } catch (e) {
    console.error(e);
    setBackupProgress('');
    await reapplyThemeLive();
    await refreshAfterImport();
    toast('导入失败，已回滚：' + shortError(e), 4000);
  } finally {
    setBackupProgress('');
    _importing = false;
  }
}
