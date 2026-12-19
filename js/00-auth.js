// 登录门禁：进入网站先校验账号密码，通过后才显示主界面
// 纯前端离线站点，这里只是界面挡板，不是真正的服务端安全认证

/* =======================================================================
   登录白名单（改这里即可）：account = 账号，password = 密码
   可配置多组；留空数组则任何人都无法登录
   ======================================================================= */
const AUTH_WHITELIST = [
  // TODO: 占位账号密码，拿到正式凭据后直接替换或新增一条
  { account: 'xingzhi-s', password: 'xzs0724' },
];

// 本地记住登录状态用的 key（清除浏览器数据即退出）
const SESSION_KEY = 'xingz_login_v1';

// 简单签名：让「记住的登录状态」与当前白名单绑定，改了密码后旧登录自动失效
function sign(account, password) {
  const s = String(account) + '\u0000' + String(password);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function readSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
}

function sessionValid(s) {
  if (!s || !s.a || !s.s) return false;
  return AUTH_WHITELIST.some(x => x.account === s.a && sign(x.account, x.password) === s.s);
}

function applyAccountLabel(account) {
  const el = document.getElementById('login-account-label');
  if (el) el.textContent = account || '—';
}

function unlock(account) {
  const app = document.getElementById('app');
  if (app) app.classList.remove('hide');
  const screen = document.getElementById('login-screen');
  if (screen) screen.classList.add('hide');
  applyAccountLabel(account);
}

function lock() {
  const app = document.getElementById('app');
  if (app) app.classList.add('hide');
  const screen = document.getElementById('login-screen');
  if (screen) screen.classList.remove('hide');
  const acc = document.getElementById('login-account');
  const pwd = document.getElementById('login-password');
  if (acc) acc.value = '';
  if (pwd) pwd.value = '';
  setTimeout(() => { try { if (acc) acc.focus(); } catch (e) {} }, 80);
}

// 返回 true 表示已登录（调用方直接启动主界面）；false 表示已展示登录页，
// 登录成功后由本模块回调 onAuthed 启动主界面
export function initAuthGate(onAuthed) {
  const session = readSession();
  if (sessionValid(session)) {
    unlock(session.a);
    return true;
  }
  lock();
  const form = document.getElementById('login-form');
  if (!form) return false;
  const accEl = document.getElementById('login-account');
  const pwdEl = document.getElementById('login-password');
  const errEl = document.getElementById('login-error');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const account = (accEl.value || '').trim();
    const password = pwdEl.value || '';
    if (!account || !password) {
      errEl.textContent = '请输入账号和密码';
      return;
    }
    const hit = AUTH_WHITELIST.some(x => x.account === account && x.password === password);
    if (!hit) {
      errEl.textContent = '账号或密码不正确';
      pwdEl.value = '';
      pwdEl.focus();
      return;
    }
    errEl.textContent = '';
    try { localStorage.setItem(SESSION_KEY, JSON.stringify({ a: account, s: sign(account, password) })); } catch (e) {}
    unlock(account);
    onAuthed();
  });
  const clearErr = () => { if (errEl) errEl.textContent = ''; };
  if (accEl) accEl.addEventListener('input', clearErr);
  if (pwdEl) pwdEl.addEventListener('input', clearErr);
  return false;
}

// 退出登录：清除本地登录状态后刷新，回到登录页
export function logout() {
  try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  location.reload();
}
