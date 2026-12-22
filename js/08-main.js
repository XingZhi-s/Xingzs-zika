// 依赖：全部前置文件，必须最后加载
import { _taskQueue, DEFAULT_AVATAR, state, uid } from './01-state.js';
import { $, closeModal, dbAll, dbDel, dbGet, dbPut, defaultAnniMode, escapeHtml, now, openDB, pick, randInt, showModal, toast } from './02-core.js';
import { applyNickname, applyTheme, backFromApp, backFromChat, createNewContact, exitChatMode, getAllContacts, getContactCardPool, getCurrentReplyRate, getStatusCategories, getStatusPool, getTheme, isContactMuted, normalizeContactStatus, openChat, openContactSettingsFromChatDirect, openPage, proactiveGapRange, recordStatusWindow, renderContacts, renderMeBrief, saveContact, saveContactMerged, statusGapRange } from './03-data.js';
import { addAnni, addChoiceOpt, appendReplyMessages, autoResize, cascadeReadFromMe, clearQuoteReply, closeImgPreview, delAnni, deleteMsg, editAnni, jumpToMsg, onChatKeydown, openAnniversary, openChoice, pickQuoteId, pickReplyCount, previewImg, previewImgEl, processChoiceQuestions, processStickerRecycle, quoteReply, renderChatIncremental, renderChatMessages, replyCountRange, sendImageMessage, sendTextMessage, setContactAnni, toggleChatMenu, toggleAnniPin, triggerReply } from './04-chat.js';
import { answerIncoming, backLetterDetail, backLetterList, composeLetterToCurrent, deleteCurrentLetter, ensureLetterDay, genLetterContent, makeCall, openLetterCompose, openLetterDetail, openLetterInbox, persistCallState, pushMissedCall, rejectIncoming, renderLetterList, restoreCallState, sendLetter, showIncomingCall, toggleCallMic, toggleCallMinimize } from './05-call-letter.js';
import { addCard, addLibStickers, addMyStickers, applyCustomColor, applyPresetBg, applyPresetColor, backFromCardLib, backFromChatSearch, backFromContactSetting, backFromStickerLib, createCardGroup, csAddStatus, csDeleteContact, csEditMyNickname, csEditName, csResetBg, csSaveCallRate, csSaveProactive, csSaveReply, csSaveStatusGap, csSaveStickerRecycle, csSearchChat, csSearchChatRender, csSearchJump, csSetBgPos, csSetSplit, csToggleIncomingCall, csToggleLetter, csToggleBuiltinCards, csToggleProactive, csToggleStatusAuto, csUpdateAvatar, csUploadBg, deleteCard, deleteCardGroup, deleteLibSticker, deleteMySticker, deleteStatus, editCard, editCardGroup, editMyName, editStatus, filterCardLib, openBatchImport, openCardLib, openContactSetting, openContactSettingsList, openMyStickers, openStickerLib, quickAddMyStickers, renderStkLibGrid, renderThemeUI, resetBg, saveCustomCSS, sendStickerAndClose, setBgPos, setStatusCurrent, toggleCardGroup, toggleStatusHelp, toggleStickerPanel, updateMyAvatar, uploadBg, closeStickerPanel } from './06-ui.js';
import { applyDIYVariables, checkTodoReminders, clearHomeDecos, closeDecoEditor, closeDIY, closeDiyPage, closeTodoPanel, deleteHomeDeco, deleteTodo, openDecoEditor, openDiyPage, openHomeStickerUploader, openTodoEditor, pickDIYImage, previewDIYFontSize, promptTodoAdd, renderHomeAvatar, saveDIYFontSize, renderStorageStats, renderTodos, resetDIYAll, resetDIYItem, resetDIYSection, saveHomeFreeText, setDIYColor, setDiyMode, setDIYText, toggleTodo, uploadHomeBanner, applyCustomCSS, clearBubbleCSS, clearCustomCSS, resetHomeBg, saveBubbleCSS, uploadHomeBg, uploadHomeSquareImg } from './07-diy-todo.js';
import { addInspiration, deleteInspiration, editInspiration, ensureDailyMoods, initInspirationModule, initMoodModule, inspClearSearch, inspSearch, moodNextMonth, moodPrevMonth, openInspirationPage, openLoveMoodDay, openLoveMoodPage, openMoodDay, openMoodPage, pickMoodEmoji, pickMoodRole, renderLoveMoodCalendar, renderMoodDrawer, saveInspirationEdit, saveMyMood, switchMoodRole, toggleMoodDrawer } from './09-mood.js';
import { clearDivineHistory, copyDivineResult, deleteDivineHistory, divineBackStep, divineConfirmSpread, divinePickKind, divineRestart, divineToInspiration, drawDivine, dvImgError, flipDivineCard, initDivineModule, openDivineCardMeaning, openDivineHistory, openDivinePage, selectDivineSpread, sendDivineToChat, sendDivineToContact, setDivineDrawMode, startDivineDraw, switchDivineType, toggleDivineMeaning, viewDivineHistory } from './10-divine.js';
import { checkReminders, closeChatToolDrawer, deleteReminder, editReminder, initReminderModule, openReminderPanel, runChatTool, toggleChatToolDrawer } from './11-reminder.js';
import { checkTogetherInvites, initMusicModule, musicAcceptInvite, musicBack, musicDelete, musicExitTogether, musicNext, musicOpenTogetherPicker, musicPickFiles, musicPlayId, musicPrev, musicRejectInvite, musicSeek, musicSetVolume, musicStartTogether, musicToggleLoop, musicTogglePlay, openMusicPage, renderGlobalStorage, requestPersistStorage, updateMusicMiniBar } from './12-music.js';
import { checkPeriodReminders, openPeriodPage, periodAddPast, periodSaveSettings, periodToday, renderPeriodPage } from './13-period.js';
import { openReaderBook, openReaderMenu, openReaderNoteView, openReaderPage, readerBack, readerDeleteBook, readerExportBook, readerNextPage, readerOpenNote, readerPickFile, readerPrevPage, renderReaderPage, renderReaderShelf } from './14-reader.js';
import { initWalletModule, walletResume, walletTick } from './15-wallet.js';
import { initBackgroundModule } from './16-background.js';
import { backFromCardUsage, openCardUsage } from './17-card-usage.js';
import { csResetMyAvatar, csUpdateMyAvatar } from './18-my-avatar.js';
import { backFromMyPoke, backFromPokeTheirs, closePokePanel, doPokeFromPanel, initPokeModule, openMyPoke, openPokeImport, openPokePanel, openPokeTheirs, pokeAddGroup, pokeAddLine, pokeDeleteGroup, pokeDeleteLine, pokeEditLine, pokeRenameGroup, pokeSaveChance, pokeSaveChanceFromPage, pokeSaveSettingsFromPage, pokeToggleGroup, renderMyPokePage, renderPokePage } from './19-poke.js';
import { initRecallModule, recallMine, recallSaveChance, recallSaveSettings, toggleRecallEnabled } from './20-recall.js';
import { backFromQaDetail, backFromQaList, closeQaPanel, initQaModule, openQaDetail, openQaList, openQaPanel, qaAddOption, qaOptionInput, qaPickMine, qaRemoveOption, submitQa } from './21-qa.js';
import { backFromBackupPage, backupDoExport, backupDoImport, backupToggleCat, backupToggleMedia, openBackupPage } from './22-backup.js';
import { initAuthGate, logout } from './00-auth.js';
import { ensureMediaFromDataUrl } from './24-media.js';

export function enqueueTask(fn) {
  return new Promise((resolve, reject) => {
    _taskQueue.push({ fn, resolve, reject });
    if (!state._taskRunning) processQueue();
  });
}
async function processQueue() {
  if (state._taskRunning) return;
  state._taskRunning = true;
  try {
    while (_taskQueue.length) {
      const t = _taskQueue.shift();
      try { const r = await t.fn(); t.resolve(r); }
      catch(e) { t.reject(e); }
    }
  } finally { state._taskRunning = false; }
}

// ============ 关闭网页补算 + 周期检查 ============
const CATCHUP_LOCK_KEY = 'catchup_lock_v1';
const MAX_STATUS_SEGMENTS = 60; // 状态回放硬上限：超过直接跳到当下（常数级工作量）
const FRESH_CALL_MS = 120 * 1000; // 只有「刚刚到点」的来电才弹全屏；离线期间早已过去的按未接处理
function tabId() { if (!state._tabId) state._tabId = uid(); return state._tabId; }
async function acquireCatchUpLock() {
  const t = now();
  const rec = await dbGet('meta', CATCHUP_LOCK_KEY);
  if (rec && rec.owner !== tabId()) {
    const age = t - rec.at;
    // 其它标签页刚跑过（或时间回拨但仍在锁窗口）→ 跳过，避免重复补算/补发
    if ((age >= 0 && age < 8000) || (age < 0 && age > -5000)) return false;
  }
  await dbPut('meta', { k: CATCHUP_LOCK_KEY, at: t, owner: tabId() });
  return true;
}
async function releaseCatchUpLock() {
  const rec = await dbGet('meta', CATCHUP_LOCK_KEY);
  if (rec && rec.owner === tabId()) await dbDel('meta', CATCHUP_LOCK_KEY);
}
// 状态回放：按该联系人的「状态切换间隔」逐段推进到现在，写作息表（每联系人独立）；返回切换窗口（新状态）
function replayStatus(c, pool, t) {
  const windows = [];
  if (!pool.length) return windows;
  // 手动切换（自动切换关闭时）：在切换时刻用新状态处理一次挂起队列
  if (c.manualSwitchAt) {
    windows.push({ at: c.manualSwitchAt, statusId: c.statusId });
    c.manualSwitchAt = 0;
    return windows;
  }
  if (c.statusAuto === false) return windows;
  const gap = statusGapRange(c);
  const step = () => randInt(gap.min, gap.max) * 1000;
  if (!c.statusSince) c.statusSince = Math.min(t, (c.nextStatusAt || t) - 1000);
  let next = c.nextStatusAt;
  if (!next || next <= c.statusSince) next = c.statusSince + step();
  let count = 0;
  while (next <= t && count < MAX_STATUS_SEGMENTS) {
    recordStatusWindow(c, c.statusId, c.statusSince, next);
    const nextId = pick(pool).id;
    windows.push({ at: next, statusId: nextId });
    c.statusId = nextId;
    const st = pool.find(s => s.id === nextId);
    if (st) c.status = st.name;
    c.statusSince = next;
    next = next + step();
    count++;
  }
  if (count >= MAX_STATUS_SEGMENTS && next <= t) {
    // 离开太久：不再逐段回放，直接跳到当下（挂起消息仍用已生成的 60 个有效窗口处理）
    if (c.statusSince < t) recordStatusWindow(c, c.statusId, c.statusSince, t);
    c.statusSince = t;
    c.nextStatusAt = t + step();
  } else {
    c.nextStatusAt = next;
  }
  if (c.nextStatusAt < c.statusSince) c.nextStatusAt = c.statusSince + step();
  c.nextStatusChangeAt = c.nextStatusAt;
  return windows;
}
// 挂起消息按作息表窗口判定（只遍历该联系人的挂起队列，不扫全部消息）
async function processPending(c, windows, pool, cats) {
  if (!c.pendingReplies || !c.pendingReplies.length || !windows.length) return false;
  let changed = false;
  const remain = [];
  for (const p of c.pendingReplies) {
    let resolved = false;
    for (const w of windows) {
      if (w.at <= (p.sentAt || 0)) continue;
      const st = pool.find(s => s.id === w.statusId) || null;
      const cat = cats.find(x => x.id === (st && st.category)) || cats[0];
      const seen = Math.random() * 100 >= (cat ? cat.unread : 100);
      if (!seen) {
        p.windows = (p.windows || 0) + 1;
        // 连续 3 个窗口未看 → 收尾已读不回；睡觉类（readNoReply=0）不在睡觉时判已读不回
        if (p.windows >= 3 && cat && cat.readNoReply > 0) {
          markPendingRead(c, p, w.at, 'readNoReply');
          resolved = true; changed = true; break;
        }
        continue;
      }
      markPendingRead(c, p, w.at, 'read');
      const rate = st ? st.replyRate : 50; // 已读并回复的概率
      if (Math.random() * 100 < rate) {
        const cnt = pickReplyCount(c);
        const anchorId = (p.msgIds || [])[(p.msgIds || []).length - 1];
        const anchor = c.messages.find(x => x.id === anchorId) || c.messages[c.messages.length - 1];
        const sent = await appendReplyMessages(c, anchor, cnt, w.at);
        for (const id of (p.msgIds || [])) { const m = c.messages.find(x => x.id === id); if (m) { m.replied = true; m.replyDone = true; } }
        if (sent && state.currentContactId !== c.id && !isContactMuted(c)) c.unread = (c.unread || 0) + sent;
      }
      resolved = true; changed = true; break;
    }
    if (!resolved) remain.push(p);
  }
  // 已读单调：被其它判读级联标已读的挂起项直接结束（不再补回复）
  const nextPending = [];
  for (const p of remain) {
    const ms = (p.msgIds || []).map(id => c.messages.find(x => x.id === id)).filter(Boolean);
    if (ms.length && ms.every(m => m.read)) continue;
    nextPending.push(p);
  }
  c.pendingReplies = nextPending;
  return changed;
}
function markPendingRead(c, p, at, reason) {
  const ids = p.msgIds || [];
  const anchorId = ids[ids.length - 1];
  if (anchorId) cascadeReadFromMe(c, anchorId);
  for (const id of ids) {
    const m = c.messages.find(x => x.id === id);
    if (!m) continue;
    if (!m.readAt) m.readAt = at;
    m.queued = false;
    if (reason !== 'reply') m.replied = true;
  }
}
// 判定组（实时定时器之外的补算）：回/已读不回 到点结算，同一节共用判定
async function processJudgedMessages(c, t) {
  const groups = new Map();
  for (const m of c.messages) {
    if (m.from !== 'me' || !m.judgeKey || !m.judgement || m.judgement === 'unread') continue;
    let g = groups.get(m.judgeKey);
    if (!g) { g = { msgs: [], judgement: m.judgement, readAt: m.readAt || 0, replyAt: m.replyAt || 0, replyDone: false }; groups.set(m.judgeKey, g); }
    g.msgs.push(m);
    if (m.replyDone) g.replyDone = true;
    if (!g.readAt && m.readAt) g.readAt = m.readAt;
    if (!g.replyAt && m.replyAt) g.replyAt = m.replyAt;
  }
  let changed = false;
  for (const g of groups.values()) {
    const anchorId = g.msgs[g.msgs.length - 1].id;
    if (g.readAt && t >= g.readAt && g.msgs.some(m => !m.read)) {
      cascadeReadFromMe(c, anchorId);
      for (const m of g.msgs) if (m.judgement === 'readNoReply') m.replied = true;
      changed = true;
    }
    if (g.judgement === 'reply' && !g.replyDone && g.replyAt && t >= g.replyAt) {
      cascadeReadFromMe(c, anchorId);
      const anchor = c.messages.find(x => x.id === anchorId) || c.messages[c.messages.length - 1];
      const sent = await appendReplyMessages(c, anchor, pickReplyCount(c), g.replyAt);
      for (const m of g.msgs) { m.replied = true; m.replyDone = true; }
      if (sent && state.currentContactId !== c.id && !isContactMuted(c)) c.unread = (c.unread || 0) + sent;
      changed = true;
    }
  }
  return changed;
}
export async function runCatchUp(onlyCid) {
  return enqueueTask(async () => {
    const t = now();
    if (!await acquireCatchUpLock()) return false;
    try {
    // B1：进入单个聊天时只补该联系人，避免每次点击都全量扫描 20 个联系人
    // 全量列表保留给「下一次来电精确排期」用（只补单个联系人时也要看其他人）
    const allContacts = await getAllContacts();
    let contacts = onlyCid ? allContacts.filter(c => c.id === onlyCid) : allContacts;
    // A25/A26：状态共享池（内置 + 自定义，所有联系人通用）
    const statusPool = await getStatusPool();
    const cats = await getStatusCategories();
    let changed = false;
    for (let c of contacts) {
      // 记录本轮补算开始时的消息长度：用于找出本轮新补出的回复，主动消息排在它们之后
      const preReplyLen = (c.messages || []).length;
      // 并发合并基线：本轮开始时已存在的消息 id 与未读数（落库时用，避免覆盖并发写入）
      const saveBase = { msgIds: new Set((c.messages || []).map(m => m.id)), unread: c.unread || 0 };
      const notifyItems = []; // 本轮新到达的对方消息，交给通知模块合并/限流
      // 0) 先与共享池/作息表/挂起队列对齐（状态为空或不在池内 → 池内随机并写回）
      await normalizeContactStatus(c, statusPool);
      // 1) 状态逐段回放（含离线期间错过的切换）+ 挂起消息按窗口判定
      const windows = replayStatus(c, statusPool, t);
      if (windows.length) changed = true;
      if (await processPending(c, windows, statusPool, cats)) changed = true;

      // 2) 聊天消息：已读和回复（新判定组走状态链；旧消息保持原逻辑）
      const curRate = getCurrentReplyRate(c);
      let msgsChanged = false;
      const myMsgs = (c.messages || []).filter(m => m.from === 'me');

      // 2a) 已读处理：到达各自 readAt 即已读 + 级联（仅旧数据）
      for (const m of myMsgs) {
        if (m.judgement == null && !m.queued && !m.read && m.readAt && t >= m.readAt) {
          cascadeReadFromMe(c, m.id);
          msgsChanged = true; changed = true;
        }
      }

      // 2b) 新链判定组到点结算
      if (await processJudgedMessages(c, t)) { msgsChanged = true; changed = true; }

      // 2b-2) 已读后的表情包回收（未读不判定；命中延迟几分钟到账）
      if (processStickerRecycle(c, t)) changed = true;

      // 2c) 旧数据回复处理：最新一条 replyAt 到点后按快照 rate 掷骰子，命中才回
      // 锚点只从旧数据（无 judgement）、未回复且 replyAt 有效的消息里取：
      // 红包/转账等非文字消息 replyAt 为 0，不能顶掉待回复的旧消息
      const replyableAnchor = myMsgs.filter(m => m.judgement == null && !m.replied && m.replyAt > 0).pop() || null;
      const anyUnhandled = myMsgs.some(m => !m.replied && m.judgement == null && !m.queued);
      if (anyUnhandled && replyableAnchor && t >= replyableAnchor.replyAt) {
        const snap = replyableAnchor.snapshot || {};
        for (const m of myMsgs) if (!m.replied && m.judgement == null) m.replied = true;
        cascadeReadFromMe(c, replyableAnchor.id);
        const rateForRound = snap.rate != null ? snap.rate : curRate;
        const willReply = Math.random() * 100 < rateForRound;
        if (willReply) {
          const range = replyCountRange(c);
          const repCnt = range.min === range.max ? range.min : randInt(range.min, range.max);
          const sent = await appendReplyMessages(c, replyableAnchor, repCnt, replyableAnchor.replyAt);
          if (!isContactMuted(c)) c.unread = (c.unread || 0) + sent;
        }
        msgsChanged = true; changed = true;
      }

      // 2d) 「选择」提问到点补算：离线/切后台导致定时器丢失时补出结果
      if (await processChoiceQuestions(c, t)) { msgsChanged = true; changed = true; }

      // 本轮新补出的对方消息（回复/选择结果）中最晚的时间：主动消息必须排在它之后
      let lastReplyAt = 0;
      for (let i = preReplyLen; i < c.messages.length; i++) {
        const m = c.messages[i];
        if (m.from === 'other' && Number.isFinite(m.time)) lastReplyAt = Math.max(lastReplyAt, m.time);
      }

      // 3) 主动消息（proactiveMsg）：条数用 proactiveMin ~ proactiveMax 之间随机
      if (c.settings.proactiveMsg) {
        const pgap = proactiveGapRange(c);
        if (!c.settings.nextProactiveAt || t >= c.settings.nextProactiveAt) {
          // 还有未到点的回复排队：先等回复发出，避免主动消息抢在回复前面
          const pendingReplyAt = myMsgs.reduce((mx, m) => {
            if (m.judgement === 'reply' && !m.replyDone && m.replyAt && m.replyAt > t) return Math.max(mx, m.replyAt);
            return mx;
          }, 0);
          if (pendingReplyAt) {
            // 本轮不排，保持 nextProactiveAt 原值，等回复到点后的下一次检查再发
          } else if (curRate <= 20) {
            // 低概率状态（睡觉 / 不理人等极不活跃）：跳过本次主动消息，仍推进下次时间防止死循环
            c.settings.nextProactiveAt = t + randInt(pgap.min, pgap.max) * 1000;
            changed = true;
          } else {
            const cards = getContactCardPool(c);
            const pMin = c.settings.proactiveMin != null ? Math.max(0, c.settings.proactiveMin) : 1;
            const pMax = c.settings.proactiveMax != null ? Math.max(pMin, c.settings.proactiveMax) : 3;
            const cnt = cards.length ? (pMin === pMax ? pMin : randInt(pMin, pMax)) : 0;
            // 起点取「应发时刻」与「本轮回复最后时间」中较晚者：回复先出，主动消息后出
            const baseAt = Math.max(c.settings.nextProactiveAt || t, lastReplyAt || 0);
            const useStickers = (c.stickers || []).length > 0;
            // 绝对递增 + 钳平到当前时刻，防止同一时刻连环轰炸或出现未来时间戳
            let lastAt = baseAt;
            for (let i = 0; i < cnt; i++) {
              // 与上一条回复/主动消息留 1~2 秒（首条）或 1~3 秒（后续）间隔
              lastAt = lastAt + (i === 0 && lastReplyAt ? randInt(1000, 2000) : randInt(1000, 3000));
              let atT = Math.min(lastAt, t);
              if (atT <= baseAt && i === 0) atT = Math.min(t, baseAt + 1);
              lastAt = atT;
              let type = 'text', content = '', mediaId = '';
              if (useStickers && Math.random() < 0.5) {
                type = 'sticker';
                const st = pick(c.stickers);
                let mid = st && st.mediaId ? st.mediaId : '';
                // 旧表情包只有 dataURL：顺手迁移成 mediaId（失败则按旧路径发送）
                if (!mid && st && typeof st.data === 'string') {
                  try {
                    mid = await ensureMediaFromDataUrl(st.data);
                    if (mid) { st.mediaId = mid; delete st.data; }
                  } catch (e) {}
                }
                if (mid) mediaId = mid;
                else content = (st && st.data) || '';
              }
              else if (cards.length) { type='text'; content = await applyNickname(pick(cards).content, c); }
              else continue;
              const replyTo = Math.random() < 0.5 ? pickQuoteId(c) : null;
              c.messages.push({
                id: uid(), from:'other', type, content, mediaId: mediaId || undefined,
                time: atT, replyTo, snapshot: null,
                read: true, readAt: atT, replyAt: 0, replied: true
              });
              if (!isContactMuted(c)) notifyItems.push({ kind: type === 'sticker' ? 'sticker' : 'text', text: type === 'text' ? content : '' });
            }
            c.settings.nextProactiveAt = t + randInt(pgap.min, pgap.max) * 1000;
            if (cnt > 0 && !isContactMuted(c)) { c.unread = (c.unread||0) + cnt; changed = true; }
          }
        }
      }

      // 4) 写信回信（_pendingLetters）
      if (c._pendingLetters && c._pendingLetters.length) {
        const remain = [];
        for (const pl of c._pendingLetters) {
          if (t >= pl.replyAt) {
            c.letters = c.letters || [];
            c.letters.push(pl.letter);
            changed = true;
          } else remain.push(pl);
        }
        c._pendingLetters = remain;
      }

      // 5) 来电分槽法 + 触发
      c = ensureCallSlots(c, t);
      if (c.settings.incomingCall && c.callSlots) {
        const today = new Date(t); const todayStr = `${today.getFullYear()}-${today.getMonth()+1}-${today.getDate()}`;
        if (c.callSlots.date === todayStr) {
          const triggered = c.callSlots.triggered || [];
          const dayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
          const dayEnd = dayStart + 24 * 3600 * 1000;
          for (let i = 0; i < c.callSlots.slots.length; i++) {
            const slot = c.callSlots.slots[i];
            if (triggered.includes(i) || t < slot.time) continue;
            // 睡觉类状态不打扰（沿用现有作息限制）：顺延 1~3 小时，当天排不下就作废
            if (isSleepingStatus(c)) {
              const next = slot.time + randInt(60, 180) * 60 * 1000;
              if (next < dayEnd) { slot.time = next; changed = true; }
              else triggered.push(i);
              continue;
            }
            // 触发：只有「现在刚到点」且网站前台可见、当前没有进行中的通话，才弹全屏（不限当前页面）
            triggered.push(i);
            const fresh = (t - (Number(slot.time) || 0)) <= FRESH_CALL_MS;
            const visible = document.visibilityState === 'visible';
            // 低概率状态（睡觉 / 不理人）不弹来电，只记未接，模拟「Ta 没空打」
            if (fresh && visible && curRate > 20 && !state.callState) {
              // 弹窗
              showIncomingCall(c, Math.random()<0.5 ? 'video' : 'voice');
            } else {
              // 记未接（多个联系人的未接都留下，不作废；同一联系人最多 3 条系统消息防雪崩）
              pushMissedCall(c, slot.time);
              changed = true;
            }
          }
          c.callSlots.triggered = triggered;
        }
      }

      // 6) 主动来信：每日 50% 判定 + 到点生成信件并入信箱，同步推一条聊天系统提示
      c = ensureLetterDay(c, t);
      if (c.settings.letterEnabled && c.settings.nextLetterAt && t >= c.settings.nextLetterAt) {
        if (curRate <= 20) {
          // 低概率状态（睡觉 / 不理人）：本次不写来信，顺延到下一个时段再判定
          c.settings.nextLetterAt = t + randInt(2, 8) * 3600 * 1000;
          changed = true;
        } else {
          const letter = { id: uid(), direction: 'in', title: `${c.name}的来信`, content: await genLetterContent(c), time: t, read: false };
          c.letters = c.letters || [];
          c.letters.push(letter);
          c.settings.nextLetterAt = null;
          const letterSysKey = 'letter:' + letter.id;
          if (!(c.messages || []).some(m => m.sysKey === letterSysKey)) {
            c.messages.push({
              id: uid(), from: 'other', type: 'text', content: 'Ta 寄来了一封信，快去信箱看看吧。',
              time: t, replyTo: null, snapshot: null, read: true, readAt: t, replyAt: 0, replied: true,
              sysKey: letterSysKey
            });
            if (!isContactMuted(c)) { c.unread = (c.unread || 0) + 1; notifyItems.push({ kind: 'letter' }); }
          }
          changed = true;
        }
      }

      // 7) 每日随机心情补算（30% 留白 / 70% 抽字卡+Emoji，写入 meta 的 mood 键）
      try { await ensureDailyMoods(c, t); } catch (e) { console.warn('心情补算失败：', e); }

      // 8) 钳平未来时间戳 + 按 time 升序稳定排序，防止离线补算造成聊天记录乱序
      for (const m of c.messages) { if (m.time > t) m.time = t; }
      c.messages.sort((a, b) => a.time - b.time);

      // 落库：在单事务内与库内最新快照合并，保留补算期间并发写入的消息/回复（不覆盖、不丢失）
      await saveContactMerged(c, saveBase);
      if (notifyItems.length && !isContactMuted(c) && typeof window.__notifyIncoming === 'function') {
        try { window.__notifyIncoming(c.id, c.name, notifyItems); } catch (e) {}
      }
    } // end contacts loop
    // 5b) 为「今天尚未触发且仍在未来」的最近来电排一个精确定时器：
    //     前台常驻时不必等下一次 60s 轮询，触发时刻落在真实命中时刻；
    //     是否重复由 triggered 记录保证，实际写入仍走本条串行队列，不会覆盖其他模块的整对象写。
    scheduleNextCall(allContacts, t);
    return changed;
    } finally {
      await releaseCatchUpLock();
    }
  });
}

// 供 03-data.openChat 在进入聊天页之前调用（一次完成补算并落库）
window.__runCatchUp = runCatchUp;
// 供调试/测试直接构造系统消息（纯函数，不落库）
window.pushMissedCall = pushMissedCall;
// 供 04-chat 的定时器复用串行队列，避免与补算并发写同一联系人
window.__enqueueTask = enqueueTask;

// 来访概率：读联系人各自的设置，缺省/非法按 50，夹到 0–100 整数
function contactCallRate(c) {
  const raw = c && c.settings ? c.settings.callRate : null;
  if (raw === null || raw === undefined || raw === '') return 50;
  const v = Number(raw);
  if (!Number.isFinite(v)) return 50;
  return Math.max(0, Math.min(100, Math.round(v)));
}

// 当天排期：每个联系人每天独立按「来电概率」掷一次 —— 命中才在当天随机一个时刻打一通，没中当天不打
function ensureCallSlots(c, t) {
  if (!c.settings || !c.settings.incomingCall) return c;
  const today = new Date(t);
  const todayStr = `${today.getFullYear()}-${today.getMonth()+1}-${today.getDate()}`;
  if (c.callSlots && c.callSlots.date === todayStr) return c; // 今天已掷过，绝不重复掷骰 / 重复打
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const rate = contactCallRate(c);
  const slots = [];
  if (rate > 0 && Math.random() * 100 < rate) {
    // 命中：只从「现在之后」的 30 分钟槽里取，保证抽到的是未来时刻。
    // 否则首次打开当天时可能抽到已经过去的时刻，被立刻当成未接来电吃掉，当天再也不会响铃。
    const slotMs = 30 * 60 * 1000;
    const dayEnd = startOfDay + 24 * 3600 * 1000;
    const first = Math.floor((t - startOfDay) / slotMs) + 1;
    if (first <= 47) {
      const s = randInt(first, 47);
      const base = startOfDay + s * slotMs;
      slots.push({ index: s, time: base + randInt(0, 29 * 60 * 1000) });
    } else {
      // 23:30 之后才首次打开：从当天剩余时间里取一个未来时刻
      const span = dayEnd - t;
      if (span > 60000) slots.push({ index: 48, time: t + randInt(60000, span - 1000) });
    }
  }
  c.callSlots = { date: todayStr, slots, triggered: [] };
  return c;
}

// 当前是否处于「睡觉」大类状态（沿用现有作息限制：睡觉类不打扰）
function isSleepingStatus(c) {
  if (!c.statusList || !c.status) return false;
  const s = c.statusList.find(x => x.name === c.status);
  return !!(s && s.category === 'sleep');
}

// 下一次来电的精确排期：所有联系人里「今天、未触发、时刻在未来」的最近一个槽
// 到点后仍通过 runCatchUp 走串行队列判定，因此不会重复触发，也不会抢写其他模块。
// 单次定时器上限 15 分钟：防止系统休眠/时钟跳变后长时间失准；每轮补算都会重新计算并覆盖。
let _callTimer = null;
function scheduleNextCall(allContacts, t) {
  if (_callTimer) { clearTimeout(_callTimer); _callTimer = null; }
  const d = new Date(t);
  const todayStr = `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
  let nextAt = 0;
  for (const c of (allContacts || [])) {
    if (!c || !c.settings || !c.settings.incomingCall || !c.callSlots) continue;
    if (c.callSlots.date !== todayStr) continue;
    const triggered = c.callSlots.triggered || [];
    const slots = c.callSlots.slots || [];
    for (let i = 0; i < slots.length; i++) {
      if (triggered.includes(i)) continue;
      const at = slots[i] && slots[i].time;
      if (!Number.isFinite(at) || at <= t) continue;
      if (!nextAt || at < nextAt) nextAt = at;
    }
  }
  if (!nextAt) return;
  const delay = Math.max(150, Math.min(nextAt - now(), 15 * 60 * 1000));
  _callTimer = setTimeout(() => {
    _callTimer = null;
    runCatchUp().catch(() => {});
  }, delay);
}

// 周期性检查（保持低频 60s；更重要的是用户打开页面/切页/回到前台时补算一次）
async function periodicCheck() {
  const changed = await runCatchUp();
  if (changed) {
    renderContacts();
    if (state.currentContactId) renderChatIncremental(state.currentContactId, { animate: false });
  }
  // 联系人提醒到点触发（串行执行，避免和 runCatchUp 同时写联系人）
  try { await enqueueTask(() => checkReminders(false)); } catch (e) { console.warn('提醒检查失败：', e); }
  // 联系人的「一起听」邀请（同样串行，避免并发写联系人）
  try { await enqueueTask(() => checkTogetherInvites()); } catch (e) { console.warn('一起听邀请检查失败：', e); }
  // 经期提醒（每个周期 2 条；过期不补，仅在预约当天窗口内发送）
  try { await enqueueTask(() => checkPeriodReminders()); } catch (e) { console.warn('经期提醒检查失败：', e); }
  // 页面不在前台且通知开启时，提前执行既有钱包补算，让红包/转账也能产生后台通知（不改任何金额/概率规则）
  if (document.visibilityState !== 'visible' && typeof window.__notifyActive === 'function' && window.__notifyActive()) {
    try {
      const cs = await getAllContacts();
      for (const c of cs) { try { await walletTick(c.id); } catch (e) {} }
    } catch (e) { console.warn('后台钱包补算失败：', e); }
  }
}

// ============ 开屏控制：等应用真正就绪后再淡出 ============
const SPLASH_MIN_MS = 2000;  // 最短展示：日月交替 1.8s 放完后再留一拍
const SPLASH_MAX_MS = 8000;  // 最长兜底，初始化卡死时也会退出开屏
// 首屏图片（头像 / 壁纸 / 横幅等）解码：单张最多等 2.5s，坏图或超时直接放行，
// 避免个别图片出错时把开屏拖到最长兜底时间。
const FIRST_SCREEN_IMG_TIMEOUT = 2500;
function firstScreenImageUrls(theme) {
  const urls = new Set();
  const add = (u) => {
    if (typeof u === 'string' && /^(data:image|blob:|https?:)/.test(u)) urls.add(u);
  };
  // 首屏 DOM 里已有的图片：我的头像、联系人头像、首页方形图/贴纸等
  document.querySelectorAll('#home-avatar, #sidebar-avatar, #me-avatar, #page-home img, #sidebar-contacts img, #mobile-contacts img')
    .forEach(img => {
      const raw = img.getAttribute('src');
      if (!raw) return;
      try { add(img.currentSrc || new URL(raw, location.href).href); } catch (e) { add(raw); }
    });
  if (theme) {
    add(theme.homeBg);
    add(theme.homeBanner);
    add(theme.homeSquareImg);
    add(theme.pageBg);
    add(theme.frameBg);
    add(theme.contentBg);
    if (theme.background && theme.background.type === 'image') add(theme.background.value);
  }
  return Array.from(urls);
}
function decodeFirstScreenImage(url) {
  return new Promise(resolve => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, FIRST_SCREEN_IMG_TIMEOUT);
    const img = new Image();
    img.onload = () => { if (img.decode) img.decode().then(finish, finish); else finish(); };
    img.onerror = finish;
    img.src = url;
  });
}
async function waitFirstScreenImages(theme) {
  const urls = firstScreenImageUrls(theme);
  if (!urls.length) return;
  await Promise.all(urls.map(decodeFirstScreenImage));
}
const _splashT0 = performance.now();
let _splashDismissed = false;
function dismissSplash() {
  if (_splashDismissed) return;
  _splashDismissed = true;
  window.__splashDismissedAt = Math.round(performance.now() - _splashT0);
  const sp = document.getElementById('splash-screen');
  if (!sp) { window.__splashRemovedAt = Math.round(performance.now() - _splashT0); return; }
  sp.classList.add('splash-out');
  setTimeout(() => {
    try { sp.remove(); } catch (e) {}
    window.__splashRemovedAt = Math.round(performance.now() - _splashT0);
    window.__splashRemovedAbs = Math.round(performance.now());
  }, 480);
}
// 数据加载 + 首屏渲染完成后调用；不足最短时长则补足后再淡出
function finishSplash() {
  window.__appReadyAt = Math.round(performance.now() - _splashT0);
  const wait = Math.max(0, SPLASH_MIN_MS - (performance.now() - _splashT0));
  setTimeout(dismissSplash, wait);
}
setTimeout(dismissSplash, SPLASH_MAX_MS); // 兜底：任何异常都不会永远停在开屏

// ============ 初始化 ============
async function initApp() {
  try {
    await openDB();
  } catch (e) {
    showModal('初始化失败', `<div style="font-size:14px;line-height:1.7;">IndexedDB 初始化失败：${escapeHtml(e.message)}</div>`);
    finishSplash();
    return;
  }
  // 应用主题
  const theme = await getTheme();
  applyTheme(theme);
  // 后台能力：静音保活 + 消息通知（失败不阻塞启动）
  initBackgroundModule().catch(() => {});
  // 拍一拍：每小时概率判定（首次只排期，不立即判定）
  initPokeModule();
  // 撤回：按联系人消息条数分批（每批 3~5 条随机），按状态决定概率与延时
  initRecallModule();
  // 问答：恢复未完成的延时选择
  initQaModule().catch(() => {});
  // 迁移修复：旧版联系人默认头像二次编码损坏统一替换；旧纪念日补「倒数 / 正数」模式（只加字段，不动日期）
  const _oldContacts = await dbAll('contacts');
  for (const _c of _oldContacts) {
    let _fix = false;
    if (_c.avatar && _c.avatar.indexOf('%2523') !== -1) {
      _c.avatar = DEFAULT_AVATAR;
      _fix = true;
    }
    for (const _a of (_c.anniversaries || [])) {
      if (_a && !_a.mode) { _a.mode = defaultAnniMode(_a.name); _fix = true; }
    }
    if (_fix) await dbPut('contacts', _c);
  }
  // 渲染我的头像
  await renderMeBrief();
  // 启动时先补算（失败不阻塞后续初始化）
  try { await runCatchUp(); } catch (e) { console.warn('补算失败：', e); }
  // 启动补发：应用关闭期间到点的联系人提醒，明确标注为「补发 / 错过」
  try { await enqueueTask(() => checkReminders(true)); } catch (e) { console.warn('提醒补发失败：', e); }
  try { await enqueueTask(() => checkPeriodReminders()); } catch (e) { console.warn('经期提醒检查失败：', e); }
  // 全应用请求持久化存储（不阻塞启动，失败只记录）
  requestPersistStorage().catch(() => {});
  // 渲染联系人列表（首屏数据，必须渲染完成后再撤开屏）
  await renderContacts();
  await renderLetterList();
  renderThemeUI(theme);
  renderStorageStats();
  renderGlobalStorage().catch(() => {});
  // 恢复刷新前未结束的通话（失败不阻塞后续初始化）
  try { await restoreCallState(); } catch (e) { console.warn('恢复通话状态失败：', e); }
  // 手机端默认进入手机桌面页
  if (window.matchMedia('(max-width: 899px)').matches) openPage('page-home');
  // 通知点击在页面已关闭时打开：index.html?chat=<联系人 id>，启动后直接进入该聊天
  try {
    const chatCid = new URLSearchParams(location.search).get('chat');
    if (chatCid) {
      await openChat(chatCid);
      history.replaceState(null, '', location.pathname + location.hash);
    }
  } catch (e) { console.warn('打开通知对应聊天失败：', e); }
  // 底部导航点击（事件绑定式，兼容手机触屏；再次点击已激活的键 = 回手机桌面）
  window.__initBound = 0;
  document.querySelectorAll('.bottom-nav .nav-btn').forEach(btn => {
    btn.__boundTag = 'bound-' + (++window.__initBound);
    btn.addEventListener('click', () => {
      const id = btn.dataset.page;
      const cur = document.querySelector('.page.active');
      const wasActive = btn.classList.contains('active') && cur && cur.id === id;
      openPage(id);
      if (wasActive && window.matchMedia('(max-width: 899px)').matches) openPage('page-home');
    });
  });
  // 定时检查（保持低频 60s；状态切换/主动消息/挂起结算不新增高频定时器）
  setInterval(periodicCheck, 60000); // 60 秒检查一次
  // 监听可见性
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible') {
      await runCatchUp();
      try { await enqueueTask(() => checkReminders(true)); } catch (e) { console.warn('提醒补发失败：', e); }
      try { await enqueueTask(() => checkTogetherInvites()); } catch (e) { console.warn('一起听邀请检查失败：', e); }
      try { await enqueueTask(() => checkPeriodReminders()); } catch (e) { console.warn('经期提醒检查失败：', e); }
      try { await walletResume(); } catch (e) { console.warn('红包补算失败：', e); }
      renderContacts();
      if (state.currentContactId) renderChatIncremental(state.currentContactId, { animate: false });
      // 切回前台时恢复未结束的通话（兜底，防止内存状态丢失）
      try { await restoreCallState(); } catch (e) { console.warn('恢复通话状态失败：', e); }
    }
  });
  // 冻结恢复 / bfcache 恢复 / 窗口重新聚焦：手机熄屏、切出网站后可能不触发
  // visibilitychange（或定时器被冻结丢弃），这里统一补一次补算，保证「选择」结果等
  // 到点内容能补出，而不是一直缺失。
  let _resumeSyncAt = 0;
  const resumeSync = async (reason) => {
    const t = now();
    if (t - _resumeSyncAt < 1500) return;
    _resumeSyncAt = t;
    try { await runCatchUp(); } catch (e) { console.warn(`恢复补算失败(${reason})：`, e); }
    try { await enqueueTask(() => checkReminders(true)); } catch (e) { console.warn('提醒补发失败：', e); }
    try { await enqueueTask(() => checkTogetherInvites()); } catch (e) { console.warn('一起听邀请检查失败：', e); }
    try { await enqueueTask(() => checkPeriodReminders()); } catch (e) { console.warn('经期提醒检查失败：', e); }
    try { await walletResume(); } catch (e) { console.warn('红包补算失败：', e); }
    renderContacts();
    if (state.currentContactId) renderChatIncremental(state.currentContactId, { animate: false });
  };
  document.addEventListener('resume', () => { resumeSync('resume'); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) resumeSync('pageshow'); });
  // 页面关闭/刷新前兜底持久化通话状态
  window.addEventListener('pagehide', () => { persistCallState(); });
  // DIY 变量应用
  applyDIYVariables(theme);
  // 首页（等头像 / 壁纸 / 待办真正渲染完）
  await renderHomeAvatar();
  await renderTodos();
  // 手机桌面左右滑动双页
  initHomeSwiper();
  // 心情日历 & 灵感随记模块初始化
  initMoodModule();
  initInspirationModule();
  // 占卜模块初始化
  initDivineModule();
  // 聊天「＋」工具抽屉 & 联系人提醒模块
  initReminderModule();
  // 钱包 + 红包（纯本地记账）
  initWalletModule();
  // 本地音乐模块（空盒子，等待用户导入）
  initMusicModule();
  // 每 30 秒检查待办提醒
  setInterval(checkTodoReminders, 30_000);
  setTimeout(checkTodoReminders, 2000);
  // 等壁纸、头像等首屏图片解码完成，再等两帧确认首帧已绘制，最后收起开屏
  await waitFirstScreenImages(theme);
  requestAnimationFrame(() => requestAnimationFrame(finishSplash));
}

// ============ 手机桌面：左右滑动双页 ============
export function initHomeSwiper() {
  const wrapper = document.querySelector('.home-swiper-wrapper');
  if (!wrapper) return;
  const dots = Array.from(document.querySelectorAll('#page-home .home-dots .dot'));
  if (!dots.length) return;
  let rafId = 0;
  const update = () => {
    rafId = 0;
    const w = wrapper.offsetWidth || 1;
    const index = Math.max(0, Math.min(dots.length - 1, Math.round(wrapper.scrollLeft / w)));
    dots.forEach((d, i) => d.classList.toggle('active', i === index));
  };
  wrapper.addEventListener('scroll', () => {
    if (!rafId) rafId = requestAnimationFrame(update);
  }, { passive: true });
  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => {
      wrapper.scrollTo({ left: i * wrapper.offsetWidth, behavior: 'smooth' });
    });
  });
  window.addEventListener('resize', update);
  update();
}

// ============ 启动 ============
// 全局只保留输入框的原生菜单；阅读正文等区域由自建选区/笔记菜单处理原生 contextmenu
// Android Chrome 的「点按搜索/放大镜/复制菜单」都由 contextmenu 触发，这里统一拦截
function installSelectionGuards() {
  document.addEventListener('contextmenu', (e) => {
    const t = e.target;
    if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
    e.preventDefault();
  }, { capture: true });
}

// 顶栏固定：把每个页面顶栏之后的内容收进独立滚动容器，滚动条只出现在内容区
function setupPageScrollContainers() {
  document.querySelectorAll('.page').forEach(page => {
    if (page.id === 'page-chat') return; // 聊天页已有 chat-messages 独立滚动
    if (page.querySelector('.page-scroll')) return;
    let top = null;
    for (const ch of Array.from(page.children)) {
      if (ch.classList && ch.classList.contains('top-bar')) { top = ch; break; }
    }
    if (!top) return;
    const box = document.createElement('div');
    box.className = 'page-scroll';
    const siblings = [];
    let node = top.nextElementSibling;
    while (node) { siblings.push(node); node = node.nextElementSibling; }
    for (const n of siblings) box.appendChild(n);
    page.appendChild(box);
  });
}

window.addEventListener('DOMContentLoaded', () => {
  installSelectionGuards();
  setupPageScrollContainers();
  const startApp = () => {
    initApp().catch(e => {
      console.error(e);
      toast('初始化失败：' + e.message);
      finishSplash();
    });
  };
  // 先过登录门禁：已登录直接启动，未登录先显示登录页，通过后再启动
  if (initAuthGate(startApp)) startApp();
  else finishSplash();
});

// ======== 以下为 HTML 内联事件（onclick 等）直接调用的函数：ES Module 下必须挂载到 window ========
// 内联事件（如挂断按钮 onclick="state.callState && ..."）需要访问模块作用域的 state 对象
window.state = state;
window.addAnni = addAnni;
window.toggleAnniPin = toggleAnniPin;
window.setContactAnni = setContactAnni;
window.addInspiration = addInspiration;
window.addCard = addCard;
window.addChoiceOpt = addChoiceOpt;
window.addLibStickers = addLibStickers;
window.addMyStickers = addMyStickers;
window.answerIncoming = answerIncoming;
window.applyCustomColor = applyCustomColor;
window.applyPresetBg = applyPresetBg;
window.applyPresetColor = applyPresetColor;
window.autoResize = autoResize;
window.backFromApp = backFromApp;
window.backFromCardLib = backFromCardLib;
window.backFromChat = backFromChat;
window.backFromContactSetting = backFromContactSetting;
window.backFromStickerLib = backFromStickerLib;
window.backLetterList = backLetterList;
window.backLetterDetail = backLetterDetail;
window.renderLetterList = renderLetterList;
window.clearHomeDecos = clearHomeDecos;
window.closeDecoEditor = closeDecoEditor;
window.closeDIY = closeDIY;
window.closeDiyPage = closeDiyPage;
window.closeImgPreview = closeImgPreview;
window.closeModal = closeModal;
window.closeTodoPanel = closeTodoPanel;
window.composeLetterToCurrent = composeLetterToCurrent;
window.copyDivineResult = copyDivineResult;
window.createCardGroup = createCardGroup;
window.createNewContact = createNewContact;
window.csAddStatus = csAddStatus;
window.csDeleteContact = csDeleteContact;
window.csSearchJump = csSearchJump;
window.csEditMyNickname = csEditMyNickname;
window.csEditName = csEditName;
window.csResetBg = csResetBg;
window.csSaveCallRate = csSaveCallRate;
window.csSaveStickerRecycle = csSaveStickerRecycle;
window.renderStkLibGrid = renderStkLibGrid;
window.csSaveProactive = csSaveProactive;
window.csSaveStatusGap = csSaveStatusGap;
window.csSaveReply = csSaveReply;
window.csSetSplit = csSetSplit;
window.toggleStatusHelp = toggleStatusHelp;
window.csSearchChat = csSearchChat;
window.csSearchChatRender = csSearchChatRender;
window.backFromChatSearch = backFromChatSearch;
window.csSetBgPos = csSetBgPos;
window.csToggleIncomingCall = csToggleIncomingCall;
window.csToggleLetter = csToggleLetter;
window.csToggleProactive = csToggleProactive;
window.csToggleBuiltinCards = csToggleBuiltinCards;
window.csToggleStatusAuto = csToggleStatusAuto;
window.csUpdateAvatar = csUpdateAvatar;
window.csUpdateMyAvatar = csUpdateMyAvatar;
window.csResetMyAvatar = csResetMyAvatar;
window.openPokePanel = openPokePanel;
window.closePokePanel = closePokePanel;
window.doPokeFromPanel = doPokeFromPanel;
window.pokeAddLine = pokeAddLine;
window.pokeEditLine = pokeEditLine;
window.pokeDeleteLine = pokeDeleteLine;
window.pokeSaveChance = pokeSaveChance;
window.pokeSaveChanceFromPage = pokeSaveChanceFromPage;
window.pokeSaveSettingsFromPage = pokeSaveSettingsFromPage;
window.pokeAddGroup = pokeAddGroup;
window.pokeRenameGroup = pokeRenameGroup;
window.pokeDeleteGroup = pokeDeleteGroup;
window.pokeToggleGroup = pokeToggleGroup;
window.openPokeImport = openPokeImport;
window.openMyPoke = openMyPoke;
window.backFromMyPoke = backFromMyPoke;
window.renderMyPokePage = renderMyPokePage;
window.openPokeTheirs = openPokeTheirs;
window.backFromPokeTheirs = backFromPokeTheirs;
window.renderPokePage = renderPokePage;
window.recallMsg = recallMine;
window.toggleRecallEnabled = toggleRecallEnabled;
window.recallSaveChance = recallSaveChance;
window.recallSaveSettings = recallSaveSettings;
window.openQaPanel = openQaPanel;
window.closeQaPanel = closeQaPanel;
window.qaAddOption = qaAddOption;
window.qaRemoveOption = qaRemoveOption;
window.qaPickMine = qaPickMine;
window.qaOptionInput = qaOptionInput;
window.submitQa = submitQa;
window.openQaList = openQaList;
window.backFromQaList = backFromQaList;
window.openQaDetail = openQaDetail;
window.backFromQaDetail = backFromQaDetail;
window.csUploadBg = csUploadBg;
window.delAnni = delAnni;
window.deleteCard = deleteCard;
window.deleteCardGroup = deleteCardGroup;
window.deleteCurrentLetter = deleteCurrentLetter;
window.deleteHomeDeco = deleteHomeDeco;
window.deleteInspiration = deleteInspiration;
window.deleteLibSticker = deleteLibSticker;
window.deleteMsg = deleteMsg;
window.deleteMySticker = deleteMySticker;
window.deleteStatus = deleteStatus;
window.deleteTodo = deleteTodo;
window.divinePickKind = divinePickKind;
window.divineRestart = divineRestart;
window.divineConfirmSpread = divineConfirmSpread;
window.divineBackStep = divineBackStep;
window.openDivineCardMeaning = openDivineCardMeaning;
window.deleteDivineHistory = deleteDivineHistory;
window.divineToInspiration = divineToInspiration;
window.openBackupPage = openBackupPage;
window.backFromBackupPage = backFromBackupPage;
window.backupToggleCat = backupToggleCat;
window.backupToggleMedia = backupToggleMedia;
window.backupDoExport = backupDoExport;
window.backupDoImport = backupDoImport;
window.drawDivine = drawDivine;
window.editAnni = editAnni;
window.editInspiration = editInspiration;
window.editCard = editCard;
window.editCardGroup = editCardGroup;
window.editMyName = editMyName;
window.editStatus = editStatus;
window.escapeHtml = escapeHtml;
window.exitChatMode = exitChatMode;
window.logout = logout;
window.flipDivineCard = flipDivineCard;
window.toggleDivineMeaning = toggleDivineMeaning;
window.dvImgError = dvImgError;
window.jumpToMsg = jumpToMsg;
window.makeCall = makeCall;
window.moodNextMonth = moodNextMonth;
window.moodPrevMonth = moodPrevMonth;
window.onChatKeydown = onChatKeydown;
window.openAnniversary = openAnniversary;
window.openBatchImport = openBatchImport;
window.openCardLib = openCardLib;
window.openCardUsage = openCardUsage;
window.backFromCardUsage = backFromCardUsage;
window.toggleCardGroup = toggleCardGroup;
window.openChat = openChat;
window.renderChatIncremental = renderChatIncremental;
window.openChoice = openChoice;
window.openContactSetting = openContactSetting;
window.openContactSettingsFromChatDirect = openContactSettingsFromChatDirect;
window.openContactSettingsList = openContactSettingsList;
window.openDecoEditor = openDecoEditor;
window.openDivineHistory = openDivineHistory;
window.clearDivineHistory = clearDivineHistory;
window.openDivinePage = openDivinePage;
window.openDiyPage = openDiyPage;
window.openHomeStickerUploader = openHomeStickerUploader;
window.openInspirationPage = openInspirationPage;
window.inspSearch = inspSearch;
window.inspClearSearch = inspClearSearch;
window.openLetterCompose = openLetterCompose;
window.openLetterInbox = openLetterInbox;
window.openLetterDetail = openLetterDetail;
window.openMoodDay = openMoodDay;
window.openMoodPage = openMoodPage;
window.openLoveMoodDay = openLoveMoodDay;
window.openLoveMoodPage = openLoveMoodPage;
window.renderLoveMoodCalendar = renderLoveMoodCalendar;
window.openMyStickers = openMyStickers;
window.openPage = openPage;
window.openStickerLib = openStickerLib;window.openTodoEditor = openTodoEditor;
window.pickDIYImage = pickDIYImage;
window.pickMoodEmoji = pickMoodEmoji;
window.pickMoodRole = pickMoodRole;
window.previewImg = previewImg;
window.previewImgEl = previewImgEl;
window.promptTodoAdd = promptTodoAdd;
window.quickAddMyStickers = quickAddMyStickers;
window.quoteReply = quoteReply;
window.clearQuoteReply = clearQuoteReply;
window.filterCardLib = filterCardLib;
window.rejectIncoming = rejectIncoming;
window.renderMoodDrawer = renderMoodDrawer;
window.resetBg = resetBg;
window.resetDIYAll = resetDIYAll;
window.resetDIYItem = resetDIYItem;
window.resetDIYSection = resetDIYSection;
window.saveCustomCSS = saveCustomCSS;
window.saveHomeFreeText = saveHomeFreeText;
window.saveInspirationEdit = saveInspirationEdit;
window.saveMyMood = saveMyMood;
window.selectDivineSpread = selectDivineSpread;
window.sendDivineToChat = sendDivineToChat;
window.sendDivineToContact = sendDivineToContact;
window.sendImageMessage = sendImageMessage;
window.sendLetter = sendLetter;
window.sendStickerAndClose = sendStickerAndClose;
window.sendTextMessage = sendTextMessage;
window.setBgPos = setBgPos;
window.setDIYColor = setDIYColor;
window.setDiyMode = setDiyMode;
window.setDIYText = setDIYText;
window.previewDIYFontSize = previewDIYFontSize;
window.saveDIYFontSize = saveDIYFontSize;
window.setStatusCurrent = setStatusCurrent;
window.startDivineDraw = startDivineDraw;
window.setDivineDrawMode = setDivineDrawMode;
window.switchMoodRole = switchMoodRole;
window.switchDivineType = switchDivineType;
window.toggleCallMic = toggleCallMic;
window.toggleCallMinimize = toggleCallMinimize;
window.toggleChatMenu = toggleChatMenu;
window.toggleMoodDrawer = toggleMoodDrawer;
window.toggleStickerPanel = toggleStickerPanel;
window.closeStickerPanel = closeStickerPanel;
window.toggleTodo = toggleTodo;
window.updateMyAvatar = updateMyAvatar;
window.uploadBg = uploadBg;
window.uploadHomeBanner = uploadHomeBanner;
window.uploadHomeBg = uploadHomeBg;
window.uploadHomeSquareImg = uploadHomeSquareImg;
window.resetHomeBg = resetHomeBg;
window.saveBubbleCSS = saveBubbleCSS;
window.clearBubbleCSS = clearBubbleCSS;
window.applyCustomCSS = applyCustomCSS;
window.clearCustomCSS = clearCustomCSS;
window.viewDivineHistory = viewDivineHistory;
window.openReaderPage = openReaderPage;
window.readerBack = readerBack;
window.renderReaderShelf = renderReaderShelf;
window.openReaderBook = openReaderBook;
window.readerDeleteBook = readerDeleteBook;
window.readerPickFile = readerPickFile;
window.readerPrevPage = readerPrevPage;
window.readerNextPage = readerNextPage;
window.renderReaderPage = renderReaderPage;
window.readerOpenNote = readerOpenNote;
window.openReaderNoteView = openReaderNoteView;
window.openReaderMenu = openReaderMenu;
window.readerExportBook = readerExportBook;
// 聊天工具抽屉 & 联系人提醒
window.toggleChatToolDrawer = toggleChatToolDrawer;
window.closeChatToolDrawer = closeChatToolDrawer;
window.runChatTool = runChatTool;
window.openReminderPanel = openReminderPanel;
window.editReminder = editReminder;
window.deleteReminder = deleteReminder;
// 本地音乐
window.openMusicPage = openMusicPage;
// 经期记录
window.openPeriodPage = openPeriodPage;
window.periodToday = periodToday;
window.periodAddPast = periodAddPast;
window.periodSaveSettings = periodSaveSettings;
window.renderPeriodPage = renderPeriodPage;
window.checkPeriodReminders = checkPeriodReminders;
window.musicBack = musicBack;
window.musicPickFiles = musicPickFiles;
window.musicTogglePlay = musicTogglePlay;
window.musicPrev = musicPrev;
window.musicNext = musicNext;
window.musicSeek = musicSeek;
window.musicSetVolume = musicSetVolume;
window.musicToggleLoop = musicToggleLoop;
window.musicPlayId = musicPlayId;
window.musicDelete = musicDelete;
window.musicOpenTogetherPicker = musicOpenTogetherPicker;
window.musicStartTogether = musicStartTogether;
window.musicAcceptInvite = musicAcceptInvite;
window.musicRejectInvite = musicRejectInvite;
window.musicExitTogether = musicExitTogether;
window.renderGlobalStorage = renderGlobalStorage;
window.requestPersistStorage = requestPersistStorage;
window.updateMusicMiniBar = updateMusicMiniBar;
