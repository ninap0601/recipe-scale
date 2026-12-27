// ═══════════════════════════════════════════════════
// 智能菜谱秤 v2 — 高明度极简界面 · 分碗称量 · 横竖屏自适应
// 托管在 GitHub Pages，兼容现有 ESP32-S3 (/w, /tare) 与本地演示模式
// ═══════════════════════════════════════════════════

(function(){
const DEMO = Boolean(window.LOCAL_DEMO);
const STANDALONE = Boolean(window.STANDALONE_MODE);
const RECIPE_URL = (DEMO || STANDALONE)
  ? (window.RECIPE_URL || './recipes.json')
  : (window.RECIPE_URL || 'https://ninap0601.github.io/recipe-scale/recipes.json');
const API = window.SCALE_ORIGIN || '';

// ── 注入样式（高明度暖白底 · 极细结构线 · 单一低饱和跳色 · 零暗黑）──
const style = document.createElement('style');
style.textContent = `
:root{
  --bg:#F4F3EE;
  --surface:#FFFFFF;
  --surface-2:#ECEAE2;
  --line:#DEDBD2;
  --line-strong:#C8C4B8;
  --ink:#1D1F21;
  --ink-2:#5F6368;
  --ink-3:#91959A;
  --accent:#D46F5E;
  --accent-soft:#F7E5E1;
  --ok:#2E6F5E;
  --ok-soft:#E2EFEA;
  --warn:#B85D3B;
  --warn-soft:#F6EAE4;
  --radius:12px;
  --mono:'SF Mono', ui-monospace, Menlo, Consolas, monospace;
  --sans:-apple-system, BlinkMacSystemFont, 'PingFang SC', 'Helvetica Neue', sans-serif;
}
*{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{height:100%}
body{
  font-family:var(--sans)!important;
  background:var(--bg)!important;
  color:var(--ink)!important;
  display:block!important;
  text-align:left!important;
  min-height:100vh;
  line-height:1.5;
  -webkit-font-smoothing:antialiased;
}
button{font-family:inherit;cursor:pointer;border:none;background:none;color:inherit}

/* 顶部全局并行计时条 */
#float-timers{
  position:sticky;top:0;z-index:50;
  display:flex;gap:8px;flex-wrap:wrap;
  padding:0 16px;
}
#float-timers:not(:empty){
  padding:10px 16px;
  background:var(--ink);
  color:#F4F3EE;
}
.ft-chip{
  display:inline-flex;align-items:center;gap:10px;
  background:rgba(255,255,255,0.1);
  border:1px solid rgba(255,255,255,0.18);
  border-radius:999px;padding:5px 12px;font-size:13px;
}
.ft-chip.done{background:var(--ok);border-color:var(--ok)}
.ft-time{font-family:var(--mono);font-variant-numeric:tabular-nums;font-weight:600;letter-spacing:0.5px}
.ft-x{opacity:.7;font-size:14px;padding:0 2px}

/* 页面容器 */
.page{display:none;max-width:1040px;margin:0 auto;padding:0 18px 96px}
.page.active{display:block}

/* 顶栏 */
.topbar{
  display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:16px 0 14px;
  border-bottom:1px solid var(--line);
  margin-bottom:20px;
}
.brand{
  display:flex;align-items:center;gap:10px;
  font-size:15px;font-weight:600;letter-spacing:0.04em;
}
.dot{width:8px;height:8px;border-radius:50%;background:var(--accent);display:inline-block}
.dot.online{background:var(--ok)}
.meta{font-size:12px;color:var(--ink-3);font-variant-numeric:tabular-nums}

/* 按钮体系 */
.btn{
  display:inline-flex;align-items:center;justify-content:center;gap:6px;
  height:42px;padding:0 16px;border-radius:10px;
  font-size:14px;font-weight:500;
  background:var(--surface);border:1px solid var(--line-strong);color:var(--ink);
  transition:background .15s,border-color .15s,transform .08s;
}
.btn:active{transform:scale(.98)}
.btn-sm{height:34px;padding:0 12px;font-size:13px;border-radius:8px}
.btn-primary{background:var(--ink);border-color:var(--ink);color:#fff}
.btn-accent{background:var(--accent);border-color:var(--accent);color:#fff}
.btn-ok{background:var(--ok);border-color:var(--ok);color:#fff}
.btn-ghost{background:transparent;border-color:transparent;color:var(--ink-2)}
.btn-block{width:100%;height:48px;font-size:15px}

/* 卡片与栅格 */
.card{
  background:var(--surface);
  border:1px solid var(--line);
  border-radius:var(--radius);
  padding:18px;
}
.grid-2{display:grid;grid-template-columns:1fr;gap:16px}
@media (min-width:780px){
  .page{padding:0 28px 96px}
  .grid-2{grid-template-columns:1.05fr 1fr;gap:24px;align-items:start}
  .grid-cook{grid-template-columns:1.25fr 0.9fr}
}

/* 章节小标题 */
.eyebrow{
  font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;
  color:var(--ink-3);margin-bottom:10px;
}
.title-lg{font-size:24px;font-weight:600;letter-spacing:-0.01em;line-height:1.25}
.title-md{font-size:18px;font-weight:600;line-height:1.35}

/* 超大称重仪表盘 */
.scale-panel{
  background:var(--surface);
  border:1px solid var(--line);
  border-radius:16px;
  padding:26px 22px 20px;
  text-align:center;
}
.scale-panel.is-ok{border-color:var(--ok);background:#FAFDFB}
.scale-panel.is-over{border-color:var(--warn);background:#FDF9F7}
.weight-readout{
  font-family:var(--mono);
  font-variant-numeric:tabular-nums;
  font-size:clamp(54px, 9vw, 84px);
  font-weight:400;
  letter-spacing:-0.03em;
  line-height:1;
  color:var(--ink);
  margin:10px 0 8px;
}
.weight-unit{font-size:22px;color:var(--ink-3);margin-left:4px;font-weight:400}
.target-line{font-size:14px;color:var(--ink-2);font-variant-numeric:tabular-nums}
.target-line strong{color:var(--ink);font-weight:600}

.progress-track{
  height:5px;background:var(--surface-2);border-radius:99px;
  overflow:hidden;margin:16px 0 10px;
}
.progress-fill{
  height:100%;width:0%;background:var(--accent);
  border-radius:99px;transition:width .25s ease, background .2s ease;
}
.status-text{font-size:14px;font-weight:500;color:var(--ink-2);min-height:22px}
.status-text.ok{color:var(--ok)}
.status-text.over{color:var(--warn)}

/* 菜谱列表与筛选 */
.search-wrap{
  position:relative;margin-bottom:10px;
}
.search-input{
  width:100%;height:42px;padding:0 38px 0 14px;
  border-radius:10px;border:1px solid var(--line-strong);
  background:var(--surface);color:var(--ink);font-size:14px;font-family:inherit;
  outline:none;transition:border-color .15s;
}
.search-input:focus{border-color:var(--ink)}
.search-clear{
  position:absolute;right:8px;top:50%;transform:translateY(-50%);
  width:26px;height:26px;border-radius:50%;
  background:var(--surface-2);color:var(--ink-2);font-size:14px;
  display:flex;align-items:center;justify-content:center;
}
.cat-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.cat-tab{
  font-size:12px;padding:6px 12px;border-radius:99px;
  border:1px solid var(--line);background:var(--surface);color:var(--ink-2);
  transition:all .12s;
}
.cat-tab.active{background:var(--ink);border-color:var(--ink);color:#fff;font-weight:500}
.quick-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;align-items:center}
.q-chip{
  font-size:12px;padding:3px 10px;border-radius:99px;
  background:var(--surface-2);color:var(--ink-2);
  border:1px solid transparent;transition:all .12s;
}
.q-chip:hover{border-color:var(--line-strong)}
.q-chip.active{background:var(--accent-soft);color:var(--accent);border-color:var(--accent);font-weight:500}
.match-note{font-size:12px;color:var(--ok);margin-top:6px}
.recipe-grid{display:grid;grid-template-columns:1fr;gap:10px}
@media (min-width:780px){.recipe-grid{grid-template-columns:1fr 1fr}}
.recipe-item{
  background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);
  padding:16px 18px;cursor:pointer;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;
  transition:border-color .15s,background .15s;
}
.recipe-item:hover{border-color:var(--ink)}
.recipe-item.featured{border-color:var(--accent);background:#FFFDFC}
.tag{
  display:inline-block;font-size:11px;padding:2px 8px;border-radius:99px;
  background:var(--surface-2);color:var(--ink-2);font-weight:500;
}
.tag-accent{background:var(--accent-soft);color:var(--accent)}
.tag-ok{background:var(--ok-soft);color:var(--ok)}

/* 备料勾选列表 */
.check-list{list-style:none;display:flex;flex-direction:column;gap:6px}
.check-row{
  display:flex;align-items:flex-start;gap:10px;
  padding:9px 10px;border-radius:8px;cursor:pointer;
  transition:background .12s;font-size:14px;
}
.check-row:hover{background:var(--bg)}
.check-row.checked{color:var(--ink-3);text-decoration:line-through}
.check-box{
  width:18px;height:18px;border-radius:5px;border:1.5px solid var(--line-strong);
  flex-shrink:0;margin-top:2px;display:flex;align-items:center;justify-content:center;
  background:#fff;transition:all .15s;
}
.check-row.checked .check-box{background:var(--ok);border-color:var(--ok);color:#fff}

/* 提示框 */
.notice{
  background:var(--warn-soft);border-left:3px solid var(--warn);
  padding:11px 14px;border-radius:0 8px 8px 0;font-size:13px;color:var(--ink);
  margin-bottom:10px;
}

/* 碗与配料胶囊 */
.bowl-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
.bowl-tab{
  font-size:12px;padding:6px 12px;border-radius:99px;
  border:1px solid var(--line);background:var(--surface);color:var(--ink-2);
  cursor:pointer;
}
.bowl-tab.active{background:var(--ink);border-color:var(--ink);color:#fff}
.bowl-tab.done{border-color:var(--ok);color:var(--ok);background:var(--ok-soft)}

.pill-list{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.pill{
  font-size:12px;padding:4px 10px;border-radius:99px;
  background:var(--surface-2);color:var(--ink-2);cursor:pointer;
}
.pill.active{background:var(--accent);color:#fff;font-weight:500}
.pill.done{background:var(--ok-soft);color:var(--ok)}

/* 换碗遮罩卡片 */
.vessel-gate{
  background:var(--surface);border:1.5px solid var(--ink);border-radius:16px;
  padding:28px 22px;text-align:center;
}

/* 开火页 */
.step-hero{
  background:var(--surface);border:1px solid var(--line);border-radius:16px;
  padding:24px 22px;
}
.step-text{font-size:clamp(20px, 2.8vw, 26px);font-weight:600;line-height:1.4;margin:12px 0 10px}
.step-detail{font-size:14px;color:var(--ink-2);line-height:1.65}
.visual-box{
  margin-top:18px;padding:16px;border-radius:12px;background:var(--bg);
  display:flex;align-items:center;justify-content:space-between;gap:16px;
}
.timer-big{
  font-family:var(--mono);font-variant-numeric:tabular-nums;
  font-size:clamp(46px, 7vw, 68px);font-weight:400;line-height:1;color:var(--ink);
  text-align:center;margin:12px 0;
}
.timer-big.urgent{color:var(--accent)}

.step-row{
  display:flex;align-items:flex-start;gap:10px;
  padding:9px 10px;border-radius:8px;cursor:pointer;font-size:13px;color:var(--ink-2);
}
.step-row:hover{background:var(--surface-2)}
.step-row.active{background:var(--surface);color:var(--ink);font-weight:500;border:1px solid var(--line)}
.step-row.done{opacity:.48}
.step-num{
  width:20px;height:20px;border-radius:50%;flex-shrink:0;
  display:inline-flex;align-items:center;justify-content:center;
  font-size:11px;font-family:var(--mono);background:var(--surface-2);color:var(--ink-2);
}
.step-row.active .step-num{background:var(--accent);color:#fff}
.step-row.done .step-num{background:var(--ok-soft);color:var(--ok)}

/* 开关样式 */
.toggle-row{
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  font-size:13px;color:var(--ink-2);padding:8px 0;
}
.switch{
  width:38px;height:22px;border-radius:99px;background:var(--line-strong);
  position:relative;transition:background .2s;flex-shrink:0;
}
.switch::after{
  content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;
  border-radius:50%;background:#fff;transition:transform .2s;
}
.switch.on{background:var(--ok)}
.switch.on::after{transform:translateX(16px)}

/* 底部演示称重条（仅本地无真秤预览模式显示） */
#demo-bar{
  position:fixed;left:0;right:0;bottom:0;z-index:60;
  background:rgba(29,31,33,0.95);color:#F4F3EE;
  backdrop-filter:blur(8px);
  padding:10px 18px;
  display:flex;align-items:center;gap:12px;flex-wrap:wrap;
  font-size:12px;
}
#demo-bar input[type=range]{flex:1;min-width:140px;accent-color:var(--accent)}
.demo-pill{
  padding:4px 10px;border-radius:6px;background:rgba(255,255,255,0.14);
  color:#fff;font-size:12px;
}
.hidden{display:none!important}
`;
document.head.appendChild(style);

// ── 状态 ──
let recipes = [];
let homeCat = '全部'; // 首页大类筛选
let homeQuery = '';   // 首页食材/菜名搜索词
let baseRecipe = null;// 原始食谱对象（含 variants）
let vi = 0;           // 当前选中的版本档位索引
let R = null;         // 合并当前 variant 后的生效食谱对象
let bowls = [];       // 规范化后的分碗数组
let bw = 0;           // 锁定后的主料克重
let detectedBaseW = 0;// 最近一次在主料页称到的稳定克重（防先端走盆再点按钮时归零）
let bi = 0;           // 当前碗索引
let ii = 0;           // 当前碗内配料索引
let bowlReady = false;// 当前碗是否已放上并归零
let ci = 0;           // 当前做菜步索引
let panBatch = 1;     // 当前第几锅（循环煎制用）
let panPerBatch = 1;  // 每锅煎几个
let panWaitingNext = false; // 是否处于“出锅→准备下一锅”等待点击跳回状态
let tmr = 0, tmrT = 0, tmrR = false, paused = false;
let rawW = 0;         // 秤上报的原始克重
let softOffset = 0;   // 软件去皮偏移（避免旧秤归零延迟/负重）
let tareFreezeUntil = 0;
let scaleOnline = false;
let autoAdvance = true;
let autoHoldStart = 0;
let autoAdvancedLock = false;
let prepChecks = {};
let floatTimers = []; // [{id, label, left, total, done}]
let voiceOn = false;
let recognition = null;

// ── 声音（Web Audio 清脆轻叮 + 语音）──
let audioCtx = null;
function beep(type){
  try{
    if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.connect(g); g.connect(audioCtx.destination);
    o.type = 'sine';
    o.frequency.value = type==='done' ? 880 : type==='warn' ? 520 : 660;
    g.gain.setValueAtTime(0.001, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.12, audioCtx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + (type==='done'?0.35:0.18));
    o.start(); o.stop(audioCtx.currentTime + 0.36);
  }catch(e){}
}
function speak(t){
  if(!t || !('speechSynthesis' in window)) return;
  try{
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'zh-CN'; u.rate = 0.96;
    speechSynthesis.speak(u);
  }catch(e){}
}

// ── 工具函数 ──
function $(id){return document.getElementById(id);}
function show(id){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  $(id).classList.add('active');
  window.scrollTo(0,0);
}
function fmtTime(s){
  const m = Math.floor(s/60), r = s%60;
  return m + ':' + (r<10?'0':'') + r;
}
function currentW(){
  if(Date.now() < tareFreezeUntil) return 0;
  const v = rawW - softOffset;
  return Math.abs(v) < 0.25 ? 0 : Math.round(v*10)/10;
}
function roundNice(v){
  return Math.round(v*10)/10; // 匹配 v2.1 固件 0.1g 精度
}

function calcTotalYieldCount(){
  if(!R || !R.yield) return 1;
  const refW = bw > 0 ? bw : R.base.amount;
  return Math.max(1, Math.round(R.yield.baseCount * (refW / R.base.amount)));
}
function calcTotalBatches(){
  return Math.max(1, Math.ceil(calcTotalYieldCount() / Math.max(1, panPerBatch)));
}
function inBatchLoop(idx){
  return Boolean(R && R.batchLoop && idx >= R.batchLoop.start && idx <= R.batchLoop.end);
}

// 将旧格式菜谱无缝兼容成 bowls 结构
function normalizeBowls(recipe){
  if(recipe.bowls && recipe.bowls.length) return recipe.bowls;
  return [{
    name: '调料碗',
    stepTag: '碗 1 / 1 · 同碗连续称',
    instruction: '放上调料碗，依次倒入下列调料',
    afterAction: null,
    items: (recipe.seasonings || []).map(s=>({name:s.name, r:s.r, unit:s.unit, note:''}))
  }];
}

function calcVal(item){
  const base = bw > 0 ? bw : R.base.amount;
  return roundNice(base * item.r);
}

// ── 极简线条图示（SVG，零 emoji）──
function renderVisual(key, fire){
  const fireMap = {
    off: {label:'无需开火', bars:0},
    small: {label:'小火 · 电磁炉 3–4 档', bars:1},
    medium: {label:'中火 · 电磁炉 5–6 档', bars:2},
    large: {label:'大火 · 电磁炉 8–9 档', bars:3}
  };
  const f = fireMap[fire] || fireMap.off;
  let bars = '';
  for(let i=0;i<3;i++){
    const active = i < f.bars;
    bars += `<span style="display:inline-block;width:16px;height:6px;border-radius:3px;background:${active?'var(--accent)':'var(--line)'}"></span>`;
  }
  const icons = {
    'mix-wet': `<svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 22h28c0 9-6 15-14 15S8 31 8 22Z"/><path d="M18 14c0-3 4-6 4-6s4 3 4 6a4 4 0 1 1-8 0Z" stroke="var(--accent)"/></svg>`,
    'fold': `<svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 23h28c0 8-6 14-14 14S8 31 8 23Z"/><path d="M29 9l-8 14M25 8l-3 5M33 11l-3 5" stroke="var(--accent)"/><circle cx="17" cy="28" r="1.3" fill="currentColor"/><circle cx="24" cy="30" r="1.3" fill="currentColor"/></svg>`,
    'rest': `<svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="22" cy="23" r="13"/><path d="M22 15v8l5 3" stroke="var(--accent)"/><path d="M18 7h8"/></svg>`,
    'pan': `<svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 25h24a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4Z"/><path d="M30 25h8"/><path d="M14 19c0-2 2-3 2-5M22 19c0-2 2-3 2-5" stroke="var(--accent)"/></svg>`,
    'bubbles': `<svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.5"><ellipse cx="22" cy="24" rx="15" ry="11"/><circle cx="16" cy="22" r="2.2" stroke="var(--accent)"/><circle cx="24" cy="20" r="1.6" stroke="var(--accent)"/><circle cx="27" cy="26" r="2.5" stroke="var(--accent)"/><circle cx="19" cy="28" r="1.4" stroke="var(--accent)"/></svg>`,
    'flip': `<svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M11 25a11 11 0 0 1 20-5" stroke="var(--accent)"/><path d="M28 15l4 5-6 1" stroke="var(--accent)"/><ellipse cx="22" cy="30" rx="13" ry="4"/></svg>`,
    'plate': `<svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.5"><ellipse cx="22" cy="29" rx="16" ry="6"/><ellipse cx="22" cy="24" rx="10" ry="3.5" stroke="var(--accent)"/><ellipse cx="22" cy="19" rx="9" ry="3"/></svg>`
  };
  return `
    <div class="visual-box">
      <div style="display:flex;align-items:center;gap:14px">
        <div style="color:var(--ink)">${icons[key] || icons['pan']}</div>
        <div>
          <div style="font-size:11px;letter-spacing:.08em;color:var(--ink-3);text-transform:uppercase">火候与状态</div>
          <div style="font-size:14px;font-weight:500;margin-top:2px">${f.label}</div>
        </div>
      </div>
      <div style="display:flex;gap:5px;align-items:center">${bars}</div>
    </div>
  `;
}

// ── 构建骨架 HTML ──
document.body.innerHTML = `
<div id="float-timers"></div>

<!-- 1. 首页 -->
<div class="page" id="pg-home">
  <div class="topbar">
    <div class="brand"><span class="dot" id="conn-dot"></span><span>KITCHEN SCALE</span></div>
    <span class="meta" id="conn-txt">连接检测中</span>
  </div>
  <div class="grid-2">
    <div>
      <div class="scale-panel">
        <div class="eyebrow">实时读数</div>
        <div class="weight-readout" id="w0">0.0<span class="weight-unit">g</span></div>
        <div class="meta" style="margin-bottom:16px">放上容器点击去皮，或直接从右侧选菜开始</div>
        <button class="btn" style="min-width:160px" onclick="doTare()">去皮归零</button>
      </div>
    </div>
    <div>
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px">
        <div class="eyebrow" id="ver" style="margin:0">食谱</div>
        <span class="meta" id="filter-count"></span>
      </div>
      <div class="search-wrap">
        <input id="recipe-search" class="search-input" type="search" placeholder="搜食材或菜名（如：苹果醋、牛肉、树莓、鸡蛋…）" oninput="onSearchInput(this.value)">
        <button id="search-clear" class="search-clear hidden" onclick="clearSearch()">×</button>
      </div>
      <div class="quick-chips" id="quick-chips"></div>
      <div class="cat-tabs" id="cat-tabs"></div>
      <div class="recipe-grid" id="rl"></div>
    </div>
  </div>
</div>

<!-- 2. 备料门禁页 -->
<div class="page" id="pg-prep">
  <div class="topbar">
    <button class="btn btn-sm" onclick="goHome()">← 食谱</button>
    <div style="text-align:center">
      <div style="font-size:15px;font-weight:600" id="pt"></div>
      <div class="meta" id="pt-sub"></div>
    </div>
    <span class="meta" id="prep-count">0 / 0</span>
  </div>
  <div id="prep-variants" class="card hidden" style="margin-bottom:16px"></div>
  <div id="pw"></div>
  <div class="grid-2">
    <div id="prep-left"></div>
    <div id="prep-right"></div>
  </div>
  <div style="margin-top:20px;display:flex;gap:12px;flex-wrap:wrap">
    <button class="btn btn-primary btn-block" style="flex:1;min-width:220px" onclick="goMain()">东西都摆齐了，去称主料 →</button>
    <button class="btn" style="height:48px;padding:0 18px" onclick="goCookDirect()">直接进备餐与做菜步骤 →</button>
  </div>
</div>

<!-- 3. 称主料页 -->
<div class="page" id="pg-main">
  <div class="topbar">
    <button class="btn btn-sm" onclick="goPrep()">← 备料清单</button>
    <span style="font-size:14px;font-weight:600">第一步 · 称主料定比例</span>
    <button class="btn btn-sm" onclick="speakMain()">重播语音</button>
  </div>
  <div class="grid-2">
    <div class="scale-panel">
      <div class="eyebrow" id="mh-tag">主料</div>
      <div class="title-md" id="mh-title"></div>
      <div class="meta" id="mh-sub" style="margin-top:4px"></div>
      <div class="weight-readout" id="wm">0.0<span class="weight-unit">g</span></div>
      <div class="status-text" id="ms">把容器放上秤归零后倒入主料</div>
      <div style="margin-top:12px;display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap">
        <span class="meta">用普通秤？手动输实称克重：</span>
        <input id="manual-base-input" type="number" inputmode="decimal" step="1" placeholder="如 140" style="width:92px;height:36px;padding:0 10px;border:1px solid var(--line-strong);border-radius:8px;font-family:var(--mono);font-size:15px;text-align:center;background:#fff;color:var(--ink)" oninput="onManualBase(this.value)">
        <span class="meta" id="manual-base-unit">g</span>
      </div>
      <div id="min-warn" class="notice hidden" style="text-align:left;margin-top:14px;margin-bottom:0"></div>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:18px;flex-wrap:wrap">
        <button class="btn" id="btn-main-tare" onclick="resetMainWeight()">放好容器 · 归零</button>
        <button class="btn btn-ghost" onclick="useDefaultBase()">直接按参考量开始</button>
      </div>
    </div>
    <div>
      <div class="card">
        <div id="main-variants" class="hidden" style="margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid var(--line)"></div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px">
          <div class="eyebrow" style="margin:0">按当前重量自动换算</div>
          <span class="tag tag-accent" id="yield-badge"></span>
        </div>
        <div id="ml"></div>
        <button class="btn btn-accent btn-block" id="btn-lock-main" style="margin-top:16px" onclick="goBowls()">锁定主料，开始分碗称量 →</button>
      </div>
    </div>
  </div>
</div>

<!-- 4. 分碗称量页 -->
<div class="page" id="pg-s">
  <div class="topbar">
    <button class="btn btn-sm" onclick="goMain()">← 主料</button>
    <span style="font-size:14px;font-weight:600" id="sp"></span>
    <button class="btn btn-sm" onclick="speakCurItem()">重播语音</button>
  </div>
  <div class="bowl-tabs" id="bowl-tabs"></div>

  <!-- 换碗门禁状态 -->
  <div id="vessel-gate-wrap" class="hidden">
    <div class="vessel-gate">
      <div class="eyebrow" id="vg-tag"></div>
      <div class="title-lg" id="vg-name" style="margin-bottom:8px"></div>
      <p style="font-size:15px;color:var(--ink-2);max-width:460px;margin:0 auto 20px" id="vg-inst"></p>
      <div id="vg-preview" style="max-width:360px;margin:0 auto 22px;text-align:left;background:var(--bg);padding:12px 16px;border-radius:10px"></div>
      <button class="btn btn-primary" style="min-width:220px;height:48px;font-size:15px" onclick="confirmVessel()">碗已放上秤 · 归零开始</button>
    </div>
  </div>

  <!-- 称量进行中 -->
  <div id="weigh-wrap" class="grid-2 hidden">
    <div class="scale-panel" id="scale-card">
      <div class="eyebrow" id="cur-bowl-label"></div>
      <div class="title-lg" id="cur-item-name"></div>
      <div class="meta" id="cur-item-note" style="margin-top:4px"></div>
      <div class="weight-readout" id="ws2">0.0<span class="weight-unit">g</span></div>
      <div class="target-line" id="wst"></div>
      <div class="progress-track"><div class="progress-fill" id="sb"></div></div>
      <div class="status-text" id="wss">等待倒入...</div>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:18px">
        <button class="btn" onclick="doTare()">手动归零</button>
        <button class="btn btn-ok" id="bsn" onclick="nextItem()">好了，下一项 →</button>
      </div>
    </div>

    <div class="card">
      <div class="eyebrow">本碗配料（同碗连续称）</div>
      <div class="pill-list" id="item-pills"></div>
      <div id="bowl-after-box" style="margin-top:16px"></div>
      <div style="border-top:1px solid var(--line);margin-top:16px;padding-top:10px">
        <div class="toggle-row">
          <span>到位稳定 1.8 秒自动归零切下一项</span>
          <button class="switch on" id="sw-auto" onclick="toggleAuto()"></button>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- 5. 开火指挥页 -->
<div class="page" id="pg-cook">
  <div class="topbar">
    <button class="btn btn-sm" onclick="goBowls()">← 分碗</button>
    <span style="font-size:14px;font-weight:600" id="cp2"></span>
    <div style="display:flex;gap:8px">
      <button class="btn btn-sm" id="btn-voice" onclick="toggleVoice()">免手口令：关</button>
      <button class="btn btn-sm" onclick="goHome()">退出</button>
    </div>
  </div>

  <div class="progress-track" style="margin:0 0 18px"><div class="progress-fill" id="cb2" style="background:var(--ink)"></div></div>

  <!-- 分锅循环控制条（仅带 batchLoop 的菜谱显示） -->
  <div id="batch-bar" class="card hidden" style="margin-bottom:16px;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
    <div>
      <span class="tag tag-accent" id="batch-badge">第 1 / 6 锅</span>
      <span class="meta" id="batch-meta" style="margin-left:8px"></span>
    </div>
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap" id="batch-per-opts"></div>
  </div>

  <div class="grid-2 grid-cook">
    <div>
      <!-- 锅间过渡卡：盛出当前锅 → 点一下直接跳回第一面 2:00 -->
      <div id="batch-next-box" class="vessel-gate hidden" style="margin-bottom:14px">
        <div class="eyebrow" id="bn-tag">本锅出锅</div>
        <div class="title-lg" id="bn-title" style="margin-bottom:8px"></div>
        <p style="font-size:14px;color:var(--ink-2);max-width:460px;margin:0 auto 20px" id="bn-detail"></p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
          <button class="btn btn-accent" style="min-width:230px;height:48px;font-size:15px" id="bn-go" onclick="startNextBatch()">下一锅已下锅，跳回 2:00 →</button>
          <button class="btn" style="height:48px" onclick="finishBatchEarly()">面糊用完了，直接装盘</button>
        </div>
      </div>

      <div class="step-hero" id="step-hero-box">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="tag tag-accent" id="cl2"></span>
          <span class="meta" id="cs2"></span>
        </div>
        <div class="step-text" id="ctt"></div>
        <div class="step-detail" id="cdetail"></div>
        <div id="fd"></div>
      </div>

      <div id="tb" class="card hidden" style="margin-top:14px;text-align:center">
        <div class="eyebrow" id="tl2">倒计时</div>
        <div class="timer-big" id="tn2">0:00</div>
        <div class="progress-track"><div class="progress-fill" id="tb2"></div></div>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:12px">
          <button class="btn btn-sm" id="bpp" onclick="tP()">暂停计时</button>
          <button class="btn btn-sm" onclick="addMin()">+ 1 分钟</button>
        </div>
      </div>

      <div style="display:flex;gap:10px;margin-top:14px">
        <button class="btn" style="flex:1" onclick="cP()">← 上一步</button>
        <button class="btn" style="flex:1" onclick="speakStep()">再说一遍</button>
        <button class="btn btn-primary" style="flex:1.4" onclick="cN()">下一步 →</button>
      </div>
      <div class="meta" style="margin-top:8px;text-align:center">提示：支持键盘空格 / 蓝牙单键直接跳下一步；开“免手口令”可喊“下一步 / 暂停 / 再说一遍”</div>
    </div>

    <div class="card">
      <div class="eyebrow">全部步骤</div>
      <div id="csl" style="display:flex;flex-direction:column;gap:4px"></div>
    </div>
  </div>
</div>

<!-- 6. 完成页 -->
<div class="page" id="pg-done">
  <div style="max-width:460px;margin:70px auto;text-align:center" class="card">
    <div class="eyebrow">完成</div>
    <div class="title-lg" id="dn" style="margin:8px 0 12px"></div>
    <p style="font-size:14px;color:var(--ink-2);margin-bottom:24px">所有步骤已走完，趁热装盘。</p>
    <button class="btn btn-primary btn-block" onclick="goHome()">返回食谱</button>
  </div>
</div>

<!-- 演示称重控制条（仅本地预览模式启用） -->
<div id="demo-bar" class="hidden">
  <span style="opacity:.75">本地模拟秤</span>
  <input type="range" id="demo-slider" min="0" max="400" step="0.5" value="0">
  <span style="font-family:var(--mono);min-width:56px" id="demo-val">0.0g</span>
  <button class="demo-pill" onclick="simHitTarget()">一键模拟到位</button>
  <button class="demo-pill" onclick="simZero()">拿开清零</button>
</div>
`;

// ── 归零（硬件 + 软件双重去皮，杜绝负重抖动）──
window.doTare = function(){
  softOffset = rawW;
  tareFreezeUntil = Date.now() + 900;
  autoHoldStart = 0;
  autoAdvancedLock = false;
  if(!DEMO){
    fetch(API + '/tare').then(()=>{
      // 硬件归零完成后，ESP32 读数归 0，同步重置 softOffset
      setTimeout(()=>{ softOffset = 0; }, 750);
    }).catch(()=>{});
  }
  updateLiveViews();
};

// ── 浮动并行计时器（例如白脱奶静置 5 分钟）──
window.startFloatTimer = function(label, sec){
  const existing = floatTimers.find(t=>t.label===label && !t.done);
  if(existing) return;
  floatTimers.push({id:Date.now(), label, left:sec, total:sec, done:false});
  beep('ok');
  speak(label + '已开始计时');
  renderFloatTimers();
};
window.removeFloatTimer = function(id){
  floatTimers = floatTimers.filter(t=>t.id!==id);
  renderFloatTimers();
};
function renderFloatTimers(){
  const el = $('float-timers');
  if(!floatTimers.length){ el.innerHTML = ''; return; }
  el.innerHTML = floatTimers.map(t=>`
    <div class="ft-chip ${t.done?'done':''}">
      <span>${t.label}</span>
      <span class="ft-time">${t.done ? '时间到' : fmtTime(t.left)}</span>
      <button class="ft-x" onclick="removeFloatTimer(${t.id})">×</button>
    </div>
  `).join('');
}
setInterval(()=>{
  let changed = false;
  floatTimers.forEach(t=>{
    if(!t.done){
      t.left--;
      changed = true;
      if(t.left <= 0){
        t.left = 0; t.done = true;
        beep('done');
        speak(t.label + '时间到了');
      }
    }
  });
  if(changed) renderFloatTimers();
}, 1000);

// ── 称重轮询 / 本地模拟 ──
  if(DEMO){
    $('demo-bar').classList.remove('hidden');
    $('demo-slider').addEventListener('input', e=>{
      rawW = parseFloat(e.target.value) || 0;
      $('demo-val').textContent = rawW.toFixed(1) + 'g';
      updateLiveViews();
    });
    scaleOnline = true;
  }
  if(STANDALONE){
    const homeGrid = document.querySelector('#pg-home .grid-2');
    if(homeGrid && homeGrid.firstElementChild){
      homeGrid.firstElementChild.classList.add('hidden');
      homeGrid.style.gridTemplateColumns = '1fr';
    }
    const dot = $('conn-dot'), txt = $('conn-txt');
    if(dot) dot.className = 'dot online';
    if(txt) txt.textContent = '独立食谱模式（配普通秤）';
  }
window.simHitTarget = function(){
  if($('pg-main').classList.contains('active') && R){
    rawW = softOffset + R.base.amount;
  } else if($('pg-s').classList.contains('active') && R && bowlReady){
    const item = bowls[bi].items[ii];
    rawW = softOffset + calcVal(item);
  }
  $('demo-slider').value = Math.min(400, rawW);
  $('demo-val').textContent = rawW.toFixed(1) + 'g';
  updateLiveViews();
};
window.simZero = function(){
  rawW = 0; softOffset = 0;
  $('demo-slider').value = 0;
  $('demo-val').textContent = '0.0g';
  updateLiveViews();
};

function updateLiveViews(){
  const w = currentW();
  if($('w0')) $('w0').innerHTML = w.toFixed(1) + '<span class="weight-unit">g</span>';
  if($('pg-main').classList.contains('active')) updMain();
  if($('pg-s').classList.contains('active') && bowlReady) updWeigh();
}

async function poll(){
  if(STANDALONE) return;
  if(!DEMO){
    try{
      const r = await fetch(API + '/w');
      const j = await r.json();
      rawW = j.w;
      scaleOnline = true;
    }catch(e){
      scaleOnline = false;
    }
  }
  const dot = $('conn-dot'), txt = $('conn-txt');
  if(dot && txt){
    dot.className = 'dot' + (scaleOnline ? ' online' : '');
    txt.textContent = DEMO ? '本地演示模式' : (scaleOnline ? '电子秤已连接' : '等待电子秤连接');
  }
  updateLiveViews();
  setTimeout(poll, 350);
}

// ── 1. 首页（大类筛选 + 按食材搜索）──
const CAT_ORDER = ['全部', '主食', '正餐', '小菜与酱汁', '饮品与酸奶'];
const QUICK_INGREDIENTS = ['苹果醋', '树莓', '牛肉', '腊肠', '鸡肉', '牛奶', '鸡蛋', '黄瓜'];

function getRecipeCategory(r){
  return r.category || '正餐';
}

function collectRecipeTerms(r){
  const parts = [];
  if(r.name) parts.push(r.name);
  if(r.subtitle) parts.push(r.subtitle);
  if(r.tag) parts.push(r.tag);
  if(r.category) parts.push(r.category);
  if(r.base && r.base.name) parts.push(r.base.name);
  const addList = arr => { if(Array.isArray(arr)) arr.forEach(x=>parts.push(typeof x==='string'?x:(x&&x.name||''))); };
  addList(r.ingredients);
  addList(r.seasonings);
  addList(r.discrete);
  if(Array.isArray(r.bowls)){
    r.bowls.forEach(b=>{ addList(b.items); });
  }
  if(Array.isArray(r.variants)){
    r.variants.forEach(v=>{
      if(v.label) parts.push(v.label);
      if(v.desc) parts.push(v.desc);
      addList(v.ingredients);
      addList(v.discrete);
      if(Array.isArray(v.bowls)) v.bowls.forEach(b=>addList(b.items));
    });
  }
  return parts.filter(Boolean);
}

function findMatchedTerms(r, tokens){
  const terms = collectRecipeTerms(r);
  const full = terms.join(' ').toLowerCase();
  if(!tokens.every(t=>full.includes(t))) return null;
  const hits = [];
  tokens.forEach(t=>{
    const m = terms.find(x=>x.toLowerCase().includes(t));
    if(m){
      const short = m.replace(/（[^）]*）/g,'').trim().slice(0,18);
      if(short && !hits.includes(short)) hits.push(short);
    }
  });
  return hits;
}

window.setHomeCat = function(cat){
  homeCat = cat;
  renderHomeList();
};
window.onSearchInput = function(val){
  homeQuery = (val || '').trim();
  renderHomeList();
};
window.toggleQuickIng = function(word){
  homeQuery = (homeQuery === word) ? '' : word;
  if($('recipe-search')) $('recipe-search').value = homeQuery;
  if(homeQuery) homeCat = '全部'; // 点食材快捷搜时跨全部分类找
  renderHomeList();
};
window.clearSearch = function(){
  homeQuery = '';
  homeCat = '全部';
  if($('recipe-search')) $('recipe-search').value = '';
  renderHomeList();
};

function renderHomeList(){
  const q = homeQuery.toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  if($('search-clear')) $('search-clear').classList.toggle('hidden', !homeQuery);

  // 快捷食材芯片
  $('quick-chips').innerHTML = `<span class="meta">按手头料：</span>` + QUICK_INGREDIENTS.map(w=>`
    <button class="q-chip ${homeQuery===w?'active':''}" onclick="toggleQuickIng('${w}')">${w}</button>
  `).join('');

  // 计算各大类计数（若正在搜索，按搜索命中结果统计各分类数量）
  const matchedAll = [];
  recipes.forEach((r, origIdx)=>{
    const hits = tokens.length ? findMatchedTerms(r, tokens) : [];
    if(hits !== null) matchedAll.push({r, origIdx, hits});
  });

  const counts = {};
  CAT_ORDER.forEach(c=>counts[c]=0);
  matchedAll.forEach(({r})=>{
    const c = getRecipeCategory(r);
    counts['全部']++;
    counts[c] = (counts[c] || 0) + 1;
  });

  $('cat-tabs').innerHTML = CAT_ORDER.map(c=>`
    <button class="cat-tab ${homeCat===c?'active':''}" onclick="setHomeCat('${c}')">${c} (${counts[c]||0})</button>
  `).join('');

  const list = matchedAll.filter(({r})=> homeCat==='全部' || getRecipeCategory(r)===homeCat);
  $('ver').textContent = '我的食谱 · 共 ' + recipes.length + ' 道';
  $('filter-count').textContent = (homeQuery || homeCat !== '全部')
    ? ('找到 ' + list.length + ' 道')
    : '';

  if(!list.length){
    $('rl').innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;padding:28px 16px">
      <div style="font-size:14px;color:var(--ink-2);margin-bottom:12px">没有找到包含「${homeQuery || homeCat}」的食谱</div>
      <button class="btn btn-sm" onclick="clearSearch()">查看全部食谱</button>
    </div>`;
    return;
  }

  $('rl').innerHTML = list.map(({r, origIdx, hits})=>`
    <div class="recipe-item ${r.variants?'featured':''}" onclick="startR(${origIdx})">
      <div style="min-width:0">
        <div style="font-weight:600;font-size:16px">${r.name}</div>
        <div style="font-size:13px;color:var(--ink-2);margin-top:3px">${r.subtitle || (r.base.name + ' ' + r.base.amount + r.base.unit + ' · ' + (r.cook?r.cook.length:0) + ' 步')}</div>
        ${tokens.length && hits.length ? `<div class="match-note">命中：${hits.join(' · ')}</div>` : ''}
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0">
        <span class="tag ${r.variants?'tag-accent':''}">${r.tag || getRecipeCategory(r)}</span>
        <span class="meta">${getRecipeCategory(r)}</span>
      </div>
    </div>
  `).join('');
}

window.goHome = function(){
  R = null; tmrR = false;
  show('pg-home');
  if($('recipe-search')) $('recipe-search').value = homeQuery;
  renderHomeList();
};

function applyVariant(idx){
  if(!baseRecipe) return;
  if(baseRecipe.variants && baseRecipe.variants.length){
    vi = Math.max(0, Math.min(idx, baseRecipe.variants.length - 1));
    const v = baseRecipe.variants[vi];
    R = Object.assign({}, baseRecipe, v);
    R.name = baseRecipe.name;
    R.subtitle = v.desc || v.label || baseRecipe.subtitle;
    R.base = Object.assign({}, baseRecipe.base, v.base || {});
    R.discrete = v.discrete || baseRecipe.discrete;
    R.tools = v.tools || baseRecipe.tools;
  } else {
    vi = 0;
    R = baseRecipe;
  }
  bowls = normalizeBowls(R);
  panPerBatch = (R.batchLoop && R.batchLoop.defaultPerPan) || 1;
}

function renderVariantPicker(containerId){
  const el = $(containerId);
  if(!el) return;
  if(!baseRecipe || !baseRecipe.variants || !baseRecipe.variants.length){
    el.classList.add('hidden');
    el.innerHTML = '';
    return;
  }
  el.classList.remove('hidden');
  const cur = baseRecipe.variants[vi];
  el.innerHTML = `
    <div class="eyebrow" style="margin-bottom:8px">选择做法档位（配料与步骤同步切换）</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px">
      ${baseRecipe.variants.map((v, idx)=>`
        <button class="bowl-tab ${idx===vi?'active':''}" style="padding:7px 14px;font-size:13px" onclick="selectVariant(${idx})">${v.label}</button>
      `).join('')}
    </div>
    ${cur && cur.desc ? `<div class="meta">${cur.desc}</div>` : ''}
  `;
}

window.selectVariant = function(idx){
  applyVariant(idx);
  bi = 0; ii = 0; bowlReady = false;
  if($('pg-prep').classList.contains('active')){
    prepChecks = {};
    goPrep();
  } else if($('pg-main').classList.contains('active')){
    renderVariantPicker('main-variants');
    updMain();
  }
};

window.startR = function(i){
  baseRecipe = recipes[i];
  vi = 0;
  applyVariant(0);
  bw = 0; detectedBaseW = 0; bi = 0; ii = 0; bowlReady = false; prepChecks = {};
  panBatch = 1; panWaitingNext = false;
  goPrep();
};

// ── 2. 备料门禁页 ──
window.goPrep = function(){
  show('pg-prep');
  $('pt').textContent = R.name;
  $('pt-sub').textContent = R.subtitle || ('主料参考 ' + R.base.name + ' ' + R.base.amount + R.base.unit);
  renderVariantPicker('prep-variants');

  let wHtml = '';
  if(R.warns && R.warns.length){
    wHtml = R.warns.map(t=>`<div class="notice">${t}</div>`).join('');
  }
  $('pw').innerHTML = wHtml;

  let left = '';
  if(R.vessels && R.vessels.length){
    left += `<div class="card" style="margin-bottom:14px"><div class="eyebrow">先摆出这 ${R.vessels.length} 只碗</div><ul class="check-list">`
      + R.vessels.map((v,idx)=>checkItem('v'+idx, `<strong>${v.name}</strong> — <span style="color:var(--ink-2)">${v.use}</span>`)).join('')
      + `</ul></div>`;
  }
  if(R.tools && R.tools.length){
    left += `<div class="card"><div class="eyebrow">器具与锅具</div><ul class="check-list">`
      + R.tools.map((t,idx)=>checkItem('t'+idx, t)).join('')
      + `</ul></div>`;
  }
  $('prep-left').innerHTML = left;

  let right = '';
  if(R.ingredients && R.ingredients.length){
    right += `<div class="card"><div class="eyebrow">食材全部拿出台面</div><ul class="check-list">`
      + R.ingredients.map((g,idx)=>checkItem('g'+idx, g)).join('')
      + `</ul></div>`;
  }
  $('prep-right').innerHTML = right;
  updatePrepCount();
};

function checkItem(key, html){
  const ck = prepChecks[key] ? 'checked' : '';
  return `<li class="check-row ${ck}" data-ck="${key}" onclick="toggleCheck('${key}', this)">
    <span class="check-box">${ck?'✓':''}</span><span>${html}</span>
  </li>`;
}
window.toggleCheck = function(key, el){
  prepChecks[key] = !prepChecks[key];
  el.classList.toggle('checked', prepChecks[key]);
  el.querySelector('.check-box').textContent = prepChecks[key] ? '✓' : '';
  updatePrepCount();
};
function updatePrepCount(){
  const all = document.querySelectorAll('#pg-prep [data-ck]').length;
  const done = Object.values(prepChecks).filter(Boolean).length;
  $('prep-count').textContent = '已备齐 ' + done + ' / ' + all;
}

// ── 3. 称主料页 ──
window.goMain = function(){
  show('pg-main');
  $('mh-tag').textContent = '主料 · ' + (R.base.vessel || '主容器');
  $('mh-title').textContent = '放入 ' + R.base.name;
  $('mh-sub').textContent = R.base.hint || ('参考量 ' + R.base.amount + R.base.unit + '，放多放少都会自动重算整份配方');
  if($('manual-base-input')){
    $('manual-base-input').placeholder = String(R.base.amount);
    $('manual-base-input').value = detectedBaseW > 5 ? String(detectedBaseW) : '';
  }
  if($('manual-base-unit')) $('manual-base-unit').textContent = R.base.unit || 'g';
  if($('btn-main-tare')) $('btn-main-tare').classList.toggle('hidden', STANDALONE);
  renderVariantPicker('main-variants');
  updMain();
  speakMain();
};
window.onManualBase = function(val){
  const n = parseFloat(val);
  if(n > 5){
    detectedBaseW = Math.round(n * 10) / 10;
    bw = detectedBaseW;
  } else {
    detectedBaseW = 0;
    bw = 0;
  }
  updMain();
};
window.resetMainWeight = function(){
  detectedBaseW = 0;
  bw = 0;
  if($('manual-base-input')) $('manual-base-input').value = '';
  doTare();
  updMain();
};
window.speakMain = function(){
  const minNote = R.base.minAmount ? ('，最低建议' + R.base.minAmount + R.base.unit) : '';
  speak('把' + (R.base.vessel || '碗') + '放上秤归零，倒入' + R.base.name + '，参考量' + R.base.amount + R.base.unit + minNote);
};
window.useDefaultBase = function(){
  bw = R.base.amount;
  detectedBaseW = R.base.amount;
  goBowls();
};

function updMain(){
  const w = STANDALONE ? 0 : currentW();
  if(w > 5){
    detectedBaseW = w;
  }
  const activeW = w > 5 ? w : detectedBaseW;
  const refW = activeW > 5 ? activeW : R.base.amount;
  bw = activeW > 5 ? activeW : 0;
  $('wm').innerHTML = (STANDALONE ? refW : w).toFixed(1) + '<span class="weight-unit">' + (R.base.unit || 'g') + '</span>';

  const minAmt = R.base.minAmount || 0;
  const belowMin = activeW > 5 && minAmt > 0 && activeW < minAmt;
  const warnEl = $('min-warn');

  if(activeW > 5){
    if(w <= 5){
      $('ms').textContent = '已记住刚才称的 ' + activeW.toFixed(1) + 'g（端走盆也不会丢失），右侧已按此比例重算';
    } else {
      $('ms').textContent = '已检测到 ' + activeW.toFixed(1) + 'g，右侧已按此比例实时重算';
    }
    $('ms').className = 'status-text ' + (belowMin ? 'over' : 'ok');
  } else {
    $('ms').textContent = '等待放入主料（下方暂按参考量 ' + R.base.amount + R.base.unit + ' 预览）';
    $('ms').className = 'status-text';
  }

  if(belowMin){
    const needMore = (minAmt - activeW).toFixed(1);
    let extra = '';
    if(R.discrete && R.discrete.length){
      const d = R.discrete[0];
      const eggG = Math.round((d.gramEach || 50) * (activeW / d.perBase));
      extra = `；若坚持按 ${activeW.toFixed(1)}g 做，请把${d.name}打散只取约 <strong>${eggG}g</strong> 蛋液`;
    }
    warnEl.innerHTML = `<strong>当前 ${activeW.toFixed(1)}g 低于最低起做量（${minAmt}${R.base.unit}）</strong><br>${R.base.minReason || ''}。建议再补 <strong>${needMore}${R.base.unit}</strong> ${R.base.name}${extra}。`;
    warnEl.classList.remove('hidden');
  } else {
    warnEl.classList.add('hidden');
  }

  const lockBtn = $('btn-lock-main');
  if(activeW > 5){
    lockBtn.textContent = belowMin
      ? `仍按 ${activeW.toFixed(1)}g 锁定（低于 ${minAmt}g 需拆蛋液）→`
      : `锁定 ${activeW.toFixed(1)}${R.base.unit}，开始分碗称量 →`;
  } else {
    lockBtn.textContent = `按参考量 ${R.base.amount}${R.base.unit} 开始分碗称量 →`;
  }

  if(R.yield){
    const est = Math.max(1, Math.round(R.yield.baseCount * (refW / R.base.amount) * 10) / 10);
    $('yield-badge').textContent = '预计约 ' + est + ' ' + R.yield.unit;
  } else {
    $('yield-badge').textContent = refW.toFixed(0) + R.base.unit + ' 基准';
  }

  let html = '';
  if(R.discrete && R.discrete.length){
    html += `<div style="margin-bottom:12px;padding:8px 10px;border-radius:8px;background:var(--bg)"><div style="font-size:12px;font-weight:600;color:var(--ink-2);margin-bottom:4px">不可拆分食材（按当前 ${refW.toFixed(1)}${R.base.unit} 匹配）</div>`;
    R.discrete.forEach(d=>{
      const ratio = refW / d.perBase;
      let valTxt = '';
      if(d.minBase && refW < d.minBase){
        valTxt = `约 ${Math.round((d.gramEach||50)*ratio)}g 蛋液（不足1整${d.unit}）`;
      } else {
        const cnt = Math.max(1, Math.round(ratio));
        valTxt = `${cnt} ${d.unit}（整${d.unit}）`;
      }
      html += `<div style="display:flex;justify-content:space-between;gap:8px;font-size:14px">
        <span>${d.name}<span style="color:var(--ink-3);font-size:12px"> · ${d.note||''}</span></span>
        <span style="font-family:var(--mono);font-weight:600;white-space:nowrap">${valTxt}</span>
      </div>`;
    });
    html += `</div>`;
  }
  bowls.forEach((b, idx)=>{
    html += `<div style="margin-bottom:12px"><div style="font-size:12px;font-weight:600;color:var(--ink-2);margin-bottom:4px">${idx+1}. ${b.name}</div>`;
    b.items.forEach(item=>{
      const v = roundNice(refW * item.r);
      html += `<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px dashed var(--line);font-size:14px">
        <span>${item.name}${item.note?'<span style="color:var(--ink-3);font-size:12px"> · '+item.note+'</span>':''}</span>
        <span style="font-family:var(--mono);font-weight:600">${v} ${item.unit}</span>
      </div>`;
    });
    html += `</div>`;
  });
  $('ml').innerHTML = html;
}

// ── 4. 分碗称量页 ──
window.goBowls = function(){
  if(bw <= 5) bw = detectedBaseW > 5 ? detectedBaseW : R.base.amount;
  bi = 0; ii = 0; bowlReady = false;
  show('pg-s');
  renderBowlGate();
};

function renderBowlTabs(){
  $('bowl-tabs').innerHTML = bowls.map((b, idx)=>{
    const cls = idx < bi ? 'done' : idx === bi ? 'active' : '';
    return `<button class="bowl-tab ${cls}" onclick="jumpBowl(${idx})">${idx<bi?'✓ ':''}${b.name}</button>`;
  }).join('');
}
window.jumpBowl = function(idx){
  bi = idx; ii = 0; bowlReady = false;
  renderBowlGate();
};

function renderBowlGate(){
  const b = bowls[bi];
  $('sp').textContent = '分碗称量 · ' + b.name;
  renderBowlTabs();
  $('vessel-gate-wrap').classList.remove('hidden');
  $('weigh-wrap').classList.add('hidden');
  $('vg-tag').textContent = b.stepTag || ('碗 ' + (bi+1) + ' / ' + bowls.length);
  $('vg-name').textContent = '请放上：' + b.name;
  $('vg-inst').textContent = b.instruction || '放上容器后点击下方按钮归零开始';
  $('vg-preview').innerHTML = b.items.map(it=>`
    <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:14px">
      <span>${it.name}</span>
      <span style="font-family:var(--mono);font-weight:600">${calcVal(it)} ${it.unit}</span>
    </div>
  `).join('');
  speak('请放上' + b.name + '，放好后点归零开始');
}

window.confirmVessel = function(){
  bowlReady = true;
  ii = 0;
  $('vessel-gate-wrap').classList.add('hidden');
  $('weigh-wrap').classList.remove('hidden');
  doTare();
  renderCurItem();
};

function renderCurItem(){
  const b = bowls[bi], item = b.items[ii];
  const val = calcVal(item);
  autoHoldStart = 0;
  autoAdvancedLock = false;

  $('cur-bowl-label').textContent = b.name + ' · 第 ' + (ii+1) + ' / ' + b.items.length + ' 项';
  $('cur-item-name').textContent = '加入 ' + item.name;
  $('cur-item-note').textContent = item.note || '';
  $('wst').innerHTML = `目标 <strong>${val.toFixed(1)} ${item.unit}</strong>`;

  $('item-pills').innerHTML = b.items.map((it, idx)=>{
    const cls = idx < ii ? 'done' : idx === ii ? 'active' : '';
    return `<span class="pill ${cls}" onclick="jumpItem(${idx})">${idx<ii?'✓ ':''}${it.name} ${calcVal(it)}${it.unit}</span>`;
  }).join('');

  // 如果这一碗有后续动作（如白脱奶静置），展示便捷触发按钮
  const box = $('bowl-after-box');
  if(b.afterAction){
    box.innerHTML = `<div style="background:var(--bg);padding:12px 14px;border-radius:10px;font-size:13px">
      <div style="font-weight:600;margin-bottom:4px">本碗称完后</div>
      <div style="color:var(--ink-2)">${b.afterAction.text}</div>
      ${b.afterAction.timer ? `<button class="btn btn-sm btn-accent" style="margin-top:8px" onclick="startFloatTimer('${b.afterAction.timerLabel}', ${b.afterAction.timer})">启动 ${Math.round(b.afterAction.timer/60)} 分钟并行计时</button>` : ''}
    </div>`;
  } else {
    box.innerHTML = '';
  }

  const isLastOfBowl = ii === b.items.length - 1;
  const isLastBowl = bi === bowls.length - 1;
  $('bsn').textContent = isLastOfBowl
    ? (isLastBowl ? '全部称完，去开火 →' : '本碗完成，换下一碗 →')
    : '好了，自动归零下一项 →';

  speakCurItem();
  updWeigh();
}

window.jumpItem = function(idx){
  ii = idx;
  doTare();
  renderCurItem();
};

window.speakCurItem = function(){
  const item = bowls[bi].items[ii];
  speak('加入' + item.name + '，' + calcVal(item) + (item.unit==='ml'?'毫升':'克'));
};

function updWeigh(){
  const b = bowls[bi];
  if(!b || ii >= b.items.length) return;
  const item = b.items[ii];
  const target = calcVal(item);
  if(STANDALONE){
    $('ws2').innerHTML = target.toFixed(1) + '<span class="weight-unit">' + item.unit + '</span>';
    $('wst').innerHTML = '用你的厨房秤称够上面克重，放好点右侧按钮';
    $('sb').style.width = '100%';
    $('sb').style.background = 'var(--ok)';
    $('scale-card').className = 'scale-panel';
    $('wss').className = 'status-text';
    $('wss').textContent = item.note || '称好后点“好了，下一项”继续';
    return;
  }
  const w = currentW();

  $('ws2').innerHTML = w.toFixed(1) + '<span class="weight-unit">g</span>';
  const pct = target > 0 ? Math.min(Math.max(w / target * 100, 0), 100) : 0;
  const tol = Math.max(target * 0.05, 0.5); // 兼容旧秤 0.5g 步进
  const ok = w > 0 && Math.abs(w - target) <= tol;
  const over = w > target + tol;

  const card = $('scale-card'), bar = $('sb'), st = $('wss');
  bar.style.width = pct + '%';
  card.className = 'scale-panel' + (ok ? ' is-ok' : over ? ' is-over' : '');

  if(ok){
    bar.style.background = 'var(--ok)';
    st.className = 'status-text ok';
    if(autoAdvance && !item.small){
      if(!autoHoldStart) autoHoldStart = Date.now();
      const held = Date.now() - autoHoldStart;
      const remain = Math.max(0, (1800 - held)/1000).toFixed(1);
      st.textContent = '已到位 · ' + remain + 's 后自动归零进入下一项';
      if(held >= 1800 && !autoAdvancedLock){
        autoAdvancedLock = true;
        beep('done');
        nextItem();
      }
    } else {
      st.textContent = '已到位，点右侧按钮继续';
    }
  } else if(over){
    autoHoldStart = 0;
    bar.style.background = 'var(--warn)';
    st.className = 'status-text over';
    st.textContent = '略多 ' + (w - target).toFixed(1) + ' ' + item.unit;
  } else {
    autoHoldStart = 0;
    bar.style.background = 'var(--accent)';
    st.className = 'status-text';
    st.textContent = w <= 0
      ? (item.small ? '小克重可按平勺放入后直接点“好了”' : '等待倒入，还差 ' + target.toFixed(1) + ' ' + item.unit)
      : '还差 ' + (target - w).toFixed(1) + ' ' + item.unit;
  }
}

window.toggleAuto = function(){
  autoAdvance = !autoAdvance;
  $('sw-auto').classList.toggle('on', autoAdvance);
};

window.nextItem = function(){
  const b = bowls[bi];
  if(ii < b.items.length - 1){
    ii++;
    doTare(); // 同碗连续称，自动归零
    renderCurItem();
  } else {
    // 若该碗有静置计时，顺手自动帮用户启动并行计时！
    if(b.afterAction && b.afterAction.timer){
      startFloatTimer(b.afterAction.timerLabel, b.afterAction.timer);
    }
    if(bi < bowls.length - 1){
      bi++; ii = 0; bowlReady = false;
      renderBowlGate();
    } else {
      goCook();
    }
  }
};

window.goCookDirect = function(){
  if(bw <= 5) bw = detectedBaseW > 5 ? detectedBaseW : R.base.amount;
  goCook();
};

// ── 5. 开火指挥页 ──
window.goCook = function(){
  ci = 0; paused = false; tmrR = false;
  panBatch = 1;
  panPerBatch = (R.batchLoop && R.batchLoop.defaultPerPan) || 1;
  panWaitingNext = false;
  show('pg-cook');
  startCookStep();
};

function renderBatchBar(){
  const bar = $('batch-bar');
  if(!R || !R.batchLoop){
    bar.classList.add('hidden');
    return;
  }
  bar.classList.remove('hidden');
  const totalCount = calcTotalYieldCount();
  const totalBatches = calcTotalBatches();
  if(panBatch > totalBatches) panBatch = totalBatches;
  $('batch-badge').textContent = inBatchLoop(ci) || panWaitingNext
    ? `第 ${panBatch} / ${totalBatches} 锅`
    : `预计共 ${totalBatches} 锅`;
  $('batch-meta').textContent = `按 ${(bw>0?bw:R.base.amount).toFixed(0)}${R.base.unit}${R.base.name} 估算约 ${totalCount} ${R.batchLoop.unit||'个'}`;
  const opts = R.batchLoop.perPanOptions || [1,2,3];
  $('batch-per-opts').innerHTML = `<span class="meta">每锅煎</span>` + opts.map(n=>`
    <button class="bowl-tab ${panPerBatch===n?'active':''}" onclick="setPerBatch(${n})">${n} ${R.batchLoop.unit||'个'}</button>
  `).join('');
}

window.setPerBatch = function(n){
  panPerBatch = n;
  renderBatchBar();
  if(panWaitingNext) renderBatchNextCard();
};

function showBatchNextCard(){
  panWaitingNext = true;
  tmrR = false;
  $('step-hero-box').classList.add('hidden');
  $('tb').classList.add('hidden');
  $('batch-next-box').classList.remove('hidden');
  renderBatchBar();
  renderBatchNextCard();
  const bl = R.batchLoop;
  const totalBatches = calcTotalBatches();
  const spk = (bl.nextSpeak || '第{done}锅出锅，准备第{next}锅')
    .replace('{done}', panBatch)
    .replace('{total}', totalBatches)
    .replace('{next}', panBatch + 1);
  speak(spk);
}

function renderBatchNextCard(){
  const bl = R.batchLoop;
  const totalBatches = calcTotalBatches();
  const firstT = R.cook[bl.start].timer || 120;
  $('bn-tag').textContent = `第 ${panBatch} / ${totalBatches} 锅已完成`;
  $('bn-title').textContent = (bl.nextTitle || '第 {done} / {total} 锅出锅 · 准备第 {next} 锅')
    .replace('{done}', panBatch)
    .replace('{total}', totalBatches)
    .replace('{next}', panBatch + 1);
  $('bn-detail').textContent = bl.nextDetail || '盛出后舀入下一锅面糊，点下方按钮直接跳回第一面重新计时。';
  $('bn-go').textContent = `第 ${panBatch + 1} 锅已下锅，跳回 ${fmtTime(firstT)} 计时 →`;
}

window.startNextBatch = function(){
  panWaitingNext = false;
  panBatch++;
  ci = R.batchLoop.start;
  $('batch-next-box').classList.add('hidden');
  $('step-hero-box').classList.remove('hidden');
  startCookStep(true); // 立刻开始计时，不拖延
};

window.finishBatchEarly = function(){
  panWaitingNext = false;
  $('batch-next-box').classList.add('hidden');
  $('step-hero-box').classList.remove('hidden');
  ci = Math.min(R.cook.length - 1, R.batchLoop.end + 1);
  startCookStep();
};

function startCookStep(immediateTimer){
  panWaitingNext = false;
  $('batch-next-box').classList.add('hidden');
  $('step-hero-box').classList.remove('hidden');
  renderBatchBar();

  const s = R.cook[ci];
  const batchPrefix = inBatchLoop(ci) ? `第 ${panBatch}/${calcTotalBatches()} 锅 · ` : '';
  $('cp2').textContent = R.name + ' · ' + batchPrefix + '第 ' + (ci+1) + ' / ' + R.cook.length + ' 步';
  $('cb2').style.width = ((ci+1) / R.cook.length * 100) + '%';
  $('cl2').textContent = batchPrefix + (s.label || ('STEP ' + (ci+1)));
  $('cs2').textContent = '第 ' + (ci+1) + ' 步';
  $('ctt').textContent = s.text;
  $('cdetail').textContent = s.detail || '';
  let visualHtml = renderVisual(s.visual, s.fire);
  if(s.floatTimer && s.floatTimer.sec){
    const mins = Math.round(s.floatTimer.sec / 60);
    visualHtml += `<div style="margin-top:12px;padding:12px 14px;border-radius:10px;background:var(--accent-soft);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <div style="font-size:13px;color:var(--ink)"><strong>并行计时：</strong>点右侧挂在页面顶部倒数 ${mins} 分钟，然后立刻点“下一步”去切菜备餐（点下一步也会自动启动）</div>
      <button class="btn btn-sm btn-accent" onclick="startFloatTimer('${s.floatTimer.label}', ${s.floatTimer.sec})">挂起 ${mins} 分钟计时</button>
    </div>`;
  }
  $('fd').innerHTML = visualHtml;

  if(s.timer > 0){
    $('tb').classList.remove('hidden');
    $('tl2').textContent = batchPrefix + (s.label || '本步计时');
    tmr = s.timer; tmrT = s.timer; tmrR = false; paused = false;
    $('bpp').textContent = '暂停计时';
    $('tn2').textContent = fmtTime(tmr);
    $('tn2').className = 'timer-big';
    $('tb2').style.width = '100%';
    const delayMs = immediateTimer ? 200 : 2000;
    const stepToken = ci + '-' + panBatch + '-' + Date.now();
    window._curStepToken = stepToken;
    setTimeout(()=>{
      if(window._curStepToken === stepToken && !paused && !panWaitingNext && $('pg-cook').classList.contains('active')){
        tmrR = true; tickCook();
      }
    }, delayMs);
  } else {
    $('tb').classList.add('hidden');
    tmrR = false;
  }

  $('csl').innerHTML = R.cook.map((x, idx)=>{
    const cls = idx < ci ? 'done' : idx === ci ? 'active' : '';
    const loopTag = inBatchLoop(idx) ? ' ↻' : '';
    return `<div class="step-row ${cls}" onclick="jC(${idx})">
      <span class="step-num">${idx<ci?'✓':(idx+1)}</span>
      <span>${x.text}${loopTag}</span>
    </div>`;
  }).join('');

  speak(batchPrefix + (s.speak || s.text));
}

function advanceCook(){
  tmrR = false;
  if(panWaitingNext){
    startNextBatch();
    return;
  }
  const curS = R && R.cook && R.cook[ci];
  if(curS && curS.floatTimer && curS.floatTimer.sec){
    startFloatTimer(curS.floatTimer.label, curS.floatTimer.sec);
  }
  if(R.batchLoop && ci === R.batchLoop.end && panBatch < calcTotalBatches()){
    showBatchNextCard();
    return;
  }
  if(ci < R.cook.length - 1){
    ci++;
    startCookStep();
  } else {
    finishCook();
  }
}

function tickCook(){
  if(!tmrR || paused || panWaitingNext) return;
  if(tmr > 0){
    tmr--;
    $('tn2').textContent = fmtTime(tmr);
    $('tb2').style.width = (tmr / tmrT * 100) + '%';
    $('tn2').className = 'timer-big' + (tmr <= 10 ? ' urgent' : '');
    if(tmr === 5){
      beep('warn');
      if(R.batchLoop && ci === R.batchLoop.end){
        speak(panBatch < calcTotalBatches() ? '还有5秒，准备出锅' : '还有5秒，最后一锅准备出锅');
      } else if(ci < R.cook.length - 1){
        speak('还有5秒，准备下一步');
      }
    }
    setTimeout(tickCook, 1000);
  } else {
    tmrR = false;
    beep('done');
    advanceCook();
  }
}

function finishCook(){
  tmrR = false;
  panWaitingNext = false;
  speak(R.name + '做好了，开吃吧');
  $('dn').textContent = R.name;
  show('pg-done');
}

window.speakStep = function(){
  if(panWaitingNext){
    const bl = R.batchLoop;
    speak((bl.nextSpeak || '准备下一锅').replace('{done}', panBatch).replace('{next}', panBatch+1));
    return;
  }
  if(R && R.cook[ci]) speak(R.cook[ci].speak || R.cook[ci].text);
};
window.cN = function(){ advanceCook(); };
window.cP = function(){
  tmrR = false;
  if(panWaitingNext){
    panWaitingNext = false;
    ci = R.batchLoop.end;
    startCookStep();
    return;
  }
  if(R.batchLoop && ci === R.batchLoop.start && panBatch > 1){
    panBatch--;
    ci = R.batchLoop.end;
    startCookStep();
    return;
  }
  if(ci > 0){ ci--; startCookStep(); }
};
window.jC = function(i){ tmrR = false; panWaitingNext = false; ci = i; startCookStep(); };
window.tP = function(){
  paused = !paused;
  $('bpp').textContent = paused ? '继续计时' : '暂停计时';
  if(!paused && tmr > 0){ tmrR = true; tickCook(); }
};
window.addMin = function(){
  tmr += 60; tmrT = Math.max(tmrT, tmr);
  $('tn2').textContent = fmtTime(tmr);
  $('tb2').style.width = (tmr / tmrT * 100) + '%';
};

// ── 免手短口令 + 蓝牙单键 / 键盘支持 ──
window.toggleVoice = function(){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR){ alert('当前浏览器不支持语音识别，可用蓝牙单键或空格键翻步'); return; }
  voiceOn = !voiceOn;
  $('btn-voice').textContent = voiceOn ? '免手口令：开' : '免手口令：关';
  $('btn-voice').classList.toggle('btn-ok', voiceOn);
  if(voiceOn){
    recognition = new SR();
    recognition.lang = 'zh-CN';
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = e => {
      const txt = e.results[e.results.length - 1][0].transcript;
      if(/下一|好了|继续走/.test(txt)) cN();
      else if(/上一|回去/.test(txt)) cP();
      else if(/暂停|停一下/.test(txt)){ if(!paused) tP(); }
      else if(/继续|开始/.test(txt)){ if(paused) tP(); }
      else if(/再说|重播|听不清/.test(txt)) speakStep();
      else if(/加一分钟|多一分/.test(txt)) addMin();
    };
    recognition.onend = () => { if(voiceOn) try{ recognition.start(); }catch(e){} };
    try{ recognition.start(); }catch(e){}
  } else if(recognition){
    try{ recognition.stop(); }catch(e){}
  }
};

document.addEventListener('keydown', e => {
  if(!$('pg-cook').classList.contains('active')) return;
  if(e.code === 'Space' || e.code === 'ArrowRight' || e.code === 'Enter'){ e.preventDefault(); cN(); }
  else if(e.code === 'ArrowLeft'){ e.preventDefault(); cP(); }
});

// ── 启动加载 ──
async function loadRecipes(){
  try{
    const r = await fetch(RECIPE_URL + '?t=' + Date.now());
    recipes = await r.json();
  }catch(e){
    recipes = [];
  }
  goHome();
}

loadRecipes();
poll();
})();
