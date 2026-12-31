// ═══════════════════════════════════════════════════════════════════════
// Kitchen OS v1 — 独立常驻厨房中枢 · 泰摩 Basic 3 蓝牙适配 · 多菜复合备餐 · 冰箱库存
// · 彻底脱离电子秤电源独立运行（秤休眠/关机不影响网页）
// · 支持 Mac 本地常驻服务 (port 8300 -> /api/state, /api/scale) 与 GitHub Pages 静态双栖
// · 底层数据结构面向未来家用机器人（leadTasks / zone / robotAction）与空间屏展示
// ═══════════════════════════════════════════════════════════════════════

(function(){
const DEMO = Boolean(window.LOCAL_DEMO);
const RECIPE_URL = window.RECIPE_URL || './recipes.json';
const API_BASE = window.SCALE_ORIGIN || '';
const IS_LOCAL_HUB = (location.port === '8300' || location.hostname === '127.0.0.1' || location.hostname === 'localhost' || /^192\.168\./.test(location.hostname)) && !window.STANDALONE_ONLY;
const STORAGE_KEY = 'kitchen_os_state_v1';

// ── 默认本地状态（静态版兜底；本地 8300 服务优先读 kitchen_state.json）──
const DEFAULT_STATE = {
  version: 1,
  tasteProfile: { defaultMode: 'light', notes: '口味清淡、少油少盐、按最小起做量算' },
  inventory: [
    {id:'inv-beef',name:'冷冻牛肉',zone:'冷冻室',location:'冷冻第二层',qty:400,unit:'g',minQty:200,note:'提前12-24h移冷藏，或冷水浴60-90m'},
    {id:'inv-raspberry',name:'冷冻树莓',zone:'冷冻室',location:'冷冻第一层',qty:300,unit:'g',minQty:200,note:'熬树莓果酱主料'},
    {id:'inv-peas',name:'青豆',zone:'冷冻室',location:'冷冻第一层',qty:200,unit:'g',minQty:100,note:'煮饭时顺手焯1.5分钟'},
    {id:'inv-lapcheong',name:'广式腊肠',zone:'冷藏室',location:'冷藏中层',qty:200,unit:'g',minQty:100,note:'约4根'},
    {id:'inv-mushroom',name:'鲜香菇',zone:'冷藏室',location:'冷藏蔬果抽屉',qty:150,unit:'g',minQty:80,note:'易熟切片即可'},
    {id:'inv-carrot',name:'胡萝卜',zone:'冷藏室',location:'冷藏蔬果抽屉',qty:200,unit:'g',minQty:100,note:'切小丁与青豆同焯'},
    {id:'inv-yogurt',name:'无糖酸奶',zone:'冷藏室',location:'冷藏上层',qty:500,unit:'g',minQty:200,note:'自制酸奶'},
    {id:'inv-milk',name:'全脂牛奶',zone:'冷藏室',location:'冷藏门架',qty:800,unit:'ml',minQty:300,note:'做酸奶/松饼白脱奶'},
    {id:'inv-egg',name:'鸡蛋',zone:'冷藏室',location:'冷藏蛋架',qty:8,unit:'个',minQty:4,note:'松饼不可拆分项'},
    {id:'inv-butter',name:'无盐黄油',zone:'冷藏室',location:'冷藏上层',qty:150,unit:'g',minQty:50,note:'松饼用'},
    {id:'inv-jam',name:'自制树莓百香果酱',zone:'冷藏室',location:'冷藏上层',qty:180,unit:'g',minQty:50,note:'冷藏7-10天内吃完'},
    {id:'inv-passionfruit',name:'百香果',zone:'冷藏室',location:'冷藏蔬果抽屉',qty:4,unit:'个',minQty:2,note:'配酸奶/果酱增酸果胶'},
    {id:'inv-blueberry',name:'新鲜蓝莓',zone:'冷藏室',location:'冷藏蔬果抽屉',qty:125,unit:'g',minQty:60,note:'配酸奶碗或果酱整粒'},
    {id:'inv-japonica',name:'粳米',zone:'常温干货',location:'米桶',qty:1500,unit:'g',minQty:500,note:'煲仔饭配白藜麦控水防粘'},
    {id:'inv-quinoa',name:'纯白藜麦',zone:'常温干货',location:'干货柜中层',qty:300,unit:'g',minQty:100,note:'12分钟快熟，配粳米破黏'},
    {id:'inv-flour',name:'低筋面粉',zone:'常温干货',location:'干货柜上层',qty:500,unit:'g',minQty:200,note:'美式松饼主料'},
    {id:'inv-nuts',name:'核桃仁 + 碧根果',zone:'常温干货',location:'零食密封罐',qty:250,unit:'g',minQty:80,note:'配酸奶碗健康坚果'},
    {id:'inv-simiao',name:'增城丝苗米',zone:'常温干货',location:'米桶旁',qty:0,unit:'g',minQty:500,note:'待补货：煲仔饭最稳籼米'},
    {id:'inv-chia',name:'白奇亚籽',zone:'常温干货',location:'干货柜中层',qty:0,unit:'g',minQty:100,note:'待补货：低低糖5%果酱用'},
    {id:'inv-acv',name:'苹果醋',zone:'调料架',location:'灶台左侧调料架',qty:350,unit:'ml',minQty:100,note:'松饼/油醋汁/腌菜/气泡水消耗'},
    {id:'inv-soy',name:'日式酱油 / 生抽',zone:'调料架',location:'灶台左侧调料架',qty:400,unit:'ml',minQty:100,note:'日常主力酱油'},
    {id:'inv-darksoy',name:'老抽',zone:'调料架',location:'灶台左侧调料架',qty:200,unit:'ml',minQty:50,note:'少量上色'},
    {id:'inv-oyster',name:'蚝油',zone:'冷藏室',location:'冷藏门架',qty:250,unit:'g',minQty:80,note:'开封冷藏防霉'},
    {id:'inv-oil',name:'山茶油',zone:'调料架',location:'灶台右侧油壶',qty:600,unit:'ml',minQty:200,note:'日常主力食用油'},
    {id:'inv-sugar',name:'白糖 / 冰糖',zone:'调料架',location:'调料罐',qty:300,unit:'g',minQty:100,note:'少量提鲜'},
    {id:'inv-salt',name:'海盐',zone:'调料架',location:'调料罐',qty:200,unit:'g',minQty:50,note:'少盐提味'},
    {id:'inv-baking',name:'泡打粉 + 小苏打',zone:'调料架',location:'烘焙小盒',qty:80,unit:'g',minQty:20,note:'松饼膨松剂'}
  ],
  appliances: [
    {id:'app-scale',name:'泰摩黑镜 Basic 3 蓝牙秤',kind:'sensor',slots:1,status:'支持 Web Bluetooth / Mac 自动桥接',location:'备餐台',protocol:'timemore-ble-fff0'},
    {id:'app-claypot',name:'2L 带盖砂锅',kind:'cookware',slots:1,status:'可用',location:'橱柜下层',note:'煲仔饭最小100g生米起'},
    {id:'app-pan',name:'不粘平底锅',kind:'cookware',slots:1,status:'可用',location:'灶台挂架',note:'煎松饼/外煎牛肉'},
    {id:'app-pot',name:'小奶锅',kind:'cookware',slots:1,status:'可用',location:'灶台',note:'并行焯水复用'},
    {id:'app-micro',name:'微波炉',kind:'appliance',slots:1,status:'可用',location:'台面',note:'化糖/热牛奶/复热冻饭'},
    {id:'app-oven',name:'烤箱',kind:'appliance',slots:1,status:'可用',location:'厨具区'},
    {id:'app-steamer',name:'蒸箱',kind:'appliance',slots:1,status:'可用',location:'厨具区'},
    {id:'app-airfryer',name:'空气炸锅',kind:'appliance',slots:1,status:'可用',location:'厨具区'}
  ],
  mealPlan: { targetTime: '18:30', items: [] }
};

// ── 注入样式（高明度暖白底 · 极细结构线 · 单一克制跳色 · 零暗黑）──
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
  min-height:100vh;
  line-height:1.5;
  -webkit-font-smoothing:antialiased;
}
button{font-family:inherit;cursor:pointer;border:none;background:none;color:inherit}
input,select{font-family:inherit}

/* 顶部全局并行计时条 */
#float-timers{
  position:sticky;top:0;z-index:80;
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

/* 全局顶栏导航 */
#os-header{
  position:sticky;top:0;z-index:60;
  background:rgba(244,243,238,0.92);
  backdrop-filter:blur(10px);
  border-bottom:1px solid var(--line);
}
.os-header-inner{
  max-width:1120px;margin:0 auto;padding:12px 18px;
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
}
.brand{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:600;letter-spacing:0.04em}
.nav-tabs{display:flex;gap:4px;background:var(--surface-2);padding:3px;border-radius:10px}
.nav-tab{
  padding:6px 13px;border-radius:8px;font-size:13px;font-weight:500;color:var(--ink-2);
  display:inline-flex;align-items:center;gap:6px;transition:all .14s;
}
.nav-tab.active{background:var(--surface);color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,0.06)}
.nav-badge{
  font-family:var(--mono);font-size:11px;padding:0 6px;border-radius:99px;
  background:var(--accent);color:#fff;font-weight:600;
}
.scale-pill{
  display:inline-flex;align-items:center;gap:8px;
  padding:6px 12px;border-radius:999px;font-size:12px;font-weight:500;
  background:var(--surface);border:1px solid var(--line-strong);
  transition:border-color .15s;
}
.scale-pill:hover{border-color:var(--ink)}
.dot{width:8px;height:8px;border-radius:50%;background:var(--ink-3);display:inline-block}
.dot.online{background:var(--ok)}
.dot.sleep{background:var(--accent)}

/* 页面容器 */
.page{display:none;max-width:1120px;margin:0 auto;padding:18px 18px 96px}
.page.active{display:block}
@media (min-width:820px){
  .page{padding:22px 28px 96px}
  .os-header-inner{padding:12px 28px}
}

.topbar{
  display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding-bottom:14px;border-bottom:1px solid var(--line);margin-bottom:20px;flex-wrap:wrap;
}
.meta{font-size:12px;color:var(--ink-3);font-variant-numeric:tabular-nums}
.eyebrow{
  font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;
  color:var(--ink-3);margin-bottom:10px;
}
.title-lg{font-size:22px;font-weight:600;letter-spacing:-0.01em;line-height:1.25}
.title-md{font-size:17px;font-weight:600;line-height:1.35}

/* 按钮体系 */
.btn{
  display:inline-flex;align-items:center;justify-content:center;gap:6px;
  height:40px;padding:0 15px;border-radius:10px;
  font-size:13.5px;font-weight:500;
  background:var(--surface);border:1px solid var(--line-strong);color:var(--ink);
  transition:background .15s,border-color .15s,transform .08s;
}
.btn:active{transform:scale(.98)}
.btn-sm{height:32px;padding:0 11px;font-size:12.5px;border-radius:8px}
.btn-xs{height:28px;padding:0 9px;font-size:12px;border-radius:7px}
.btn-primary{background:var(--ink);border-color:var(--ink);color:#fff}
.btn-accent{background:var(--accent);border-color:var(--accent);color:#fff}
.btn-ok{background:var(--ok);border-color:var(--ok);color:#fff}
.btn-ghost{background:transparent;border-color:transparent;color:var(--ink-2)}
.btn-block{width:100%;height:46px;font-size:15px}

/* 卡片与栅格 */
.card{
  background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:18px;
}
.grid-2{display:grid;grid-template-columns:1fr;gap:16px}
@media (min-width:820px){
  .grid-2{grid-template-columns:1.05fr 1fr;gap:22px;align-items:start}
  .grid-cook{grid-template-columns:1.25fr 0.9fr}
  .grid-discover{grid-template-columns:300px 1fr;gap:22px;align-items:start}
}

/* 口味双轨切换条 */
.flavor-seg{
  display:inline-flex;background:var(--surface-2);padding:3px;border-radius:9px;gap:2px;
}
.flavor-btn{
  padding:5px 11px;border-radius:7px;font-size:12px;font-weight:500;color:var(--ink-2);
}
.flavor-btn.active{background:var(--surface);color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,0.06)}
.flavor-btn.active.light{color:var(--ok)}
.flavor-btn.active.orig{color:var(--accent)}

/* 筛选面板与多食材芯片 */
.search-wrap{position:relative;margin-bottom:12px}
.search-input{
  width:100%;height:40px;padding:0 36px 0 13px;
  border-radius:10px;border:1px solid var(--line-strong);
  background:var(--surface);color:var(--ink);font-size:14px;outline:none;
}
.search-input:focus{border-color:var(--ink)}
.search-clear{
  position:absolute;right:7px;top:50%;transform:translateY(-50%);
  width:24px;height:24px;border-radius:50%;background:var(--surface-2);color:var(--ink-2);font-size:14px;
  display:flex;align-items:center;justify-content:center;
}
.cat-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.cat-tab{
  font-size:12.5px;padding:6px 12px;border-radius:99px;
  border:1px solid var(--line);background:var(--surface);color:var(--ink-2);
}
.cat-tab.active{background:var(--ink);border-color:var(--ink);color:#fff;font-weight:500}
.chip-pool{display:flex;gap:6px;flex-wrap:wrap}
.q-chip{
  font-size:12px;padding:4px 10px;border-radius:99px;
  background:var(--surface-2);color:var(--ink-2);border:1px solid transparent;
}
.q-chip.active{background:var(--accent-soft);color:var(--accent);border-color:var(--accent);font-weight:500}
.q-chip.in-fridge{border-color:#C6DDD4}

/* 食谱卡片 */
.recipe-grid{display:grid;grid-template-columns:1fr;gap:12px}
@media (min-width:680px){.recipe-grid{grid-template-columns:1fr 1fr}}
.recipe-card{
  background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);
  padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;
  transition:border-color .15s;
}
.recipe-card:hover{border-color:var(--ink)}
.recipe-card.ready{border-color:#B5D6CA}
.tag{
  display:inline-block;font-size:11px;padding:2px 8px;border-radius:99px;
  background:var(--surface-2);color:var(--ink-2);font-weight:500;
}
.tag-accent{background:var(--accent-soft);color:var(--accent)}
.tag-ok{background:var(--ok-soft);color:var(--ok)}
.tag-warn{background:var(--warn-soft);color:var(--warn)}

/* 冰箱库存列表 */
.inv-row{
  display:grid;grid-template-columns:1fr auto auto;gap:10px;align-items:center;
  padding:10px 0;border-bottom:1px solid var(--line);
}
.inv-row:last-child{border-bottom:none}
.qty-ctrl{display:inline-flex;align-items:center;gap:6px}
.qty-val{font-family:var(--mono);font-size:14px;font-weight:600;min-width:56px;text-align:center}

/* 称重仪表盘与流程组件 */
.scale-panel{
  background:var(--surface);border:1px solid var(--line);border-radius:16px;
  padding:24px 20px 18px;text-align:center;
}
.scale-panel.is-ok{border-color:var(--ok);background:#FAFDFB}
.scale-panel.is-over{border-color:var(--warn);background:#FDF9F7}
.weight-readout{
  font-family:var(--mono);font-variant-numeric:tabular-nums;
  font-size:clamp(50px, 8vw, 78px);font-weight:400;letter-spacing:-0.03em;line-height:1;
  color:var(--ink);margin:10px 0 8px;
}
.weight-unit{font-size:20px;color:var(--ink-3);margin-left:4px}
.target-line{font-size:14px;color:var(--ink-2);font-variant-numeric:tabular-nums}
.target-line strong{color:var(--ink);font-weight:600}
.progress-track{height:5px;background:var(--surface-2);border-radius:99px;overflow:hidden;margin:14px 0 10px}
.progress-fill{height:100%;width:0%;background:var(--accent);border-radius:99px;transition:width .25s ease,background .2s ease}
.status-text{font-size:14px;font-weight:500;color:var(--ink-2);min-height:22px}
.status-text.ok{color:var(--ok)}
.status-text.over{color:var(--warn)}

.check-list{list-style:none;display:flex;flex-direction:column;gap:6px}
.check-row{
  display:flex;align-items:flex-start;gap:10px;padding:8px 10px;border-radius:8px;cursor:pointer;font-size:14px;
}
.check-row:hover{background:var(--bg)}
.check-row.checked{color:var(--ink-3);text-decoration:line-through}
.check-box{
  width:18px;height:18px;border-radius:5px;border:1.5px solid var(--line-strong);
  flex-shrink:0;margin-top:2px;display:flex;align-items:center;justify-content:center;background:#fff;
}
.check-row.checked .check-box{background:var(--ok);border-color:var(--ok);color:#fff}

.notice{
  background:var(--warn-soft);border-left:3px solid var(--warn);
  padding:10px 14px;border-radius:0 8px 8px 0;font-size:13px;color:var(--ink);margin-bottom:10px;
}
.notice-ok{background:var(--ok-soft);border-left-color:var(--ok)}

.bowl-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
.bowl-tab{
  font-size:12px;padding:6px 12px;border-radius:99px;border:1px solid var(--line);
  background:var(--surface);color:var(--ink-2);cursor:pointer;
}
.bowl-tab.active{background:var(--ink);border-color:var(--ink);color:#fff}
.bowl-tab.done{border-color:var(--ok);color:var(--ok);background:var(--ok-soft)}
.pill-list{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.pill{font-size:12px;padding:4px 10px;border-radius:99px;background:var(--surface-2);color:var(--ink-2);cursor:pointer}
.pill.active{background:var(--accent);color:#fff;font-weight:500}
.pill.done{background:var(--ok-soft);color:var(--ok)}
.vessel-gate{background:var(--surface);border:1.5px solid var(--ink);border-radius:16px;padding:26px 20px;text-align:center}

.step-hero{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:22px 20px}
.step-text{font-size:clamp(19px, 2.6vw, 24px);font-weight:600;line-height:1.4;margin:12px 0 10px}
.step-detail{font-size:14px;color:var(--ink-2);line-height:1.65}
.visual-box{
  margin-top:16px;padding:14px;border-radius:12px;background:var(--bg);
  display:flex;align-items:center;justify-content:space-between;gap:14px;
}
.timer-big{
  font-family:var(--mono);font-variant-numeric:tabular-nums;
  font-size:clamp(44px, 7vw, 66px);font-weight:400;line-height:1;color:var(--ink);text-align:center;margin:10px 0;
}
.timer-big.urgent{color:var(--accent)}
.step-row{display:flex;align-items:flex-start;gap:10px;padding:8px 10px;border-radius:8px;cursor:pointer;font-size:13px;color:var(--ink-2)}
.step-row:hover{background:var(--surface-2)}
.step-row.active{background:var(--surface);color:var(--ink);font-weight:500;border:1px solid var(--line)}
.step-row.done{opacity:.48}
.step-num{
  width:20px;height:20px;border-radius:50%;flex-shrink:0;
  display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-family:var(--mono);
  background:var(--surface-2);color:var(--ink-2);
}
.step-row.active .step-num{background:var(--accent);color:#fff}
.step-row.done .step-num{background:var(--ok-soft);color:var(--ok)}

.toggle-row{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px;color:var(--ink-2);padding:6px 0}
.switch{width:38px;height:22px;border-radius:99px;background:var(--line-strong);position:relative;transition:background .2s;flex-shrink:0}
.switch::after{content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .2s}
.switch.on{background:var(--ok)}
.switch.on::after{transform:translateX(16px)}

.timeline-item{
  display:grid;grid-template-columns:110px 1fr;gap:12px;
  padding:12px 0;border-bottom:1px dashed var(--line);align-items:start;
}
.timeline-item:last-child{border-bottom:none}
.tl-time{font-family:var(--mono);font-size:13px;font-weight:600;color:var(--accent)}

/* 模态框（蓝牙秤连接向导 / 新增食材） */
.modal-backdrop{
  position:fixed;inset:0;z-index:100;background:rgba(29,31,33,0.45);
  display:flex;align-items:center;justify-content:center;padding:18px;
}
.modal-card{
  background:var(--surface);border-radius:16px;border:1px solid var(--line);
  max-width:460px;width:100%;padding:22px;max-height:88vh;overflow:auto;
}
.field{width:100%;height:38px;padding:0 11px;border:1px solid var(--line-strong);border-radius:8px;font-size:14px;background:#fff;color:var(--ink)}

.hidden{display:none!important}
`;
document.head.appendChild(style);

// ═══════════════════════════════════════════════════════════════════════
// 核心状态与持久化（本地 8300 服务优先落盘 kitchen_state.json，静态模式落 localStorage）
// ═══════════════════════════════════════════════════════════════════════
let state = JSON.parse(JSON.stringify(DEFAULT_STATE));
let recipes = [];
let hubAvailable = false;

// 首页筛选状态
let homeCat = '全部';
let homeQuery = '';
let selectedIngredients = []; // 多食材组合勾选
let sortByFridge = true;      // 默认按冰箱现有食材匹配度排序
let flavorMode = 'light';     // 'light' 清淡健康版 | 'original' 原汁原味版
let invZone = '全部';

// 当前做菜会话状态
let baseRecipe = null;
let vi = 0;
let R = null;
let bowls = [];
let bw = 0;
let detectedBaseW = 0;
let bi = 0;
let ii = 0;
let bowlReady = false;
let ci = 0;
let panBatch = 1;
let panPerBatch = 1;
let panWaitingNext = false;
let tmr = 0, tmrT = 0, tmrR = false, paused = false;
let tmrPhase = 'idle', prepLeft = 0, prepTotal = 0, prepEndAt = 0;
let tmrEndAt = 0, tmrWarned5 = false, cookInterval = null, wakeLockSentinel = null;
let prepChecks = {};
let floatTimers = [];
let voiceOn = false;
let recognition = null;
let autoAdvance = true;
let autoHoldStart = 0;
let autoAdvancedLock = false;

// ═══════════════════════════════════════════════════════════════════════
// ScaleAdapter：独立可热插拔电子秤适配层（支持泰摩 Basic 3 BLE / 本地桥接 / 独立无秤）
// ═══════════════════════════════════════════════════════════════════════
const TIMEMORE_SVC = 0xFFF0;
const TIMEMORE_NOTIFY = 0xFFF1;
const TIMEMORE_WRITE = 0xFFF2;

function crc16IBM(bytes){
  let crc = 0xFFFF;
  for(let i=0;i<bytes.length;i++){
    crc ^= bytes[i];
    for(let b=0;b<8;b++){
      crc = (crc & 1) ? ((crc >>> 1) ^ 0xA001) : (crc >>> 1);
    }
  }
  return crc & 0xFFFF;
}

const scaleAdapter = {
  mode: 'manual', // 'manual' | 'ble' | 'bridge'
  connected: false,
  deviceName: '',
  rawW: 0,
  softOffset: 0,
  tareFreezeUntil: 0,
  bleDevice: null,
  bleWriteChar: null,
  statusText: '独立模式（配普通秤 / 可连泰摩 Basic 3）',

  currentW(){
    if(Date.now() < this.tareFreezeUntil) return 0;
    const v = this.rawW - this.softOffset;
    return Math.abs(v) < 0.2 ? 0 : Math.round(v * 10) / 10;
  },

  parseTimemore(dv){
    if(dv.byteLength < 10) return null;
    if(dv.getUint8(0) !== 0xA5 || dv.getUint8(1) !== 0x5A) return null;
    const opcode = dv.getUint8(2), cmd = dv.getUint8(3);
    const len = dv.getUint16(4, false);
    if(opcode === 0x01 && cmd === 0x01 && len >= 9 && dv.byteLength >= 6 + len){
      const wRaw = dv.getInt32(6, false);
      return Math.round(wRaw) / 10.0;
    }
    return null;
  },

  async connectWebBLE(){
    if(!navigator.bluetooth){
      this.statusText = '当前浏览器不支持 Web Bluetooth（iPad 可用 Bluefy 浏览器，或启用 Mac 8300 自动蓝牙桥接）';
      renderScalePill();
      return false;
    }
    try{
      const dev = await navigator.bluetooth.requestDevice({
        filters: [
          { services: [TIMEMORE_SVC] },
          { namePrefix: 'TIMEMORE' },
          { namePrefix: 'Black Mirror' }
        ],
        optionalServices: [TIMEMORE_SVC, 0x180A]
      });
      this.bleDevice = dev;
      this.deviceName = dev.name || 'Timemore Basic 3';
      dev.addEventListener('gattserverdisconnected', ()=>{
        this.connected = false;
        this.statusText = `${this.deviceName} 已休眠断开（网页继续可用，拍醒后点此重连）`;
        renderScalePill();
      });
      const server = await dev.gatt.connect();
      const svc = await server.getPrimaryService(TIMEMORE_SVC);
      const notifyChar = await svc.getCharacteristic(TIMEMORE_NOTIFY);
      try { this.bleWriteChar = await svc.getCharacteristic(TIMEMORE_WRITE); } catch(e){ this.bleWriteChar = null; }
      await notifyChar.startNotifications();
      notifyChar.addEventListener('characteristicvaluechanged', ev=>{
        const w = this.parseTimemore(ev.target.value);
        if(w !== null){
          this.rawW = w;
          this.connected = true;
          updateLiveViews();
        }
      });
      this.mode = 'ble';
      this.connected = true;
      this.statusText = `已蓝牙直连 · ${this.deviceName}`;
      renderScalePill();
      return true;
    }catch(e){
      if(e && e.name !== 'NotFoundError'){
        this.statusText = '蓝牙连接未完成：' + e.message;
        renderScalePill();
      }
      return false;
    }
  },

  async tare(){
    this.softOffset = this.rawW;
    this.tareFreezeUntil = Date.now() + 700;
    autoHoldStart = 0;
    autoAdvancedLock = false;
    if(this.mode === 'ble' && this.bleWriteChar){
      try{
        const body = [0xA5, 0x5A, 0x03, 0x0D, 0x00, 0x00];
        const crc = crc16IBM(body);
        const pkt = new Uint8Array([...body, (crc >> 8) & 0xFF, crc & 0xFF]);
        await this.bleWriteChar.writeValueWithoutResponse(pkt);
        setTimeout(()=>{ this.softOffset = 0; }, 500);
      }catch(e){}
    } else if(this.mode === 'bridge' && hubAvailable){
      fetch(API_BASE + '/api/scale/tare', {method:'POST'}).then(()=>{
        setTimeout(()=>{ this.softOffset = 0; }, 500);
      }).catch(()=>{});
    }
    updateLiveViews();
  }
};

// ── 声音与语音 ──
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
function fmtTime(s){ const m = Math.floor(s/60), r = s%60; return m + ':' + (r<10?'0':'') + r; }
function roundNice(v){ return Math.round(v * 10) / 10; }
function saveState(){
  try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }catch(e){}
  if(hubAvailable){
    fetch(API_BASE + '/api/state', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(state)
    }).catch(()=>{});
  }
  updateNavBadges();
}

async function initState(){
  if(IS_LOCAL_HUB){
    try{
      const r = await fetch(API_BASE + '/api/state', {cache:'no-store'});
      if(r.ok){
        const srv = await r.json();
        if(srv && Array.isArray(srv.inventory)){
          state = srv;
          hubAvailable = true;
          flavorMode = (state.tasteProfile && state.tasteProfile.defaultMode) || 'light';
          return;
        }
      }
    }catch(e){}
  }
  try{
    const saved = localStorage.getItem(STORAGE_KEY);
    if(saved){
      const parsed = JSON.parse(saved);
      if(parsed && Array.isArray(parsed.inventory)) state = parsed;
    }
  }catch(e){}
  flavorMode = (state.tasteProfile && state.tasteProfile.defaultMode) || 'light';
}

// ── 口味缩放系数（清淡健康版 vs 原汁原味版）──
function getFlavorFactor(recipe, itemName){
  const fm = (recipe && recipe.flavorModes && recipe.flavorModes[flavorMode]) || null;
  if(!fm) return 1.0;
  const n = (itemName || '');
  if(/油|黄油/.test(n)) return fm.oilScale || 1.0;
  if(/生抽|老抽|蚝油|酱油|盐/.test(n)) return fm.saltScale || 1.0;
  if(/糖|蜂蜜|枫糖|果酱/.test(n)) return fm.sugarScale || 1.0;
  return 1.0;
}

function normalizeBowls(recipe){
  if(recipe.bowls && recipe.bowls.length) return recipe.bowls;
  return [{
    name: '调料碗',
    stepTag: '碗 1 / 1 · 一次性称齐',
    instruction: '放上调料碗，依次称入下列调料',
    afterAction: null,
    items: (recipe.seasonings || []).map(s=>({name:s.name, r:s.r, unit:s.unit, note:''}))
  }];
}

function calcVal(item){
  if(typeof item.fixedVal === 'number') return roundNice(item.fixedVal);
  const base = bw > 0 ? bw : R.base.amount;
  const f = getFlavorFactor(R, item.name);
  return roundNice(base * item.r * f);
}

function calcTotalYieldCount(){
  if(!R || !R.yield) return 1;
  const refW = bw > 0 ? bw : R.base.amount;
  return Math.max(1, Math.round(R.yield.baseCount * (refW / R.base.amount)));
}
function calcTotalBatches(){ return Math.max(1, Math.ceil(calcTotalYieldCount() / Math.max(1, panPerBatch))); }
function inBatchLoop(idx){ return Boolean(R && R.batchLoop && idx >= R.batchLoop.start && idx <= R.batchLoop.end); }

// ── 食材匹配引擎（连接冰箱库存与食谱搜索）──
const QUICK_TAGS = ['冷冻牛肉','广式腊肠','香菇','胡萝卜','青豆','粳米','白藜麦','冷冻树莓','百香果','蓝莓','无糖酸奶','核桃','苹果醋','鸡蛋','牛奶','黄瓜','鸡'];

function collectRecipeTerms(r){
  const parts = [];
  if(r.name) parts.push(r.name);
  if(r.subtitle) parts.push(r.subtitle);
  if(r.tag) parts.push(r.tag);
  if(r.category) parts.push(r.category);
  if(r.base && r.base.name) parts.push(r.base.name);
  const addList = arr => { if(Array.isArray(arr)) arr.forEach(x=>parts.push(typeof x==='string'?x:(x&&x.name||''))); };
  addList(r.ingredients); addList(r.seasonings); addList(r.discrete);
  if(Array.isArray(r.bowls)) r.bowls.forEach(b=>addList(b.items));
  if(Array.isArray(r.variants)) r.variants.forEach(v=>{
    if(v.label) parts.push(v.label);
    addList(v.ingredients); addList(v.discrete);
    if(Array.isArray(v.bowls)) v.bowls.forEach(b=>addList(b.items));
  });
  return parts.filter(Boolean);
}

function extractCoreKeywords(text){
  const cleaned = (text || '').replace(/[（(][^）)]*[）)]/g,'').replace(/[0-9.\-–]+(g|ml|个|根|朵|勺|大勺|小勺|份|碗|块|片|瓣|棵)/gi,'');
  return cleaned.split(/[+、，,\/·\s]+/).map(s=>s.trim()).filter(s=>s.length >= 2 && !/^(可选|少许|若干|适量|清水|温水|温开水|冰块|主料|配料)$/.test(s));
}

function invHasKeyword(kw){
  const k = kw.replace(/^(冷冻|新鲜|鲜|纯|无糖|原味|全脂|无盐|广式|增城|自制)/,'');
  return state.inventory.some(item=>{
    if((item.qty || 0) <= 0) return false;
    const n = item.name;
    return n.includes(k) || k.includes(n) || (k.length>=2 && n.includes(k.slice(0,2)));
  });
}

function evalFridgeMatch(r){
  const rawList = [r.base && r.base.name, ...(r.ingredients || [])].filter(Boolean);
  const keys = [];
  rawList.forEach(line=>{
    extractCoreKeywords(line).slice(0,2).forEach(k=>{
      if(!keys.includes(k)) keys.push(k);
    });
  });
  const have = [], missing = [];
  keys.forEach(k=>{
    if(invHasKeyword(k)) have.push(k);
    else missing.push(k);
  });
  const total = Math.max(1, keys.length);
  return { have, missing, ratio: have.length / total };
}

// ── 极简线条图示 ──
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
    bars += `<span style="display:inline-block;width:16px;height:6px;border-radius:3px;background:${i<f.bars?'var(--accent)':'var(--line)'}"></span>`;
  }
  const icons = {
    'mix-wet': `<svg width="40" height="40" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 22h28c0 9-6 15-14 15S8 31 8 22Z"/><path d="M18 14c0-3 4-6 4-6s4 3 4 6a4 4 0 1 1-8 0Z" stroke="var(--accent)"/></svg>`,
    'fold': `<svg width="40" height="40" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 23h28c0 8-6 14-14 14S8 31 8 23Z"/><path d="M29 9l-8 14M25 8l-3 5M33 11l-3 5" stroke="var(--accent)"/></svg>`,
    'rest': `<svg width="40" height="40" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="22" cy="23" r="13"/><path d="M22 15v8l5 3" stroke="var(--accent)"/><path d="M18 7h8"/></svg>`,
    'pan': `<svg width="40" height="40" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 25h24a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4Z"/><path d="M30 25h8"/><path d="M14 19c0-2 2-3 2-5M22 19c0-2 2-3 2-5" stroke="var(--accent)"/></svg>`,
    'bubbles': `<svg width="40" height="40" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.5"><ellipse cx="22" cy="24" rx="15" ry="11"/><circle cx="16" cy="22" r="2.2" stroke="var(--accent)"/><circle cx="25" cy="21" r="1.6" stroke="var(--accent)"/><circle cx="26" cy="27" r="2.3" stroke="var(--accent)"/></svg>`,
    'flip': `<svg width="40" height="40" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M11 25a11 11 0 0 1 20-5" stroke="var(--accent)"/><path d="M28 15l4 5-6 1" stroke="var(--accent)"/><ellipse cx="22" cy="30" rx="13" ry="4"/></svg>`,
    'plate': `<svg width="40" height="40" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.5"><ellipse cx="22" cy="29" rx="16" ry="6"/><ellipse cx="22" cy="24" rx="10" ry="3.5" stroke="var(--accent)"/></svg>`
  };
  return `<div class="visual-box"><div style="display:flex;align-items:center;gap:12px"><div>${icons[key]||icons.pan}</div><div><div style="font-size:11px;letter-spacing:.08em;color:var(--ink-3);text-transform:uppercase">火候与状态</div><div style="font-size:14px;font-weight:500;margin-top:2px">${f.label}</div></div></div><div style="display:flex;gap:5px;align-items:center">${bars}</div></div>`;
}

// ═══════════════════════════════════════════════════════════════════════
// 构建 Kitchen OS 主骨架 HTML
// ═══════════════════════════════════════════════════════════════════════
document.body.innerHTML = `
<div id="float-timers"></div>

<header id="os-header">
  <div class="os-header-inner">
    <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
      <div class="brand"><span>KITCHEN OS</span></div>
      <nav class="nav-tabs">
        <button class="nav-tab active" id="nav-discover" onclick="switchTab('discover')">食谱发现</button>
        <button class="nav-tab" id="nav-planner" onclick="switchTab('planner')">今日菜单 <span class="nav-badge hidden" id="badge-plan">0</span></button>
        <button class="nav-tab" id="nav-fridge" onclick="switchTab('fridge')">冰箱与设备 <span class="nav-badge hidden" id="badge-restock">0</span></button>
      </nav>
    </div>
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
      <div class="flavor-seg" title="全局口味偏好（实时影响油、盐、糖克重）">
        <button class="flavor-btn light active" id="g-fl-light" onclick="setFlavorMode('light')">清淡健康版</button>
        <button class="flavor-btn orig" id="g-fl-orig" onclick="setFlavorMode('original')">原汁原味版</button>
      </div>
      <button class="scale-pill" id="scale-pill" onclick="openScaleModal()">
        <span class="dot" id="conn-dot"></span>
        <span id="conn-txt">独立模式 · 连泰摩秤</span>
      </button>
    </div>
  </div>
</header>

<!-- 1. 食谱发现（多食材勾选 + 冰箱匹配 + 四大用途类 + 双口味） -->
<div class="page active" id="pg-discover">
  <div class="grid-2 grid-discover">
    <div class="card">
      <div class="eyebrow">多维检索</div>
      <div class="search-wrap">
        <input id="recipe-search" class="search-input" type="search" placeholder="关键词：菜名 / 食材 / 调料 / 锅具…" oninput="onSearchInput(this.value)">
        <button id="search-clear" class="search-clear hidden" onclick="clearSearch()">×</button>
      </div>

      <div class="toggle-row" style="border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:12px">
        <span style="color:var(--ink);font-weight:500">按冰箱现有食材优先排</span>
        <button class="switch on" id="sw-fridge" onclick="toggleFridgeSort()"></button>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <div class="eyebrow" style="margin:0">按手头食材组合勾选（可多选）</div>
        <button class="meta" style="text-decoration:underline" onclick="clearSelectedIng()">清空</button>
      </div>
      <div class="chip-pool" id="ing-chips"></div>

      <div style="border-top:1px solid var(--line);margin-top:14px;padding-top:12px">
        <div class="meta" id="flavor-summary">当前为「清淡健康版」：默认少油少盐，按最小起做量算。</div>
      </div>
    </div>

    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
        <div class="cat-tabs" id="cat-tabs" style="margin:0"></div>
        <span class="meta" id="filter-count"></span>
      </div>
      <div class="recipe-grid" id="rl"></div>
    </div>
  </div>
</div>

<!-- 2. 今日菜单 · 复合备餐与多菜时间轴（含提前解冻/泡发任务队列） -->
<div class="page" id="pg-planner">
  <div class="topbar">
    <div>
      <div class="eyebrow" style="margin-bottom:4px">复合备餐调度（支持一人多菜 / 聚餐多菜并行）</div>
      <div class="title-lg">今日菜单与前置时间轴</div>
    </div>
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
      <span class="meta">计划开饭时间</span>
      <input type="time" id="plan-time" class="field" style="width:110px;height:34px" onchange="setPlanTime(this.value)">
      <button class="btn btn-sm btn-ok" onclick="completeMealDeduct()">本餐完成 · 扣减库存</button>
      <button class="btn btn-sm" onclick="clearMealPlan()">清空菜单</button>
    </div>
  </div>
  <div id="planner-body"></div>
</div>

<!-- 3. 冰箱、调料与设备库（World State） -->
<div class="page" id="pg-fridge">
  <div class="topbar">
    <div>
      <div class="eyebrow" style="margin-bottom:4px">World State · 食材存放位置、动态余量与厨房设备</div>
      <div class="title-lg">冰箱与调料库</div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <span class="tag tag-ok" id="hub-mode-tag">本地中枢已连接</span>
      <button class="btn btn-sm btn-primary" onclick="openAddInvModal()">+ 新增食材 / 调料</button>
    </div>
  </div>

  <div id="restock-box" class="notice hidden" style="margin-bottom:16px"></div>

  <div class="cat-tabs" id="inv-zone-tabs"></div>
  <div class="card" id="inv-list-box"></div>
</div>

<!-- 4. 单菜备料门禁页 -->
<div class="page" id="pg-prep">
  <div class="topbar">
    <button class="btn btn-sm" onclick="switchTab('discover')">← 返回食谱</button>
    <div style="text-align:center">
      <div style="font-size:16px;font-weight:600" id="pt"></div>
      <div class="meta" id="pt-sub"></div>
    </div>
    <span class="meta" id="prep-count">0 / 0</span>
  </div>
  <div id="prep-variants" class="card hidden" style="margin-bottom:14px"></div>
  <div id="prep-flavor-bar" class="card" style="margin-bottom:14px;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"></div>
  <div id="pw"></div>
  <div class="grid-2">
    <div id="prep-left"></div>
    <div id="prep-right"></div>
  </div>
  <div style="margin-top:20px;display:flex;gap:12px;flex-wrap:wrap">
    <button class="btn btn-primary btn-block" style="flex:1;min-width:220px" onclick="goMain()">开始一次性称料（称完收调料）→</button>
    <button class="btn" style="height:46px;padding:0 18px" onclick="goCookDirect()">跳过称料，直接进做菜步骤 →</button>
    <button class="btn" style="height:46px;padding:0 18px" onclick="exportRecipeStepAlarmsIcs()">📅 干手预排：导出本菜全程闹钟(.ics)</button>
  </div>
</div>

<!-- 5. 称主料页 -->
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
      <div class="status-text" id="ms">等待放入主料</div>
      <div style="margin-top:12px;display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap">
        <span class="meta">普通秤 / 自定义克重：</span>
        <input id="manual-base-input" type="number" inputmode="decimal" step="1" class="field" style="width:94px;height:36px;text-align:center;font-family:var(--mono)" oninput="onManualBase(this.value)">
        <span class="meta" id="manual-base-unit">g</span>
      </div>
      <div id="min-warn" class="notice hidden" style="text-align:left;margin-top:14px;margin-bottom:0"></div>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:16px;flex-wrap:wrap">
        <button class="btn" id="btn-main-tare" onclick="resetMainWeight()">蓝牙秤归零</button>
        <button class="btn btn-ghost" onclick="useDefaultBase()">直接按最小基准量开始</button>
      </div>
    </div>
    <div class="card">
      <div id="main-variants" class="hidden" style="margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid var(--line)"></div>
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px;gap:8px;flex-wrap:wrap">
        <div class="eyebrow" style="margin:0">按当前重量与口味实时换算</div>
        <span class="tag tag-accent" id="yield-badge"></span>
      </div>
      <div id="ml"></div>
      <button class="btn btn-accent btn-block" id="btn-lock-main" style="margin-top:16px" onclick="goBowls()">锁定主料，一次性称齐调料 →</button>
    </div>
  </div>
</div>

<!-- 6. 分碗称量页 -->
<div class="page" id="pg-s">
  <div class="topbar">
    <button class="btn btn-sm" onclick="goMain()">← 主料</button>
    <span style="font-size:14px;font-weight:600" id="sp"></span>
    <button class="btn btn-sm" onclick="speakCurItem()">重播语音</button>
  </div>
  <div class="bowl-tabs" id="bowl-tabs"></div>

  <div id="vessel-gate-wrap" class="hidden">
    <div class="vessel-gate">
      <div class="eyebrow" id="vg-tag"></div>
      <div class="title-lg" id="vg-name" style="margin-bottom:8px"></div>
      <p style="font-size:15px;color:var(--ink-2);max-width:460px;margin:0 auto 20px" id="vg-inst"></p>
      <div id="vg-preview" style="max-width:360px;margin:0 auto 22px;text-align:left;background:var(--bg);padding:12px 16px;border-radius:10px"></div>
      <button class="btn btn-primary" style="min-width:220px;height:46px;font-size:15px" onclick="confirmVessel()">容器放好 · 开始称量</button>
    </div>
  </div>

  <div id="weigh-wrap" class="grid-2 hidden">
    <div class="scale-panel" id="scale-card">
      <div class="eyebrow" id="cur-bowl-label"></div>
      <div class="title-lg" id="cur-item-name"></div>
      <div class="meta" id="cur-item-note" style="margin-top:4px"></div>
      <div class="weight-readout" id="ws2">0.0<span class="weight-unit">g</span></div>
      <div class="target-line" id="wst"></div>
      <div class="progress-track"><div class="progress-fill" id="sb"></div></div>
      <div class="status-text" id="wss">等待倒入...</div>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:16px">
        <button class="btn" id="btn-bowl-tare" onclick="doTare()">去皮归零</button>
        <button class="btn btn-ok" id="bsn" onclick="nextItem()">好了，下一项 →</button>
      </div>
    </div>

    <div class="card">
      <div class="eyebrow">本碗配料（同碗连续称）</div>
      <div class="pill-list" id="item-pills"></div>
      <div id="bowl-after-box" style="margin-top:16px"></div>
      <div style="border-top:1px solid var(--line);margin-top:16px;padding-top:10px">
        <div class="toggle-row">
          <span>连蓝牙秤时：到位稳定 1.8 秒自动去皮切下一项</span>
          <button class="switch on" id="sw-auto" onclick="toggleAuto()"></button>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- 7. 开火指挥页 -->
<div class="page" id="pg-cook">
  <div class="topbar">
    <button class="btn btn-sm" onclick="goBowls()">← 分碗</button>
    <span style="font-size:14px;font-weight:600" id="cp2"></span>
    <div style="display:flex;gap:8px">
      <button class="btn btn-sm" id="btn-voice" onclick="toggleVoice()">免手口令：关</button>
      <button class="btn btn-sm" onclick="switchTab('discover')">退出</button>
    </div>
  </div>

  <div class="progress-track" style="margin:0 0 16px"><div class="progress-fill" id="cb2" style="background:var(--ink)"></div></div>

  <div id="batch-bar" class="card hidden" style="margin-bottom:14px;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
    <div>
      <span class="tag tag-accent" id="batch-badge">第 1 / 6 锅</span>
      <span class="meta" id="batch-meta" style="margin-left:8px"></span>
    </div>
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap" id="batch-per-opts"></div>
  </div>

  <div class="grid-2 grid-cook">
    <div>
      <div id="batch-next-box" class="vessel-gate hidden" style="margin-bottom:14px">
        <div class="eyebrow" id="bn-tag">本锅出锅</div>
        <div class="title-lg" id="bn-title" style="margin-bottom:8px"></div>
        <p style="font-size:14px;color:var(--ink-2);max-width:460px;margin:0 auto 20px" id="bn-detail"></p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
          <button class="btn btn-accent" style="min-width:230px;height:46px;font-size:15px" id="bn-go" onclick="startNextBatch()">下一锅已下锅，跳回 2:00 →</button>
          <button class="btn" style="height:46px" onclick="finishBatchEarly()">面糊用完了，直接装盘</button>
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
        <div class="meta" id="t-eta" style="margin-bottom:8px">自动计时中</div>
        <div class="progress-track"><div class="progress-fill" id="tb2"></div></div>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px">
          <button class="btn btn-sm btn-primary hidden" id="btn-skip-prep" onclick="skipPrepToMain()">已做好，立刻开正式计时</button>
          <button class="btn btn-sm" id="bpp" onclick="tP()">暂停计时</button>
          <button class="btn btn-sm" onclick="addMin()">+ 1 分钟</button>
          <button class="btn btn-sm" onclick="resetTimer()">重置</button>
        </div>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)">
          <button class="btn btn-xs" onclick="launchIosShortcutTimer()">⏰ 唤起 iPad 时钟倒计时</button>
          <button class="btn btn-xs" onclick="exportStepIcs()">📅 写入本步日历闹钟(.ics)</button>
          <button class="btn btn-xs" onclick="openTimerHelpModal()">锁屏提醒说明</button>
        </div>
      </div>

      <div style="display:flex;gap:10px;margin-top:14px">
        <button class="btn" style="flex:1" onclick="cP()">← 上一步</button>
        <button class="btn" style="flex:1" onclick="speakStep()">再说一遍</button>
        <button class="btn btn-primary" id="btn-cook-next" style="flex:1.4" onclick="cN()">下一步 →</button>
      </div>
      <div class="meta" style="margin-top:8px;text-align:center">支持键盘空格 / 蓝牙翻页键直接跳下一步；开“免手口令”可喊“下一步 / 暂停 / 再说一遍”</div>
    </div>

    <div class="card">
      <div class="eyebrow">全部步骤</div>
      <div id="csl" style="display:flex;flex-direction:column;gap:4px"></div>
    </div>
  </div>
</div>

<!-- 8. 完成页（顺手一键扣减冰箱库存） -->
<div class="page" id="pg-done">
  <div style="max-width:480px;margin:50px auto;text-align:center" class="card">
    <div class="eyebrow">完成</div>
    <div class="title-lg" id="dn" style="margin:8px 0 10px"></div>
    <p style="font-size:14px;color:var(--ink-2);margin-bottom:20px">所有步骤已走完。可顺手扣减本道菜消耗的冰箱食材，低于常备线的会自动进入补货清单。</p>
    <div style="display:flex;flex-direction:column;gap:10px">
      <button class="btn btn-ok btn-block" onclick="deductCurrentRecipeAndHome()">扣减本次消耗食材并返回</button>
      <button class="btn btn-block" onclick="switchTab('discover')">直接返回食谱</button>
    </div>
  </div>
</div>

<!-- 弹窗容器 -->
<div id="modal-root" class="hidden"></div>
`;

// ═══════════════════════════════════════════════════════════════════════
// 顶栏导航、蓝牙状态胶囊与弹窗
// ═══════════════════════════════════════════════════════════════════════
function showPage(id){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  $(id).classList.add('active');
  window.scrollTo(0,0);
}

window.switchTab = function(tab){
  stopCookTimer();
  ['discover','planner','fridge'].forEach(t=>{
    const el = $('nav-' + t);
    if(el) el.classList.toggle('active', t === tab);
  });
  if(tab === 'discover'){ showPage('pg-discover'); renderDiscover(); }
  else if(tab === 'planner'){ showPage('pg-planner'); renderPlanner(); }
  else if(tab === 'fridge'){ showPage('pg-fridge'); renderFridge(); }
};

function updateNavBadges(){
  const planCnt = (state.mealPlan && state.mealPlan.items) ? state.mealPlan.items.length : 0;
  const bPlan = $('badge-plan');
  if(bPlan){ bPlan.textContent = planCnt; bPlan.classList.toggle('hidden', planCnt === 0); }

  const lowCnt = state.inventory.filter(x => (x.qty || 0) <= (x.minQty || 0)).length;
  const bRestock = $('badge-restock');
  if(bRestock){ bRestock.textContent = lowCnt; bRestock.classList.toggle('hidden', lowCnt === 0); }
}

window.setFlavorMode = function(mode){
  flavorMode = mode;
  state.tasteProfile = state.tasteProfile || {};
  state.tasteProfile.defaultMode = mode;
  saveState();
  $('g-fl-light').classList.toggle('active', mode === 'light');
  $('g-fl-orig').classList.toggle('active', mode === 'original');
  if($('pg-discover').classList.contains('active')) renderDiscover();
  if($('pg-prep').classList.contains('active')) renderPrepFlavorBar();
  if($('pg-main').classList.contains('active')) updMain();
  if($('pg-s').classList.contains('active') && bowlReady){ renderCurItem(); }
};

function renderScalePill(){
  const dot = $('conn-dot'), txt = $('conn-txt');
  if(!dot || !txt) return;
  if(scaleAdapter.connected){
    dot.className = 'dot online';
    txt.textContent = `${scaleAdapter.deviceName || '泰摩 Basic 3'} · ${scaleAdapter.currentW().toFixed(1)}g`;
  } else if(scaleAdapter.mode === 'ble'){
    dot.className = 'dot sleep';
    txt.textContent = '泰摩秤休眠 · 点此重连';
  } else {
    dot.className = 'dot';
    txt.textContent = '独立模式 · 连泰摩秤';
  }
}

window.openScaleModal = function(){
  const root = $('modal-root');
  root.classList.remove('hidden');
  const hasWebBle = Boolean(navigator.bluetooth);
  root.innerHTML = `<div class="modal-backdrop" onclick="if(event.target===this)closeModal()">
    <div class="modal-card">
      <div class="eyebrow">热插拔称重外设 · TIMEMORE OPEN PROTOCOL</div>
      <div class="title-md" style="margin-bottom:8px">泰摩黑镜 Basic 3 蓝牙电子秤</div>
      <p style="font-size:13px;color:var(--ink-2);margin-bottom:14px">
        网页已彻底脱离电子秤独立运行：秤 1 分钟自动休眠关机完全不影响看菜谱、管冰箱或走倒计时；拍醒开机即可随时恢复读数。
      </p>
      <div class="notice notice-ok" style="margin-bottom:14px">
        <strong>当前状态：</strong>${scaleAdapter.statusText}<br>
        <span style="font-size:12px">已预置协议：Service <code>0xFFF0</code> / Notify <code>0xFFF1</code> / Write <code>0xFFF2</code>（支持远程去皮 <code>0x0D</code> 与 CRC-16）</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px">
        <button class="btn btn-primary" onclick="triggerWebBleConnect()">${hasWebBle ? '浏览器直连泰摩 Basic 3（Web Bluetooth）' : '当前浏览器不支持 Web Bluetooth（见下方说明）'}</button>
        <button class="btn" onclick="scaleAdapter.tare()">测试发送远程去皮（Tare）</button>
      </div>
      <div style="font-size:12px;color:var(--ink-2);background:var(--bg);padding:10px 12px;border-radius:8px;line-height:1.6">
        <strong>两种连接方式（到货即用）：</strong><br>
        1. <strong>Mac 本地无感桥接（最稳，推荐给 iPad 原生 Safari）</strong>：本机装好 <code>bleak</code> 后，<code>server.py</code>（端口 8300）后台自动扫描并秒级重连泰摩 Basic 3，iPad 原生 Safari 零操作同步重量。<br>
        2. <strong>浏览器直连</strong>：Mac Chrome 或 iPad 安装免费 <strong>Bluefy</strong> 浏览器，直接点上方按钮配对。
      </div>
      <div style="margin-top:14px;text-align:right">
        <button class="btn btn-sm" onclick="closeModal()">关闭</button>
      </div>
    </div>
  </div>`;
};
window.triggerWebBleConnect = async function(){
  await scaleAdapter.connectWebBLE();
  openScaleModal();
};
window.closeModal = function(){ $('modal-root').classList.add('hidden'); $('modal-root').innerHTML = ''; };

// ── 屏幕常亮锁（防 iPad 前台自动锁屏；需 iPadOS 16.4+）──
async function ensureWakeLock(){
  try{
    if('wakeLock' in navigator && !wakeLockSentinel && document.visibilityState === 'visible'){
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel.addEventListener('release', ()=>{ wakeLockSentinel = null; updateCookTimerUi(); });
      updateCookTimerUi();
    }
  }catch(e){}
}
function releaseWakeLockIfIdle(){
  const anyFloat = floatTimers.some(t => !t.done);
  if(!tmrR && !anyFloat && wakeLockSentinel){
    try{ wakeLockSentinel.release(); }catch(e){}
    wakeLockSentinel = null;
  }
}
function fmtClockHHMM(ts){
  const d = new Date(ts);
  return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0');
}

// ── 浮动并行计时器（基于真实时间戳，锁屏/切后台回来瞬间校准）──
window.startFloatTimer = function(label, sec){
  const existing = floatTimers.find(t=>t.label===label && !t.done);
  if(existing) return;
  const endAt = Date.now() + sec * 1000;
  floatTimers.push({id:Date.now(), label, left:sec, total:sec, endAt, done:false});
  beep('ok');
  speak(label + '已开始后台计时');
  ensureWakeLock();
  renderFloatTimers();
};
window.removeFloatTimer = function(id){
  floatTimers = floatTimers.filter(t=>t.id!==id);
  renderFloatTimers();
  releaseWakeLockIfIdle();
};
function renderFloatTimers(){
  const el = $('float-timers');
  if(!floatTimers.length){ el.innerHTML = ''; return; }
  el.innerHTML = floatTimers.map(t=>`
    <div class="ft-chip ${t.done?'done':''}">
      <span>${t.label}</span>
      <span class="ft-time">${t.done ? '时间到' : fmtTime(t.left) + ' (' + fmtClockHHMM(t.endAt) + ')'}</span>
      <button class="ft-x" onclick="removeFloatTimer(${t.id})">×</button>
    </div>
  `).join('');
}
function syncFloatTimers(){
  const now = Date.now();
  let changed = false;
  floatTimers.forEach(t=>{
    if(!t.done){
      const left = Math.max(0, Math.ceil((t.endAt - now) / 1000));
      if(left !== t.left){ t.left = left; changed = true; }
      if(left <= 0){
        t.left = 0; t.done = true; changed = true;
        beep('done'); speak(t.label + '时间到了');
        releaseWakeLockIfIdle();
      }
    }
  });
  if(changed) renderFloatTimers();
}
setInterval(syncFloatTimers, 1000);
document.addEventListener('visibilitychange', ()=>{
  if(document.visibilityState === 'visible'){
    syncFloatTimers();
    if(tmrR){ syncCookTimer(); ensureWakeLock(); }
    else if(floatTimers.some(t => !t.done)){ ensureWakeLock(); }
  }
});
window.addEventListener('focus', ()=>{
  syncFloatTimers();
  if(tmrR) syncCookTimer();
});

// ═══════════════════════════════════════════════════════════════════════
// 视图 1：食谱发现（多食材勾选 + 冰箱库存匹配 + 四大分类 + 双口味 + 加入今日菜单）
// ═══════════════════════════════════════════════════════════════════════
const CAT_ORDER = ['全部', '主食', '配菜与硬菜', '小菜与酱汁', '饮品与健康零食'];

window.setHomeCat = function(c){ homeCat = c; renderDiscover(); };
window.onSearchInput = function(v){ homeQuery = (v || '').trim(); renderDiscover(); };
window.clearSearch = function(){ homeQuery = ''; $('recipe-search').value = ''; renderDiscover(); };
window.toggleFridgeSort = function(){
  sortByFridge = !sortByFridge;
  $('sw-fridge').classList.toggle('on', sortByFridge);
  renderDiscover();
};
window.toggleIngChip = function(w){
  const i = selectedIngredients.indexOf(w);
  if(i >= 0) selectedIngredients.splice(i, 1);
  else selectedIngredients.push(w);
  renderDiscover();
};
window.clearSelectedIng = function(){ selectedIngredients = []; renderDiscover(); };

window.toggleMealPlanItem = function(recipeName, ev){
  if(ev) ev.stopPropagation();
  state.mealPlan = state.mealPlan || {targetTime:'18:30', items:[]};
  const idx = state.mealPlan.items.indexOf(recipeName);
  if(idx >= 0) state.mealPlan.items.splice(idx, 1);
  else state.mealPlan.items.push(recipeName);
  saveState();
  renderDiscover();
};

function renderDiscover(){
  $('search-clear').classList.toggle('hidden', !homeQuery);
  $('flavor-summary').textContent = flavorMode === 'light'
    ? '当前「清淡健康版」：默认少油少盐、按最小起做量算，进菜谱后所有油盐糖克重自动按清淡比例缩放。'
    : '当前「原汁原味版」：茶餐厅/标准浓郁调味，可随时切回清淡健康版。';

  // 多食材勾选池（标出冰箱里现有库存）
  $('ing-chips').innerHTML = QUICK_TAGS.map(w=>{
    const sel = selectedIngredients.includes(w);
    const has = invHasKeyword(w);
    return `<button class="q-chip ${sel?'active':''} ${has?'in-fridge':''}" onclick="toggleIngChip('${w}')">${w}${has?' · 有':''}</button>`;
  }).join('');

  const qTokens = homeQuery.toLowerCase().split(/\s+/).filter(Boolean);
  const allTokens = [...qTokens, ...selectedIngredients.map(s=>s.toLowerCase())];

  const matched = [];
  recipes.forEach((r, origIdx)=>{
    const terms = collectRecipeTerms(r);
    const full = terms.join(' ').toLowerCase();
    const ok = allTokens.every(t => full.includes(t.replace(/^(冷冻|新鲜|纯|无糖)/,'')) || full.includes(t));
    if(!ok) return;
    const fm = evalFridgeMatch(r);
    matched.push({r, origIdx, fm});
  });

  if(sortByFridge){
    matched.sort((a,b) => (b.fm.ratio - a.fm.ratio) || (a.fm.missing.length - b.fm.missing.length));
  }

  const counts = {};
  CAT_ORDER.forEach(c=>counts[c]=0);
  matched.forEach(({r})=>{
    counts['全部']++;
    const c = r.category || '配菜与硬菜';
    counts[c] = (counts[c] || 0) + 1;
  });

  $('cat-tabs').innerHTML = CAT_ORDER.map(c=>`
    <button class="cat-tab ${homeCat===c?'active':''}" onclick="setHomeCat('${c}')">${c} (${counts[c]||0})</button>
  `).join('');

  const list = matched.filter(({r}) => homeCat === '全部' || (r.category || '配菜与硬菜') === homeCat);
  $('filter-count').textContent = `显示 ${list.length} / ${recipes.length} 道`;

  if(!list.length){
    $('rl').innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;padding:32px 16px">
      <div style="font-size:14px;color:var(--ink-2);margin-bottom:12px">没有同时满足当前筛选条件的食谱</div>
      <button class="btn btn-sm" onclick="clearSearch();clearSelectedIng();setHomeCat('全部')">重置全部筛选</button>
    </div>`;
    return;
  }

  const planSet = new Set((state.mealPlan && state.mealPlan.items) || []);
  $('rl').innerHTML = list.map(({r, origIdx, fm})=>{
    const inPlan = planSet.has(r.name);
    const lead = (r.leadTasks && r.leadTasks.length) ? r.leadTasks[0] : null;
    const isReady = fm.missing.length === 0;
    const matchBadge = isReady
      ? `<span class="tag tag-ok">冰箱料齐 · 可直接做</span>`
      : fm.missing.length <= 2
        ? `<span class="tag">差 ${fm.missing.length} 样：${fm.missing.slice(0,2).join('、')}</span>`
        : `<span class="tag">匹配 ${Math.round(fm.ratio*100)}%</span>`;
    const timeMeta = `${(r.prepMinutes||10)+(r.cookMinutes||0)} 分钟${lead && lead.offsetMinutes >= 60 ? ' · 需提前准备' : ''}`;
    const nut = r.nutrition;
    const nutLine = nut ? `<div style="font-size:12px;color:var(--ink-2);margin-bottom:8px;font-family:var(--mono)">≈${nut.kcal} kcal · 蛋白 ${nut.protein}g · 碳水 ${nut.carbs}g · 脂肪 ${nut.fat}g${nut.addedSugar === 0 ? ' · 0添加糖' : ''}</div>` : '';
    const ov = r.overnight;
    const ovBadge = ov ? `<span class="tag ${ov.ok === true ? 'tag-ok' : ov.ok === false ? 'tag-warn' : 'tag-accent'}">${ov.tag}</span>` : '';
    return `<div class="recipe-card ${isReady?'ready':''}">
      <div style="cursor:pointer" onclick="startR(${origIdx})">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px">
          <div style="font-weight:600;font-size:16px;line-height:1.3">${r.name}</div>
          <span class="tag ${r.variants?'tag-accent':''}" style="flex-shrink:0">${r.category || '配菜与硬菜'}</span>
        </div>
        <div style="font-size:13px;color:var(--ink-2);margin-bottom:8px">${r.subtitle || ''}</div>
        ${nutLine}
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          ${matchBadge}
          ${ovBadge}
          ${lead && lead.offsetMinutes >= 120 ? `<span class="tag tag-warn">${lead.label}</span>` : ''}
          <span class="meta">${timeMeta}</span>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:10px;gap:8px">
        <button class="btn btn-xs ${inPlan?'btn-ok':''}" onclick="toggleMealPlanItem('${r.name}', event)">${inPlan ? '✓ 已在今日菜单' : '+ 加入今日菜单'}</button>
        <button class="btn btn-xs btn-primary" onclick="startR(${origIdx})">进入做法 →</button>
      </div>
    </div>`;
  }).join('');
}

// ═══════════════════════════════════════════════════════════════════════
// 视图 2：今日菜单 · 多菜复合备餐与前置解冻/泡发时间轴（未来机器人调度底座）
// ═══════════════════════════════════════════════════════════════════════
window.setPlanTime = function(val){
  state.mealPlan = state.mealPlan || {targetTime:'18:30', items:[]};
  state.mealPlan.targetTime = val || '18:30';
  saveState();
  renderPlanner();
};
window.clearMealPlan = function(){
  state.mealPlan.items = [];
  saveState();
  renderPlanner();
};

function calcClockOffset(targetHHMM, offsetMinutes){
  const [hh, mm] = (targetHHMM || '18:30').split(':').map(Number);
  const total = hh * 60 + mm - offsetMinutes;
  if(total < 0){
    const prev = ((total % 1440) + 1440) % 1440;
    return `前一晚 ${String(Math.floor(prev/60)).padStart(2,'0')}:${String(prev%60).padStart(2,'0')}`;
  }
  return `当天 ${String(Math.floor(total/60)).padStart(2,'0')}:${String(total%60).padStart(2,'0')}`;
}

function renderDailyReminderCard(){
  const eve = (state.reminderCfg && state.reminderCfg.eve) || '21:30';
  const aft = (state.reminderCfg && state.reminderCfg.aft) || '14:00';
  return `<div class="card" style="margin-bottom:18px;border-color:var(--accent);background:linear-gradient(180deg,#fff,#fffdf9)">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px">
      <div style="flex:1;min-width:240px">
        <div class="eyebrow" style="color:var(--accent);margin-bottom:4px">每日固定备餐提醒 · 本地日历通道（不走 iCloud）</div>
        <div style="font-size:14px;color:var(--ink-2)">在 iPhone / iPad Safari 点右侧按钮会下载 <code>.ics</code> 日历文件，直接点「全部添加」存进手机本地日历即可每天准点响铃，不连云端、不装 App。</div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="meta">每晚</span>
        <input type="time" id="rem-eve" class="field" style="width:98px;height:34px" value="${eve}" onchange="saveReminderCfg()">
        <span class="meta">下午</span>
        <input type="time" id="rem-aft" class="field" style="width:98px;height:34px" value="${aft}" onchange="saveReminderCfg()">
        <button class="btn btn-sm btn-accent" onclick="exportDailyReminderIcs()">导出每日固定提醒 (.ics)</button>
      </div>
    </div>
  </div>`;
}

function icsPad(n){ return String(n).padStart(2,'0'); }
function icsFmtLocal(d){
  return d.getFullYear() + icsPad(d.getMonth()+1) + icsPad(d.getDate()) + 'T' + icsPad(d.getHours()) + icsPad(d.getMinutes()) + '00';
}
function icsEsc(s){
  return String(s || '').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
}
function downloadIcs(filename, events){
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KitchenOS//PrepReminders//ZH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH'
  ];
  events.forEach((ev, idx)=>{
    const start = icsFmtLocal(ev.start);
    const end = icsFmtLocal(new Date(ev.start.getTime() + (ev.durationMin || 10) * 60000));
    lines.push('BEGIN:VEVENT');
    lines.push('UID:kitchen-prep-' + Date.now() + '-' + idx + '@local');
    lines.push('DTSTAMP:' + icsFmtLocal(new Date()));
    lines.push('DTSTART:' + start);
    lines.push('DTEND:' + end);
    if(ev.rrule) lines.push('RRULE:' + ev.rrule);
    lines.push('SUMMARY:' + icsEsc(ev.summary));
    lines.push('DESCRIPTION:' + icsEsc(ev.desc));
    lines.push('BEGIN:VALARM');
    lines.push('TRIGGER:PT0M');
    lines.push('ACTION:DISPLAY');
    lines.push('DESCRIPTION:' + icsEsc(ev.summary));
    lines.push('END:VALARM');
    lines.push('END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n') + '\r\n'], {type:'text/calendar;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(()=>{ URL.revokeObjectURL(url); a.remove(); }, 1000);
}

window.saveReminderCfg = function(){
  state.reminderCfg = {
    eve: ($('rem-eve') && $('rem-eve').value) || '21:30',
    aft: ($('rem-aft') && $('rem-aft').value) || '14:00'
  };
  saveState();
};

window.exportDailyReminderIcs = function(){
  saveReminderCfg();
  const [eh, em] = (state.reminderCfg.eve || '21:30').split(':').map(Number);
  const [ah, am] = (state.reminderCfg.aft || '14:00').split(':').map(Number);
  const now = new Date();
  const dEve = new Date(now.getFullYear(), now.getMonth(), now.getDate(), eh || 21, em || 30, 0);
  const dAft = new Date(now.getFullYear(), now.getMonth(), now.getDate(), ah || 14, am || 0, 0);
  downloadIcs('每日备餐提醒.ics', [
    {
      start: dEve,
      durationMin: 10,
      rrule: 'FREQ=DAILY',
      summary: '🌙 明日备餐检查（移冻肉 / 泡豆 / 搅波兰种）',
      desc: '1. 明天要吃的冻牛肉/鸡腿/三文鱼从冷冻室移到冷藏室慢化；\n2. 要吃干鹰嘴豆/杂粮提前冷水泡上；\n3. 明天要做迷你法棍现在花2分钟搅波兰种放冷藏；\n4. 缺什么生鲜列进明日采买。'
    },
    {
      start: dAft,
      durationMin: 10,
      rrule: 'FREQ=DAILY',
      summary: '☀️ 晚饭前置检查（化冻 / 鱼皮风干 / 备冰块）',
      desc: '1. 临时想做的冻肉/冻鱼连密封袋浸常温冷水化冻；\n2. 晚上煎三文鱼现在吸干水分、鱼皮朝上敞开放冷藏风干2-4小时；\n3. 做白切鸡确认冰块够用；做波兰种法棍13:00-14:00混主面团。'
    }
  ]);
};

window.exportMealPlanIcs = function(dayOffset){
  const targetTime = (state.mealPlan && state.mealPlan.targetTime) || '18:30';
  const [th, tm] = targetTime.split(':').map(Number);
  const names = (state.mealPlan && state.mealPlan.items) || [];
  const chosen = names.map(n => recipes.find(r => r.name === n)).filter(Boolean);
  if(!chosen.length) return;
  const now = new Date();
  const mealDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (dayOffset || 0), th || 18, tm || 30, 0);
  const events = [];
  chosen.forEach(r=>{
    (r.leadTasks || []).forEach(t=>{
      const off = t.offsetMinutes || 30;
      const start = new Date(mealDate.getTime() - off * 60000);
      events.push({
        start,
        durationMin: 10,
        summary: `🍳 ${r.name.split('·')[0].trim()}：${t.label}`,
        desc: `${t.text}${t.zone ? '\n位置：' + t.zone : ''}\n（按开饭时间 ${targetTime} 自动倒推）`
      });
    });
  });
  if(!events.length){
    alert('当前所选菜品没有前置提醒节点。');
    return;
  }
  events.sort((a,b) => a.start - b.start);
  const tag = dayOffset === 1 ? '明日菜单备餐提醒' : '今日菜单备餐提醒';
  downloadIcs(tag + '.ics', events);
};

function shortRecipeName(name){
  return (name || '').split(/[·（(]/)[0].trim();
}
function ensureMealPlanMeta(){
  state.mealPlan = state.mealPlan || { targetTime:'18:30', items:[] };
  state.mealPlan.weights = state.mealPlan.weights || {};
  state.mealPlan.variants = state.mealPlan.variants || {};
}
window.setMealPlanWeight = function(recipeName, val){
  ensureMealPlanMeta();
  const n = parseFloat(val);
  if(n > 5) state.mealPlan.weights[recipeName] = Math.round(n * 10) / 10;
  else delete state.mealPlan.weights[recipeName];
  saveState();
  renderPlanner();
};
window.scaleMealPlanWeight = function(recipeName, mult){
  ensureMealPlanMeta();
  const r = recipes.find(x => x.name === recipeName);
  if(!r) return;
  const vIdx = state.mealPlan.variants[recipeName] || 0;
  const v = (r.variants && r.variants[vIdx]) || null;
  const baseAmt = (v && v.base && v.base.amount) || (r.base && r.base.amount) || 100;
  state.mealPlan.weights[recipeName] = Math.round(baseAmt * mult);
  saveState();
  renderPlanner();
};
window.setMealPlanVariant = function(recipeName, vIdx){
  ensureMealPlanMeta();
  state.mealPlan.variants[recipeName] = parseInt(vIdx, 10) || 0;
  delete state.mealPlan.weights[recipeName];
  saveState();
  renderPlanner();
};

function resolvePlannedRecipe(baseR){
  ensureMealPlanMeta();
  const vIdx = state.mealPlan.variants[baseR.name] || 0;
  let resolved = baseR;
  if(baseR.variants && baseR.variants.length){
    const safeIdx = Math.max(0, Math.min(vIdx, baseR.variants.length - 1));
    const v = baseR.variants[safeIdx];
    resolved = Object.assign({}, baseR, v);
    resolved.name = baseR.name;
    resolved.subtitle = v.desc || v.label || baseR.subtitle;
    resolved.base = Object.assign({}, baseR.base, v.base || {});
    resolved.tools = v.tools || baseR.tools;
    resolved.vessels = v.vessels || baseR.vessels;
    resolved.warns = v.warns || baseR.warns;
    resolved.ingredients = v.ingredients || baseR.ingredients;
    resolved.bowls = v.bowls || baseR.bowls;
    resolved.cook = v.cook || baseR.cook;
    resolved.flavorModes = v.flavorModes || baseR.flavorModes;
    resolved.nutrition = v.nutrition || baseR.nutrition;
    resolved.overnight = v.overnight || baseR.overnight;
  }
  const customW = state.mealPlan.weights[baseR.name];
  const chosenWeight = (customW && customW > 5) ? customW : (resolved.base ? resolved.base.amount : 100);
  const scaleRatio = (resolved.base && resolved.base.amount) ? (chosenWeight / resolved.base.amount) : 1;
  return {
    recipe: resolved,
    shortName: shortRecipeName(resolved.name),
    icon: resolved.icon || '🍳',
    chosenWeight,
    scaleRatio
  };
}

const SHARED_PREP_DICT = [
  { key: '大蒜', icon: '🧄', re: /大?蒜/, tip: '一次剥完所有蒜，再按各菜切末/切片分碟，菜板只弄脏一次' },
  { key: '香菜', icon: '🌿', re: /香菜/, tip: '一次洗净拍干切碎，分盘留到各菜出锅撒顶' },
  { key: '生姜', icon: '🫚', re: /生?姜/, tip: '一次洗净切片/切丝分碟' },
  { key: '黄柠檬', icon: '🍋', re: /柠檬/, tip: '先统一削皮屑备用，再切开挤汁' },
  { key: '圆白菜 / 包菜', icon: '🥬', re: /圆白菜|包菜/, tip: '一次洗净甩干拍干，再按各菜手撕大片或刨细丝' },
  { key: '鲜菌菇', icon: '🍄', re: /菌菇|口蘑|香菇|杏鲍菇|白玉菇|平菇/, tip: '一次清洗控干按各菜切丁/去根' },
  { key: '马苏里拉芝士碎', icon: '🧀', re: /芝士/, tip: '冷冻室一次抓出全部芝士碎分碟称好，袋子立刻回冻' },
  { key: '淡口味味噌', icon: '🥣', re: /味噌/, tip: '一次拿出味噌盒称完所有菜需要的份量再收柜' },
  { key: '日式酱油', icon: '🍶', re: /酱油/, tip: '多道菜共用，一次性称完各碗再收瓶' },
  { key: '豆腐', icon: '🧈', re: /豆腐/, tip: '一次切块或压干捏碎分盘' },
  { key: '干辣椒', icon: '🌶️', re: /干红?辣椒/, tip: '一次用厨房剪剪段放小碟' }
];

function detectSharedPrepItems(resolvedList){
  const shared = [];
  SHARED_PREP_DICT.forEach(entry => {
    const usages = [];
    resolvedList.forEach(item => {
      const ingMatch = (item.recipe.ingredients || []).find(line => entry.re.test(line));
      if(ingMatch){
        const parts = ingMatch.split(/[+＋]/).map(s => s.trim()).filter(s => entry.re.test(s));
        const snippet = (parts[0] || ingMatch).trim();
        usages.push({ dish: item.shortName, icon: item.icon, detail: snippet });
      }
    });
    if(usages.length >= 2){
      shared.push({ key: entry.key, icon: entry.icon, tip: entry.tip, usages });
    }
  });
  return shared;
}

function isStepPreheat(s){
  return /预热/.test((s.text || '') + ' ' + (s.label || ''));
}
function isStepPrepCut(s){
  const txt = (s.text || '') + ' ' + (s.label || '');
  return s.fire === 'off' && /水槽|菜板|洗净|手撕|剖|切|刨|拍干|烧开水|淘洗/.test(txt) && !/装盘|出炉|分装|撒/.test(txt);
}
function isStepFinishPlate(s){
  const txt = (s.text || '') + ' ' + (s.label || '');
  return s.fire === 'off' && /装盘|分装|出炉提香|趁脆开吃|关火/.test(txt);
}
function isStepBackgroundWait(s){
  if(s.floatTimer && s.floatTimer.sec >= 120) return true;
  const txt = (s.text || '') + ' ' + (s.label || '');
  if(/干煸|翻炒|爆炒|焯水|煸香|划散/.test(txt)) return false;
  if((s.timer || 0) >= 300 && /烤|焗|炖|焖|煮|发|醒|静置|泡/.test(txt)) return true;
  return false;
}
function estimateDishCookSec(r){
  const sumTimers = (r.cook || []).reduce((acc, s) => acc + (s.timer || 0) + ((s.floatTimer && s.floatTimer.sec && !s.timer) ? s.floatTimer.sec : 0), 0);
  if(sumTimers > 0) return sumTimers;
  return (r.cookMinutes || 10) * 60;
}

function buildMergedMealRecipe(resolvedList){
  const shared = detectSharedPrepItems(resolvedList);
  const titleNames = resolvedList.map(x => x.shortName).join(' + ');

  // 1. 合并营养估算（按各菜单份汇总）
  let sumKcal = 0, sumP = 0, sumC = 0, sumF = 0, hasNut = false;
  resolvedList.forEach(x => {
    const n = x.recipe.nutrition;
    if(n){
      hasNut = true;
      sumKcal += n.kcal || 0;
      sumP += n.protein || 0;
      sumC += n.carbs || 0;
      sumF += n.fat || 0;
    }
  });

  // 2. 合并容器、去重工具、合并食材清单
  const vessels = [];
  const tools = [];
  const toolSeen = new Set();
  const ingredients = [];
  const warns = [];

  if(shared.length){
    warns.push('【同类项已自动合并】' + shared.map(sh => `${sh.icon} ${sh.key}（${sh.usages.map(u => `${u.dish}：${u.detail}`).join(' ｜ ')}）→ ${sh.tip}`).join('；'));
  }
  warns.push('【全流程单界面并行，不用关菜 A 开菜 B】烤箱/慢炖等免守步骤会自动挂到顶栏后台计时，快手炒菜自动安排在最后几分钟插空开火，保证多道菜同一分钟热腾腾齐上桌！');

  resolvedList.forEach(x => {
    const tag = `${x.icon} ${x.shortName}`;
    (x.recipe.vessels || []).forEach(v => {
      vessels.push({ name: `【${x.shortName}】${v.name}`, use: v.use });
    });
    (x.recipe.tools || []).forEach(t => {
      const norm = t.split(/[（(]/)[0].trim();
      if(!toolSeen.has(norm)){
        toolSeen.add(norm);
        tools.push(t);
      }
    });
    ingredients.push(`━━ ${tag}（主料 ${x.recipe.base.name} ${x.chosenWeight}${x.recipe.base.unit}）━━`);
    (x.recipe.ingredients || []).forEach(g => ingredients.push(`${x.icon} ${g}`));
  });

  // 3. 合并集中称量波次（每个 item 锁定 fixedVal，过滤炒菜油）
  const mergedBowls = [];
  resolvedList.forEach(x => {
    const srcBowls = normalizeBowls(x.recipe);
    srcBowls.forEach(b => {
      const items = (b.items || []).map(it => {
        const f = getFlavorFactor(x.recipe, it.name);
        const val = roundNice(x.chosenWeight * it.r * f);
        return Object.assign({}, it, {
          fixedVal: val,
          note: (it.note ? it.note + ' · ' : '') + `归属：${x.shortName}`
        });
      });
      if(items.length){
        mergedBowls.push({
          name: `${x.icon} ${x.shortName} · ${b.name}`,
          stepTag: `合炉称量 · ${x.shortName}`,
          instruction: b.instruction || '放上容器归零依次称入',
          afterAction: b.afterAction || null,
          items
        });
      }
    });
  });
  mergedBowls.forEach((b, idx) => {
    b.stepTag = `合炉称量 ${idx + 1} / ${mergedBowls.length} · ${b.name.split('·')[0].trim()}`;
    if(idx === mergedBowls.length - 1){
      b.afterAction = { text: '全部菜品的调料已一次称完！所有瓶罐与电子秤收柜清场，下面进入合炉并行开做', timer: 0 };
    }
  });

  // 4. 构建真正的并行烹饪总时间轴
  const preheatSteps = [];
  const prepCutParts = [];
  const finishParts = [];
  const dishActiveQueues = [];

  resolvedList.forEach(x => {
    const active = [];
    let seenFire = false;
    (x.recipe.cook || []).forEach((s, idx) => {
      const isLast = idx === (x.recipe.cook.length - 1);
      if(!seenFire && isStepPreheat(s)){
        preheatSteps.push({ dish: x, step: s });
        return;
      }
      if(!seenFire && isStepPrepCut(s)){
        prepCutParts.push({ dish: x, step: s });
        return;
      }
      if(isLast && isStepFinishPlate(s)){
        finishParts.push({ dish: x, step: s });
        return;
      }
      seenFire = true;
      active.push(Object.assign({}, s, { _dish: x }));
    });
    dishActiveQueues.push({
      dish: x,
      totalSec: estimateDishCookSec(x.recipe),
      steps: active
    });
  });

  // 按耗时从长到短排序：长时主菜先启动，短时快手菜自动插空到长时后台窗口
  dishActiveQueues.sort((a, b) => b.totalSec - a.totalSec);

  const mergedCook = [];
  let stepNo = 1;
  const pushStep = (obj) => {
    obj.label = `${stepNo} · ${obj.label}`;
    mergedCook.push(obj);
    stepNo++;
  };

  // Phase 1: 统一预热
  if(preheatSteps.length){
    const txt = preheatSteps.map(p => `${p.dish.icon}【${p.dish.shortName}】${p.step.text.replace(/^【[^】]+】/, '')}`).join('；');
    pushStep({
      text: `【合炉预热】先一次性打开需要预热的电器：${txt}`,
      detail: '趁预热空档完成所有菜的合并切配，零干等时间。',
      visual: 'rest',
      fire: 'large',
      timer: 0,
      label: '【合炉预热】一次开炉预热',
      speak: '第一步先一次性开启烤箱预热，然后去菜板合并切配所有菜。'
    });
  }

  // Phase 2: 合并同类项切配（菜板只洗一次！）
  if(prepCutParts.length || shared.length){
    const sharedLines = shared.map(sh => `${sh.icon}【一次处理${sh.key}】${sh.usages.map(u => `${u.dish}：${u.detail}`).join(' ＋ ')}（${sh.tip}）`);
    const dishCutLines = prepCutParts.map(p => `${p.dish.icon}【${p.dish.shortName}】${p.step.text.replace(/^【[^】]+】/, '')}`);
    const bodyText = (sharedLines.length ? `先统一处理共用食材 → ${sharedLines.join('；')}。再完成各菜洗切：` : '按菜一次洗切备齐：') + dishCutLines.join('；') + ' → 菜板刀具一次性收进水槽！';
    pushStep({
      text: `【合并切配 · 菜板只用一次】${bodyText}`,
      detail: sharedLines.length
        ? '共用食材（如蒜、香菜、菌菇等）只需拿一次、切一次、分别放进对应小碟，绝不重复洗切，切完直接清理台面进入开火！'
        : '所有菜品的洗切在此一步全部做完，菜板刀具一次清进水槽，后面全程专心控火。',
      visual: 'fold',
      fire: 'off',
      timer: 0,
      label: '【合并切配】同类项一次切分 + 菜板收水槽',
      speak: shared.length
        ? `合并切配开始，先把共用的${shared.map(s=>s.key).join('和')}一次处理好分碟，再把各道菜切配完，菜板一次性收进水槽。`
        : '合并切配开始，一次性切配完所有菜的食材，菜板收进水槽。'
    });
  }

  // Phase 3: 主菜推进 + 后台自动挂起 + 快手菜卡点插空
  const primary = dishActiveQueues[0];
  const secondary = dishActiveQueues.slice(1);
  const splicedIds = new Set();

  // 找到主菜最后一个长时间后台挂起步骤（例如彩椒焗烤 13 分钟 / 排骨最后炖 20 分钟），把快手菜插在它后面！
  let lastLongBgIdx = -1;
  if(primary){
    primary.steps.forEach((s, idx) => {
      const bgSec = (s.floatTimer && s.floatTimer.sec) || (isStepBackgroundWait(s) ? (s.timer || 0) : 0);
      if(bgSec >= 300) lastLongBgIdx = idx;
    });
  }

  function formatCookStepForMerge(s, dish, extraWaitHint){
    const bgWait = isStepBackgroundWait(s);
    const copy = Object.assign({}, s);
    delete copy._dish;
    const cleanText = (copy.text || '').replace(/^【([^】]+)】/, `【${dish.icon} ${dish.shortName} · $1】`);
    copy.text = cleanText.startsWith('【') ? cleanText : `【${dish.icon} ${dish.shortName}】${cleanText}`;
    const cleanLbl = (copy.label || '').replace(/^\d+\s*·\s*/, '');
    copy.label = `${dish.icon} ${dish.shortName} · ${cleanLbl}`;
    if(extraWaitHint) copy.waitHint = extraWaitHint;

    // 如果是免守后台步骤（烤箱/慢炖），强制转为非阻塞 floatTimer，绝不锁死屏幕！
    if(bgWait){
      const sec = (copy.floatTimer && copy.floatTimer.sec) || copy.timer || 0;
      if(sec > 0){
        copy.floatTimer = {
          label: (copy.floatTimer && copy.floatTimer.label) || `${dish.icon} ${dish.shortName}`,
          sec
        };
        copy.timer = 0;
      }
    }
    return copy;
  }

  if(primary){
    primary.steps.forEach((s, idx) => {
      const formatted = formatCookStepForMerge(s, primary.dish, null);
      pushStep(formatted);

      // 如果刚把主菜最后一个长时后台步挂到顶栏，立刻把能在空档完成的快手菜卡点插进来！
      if(idx === lastLongBgIdx && secondary.length){
        const bgLabel = (formatted.floatTimer && formatted.floatTimer.label) || primary.dish.shortName;
        const bgMin = Math.round(((formatted.floatTimer && formatted.floatTimer.sec) || 600) / 60);

        secondary.forEach(secQueue => {
          const needMin = Math.max(2, Math.round((secQueue.dish.recipe.cookMinutes || 5)));
          const triggerRemain = Math.min(bgMin, needMin + 1);
          splicedIds.add(secQueue.dish.recipe.name);

          secQueue.steps.forEach((ss, sIdx) => {
            const waitHint = (sIdx === 0)
              ? (triggerRemain < bgMin
                  ? `主菜「${bgLabel}」正在顶栏倒计时（共 ${bgMin} 分钟）！等顶栏剩约 ${triggerRemain} 分钟时再开始做「${secQueue.dish.shortName}」，两道菜就能同一分钟热腾腾齐上桌！`
                  : `主菜「${bgLabel}」已挂到顶栏后台计时，现在正好立刻同步开做「${secQueue.dish.shortName}」！`)
              : null;
            pushStep(formatCookStepForMerge(ss, secQueue.dish, waitHint));
          });
        });
      }
    });
  }

  // 未被插空的其余次菜顺序接上（无需切换食谱）
  secondary.forEach(secQueue => {
    if(splicedIds.has(secQueue.dish.recipe.name)) return;
    secQueue.steps.forEach(ss => {
      pushStep(formatCookStepForMerge(ss, secQueue.dish, null));
    });
  });

  // Phase 4: 同分钟齐上桌与分装
  if(finishParts.length){
    const txt = finishParts.map(p => `${p.dish.icon}【${p.dish.shortName}】${p.step.text.replace(/^【[^】]+】/, '')}`).join('；');
    pushStep({
      text: `【同分钟齐上桌与分装】${txt}`,
      detail: '确认顶栏所有后台计时器到点出炉，趁热撒提香料上桌；耐冷藏的主菜顺手分装一份留明天午饭。',
      visual: 'plate',
      fire: 'off',
      timer: 0,
      label: '【同分钟齐上桌】出炉撒料 + 次日便当分装',
      speak: '所有菜都快到点了，趁热撒料装盘齐上桌，耐冷藏的顺手留一份明天午饭。'
    });
  }

  return {
    name: `合炉总控：${titleNames}`,
    subtitle: `${resolvedList.length} 道菜统一统筹 · 共用食材只切一次 · 烤箱/慢炖自动挂顶栏计时`,
    category: '合炉菜单',
    icon: '🔥',
    isMergedMeal: true,
    sourceRecipes: resolvedList.map(x => x.recipe),
    nutrition: hasNut ? {
      kcal: Math.round(sumKcal),
      protein: Math.round(sumP * 10) / 10,
      carbs: Math.round(sumC * 10) / 10,
      fat: Math.round(sumF * 10) / 10,
      addedSugar: 0,
      highlight: `${resolvedList.length} 道菜单份合计估算`
    } : null,
    overnight: {
      ok: true,
      tag: '🔥 多菜并行总控 · 零切换开做',
      note: '蔬菜类当晚趁脆吃完，耐冷藏蛋白质主菜（如彩椒焗盅/炖菜/蛋饼）留一半作明天午饭。'
    },
    base: { name: '合炉总控（各菜份量已在今日菜单锁定）', amount: 100, unit: '份', vessel: '总台面' },
    warns,
    vessels,
    tools,
    ingredients,
    bowls: mergedBowls,
    cook: mergedCook
  };
}

window.startMergedMeal = function(){
  const names = (state.mealPlan && state.mealPlan.items) || [];
  const chosen = names.map(n => recipes.find(r => r.name === n)).filter(Boolean);
  if(chosen.length < 2){
    if(chosen.length === 1) startR(recipes.indexOf(chosen[0]));
    return;
  }
  const resolvedList = chosen.map(resolvePlannedRecipe);
  const merged = buildMergedMealRecipe(resolvedList);
  baseRecipe = merged;
  vi = 0;
  R = merged;
  bowls = normalizeBowls(R);
  bw = R.base.amount;
  detectedBaseW = bw;
  bi = 0; ii = 0; bowlReady = false; prepChecks = {};
  panBatch = 1; panWaitingNext = false;
  goPrep();
};

function renderPlanner(){
  ensureMealPlanMeta();
  const targetTime = (state.mealPlan && state.mealPlan.targetTime) || '18:30';
  if($('plan-time')) $('plan-time').value = targetTime;
  const names = (state.mealPlan && state.mealPlan.items) || [];
  const chosen = names.map(n => recipes.find(r => r.name === n)).filter(Boolean);

  if(!chosen.length){
    $('planner-body').innerHTML = renderDailyReminderCard() + `<div class="card" style="text-align:center;padding:42px 20px">
      <div class="title-md" style="margin-bottom:8px">今日菜单还是空的</div>
      <p style="font-size:14px;color:var(--ink-2);max-width:460px;margin:0 auto 18px">
        在「食谱发现」里给想做的 2 道或多道菜点 <strong>「+ 加入今日菜单」</strong>（例如：彩椒菌菇芝士焗盅 + 酸辣手撕包菜），点<strong>「🔥 一键合炉开做」</strong>即可自动合并切蒜备菜、一次称料，并把烤箱计时挂到顶栏无缝并行炒菜！
      </p>
      <button class="btn btn-primary" onclick="switchTab('discover')">去挑今天想做的菜 →</button>
    </div>`;
    return;
  }

  const resolvedList = chosen.map(resolvePlannedRecipe);
  const sharedPrep = chosen.length >= 2 ? detectSharedPrepItems(resolvedList) : [];

  // 1. 汇总全部异步前置任务（倒序按提前量排列，直接兼容未来机器人任务队列）
  const timeline = [];
  resolvedList.forEach(item=>{
    const r = item.recipe;
    (r.leadTasks || []).forEach(t=>{
      timeline.push({
        recipe: r.name,
        offsetMinutes: t.offsetMinutes || 30,
        clock: calcClockOffset(targetTime, t.offsetMinutes || 30),
        label: t.label,
        text: t.text,
        zone: t.zone || '',
        robotAction: t.robotAction || 'prep'
      });
    });
  });
  timeline.sort((a,b) => b.offsetMinutes - a.offsetMinutes);

  // 2. 合并食材与库存对照
  const allIngs = [];
  resolvedList.forEach(item=>{
    const fm = evalFridgeMatch(item.recipe);
    allIngs.push({recipe: item.recipe.name, have: fm.have, missing: fm.missing});
  });
  const missingSet = new Set();
  allIngs.forEach(x=>x.missing.forEach(m=>missingSet.add(m)));

  // 3. 汇总设备并行占用
  const appUsage = {};
  resolvedList.forEach(item=>{
    (item.recipe.appliances || []).forEach(a=>{
      appUsage[a] = appUsage[a] || [];
      appUsage[a].push(item.shortName);
    });
  });

  const mergedBanner = chosen.length >= 2 ? `
    <div class="card" style="margin-bottom:18px;border:1.5px solid var(--accent);background:linear-gradient(135deg,#fffaf5 0%,#ffffff 100%)">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap">
        <div style="flex:1;min-width:240px">
          <div class="eyebrow" style="color:var(--accent);margin-bottom:4px">🔥 多菜合炉并行总控（无需关菜 A 开菜 B）</div>
          <div class="title-md" style="margin-bottom:6px">${resolvedList.map(x => `${x.icon} ${x.shortName}`).join(' ＋ ')}</div>
          <div style="font-size:13px;color:var(--ink-2);line-height:1.6">
            ${sharedPrep.length
              ? `<strong>已发现 ${sharedPrep.length} 项跨菜共用食材自动合并：</strong>` + sharedPrep.map(s => `${s.icon}${s.key}`).join('、') + '（一次洗切分碟，菜板只洗一次）；烤箱/慢炖自动挂顶栏后台倒计时，快手菜最后卡点插空出锅。'
              : '自动合并备菜洗切、一次称完所有需称调料、烤箱/慢炖自动挂顶栏倒计时并插空炒快手菜，同分钟热腾腾齐上桌。'}
          </div>
        </div>
        <button class="btn btn-accent" style="height:48px;padding:0 22px;font-size:15px;font-weight:600" onclick="startMergedMeal()">🔥 一键合炉开做（${chosen.length} 道并行）→</button>
      </div>
      ${sharedPrep.length ? `
        <div style="margin-top:12px;padding-top:10px;border-top:1px dashed var(--line);display:flex;flex-direction:column;gap:5px">
          ${sharedPrep.map(sh => `<div style="font-size:12.5px;color:var(--ink-2)"><strong>${sh.icon} 共用${sh.key}：</strong>${sh.usages.map(u => `${u.dish}（${u.detail}）`).join(' ＋ ')}</div>`).join('')}
        </div>
      ` : ''}
    </div>
  ` : '';

  $('planner-body').innerHTML = renderDailyReminderCard() + mergedBanner + `
    <div class="grid-2" style="margin-bottom:18px">
      <div class="card">
        <div class="eyebrow">已选菜品（${chosen.length} 道 · 可先调好每道份量与档位再一键合炉）</div>
        <div style="display:flex;flex-direction:column;gap:10px">
          ${resolvedList.map(item=>{
            const r = item.recipe;
            const origR = recipes.find(x => x.name === r.name);
            const idx = recipes.indexOf(origR);
            const vIdx = state.mealPlan.variants[r.name] || 0;
            const baseDefault = r.base ? r.base.amount : 100;
            const unit = (r.base && r.base.unit) || 'g';
            const isDouble = Math.abs(item.chosenWeight - baseDefault * 2) < 1;
            return `<div style="padding:10px 12px;background:var(--bg);border-radius:10px;display:flex;flex-direction:column;gap:8px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div>
                  <div style="font-weight:600;font-size:14px">${item.icon} ${r.name}</div>
                  <div class="meta">${r.category} · 主料 ${r.base.name}</div>
                </div>
                <div style="display:flex;gap:6px;flex-shrink:0">
                  <button class="btn btn-xs" onclick="startR(${idx})">单做</button>
                  <button class="btn btn-xs" onclick="toggleMealPlanItem('${r.name}');renderPlanner()">移除</button>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <span class="meta">份量：</span>
                <button class="btn btn-xs ${!isDouble && item.chosenWeight===baseDefault?'btn-primary':''}" onclick="scaleMealPlanWeight('${r.name}', 1)">1× (${baseDefault}${unit})</button>
                <button class="btn btn-xs ${isDouble?'btn-primary':''}" onclick="scaleMealPlanWeight('${r.name}', 2)">2× 翻倍 (${baseDefault*2}${unit})</button>
                <input type="number" class="field" style="width:74px;height:28px;font-size:12px;text-align:center;font-family:var(--mono)" value="${item.chosenWeight}" onchange="setMealPlanWeight('${r.name}', this.value)">
                <span class="meta">${unit}</span>
              </div>
              ${origR && origR.variants && origR.variants.length ? `
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  <span class="meta">档位：</span>
                  <select class="field" style="height:28px;font-size:12px;padding:0 8px;max-width:100%" onchange="setMealPlanVariant('${r.name}', this.value)">
                    ${origR.variants.map((v, vi2)=>`<option value="${vi2}" ${vi2===vIdx?'selected':''}>${v.label}</option>`).join('')}
                  </select>
                </div>
              ` : ''}
            </div>`;
          }).join('')}
        </div>
      </div>

      <div class="card">
        <div class="eyebrow">库存核对与设备并行</div>
        ${missingSet.size > 0
          ? `<div class="notice"><strong>冰箱暂缺 ${missingSet.size} 样（建议补货）：</strong>${Array.from(missingSet).join('、')}</div>`
          : `<div class="notice notice-ok"><strong>冰箱现有食材已全覆盖今日菜单</strong>，可直接点上方一键合炉开工。</div>`
        }
        <div style="margin-top:10px">
          <div style="font-size:12px;font-weight:600;color:var(--ink-2);margin-bottom:6px">厨房设备占用检查</div>
          ${Object.keys(appUsage).length ? Object.entries(appUsage).map(([ap, list])=>`
            <div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px dashed var(--line);font-size:13px">
              <span>${ap}</span>
              <span class="${list.length>1?'status-text over':'meta'}">${list.length>1 ? '顺次共用：' + list.join(' → ') : list[0]}</span>
            </div>
          `).join('') : '<div class="meta">无需占灶具，可直接冷餐/饮品组合。</div>'}
        </div>
      </div>
    </div>

    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
        <div>
          <div class="eyebrow" style="margin:0">复合备餐前置时间轴（按开饭时间 ${targetTime} 自动倒推）</div>
        </div>
        ${timeline.length ? `<div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-sm btn-primary" onclick="exportMealPlanIcs(0)">导出今天菜单闹钟 (.ics)</button>
          <button class="btn btn-sm" onclick="exportMealPlanIcs(1)">导出明天菜单闹钟 (.ics)</button>
        </div>` : ''}
      </div>
      ${timeline.length ? timeline.map(t=>`
        <div class="timeline-item">
          <div>
            <div class="tl-time">${t.clock}</div>
            <div class="meta">${t.label}</div>
          </div>
          <div>
            <div style="font-weight:600;font-size:14px;margin-bottom:2px">${t.recipe} ${t.zone?`<span class="tag">${t.zone}</span>`:''} <span class="tag" style="font-family:var(--mono)">${t.robotAction}</span></div>
            <div style="font-size:13.5px;color:var(--ink-2)">${t.text}</div>
          </div>
        </div>
      `).join('') : '<div class="meta" style="padding:12px 0">今日所选菜品均为即时快手菜，无需提前解冻或泡发。</div>'}
    </div>
  `;
}

function deductRecipesFromInventory(recipeList){
  let changed = [];
  recipeList.forEach(r=>{
    const baseAmt = r.base ? r.base.amount : 0;
    const baseName = r.base ? r.base.name : '';
    const tryDeduct = (name, amt) => {
      if(!name || !amt) return;
      const k = name.replace(/^(冷冻|新鲜|鲜|纯|无糖|原味|全脂|无盐|广式|增城|自制)/,'').split(/[（(\/·\s]/)[0];
      const item = state.inventory.find(x => x.name.includes(k) || k.includes(x.name));
      if(item && item.qty > 0){
        const next = Math.max(0, Math.round((item.qty - amt) * 10) / 10);
        if(next !== item.qty){
          item.qty = next;
          changed.push(`${item.name} → 剩 ${next}${item.unit}`);
        }
      }
    };
    tryDeduct(baseName, baseAmt);
    const activeBowls = normalizeBowls(r);
    activeBowls.forEach(b=>b.items.forEach(it=>{
      tryDeduct(it.name, roundNice(baseAmt * it.r));
    }));
  });
  saveState();
  return changed;
}

window.completeMealDeduct = function(){
  const names = (state.mealPlan && state.mealPlan.items) || [];
  const chosen = names.map(n => recipes.find(r => r.name === n)).filter(Boolean);
  if(!chosen.length) return;
  const changed = deductRecipesFromInventory(chosen);
  alert(changed.length ? ('已自动扣减库存：\n' + changed.join('\n')) : '未匹配到可扣减库存项，可在“冰箱与设备”页手动调整。');
  renderPlanner();
};

window.deductCurrentRecipeAndHome = function(){
  if(R){
    const list = (R.isMergedMeal && Array.isArray(R.sourceRecipes) && R.sourceRecipes.length) ? R.sourceRecipes : [R];
    const changed = deductRecipesFromInventory(list);
    if(changed.length) alert('已自动扣减库存：\n' + changed.join('\n'));
  }
  switchTab('fridge');
};

// ═══════════════════════════════════════════════════════════════════════
// 视图 3：冰箱、调料与设备库（位置 + 动态余量 + 自动补货单）
// ═══════════════════════════════════════════════════════════════════════
const INV_ZONES = ['全部', '冷冻室', '冷藏室', '调料架', '常温干货', '厨房设备'];

window.setInvZone = function(z){ invZone = z; renderFridge(); };
window.adjustInvQty = function(id, delta){
  const item = state.inventory.find(x=>x.id===id);
  if(!item) return;
  item.qty = Math.max(0, Math.round((item.qty + delta) * 10) / 10);
  saveState();
  renderFridge();
};
window.restockItem = function(id){
  const item = state.inventory.find(x=>x.id===id);
  if(!item) return;
  item.qty = Math.max(item.minQty * 2, item.qty + Math.max(100, item.minQty));
  saveState();
  renderFridge();
};
window.deleteInvItem = function(id){
  state.inventory = state.inventory.filter(x=>x.id!==id);
  saveState();
  renderFridge();
};

window.openAddInvModal = function(){
  const root = $('modal-root');
  root.classList.remove('hidden');
  root.innerHTML = `<div class="modal-backdrop" onclick="if(event.target===this)closeModal()">
    <div class="modal-card">
      <div class="eyebrow">入库登记</div>
      <div class="title-md" style="margin-bottom:14px">新增食材或调料</div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <input id="ni-name" class="field" placeholder="名称（如：芥蓝、白奇亚籽、第戎芥末）">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <select id="ni-zone" class="field">
            <option value="冷藏室">冷藏室</option>
            <option value="冷冻室">冷冻室</option>
            <option value="调料架">调料架</option>
            <option value="常温干货">常温干货</option>
          </select>
          <input id="ni-loc" class="field" placeholder="具体位置（如：冷藏二层）">
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 80px;gap:8px">
          <input id="ni-qty" type="number" class="field" placeholder="当前余量" value="200">
          <input id="ni-min" type="number" class="field" placeholder="补货下限" value="50">
          <input id="ni-unit" class="field" placeholder="单位" value="g">
        </div>
        <input id="ni-note" class="field" placeholder="备注（如：开封日期、用途）">
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px">
          <button class="btn btn-sm" onclick="closeModal()">取消</button>
          <button class="btn btn-sm btn-primary" onclick="submitNewInv()">保存入库</button>
        </div>
      </div>
    </div>
  </div>`;
};
window.submitNewInv = function(){
  const name = ($('ni-name').value || '').trim();
  if(!name) return;
  state.inventory.unshift({
    id: 'inv-' + Date.now(),
    name,
    zone: $('ni-zone').value,
    location: ($('ni-loc').value || '').trim() || $('ni-zone').value,
    qty: parseFloat($('ni-qty').value) || 0,
    minQty: parseFloat($('ni-min').value) || 0,
    unit: ($('ni-unit').value || 'g').trim(),
    note: ($('ni-note').value || '').trim()
  });
  saveState();
  closeModal();
  renderFridge();
};

function renderFridge(){
  const tag = $('hub-mode-tag');
  if(tag){
    tag.textContent = hubAvailable ? 'Mac 本地常驻落盘（8300 独立端口）' : '浏览器本地存储模式';
  }

  const lowList = state.inventory.filter(x => (x.qty || 0) <= (x.minQty || 0));
  const rb = $('restock-box');
  if(lowList.length){
    rb.classList.remove('hidden');
    rb.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px">
      <strong>智能补货清单（${lowList.length} 项低于常备线）</strong>
      <span class="meta">买完点一下自动入库</span>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      ${lowList.map(x=>`<button class="btn btn-xs" style="background:#fff" onclick="restockItem('${x.id}')">+ ${x.name}（剩 ${x.qty}${x.unit}）</button>`).join('')}
    </div>`;
  } else {
    rb.classList.add('hidden');
  }

  $('inv-zone-tabs').innerHTML = INV_ZONES.map(z=>`
    <button class="cat-tab ${invZone===z?'active':''}" onclick="setInvZone('${z}')">${z}</button>
  `).join('');

  const box = $('inv-list-box');
  if(invZone === '厨房设备'){
    box.innerHTML = (state.appliances || []).map(a=>`
      <div class="inv-row">
        <div>
          <div style="font-weight:600;font-size:14.5px">${a.name} <span class="tag">${a.location || ''}</span></div>
          <div class="meta">${a.note || a.protocol || ''}</div>
        </div>
        <span class="tag tag-ok">${a.status || '可用'}</span>
        <span class="meta">槽位 ${a.slots || 1}</span>
      </div>
    `).join('');
    return;
  }

  const items = state.inventory.filter(x => invZone === '全部' || x.zone === invZone);
  box.innerHTML = items.map(x=>{
    const isLow = (x.qty || 0) <= (x.minQty || 0);
    const step = (x.unit === '个' || x.unit === '根') ? 1 : 50;
    return `<div class="inv-row">
      <div>
        <div style="font-weight:600;font-size:14.5px">
          ${x.name}
          <span class="tag">${x.zone} · ${x.location || ''}</span>
          ${isLow ? '<span class="tag tag-warn">待补货</span>' : ''}
        </div>
        <div class="meta">${x.note || ''} · 常备下限 ${x.minQty}${x.unit}</div>
      </div>
      <div class="qty-ctrl">
        <button class="btn btn-xs" onclick="adjustInvQty('${x.id}', ${-step})">−${step}</button>
        <span class="qty-val">${x.qty}${x.unit}</span>
        <button class="btn btn-xs" onclick="adjustInvQty('${x.id}', ${step})">+${step}</button>
      </div>
      <button class="btn btn-xs btn-ghost" title="删除" onclick="deleteInvItem('${x.id}')">×</button>
    </div>`;
  }).join('');
}

// ═══════════════════════════════════════════════════════════════════════
// 视图 4–8：单菜备料、主料换算、分碗称重、开火指挥（完整保留全部核心特性）
// ═══════════════════════════════════════════════════════════════════════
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
    R.flavorModes = v.flavorModes || baseRecipe.flavorModes;
    R.nutrition = v.nutrition || baseRecipe.nutrition;
    R.overnight = v.overnight || baseRecipe.overnight;
  } else {
    vi = 0; R = baseRecipe;
  }
  bowls = normalizeBowls(R);
  panPerBatch = (R.batchLoop && R.batchLoop.defaultPerPan) || 1;
}

function renderVariantPicker(containerId){
  const el = $(containerId);
  if(!el) return;
  if(!baseRecipe || !baseRecipe.variants || !baseRecipe.variants.length){
    el.classList.add('hidden'); el.innerHTML = ''; return;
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
  if($('pg-prep').classList.contains('active')){ prepChecks = {}; goPrep(); }
  else if($('pg-main').classList.contains('active')){ renderVariantPicker('main-variants'); updMain(); }
};

window.startR = function(i){
  baseRecipe = recipes[i];
  vi = 0; applyVariant(0);
  bw = 0; detectedBaseW = 0; bi = 0; ii = 0; bowlReady = false; prepChecks = {};
  panBatch = 1; panWaitingNext = false;
  goPrep();
};

function renderPrepFlavorBar(){
  const fm = (R && R.flavorModes && R.flavorModes[flavorMode]) || null;
  $('prep-flavor-bar').innerHTML = `
    <div>
      <div style="font-size:13px;font-weight:600">${fm ? fm.label : (flavorMode==='light'?'清淡健康版':'原汁原味版')}</div>
      <div class="meta">${fm ? fm.note : '油/盐/糖克重随口味档位实时缩放'}</div>
    </div>
    <div class="flavor-seg">
      <button class="flavor-btn light ${flavorMode==='light'?'active':''}" onclick="setFlavorMode('light')">清淡健康版</button>
      <button class="flavor-btn orig ${flavorMode==='original'?'active':''}" onclick="setFlavorMode('original')">原汁原味版</button>
    </div>
  `;
}

window.goPrep = function(){
  showPage('pg-prep');
  $('pt').textContent = R.name;
  $('pt-sub').textContent = R.subtitle || ('主料参考 ' + R.base.name + ' ' + R.base.amount + R.base.unit);
  renderVariantPicker('prep-variants');
  renderPrepFlavorBar();

  let pwHtml = '';
  if(R.nutrition || R.overnight){
    const n = R.nutrition, ov = R.overnight;
    pwHtml += `<div class="card" style="margin-bottom:14px;padding:12px 16px;display:flex;flex-direction:column;gap:6px">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <div class="eyebrow" style="margin:0">营养估算与冷藏备餐适配（按基准 1 份）</div>
        ${ov ? `<span class="tag ${ov.ok === true ? 'tag-ok' : ov.ok === false ? 'tag-warn' : 'tag-accent'}">${ov.tag}</span>` : ''}
      </div>
      ${n ? `<div style="font-size:13px;font-family:var(--mono);font-weight:600">≈ ${n.kcal} kcal · 蛋白质 ${n.protein}g · 碳水 ${n.carbs}g · 脂肪 ${n.fat}g${n.addedSugar === 0 ? ' · 0 添加糖' : ''}${n.highlight ? ' · ' + n.highlight : ''}</div>` : ''}
      ${ov && ov.note ? `<div style="font-size:13px;color:var(--ink-2)">${ov.note}</div>` : ''}
    </div>`;
  }
  pwHtml += (R.warns || []).map(t=>`<div class="notice">${t}</div>`).join('');
  $('pw').innerHTML = pwHtml;

  let left = '';
  if(R.vessels && R.vessels.length){
    left += `<div class="card" style="margin-bottom:14px"><div class="eyebrow">开做前先摆齐这 ${R.vessels.length} 件容器 / 烤盘（摆上台面再开工）</div><ul class="check-list">`
      + R.vessels.map((v,idx)=>checkItem('v'+idx, `<strong>${v.name}</strong> — <span style="color:var(--ink-2)">${v.use}</span>`)).join('')
      + `</ul></div>`;
  }
  if(R.tools && R.tools.length){
    left += `<div class="card"><div class="eyebrow">开做前先摆齐这 ${R.tools.length} 样工具与耗材（中途绝不临时翻找）</div><ul class="check-list">`
      + R.tools.map((t,idx)=>checkItem('t'+idx, t)).join('')
      + `</ul></div>`;
  }
  $('prep-left').innerHTML = left;

  let right = '';
  if(R.ingredients && R.ingredients.length){
    right += `<div class="card"><div class="eyebrow">食材一次拿出台面</div><ul class="check-list">`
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

window.goMain = function(){
  if(R && R.isMergedMeal){
    bw = R.base.amount || 100;
    detectedBaseW = bw;
    goBowls();
    return;
  }
  showPage('pg-main');
  $('mh-tag').textContent = '主料 · ' + (R.base.vessel || '主容器');
  $('mh-title').textContent = '放入 ' + R.base.name;
  $('mh-sub').textContent = R.base.hint || ('参考量 ' + R.base.amount + R.base.unit + '，自由放多放少都会自动重算');
  $('manual-base-input').placeholder = String(R.base.amount);
  $('manual-base-input').value = detectedBaseW > 5 ? String(detectedBaseW) : '';
  $('manual-base-unit').textContent = R.base.unit || 'g';
  $('btn-main-tare').classList.toggle('hidden', !scaleAdapter.connected);
  renderVariantPicker('main-variants');
  updMain();
  speakMain();
};
window.onManualBase = function(val){
  const n = parseFloat(val);
  if(n > 5){ detectedBaseW = Math.round(n*10)/10; bw = detectedBaseW; }
  else { detectedBaseW = 0; bw = 0; }
  updMain();
};
window.resetMainWeight = function(){
  detectedBaseW = 0; bw = 0; $('manual-base-input').value = '';
  scaleAdapter.tare(); updMain();
};
window.speakMain = function(){
  speak('把' + (R.base.vessel||'碗') + '放上秤归零，倒入' + R.base.name + '，最小参考量' + R.base.amount + R.base.unit);
};
window.useDefaultBase = function(){ bw = R.base.amount; detectedBaseW = R.base.amount; goBowls(); };

function updMain(){
  const liveW = scaleAdapter.connected ? scaleAdapter.currentW() : 0;
  if(liveW > 5) detectedBaseW = liveW;
  const activeW = liveW > 5 ? liveW : detectedBaseW;
  const refW = activeW > 5 ? activeW : R.base.amount;
  bw = activeW > 5 ? activeW : 0;
  $('wm').innerHTML = (scaleAdapter.connected ? liveW : refW).toFixed(1) + '<span class="weight-unit">' + (R.base.unit||'g') + '</span>';

  const minAmt = R.base.minAmount || 0;
  const belowMin = activeW > 5 && minAmt > 0 && activeW < minAmt;
  const warnEl = $('min-warn');

  if(activeW > 5){
    $('ms').textContent = scaleAdapter.connected
      ? '已检测到 ' + activeW.toFixed(1) + 'g，右侧已按此比例与口味重算'
      : '已按手动克重 ' + activeW.toFixed(1) + 'g 实时重算右侧全部配料';
    $('ms').className = 'status-text ' + (belowMin ? 'over' : 'ok');
  } else {
    $('ms').textContent = scaleAdapter.connected
      ? '等待放入主料（右侧暂按最小基准 ' + R.base.amount + R.base.unit + ' 预览）'
      : '独立模式：右侧已按最小基准 ' + R.base.amount + R.base.unit + ' 算好，也可手动改克重';
    $('ms').className = 'status-text';
  }

  if(belowMin){
    const needMore = (minAmt - activeW).toFixed(1);
    warnEl.innerHTML = `<strong>当前 ${activeW.toFixed(1)}g 低于最小起做量（${minAmt}${R.base.unit}）</strong><br>${R.base.minReason || ''}。建议再补 <strong>${needMore}${R.base.unit}</strong>。`;
    warnEl.classList.remove('hidden');
  } else {
    warnEl.classList.add('hidden');
  }

  $('btn-lock-main').textContent = activeW > 5
    ? `锁定 ${activeW.toFixed(1)}${R.base.unit}，开始一次性称料 →`
    : `按最小基准 ${R.base.amount}${R.base.unit} 开始一次性称料 →`;

  if(R.yield){
    const est = Math.max(1, Math.round(R.yield.baseCount * (refW / R.base.amount) * 10) / 10);
    $('yield-badge').textContent = (flavorMode==='light'?'清淡版 · ':'原味版 · ') + '约 ' + est + ' ' + R.yield.unit;
  } else {
    $('yield-badge').textContent = refW.toFixed(0) + R.base.unit + ' 基准';
  }

  let html = '';
  if(R.discrete && R.discrete.length){
    html += `<div style="margin-bottom:12px;padding:8px 10px;border-radius:8px;background:var(--bg)"><div style="font-size:12px;font-weight:600;color:var(--ink-2);margin-bottom:4px">不可拆分食材</div>`;
    R.discrete.forEach(d=>{
      const ratio = refW / d.perBase;
      const valTxt = (d.minBase && refW < d.minBase)
        ? `约 ${Math.round((d.gramEach||50)*ratio)}g`
        : `${Math.max(1, Math.round(ratio))} ${d.unit}（整${d.unit}）`;
      html += `<div style="display:flex;justify-content:space-between;gap:8px;font-size:14px"><span>${d.name}</span><span style="font-family:var(--mono);font-weight:600">${valTxt}</span></div>`;
    });
    html += `</div>`;
  }
  bowls.forEach((b, idx)=>{
    html += `<div style="margin-bottom:12px"><div style="font-size:12px;font-weight:600;color:var(--ink-2);margin-bottom:4px">${idx+1}. ${b.name}</div>`;
    b.items.forEach(item=>{
      const v = roundNice(refW * item.r * getFlavorFactor(R, item.name));
      html += `<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px dashed var(--line);font-size:14px">
        <span>${item.name}${item.note?'<span style="color:var(--ink-3);font-size:12px"> · '+item.note+'</span>':''}</span>
        <span style="font-family:var(--mono);font-weight:600">${v} ${item.unit}</span>
      </div>`;
    });
    html += `</div>`;
  });
  $('ml').innerHTML = html;
}

window.doTare = function(){ scaleAdapter.tare(); };

window.goBowls = function(){
  if(bw <= 5) bw = detectedBaseW > 5 ? detectedBaseW : R.base.amount;
  bi = 0; ii = 0; bowlReady = false;
  showPage('pg-s');
  renderBowlGate();
};
function renderBowlTabs(){
  $('bowl-tabs').innerHTML = bowls.map((b, idx)=>{
    const cls = idx < bi ? 'done' : idx === bi ? 'active' : '';
    return `<button class="bowl-tab ${cls}" onclick="jumpBowl(${idx})">${idx<bi?'✓ ':''}${b.name}</button>`;
  }).join('');
}
window.jumpBowl = function(idx){ bi = idx; ii = 0; bowlReady = false; renderBowlGate(); };

function renderBowlGate(){
  const b = bowls[bi];
  $('sp').textContent = '一次性称料 · ' + b.name;
  renderBowlTabs();
  $('vessel-gate-wrap').classList.remove('hidden');
  $('weigh-wrap').classList.add('hidden');
  $('vg-tag').textContent = b.stepTag || ('碗 ' + (bi+1) + ' / ' + bowls.length);
  $('vg-name').textContent = '准备容器：' + b.name;
  $('vg-inst').textContent = b.instruction || '放上容器后点下方开始';
  $('vg-preview').innerHTML = b.items.map(it=>`
    <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:14px">
      <span>${it.name}</span><span style="font-family:var(--mono);font-weight:600">${calcVal(it)} ${it.unit}</span>
    </div>
  `).join('');
  speak('请准备' + b.name);
}

window.confirmVessel = function(){
  bowlReady = true; ii = 0;
  $('vessel-gate-wrap').classList.add('hidden');
  $('weigh-wrap').classList.remove('hidden');
  if(scaleAdapter.connected) scaleAdapter.tare();
  renderCurItem();
};

function renderCurItem(){
  const b = bowls[bi], item = b.items[ii];
  const val = calcVal(item);
  autoHoldStart = 0; autoAdvancedLock = false;
  $('cur-bowl-label').textContent = b.name + ' · 第 ' + (ii+1) + ' / ' + b.items.length + ' 项';
  $('cur-item-name').textContent = '加入 ' + item.name;
  $('cur-item-note').textContent = item.note || '';
  $('wst').innerHTML = `目标 <strong>${val.toFixed(1)} ${item.unit}</strong>`;
  $('btn-bowl-tare').classList.toggle('hidden', !scaleAdapter.connected);

  $('item-pills').innerHTML = b.items.map((it, idx)=>{
    const cls = idx < ii ? 'done' : idx === ii ? 'active' : '';
    return `<span class="pill ${cls}" onclick="jumpItem(${idx})">${idx<ii?'✓ ':''}${it.name} ${calcVal(it)}${it.unit}</span>`;
  }).join('');

  const box = $('bowl-after-box');
  if(b.afterAction){
    box.innerHTML = `<div style="background:var(--bg);padding:12px 14px;border-radius:10px;font-size:13px">
      <div style="font-weight:600;margin-bottom:4px">本碗称完后</div>
      <div style="color:var(--ink-2)">${b.afterAction.text}</div>
      ${b.afterAction.timer ? `<button class="btn btn-sm btn-accent" style="margin-top:8px" onclick="startFloatTimer('${b.afterAction.timerLabel}', ${b.afterAction.timer})">启动 ${Math.round(b.afterAction.timer/60)} 分钟并行计时</button>` : ''}
    </div>`;
  } else box.innerHTML = '';

  const isLastOfBowl = ii === b.items.length - 1;
  const isLastBowl = bi === bowls.length - 1;
  $('bsn').textContent = isLastOfBowl ? (isLastBowl ? '称料全部完成，收调料去开火 →' : '本碗完成，换下一碗 →') : '好了，下一项 →';
  speakCurItem();
  updWeigh();
}
window.jumpItem = function(idx){ ii = idx; if(scaleAdapter.connected) scaleAdapter.tare(); renderCurItem(); };
window.speakCurItem = function(){ const item = bowls[bi].items[ii]; speak('加入' + item.name + '，' + calcVal(item) + (item.unit==='ml'?'毫升':'克')); };

function updWeigh(){
  const b = bowls[bi];
  if(!b || ii >= b.items.length) return;
  const item = b.items[ii];
  const target = calcVal(item);
  if(!scaleAdapter.connected){
    $('ws2').innerHTML = target.toFixed(1) + '<span class="weight-unit">' + item.unit + '</span>';
    $('wst').innerHTML = '用你的秤称够上面克重，放好点右侧按钮（可随时连泰摩蓝牙秤自动检测）';
    $('sb').style.width = '100%'; $('sb').style.background = 'var(--ok)';
    $('scale-card').className = 'scale-panel';
    $('wss').className = 'status-text';
    $('wss').textContent = item.note || '称好点“好了，下一项”继续';
    return;
  }
  const w = scaleAdapter.currentW();
  $('ws2').innerHTML = w.toFixed(1) + '<span class="weight-unit">g</span>';
  const pct = target > 0 ? Math.min(Math.max(w / target * 100, 0), 100) : 0;
  const tol = Math.max(target * 0.05, 0.5);
  const ok = w > 0 && Math.abs(w - target) <= tol;
  const over = w > target + tol;
  $('sb').style.width = pct + '%';
  $('scale-card').className = 'scale-panel' + (ok ? ' is-ok' : over ? ' is-over' : '');

  if(ok){
    $('sb').style.background = 'var(--ok)';
    $('wss').className = 'status-text ok';
    if(autoAdvance && !item.small){
      if(!autoHoldStart) autoHoldStart = Date.now();
      const held = Date.now() - autoHoldStart;
      $('wss').textContent = '已到位 · ' + Math.max(0,(1800-held)/1000).toFixed(1) + 's 后自动归零切下一项';
      if(held >= 1800 && !autoAdvancedLock){ autoAdvancedLock = true; beep('done'); nextItem(); }
    } else $('wss').textContent = '已到位，点右侧按钮继续';
  } else if(over){
    autoHoldStart = 0; $('sb').style.background = 'var(--warn)';
    $('wss').className = 'status-text over';
    $('wss').textContent = '略多 ' + (w - target).toFixed(1) + ' ' + item.unit;
  } else {
    autoHoldStart = 0; $('sb').style.background = 'var(--accent)';
    $('wss').className = 'status-text';
    $('wss').textContent = '还差 ' + Math.max(0, target - w).toFixed(1) + ' ' + item.unit;
  }
}

window.toggleAuto = function(){ autoAdvance = !autoAdvance; $('sw-auto').classList.toggle('on', autoAdvance); };
window.nextItem = function(){
  const b = bowls[bi];
  if(ii < b.items.length - 1){ ii++; if(scaleAdapter.connected) scaleAdapter.tare(); renderCurItem(); }
  else {
    if(b.afterAction && b.afterAction.timer) startFloatTimer(b.afterAction.timerLabel, b.afterAction.timer);
    if(bi < bowls.length - 1){ bi++; ii = 0; bowlReady = false; renderBowlGate(); }
    else goCook();
  }
};

window.goCookDirect = function(){ if(bw <= 5) bw = detectedBaseW > 5 ? detectedBaseW : R.base.amount; goCook(); };
function estimateActionSec(step){
  if(!step || !step.timer) return 0;
  if(typeof step.actionSec === 'number') return Math.max(0, Math.round(step.actionSec));
  const txt = (step.text || '') + ' ' + (step.label || '');
  if(/整形|搓成|三折|切配|切片|切丁/.test(txt)) return 180;
  if(/混匀|拌匀|搅匀|割包|浇沸水|打发|压成泥|擦干|倒水/.test(txt)) return 90;
  if(/折叠|翻面|下锅|淋汁|煎|焯|入锅/.test(txt)) return 45;
  if(/放凉|静置|焖|泡凉/.test(txt)) return 15;
  return 30;
}
function stopCookTimer(){
  tmrR = false;
  tmrEndAt = 0;
  prepEndAt = 0;
  if(cookInterval){ clearInterval(cookInterval); cookInterval = null; }
  releaseWakeLockIfIdle();
}
function getTotalRemainingSec(){
  const now = Date.now();
  if(tmrPhase === 'prep'){
    const p = tmrR && prepEndAt ? Math.max(0, Math.ceil((prepEndAt - now) / 1000)) : prepLeft;
    return p + tmr;
  }
  if(tmrPhase === 'main'){
    return tmrR && tmrEndAt ? Math.max(0, Math.ceil((tmrEndAt - now) / 1000)) : tmr;
  }
  return tmr;
}
function updateCookTimerUi(){
  if(!$('tn2')) return;
  const s = R && R.cook && R.cook[ci];
  const stepTitle = (inBatchLoop(ci) ? `第 ${panBatch}/${calcTotalBatches()} 锅 · ` : '') + ((s && s.label) || '本步计时');
  const btn = $('bpp');
  const skipBtn = $('btn-skip-prep');
  const eta = $('t-eta');
  const wlTag = wakeLockSentinel ? ' · 屏幕常亮已开' : ' · 锁屏后网页无法响铃';

  if(tmrPhase === 'prep'){
    $('tl2').textContent = `动手准备缓冲（不用碰屏，自动进入 ${fmtTime(tmrT)} 正式计时）`;
    $('tn2').textContent = fmtTime(prepLeft);
    $('tn2').className = 'timer-big urgent';
    $('tb2').style.width = (prepTotal > 0 ? Math.min(100, Math.max(0, prepLeft / prepTotal * 100)) : 0) + '%';
    if(skipBtn) skipBtn.classList.remove('hidden');
    if(tmrR && prepEndAt){
      const finalAt = prepEndAt + tmr * 1000;
      btn.textContent = '暂停计时';
      btn.className = 'btn btn-sm';
      eta.textContent = `约 ${fmtTime(prepLeft)} 后自动开始正式计时 · 整步预计 ${fmtClockHHMM(finalAt)} 到点${wlTag}`;
    } else if(paused){
      btn.textContent = '继续计时';
      btn.className = 'btn btn-sm btn-primary';
      eta.textContent = `动手缓冲已暂停（剩余 ${fmtTime(prepLeft)}，随后自动跑 ${fmtTime(tmrT)}）`;
    }
    return;
  }

  if(skipBtn) skipBtn.classList.add('hidden');
  $('tl2').textContent = stepTitle;
  $('tn2').textContent = fmtTime(tmr);
  $('tn2').className = 'timer-big' + (tmrR && tmr <= 10 ? ' urgent' : '');
  $('tb2').style.width = (tmrT > 0 ? Math.min(100, Math.max(0, tmr / tmrT * 100)) : 0) + '%';

  if(tmrR && tmrEndAt){
    btn.textContent = '暂停计时';
    btn.className = 'btn btn-sm';
    eta.textContent = `正式计时中 · 预计 ${fmtClockHHMM(tmrEndAt)} 到点${wlTag}`;
  } else if(paused){
    btn.textContent = '继续计时';
    btn.className = 'btn btn-sm btn-primary';
    eta.textContent = '计时已暂停 · 点左侧继续';
  } else if(tmrPhase === 'done' || (tmr === 0 && tmrT > 0)){
    btn.textContent = '重新计时';
    btn.className = 'btn btn-sm';
    eta.textContent = '本步时间已到 · 点下方“下一步”继续';
  }
}
function startCookLoop(){
  ensureWakeLock();
  if(cookInterval) clearInterval(cookInterval);
  cookInterval = setInterval(syncCookTimer, 500);
  updateCookTimerUi();
}
function startCookAutoTimer(actSec){
  paused = false;
  tmrWarned5 = false;
  tmrR = true;
  if(actSec > 0){
    tmrPhase = 'prep';
    prepTotal = actSec;
    prepLeft = actSec;
    prepEndAt = Date.now() + actSec * 1000;
    tmrEndAt = 0;
  } else {
    tmrPhase = 'main';
    prepTotal = 0;
    prepLeft = 0;
    prepEndAt = 0;
    tmrEndAt = Date.now() + tmr * 1000;
  }
  startCookLoop();
}
window.skipPrepToMain = function(){
  if(tmrPhase !== 'prep') return;
  tmrPhase = 'main';
  prepLeft = 0;
  prepEndAt = 0;
  tmrEndAt = Date.now() + tmr * 1000;
  paused = false;
  tmrR = true;
  tmrWarned5 = false;
  beep('ok');
  startCookLoop();
};
function syncCookTimer(){
  if(!tmrR || paused || panWaitingNext) return;
  const now = Date.now();
  if(tmrPhase === 'prep' && prepEndAt){
    const pDiff = prepEndAt - now;
    if(pDiff > 0){
      prepLeft = Math.ceil(pDiff / 1000);
      updateCookTimerUi();
      return;
    }
    // 无缝切入正式计时（按 prepEndAt 顺接，即便锁屏跨段也零漂移）
    const carryEnd = prepEndAt + tmr * 1000;
    tmrPhase = 'main';
    prepLeft = 0;
    prepEndAt = 0;
    tmrEndAt = carryEnd;
    if(carryEnd > now){
      beep('ok');
      const mins = Math.round(tmrT / 60);
      speak(tmrT >= 60 ? (`动手缓冲结束，开始正式计时${mins}分钟`) : (`开始正式计时${tmrT}秒`));
    }
  }
  if(tmrPhase === 'main' && tmrEndAt){
    const diffMs = tmrEndAt - now;
    const left = Math.max(0, Math.ceil(diffMs / 1000));
    tmr = left;
    if(left > 0){
      updateCookTimerUi();
      if(left <= 5 && !tmrWarned5){ tmrWarned5 = true; beep('warn'); speak('还有5秒，准备下一步'); }
    } else {
      const overdueSec = Math.floor(-diffMs / 1000);
      stopCookTimer();
      tmrPhase = 'done';
      tmr = 0;
      beep('done');
      if(overdueSec > 15){
        updateCookTimerUi();
        const overdueMin = Math.max(1, Math.round(overdueSec / 60));
        $('t-eta').textContent = `已到点（超时约 ${overdueMin} 分钟）· 点下方“下一步”继续`;
        speak((R && R.cook[ci] && R.cook[ci].label ? R.cook[ci].label : '本步') + '时间已到');
      } else {
        advanceCook();
      }
    }
  }
}

window.goCook = function(){
  ci = 0; paused = false; stopCookTimer(); panBatch = 1;
  panPerBatch = (R.batchLoop && R.batchLoop.defaultPerPan) || 1; panWaitingNext = false;
  showPage('pg-cook'); startCookStep();
};

function renderBatchBar(){
  const bar = $('batch-bar');
  if(!R || !R.batchLoop){ bar.classList.add('hidden'); return; }
  bar.classList.remove('hidden');
  const totalCount = calcTotalYieldCount(), totalBatches = calcTotalBatches();
  if(panBatch > totalBatches) panBatch = totalBatches;
  $('batch-badge').textContent = (inBatchLoop(ci)||panWaitingNext) ? `第 ${panBatch} / ${totalBatches} 锅` : `预计共 ${totalBatches} 锅`;
  $('batch-meta').textContent = `估算约 ${totalCount} ${R.batchLoop.unit||'个'}`;
  $('batch-per-opts').innerHTML = `<span class="meta">每锅煎</span>` + (R.batchLoop.perPanOptions||[1,2,3]).map(n=>`
    <button class="bowl-tab ${panPerBatch===n?'active':''}" onclick="setPerBatch(${n})">${n} ${R.batchLoop.unit||'个'}</button>
  `).join('');
}
window.setPerBatch = function(n){ panPerBatch = n; renderBatchBar(); if(panWaitingNext) renderBatchNextCard(); };
function showBatchNextCard(){
  panWaitingNext = true; stopCookTimer();
  $('step-hero-box').classList.add('hidden'); $('tb').classList.add('hidden'); $('batch-next-box').classList.remove('hidden');
  renderBatchBar(); renderBatchNextCard();
  speak((R.batchLoop.nextSpeak||'第{done}锅出锅，准备第{next}锅').replace('{done}',panBatch).replace('{next}',panBatch+1));
}
function renderBatchNextCard(){
  const bl = R.batchLoop, totalBatches = calcTotalBatches(), firstT = R.cook[bl.start].timer || 120;
  $('bn-tag').textContent = `第 ${panBatch} / ${totalBatches} 锅已完成`;
  $('bn-title').textContent = (bl.nextTitle||'第 {done} / {total} 锅出锅 · 准备第 {next} 锅').replace('{done}',panBatch).replace('{total}',totalBatches).replace('{next}',panBatch+1);
  $('bn-detail').textContent = bl.nextDetail || '舀入下一锅面糊，点下方按钮直接跳回第一面重新计时。';
  $('bn-go').textContent = `第 ${panBatch+1} 锅已下锅，跳回 ${fmtTime(firstT)} 计时 →`;
}
window.startNextBatch = function(){ panWaitingNext = false; panBatch++; ci = R.batchLoop.start; $('batch-next-box').classList.add('hidden'); $('step-hero-box').classList.remove('hidden'); startCookStep(true); };
window.finishBatchEarly = function(){ panWaitingNext = false; $('batch-next-box').classList.add('hidden'); $('step-hero-box').classList.remove('hidden'); ci = Math.min(R.cook.length-1, R.batchLoop.end+1); startCookStep(); };

function startCookStep(immediateTimer){
  panWaitingNext = false; $('batch-next-box').classList.add('hidden'); $('step-hero-box').classList.remove('hidden');
  renderBatchBar();
  const s = R.cook[ci];
  const batchPrefix = inBatchLoop(ci) ? `第 ${panBatch}/${calcTotalBatches()} 锅 · ` : '';
  $('cp2').textContent = R.name + ' · ' + batchPrefix + '第 ' + (ci+1) + ' / ' + R.cook.length + ' 步';
  $('cb2').style.width = ((ci+1)/R.cook.length*100) + '%';
  $('cl2').textContent = batchPrefix + (s.label || ('STEP ' + (ci+1)));
  $('cs2').textContent = '第 ' + (ci+1) + ' 步';
  $('ctt').textContent = s.text;
  $('cdetail').textContent = s.detail || '';

  let visualHtml = renderVisual(s.visual, s.fire);
  if(s.waitHint){
    visualHtml += `<div style="margin-top:12px;padding:12px 14px;border-radius:10px;background:#fef6e4;border:1px solid #f0d59a;font-size:13.5px;color:#5c4308">
      <strong>⏱ 并行卡点提醒：</strong>${s.waitHint}
    </div>`;
  }
  if(s.floatTimer && s.floatTimer.sec){
    const mins = Math.max(1, Math.round(s.floatTimer.sec / 60));
    visualHtml += `<div style="margin-top:12px;padding:12px 14px;border-radius:10px;background:var(--accent-soft);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <div style="font-size:13px"><strong>后台并行计时（不中断当前流程）：</strong>点下方主按钮会自动挂到页面顶栏倒数 ${mins} 分钟，并立刻无缝进入下一步，绝不用关掉当前菜</div>
      <button class="btn btn-sm btn-accent" onclick="startFloatTimer('${s.floatTimer.label}', ${s.floatTimer.sec})">立即挂起 ${mins} 分钟</button>
    </div>`;
  }
  $('fd').innerHTML = visualHtml;

  const nextBtn = $('btn-cook-next');
  if(nextBtn){
    if(s.floatTimer && s.floatTimer.sec && !(s.timer > 0)){
      const mins = Math.max(1, Math.round(s.floatTimer.sec / 60));
      nextBtn.textContent = `已入炉/盖盖 · 挂起 ${mins} 分计时并进下一步 →`;
    } else if(ci === R.cook.length - 1){
      nextBtn.textContent = '全部做好，开吃 →';
    } else {
      nextBtn.textContent = '下一步 →';
    }
  }

  stopCookTimer();
  if(s.timer > 0){
    $('tb').classList.remove('hidden');
    tmr = s.timer; tmrT = s.timer; paused = false; tmrWarned5 = false;
    const actSec = immediateTimer ? 0 : estimateActionSec(s);
    startCookAutoTimer(actSec);
  } else {
    tmrPhase = 'idle';
    $('tb').classList.add('hidden');
  }

  $('csl').innerHTML = R.cook.map((x, idx)=>`
    <div class="step-row ${idx<ci?'done':idx===ci?'active':''}" onclick="jC(${idx})">
      <span class="step-num">${idx<ci?'✓':(idx+1)}</span><span>${x.text}${inBatchLoop(idx)?' ↻':''}</span>
    </div>
  `).join('');
  speak(batchPrefix + (s.speak || s.text));
}

function advanceCook(){
  stopCookTimer();
  if(panWaitingNext){ startNextBatch(); return; }
  const curS = R && R.cook && R.cook[ci];
  if(curS && curS.floatTimer && curS.floatTimer.sec) startFloatTimer(curS.floatTimer.label, curS.floatTimer.sec);
  if(R.batchLoop && ci === R.batchLoop.end && panBatch < calcTotalBatches()){ showBatchNextCard(); return; }
  if(ci < R.cook.length - 1){ ci++; startCookStep(); } else finishCook();
}
function finishCook(){ stopCookTimer(); panWaitingNext = false; speak(R.name + '做好了，开吃吧'); $('dn').textContent = R.name; showPage('pg-done'); }

window.speakStep = function(){ if(R && R.cook[ci]) speak(R.cook[ci].speak || R.cook[ci].text); };
window.cN = function(){ advanceCook(); };
window.cP = function(){
  stopCookTimer();
  if(panWaitingNext){ panWaitingNext = false; ci = R.batchLoop.end; startCookStep(); return; }
  if(R.batchLoop && ci === R.batchLoop.start && panBatch > 1){ panBatch--; ci = R.batchLoop.end; startCookStep(); return; }
  if(ci > 0){ ci--; startCookStep(); }
};
window.jC = function(i){ stopCookTimer(); panWaitingNext = false; ci = i; startCookStep(); };
window.tP = function(){
  if(tmrR){
    if(tmrPhase === 'prep' && prepEndAt){
      prepLeft = Math.max(0, Math.ceil((prepEndAt - Date.now()) / 1000));
    } else if(tmrPhase === 'main' && tmrEndAt){
      tmr = Math.max(0, Math.ceil((tmrEndAt - Date.now()) / 1000));
    }
    stopCookTimer();
    paused = true;
    updateCookTimerUi();
  } else if(paused){
    paused = false;
    tmrR = true;
    if(tmrPhase === 'prep'){ prepEndAt = Date.now() + prepLeft * 1000; }
    else { tmrPhase = 'main'; tmrEndAt = Date.now() + tmr * 1000; }
    startCookLoop();
  } else {
    const s = R && R.cook && R.cook[ci];
    if(s && s.timer > 0){
      tmr = s.timer; tmrT = s.timer;
      startCookAutoTimer(0);
    }
  }
};
window.resetTimer = function(){
  const s = R && R.cook && R.cook[ci];
  if(!s || !s.timer) return;
  stopCookTimer();
  tmr = s.timer; tmrT = s.timer; paused = false; tmrWarned5 = false;
  startCookAutoTimer(estimateActionSec(s));
};
window.addMin = function(){
  if(tmrPhase === 'prep'){
    prepLeft += 60; prepTotal = Math.max(prepTotal, prepLeft);
    if(tmrR && prepEndAt) prepEndAt += 60000;
  } else {
    tmr += 60; tmrT = Math.max(tmrT, tmr);
    if(tmrR && tmrEndAt) tmrEndAt += 60000;
  }
  updateCookTimerUi();
};
window.exportStepIcs = function(){
  const s = R && R.cook && R.cook[ci];
  if(!s) return;
  const leftSec = Math.max(60, getTotalRemainingSec() || s.timer || 60);
  const due = new Date(Date.now() + leftSec * 1000);
  const label = s.label || ('第' + (ci+1) + '步');
  downloadIcs('厨房倒计时-' + label + '.ics', [{
    start: due,
    durationMin: 5,
    summary: `⏰ ${R.name.split('（')[0]}：${label} 到点`,
    desc: `${s.text}\n下一步准备：${(R.cook[ci+1] && R.cook[ci+1].text) || '准备出锅/完成'}`
  }]);
};
window.exportRecipeStepAlarmsIcs = function(){
  if(!R || !Array.isArray(R.cook) || !R.cook.length) return;
  let cursorMs = Date.now() + 3 * 60000; // 预留 3 分钟称料起步
  const events = [];
  R.cook.forEach((s, idx)=>{
    const act = estimateActionSec(s);
    const dur = s.timer || 0;
    if(dur >= 180){ // 仅对 3 分钟以上的长等待/发酵/烘烤步生成系统闹钟，避免刷屏
      cursorMs += (act + dur) * 1000;
      const nextStep = R.cook[idx + 1];
      events.push({
        start: new Date(cursorMs),
        durationMin: 5,
        summary: `⏰ ${R.name.split('（')[0]}：${s.label || ('第' + (idx+1) + '步')} 到点`,
        desc: `刚完成：${s.text}\n接下来做：${nextStep ? nextStep.text : '全部完成出锅/切片'}`
      });
    } else {
      cursorMs += (act + dur) * 1000;
    }
  });
  if(!events.length){
    alert('这道菜都是短时间快炒步骤，无需导出日历闹钟。');
    return;
  }
  downloadIcs(R.name.split('（')[0] + '-全程步骤闹钟.ics', events);
};
window.launchIosShortcutTimer = function(){
  const leftSec = Math.max(60, getTotalRemainingSec() || (R && R.cook[ci] && R.cook[ci].timer) || 60);
  const mins = Math.max(1, Math.round(leftSec / 60));
  location.href = 'shortcuts://run-shortcut?name=' + encodeURIComponent('厨房计时') + '&input=text&text=' + encodeURIComponent(String(mins));
};
window.openTimerHelpModal = function(){
  const root = $('modal-root');
  root.classList.remove('hidden');
  root.innerHTML = `<div class="modal-backdrop" onclick="if(event.target===this)closeModal()">
    <div class="modal-card">
      <div class="eyebrow">iPad 锁屏提醒说明</div>
      <div class="title-md" style="margin-bottom:8px">为什么锁屏后网页响不了，怎么彻底解决</div>
      <p style="font-size:13px;color:var(--ink-2);line-height:1.65;margin-bottom:12px">
        1. 网页计时已改为<strong>真实时间戳</strong>并开启<strong>防熄屏锁</strong>：iPad 放在台面亮着时不会自动锁屏；哪怕你手动锁屏再解锁，剩余时间也会立刻校准，不再停住。<br>
        2. 但 iPadOS 禁止任何 Safari 网页在<strong>锁屏状态下</strong>后台响铃，所以 20 分钟以上的发酵/炖煮建议用下面两种原生通道之一：
      </p>
      <div class="notice notice-ok" style="margin-bottom:10px;font-size:13px;line-height:1.65">
        <strong>推荐方案：一次性建 2 行快捷指令（30 秒搞定，以后 1 键调起系统时钟闹钟）</strong><br>
        打开 iPad「快捷指令」→ 点右上角 <code>+</code> → 改名为 <strong>厨房计时</strong> → 只加 1 个动作：<br>
        搜索并添加 <strong>「启动计时器」</strong> → 把时长数字点开选 <strong>「快捷指令输入」</strong>、单位选 <strong>「分钟」</strong> → 完成。<br>
        以后在网页点「⏰ 唤起 iPad 时钟倒计时」，锁屏也能响铃并在锁屏界面挂实时倒计时。
      </div>
      <div style="font-size:12px;color:var(--ink-2);background:var(--bg);padding:10px 12px;border-radius:8px;line-height:1.6">
        <strong>免配置备选</strong>：直接点「📅 写入本步日历闹钟(.ics)」，点“全部添加”即可用 iPad 原生日历准点响铃。
      </div>
      <div style="margin-top:14px;text-align:right">
        <button class="btn btn-sm btn-primary" onclick="closeModal()">知道了</button>
      </div>
    </div>
  </div>`;
};

window.toggleVoice = function(){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR){ alert('当前浏览器不支持语音识别，可用蓝牙单键或空格翻步'); return; }
  voiceOn = !voiceOn;
  $('btn-voice').textContent = voiceOn ? '免手口令：开' : '免手口令：关';
  $('btn-voice').classList.toggle('btn-ok', voiceOn);
  if(voiceOn){
    recognition = new SR(); recognition.lang = 'zh-CN'; recognition.continuous = true;
    recognition.onresult = e => {
      const txt = e.results[e.results.length-1][0].transcript;
      if(/下一|好了|继续走/.test(txt)) cN();
      else if(/上一|回去/.test(txt)) cP();
      else if(/暂停|停一下/.test(txt)){ if(!paused) tP(); }
      else if(/继续|开始/.test(txt)){ if(paused) tP(); }
      else if(/再说|重播/.test(txt)) speakStep();
      else if(/加一分钟|多一分/.test(txt)) addMin();
    };
    recognition.onend = ()=>{ if(voiceOn) try{ recognition.start(); }catch(e){} };
    try{ recognition.start(); }catch(e){}
  } else if(recognition) try{ recognition.stop(); }catch(e){}
};

document.addEventListener('keydown', e=>{
  if(!$('pg-cook').classList.contains('active')) return;
  if(e.code==='Space'||e.code==='ArrowRight'||e.code==='Enter'){ e.preventDefault(); cN(); }
  else if(e.code==='ArrowLeft'){ e.preventDefault(); cP(); }
});

function updateLiveViews(){
  renderScalePill();
  if($('pg-main').classList.contains('active')) updMain();
  if($('pg-s').classList.contains('active') && bowlReady) updWeigh();
}

// 后台轻轮询本地 Mac 8300 蓝牙桥接（如果未连 WebBLE 且本地服务在线）
async function pollLocalBridge(){
  if(hubAvailable && scaleAdapter.mode !== 'ble'){
    try{
      const r = await fetch(API_BASE + '/api/scale', {cache:'no-store'});
      if(r.ok){
        const j = await r.json();
        if(j.connected){
          scaleAdapter.mode = 'bridge';
          scaleAdapter.connected = true;
          scaleAdapter.deviceName = j.deviceName || '泰摩 Basic 3';
          scaleAdapter.rawW = j.weight || 0;
          scaleAdapter.statusText = j.message || 'Mac 蓝牙桥接已连接';
          updateLiveViews();
        } else if(scaleAdapter.mode === 'bridge'){
          scaleAdapter.connected = false;
          scaleAdapter.statusText = j.message || '泰摩秤休眠中';
          renderScalePill();
        }
      }
    }catch(e){}
  }
  setTimeout(pollLocalBridge, 400);
}

// ── 启动 ──
(async function boot(){
  await initState();
  try{
    const r = await fetch(RECIPE_URL + '?t=' + Date.now());
    recipes = await r.json();
  }catch(e){ recipes = []; }
  $('g-fl-light').classList.toggle('active', flavorMode === 'light');
  $('g-fl-orig').classList.toggle('active', flavorMode === 'original');
  updateNavBadges();
  renderScalePill();
  renderDiscover();
  if(hubAvailable) pollLocalBridge();
})();
})();
