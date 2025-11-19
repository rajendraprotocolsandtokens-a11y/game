/* SHRURUSH CHRISTMAS CATCH GAME - Advanced Version
   - Replace placeholders below:
     * LOGO_SRC (index.html logo src)
     * WHATSAPP_PHONE (international format, no +, e.g. 9198XXXXXXX)
     * FORM_ACTION (the endpoint to submit leads)
*/

const CONFIG = {
  WHATSAPP_PHONE: "91XXXXXXXXXX", // <-- REPLACE with your WhatsApp phone (country code + number, no + sign)
  FORM_ACTION: "#",                // <-- REPLACE with your Google Form action URL or Formspree endpoint
  BRAND: "Shrurush",
  REDEEM_EXPIRY_HOURS: 24
};

/* Utility: generate short redeem code */
function generateCode() {
  const letters = "SHR";
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `${letters}-${rnd}`;
}

/* Basic DOM refs */
const loading = document.getElementById("loading");
const app = document.getElementById("app");
const leadModal = document.getElementById("leadModal");
const howModal = document.getElementById("howModal");
const rewardPopup = document.getElementById("rewardPopup");
const winText = document.getElementById("winText");
const winCode = document.getElementById("winCode");
const whatsappLink = document.getElementById("whatsappLink");
const itemsContainer = document.getElementById("items");
const basket = document.getElementById("basket");
const leftBtn = document.getElementById("leftBtn");
const rightBtn = document.getElementById("rightBtn");
const playBtn = document.getElementById("playBtn");
const howToBtn = document.getElementById("howToBtn");

let basketX = window.innerWidth / 2;
let playRunning = false;
let activeFallers = [];
let gameInterval = null;

/* Items definitions (type, image, reward) */
const ITEM_TYPES = [
  {type:"jewelry", img:"https://i.imgur.com/J2tVZfP.png", reward:"🎁 Buy 2 Get 1 Free"},
  {type:"bigpack", img:"https://i.imgur.com/4u6Cq1s.png", reward:"🎁 Buy 5 Get 2 Free"},
  {type:"coupon", img:"https://i.imgur.com/8D9Z8kH.png", reward:"💎 10% OFF on Jewellery"},
  {type:"star", img:"https://i.imgur.com/0f6ZKxC.png", reward:"⭐ Lucky Draw Ticket"}
];

/* Show loading briefly then app */
setTimeout(()=> {
  loading.classList.add('hidden');
  app.classList.remove('hidden');
  // show lead modal on first open
  openLead();
}, 900);

/* Modal controls */
function openLead(){ leadModal.style.display='flex'; }
function closeLead(submitted=true){
  leadModal.style.display='none';
  if(!playRunning) startGame();
}
function openHow(){ howModal.style.display='flex'; }
function closeHow(){ howModal.style.display='none'; if(!playRunning) startGame(); }
howToBtn.addEventListener('click', openHow);

/* Lead form submit - sends to endpoint or collects locally */
function onLeadSubmit(e){
  e.preventDefault();
  const name = document.getElementById('name').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const city = document.getElementById('city').value.trim();
  const category = document.getElementById('category').value;

  // If FORM_ACTION is configured, try to send via fetch (CORS required)
  if(CONFIG.FORM_ACTION && CONFIG.FORM_ACTION !== "#"){
    // Best-effort fetch POST (user must provide a CORS-enabled endpoint)
    fetch(CONFIG.FORM_ACTION, {
      method:'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, city, category, source: 'ShrurushGame' })
    }).catch(err=> console.log('Lead submit failed (endpoint issues):', err));
  } else {
    // fallback: store lead locally (localStorage) so staff can export later
    try {
      const leads = JSON.parse(localStorage.getItem('shr_leads')||'[]');
      leads.push({name,phone,city,category,ts:new Date().toISOString()});
      localStorage.setItem('shr_leads', JSON.stringify(leads));
    } catch(e){ console.warn('localStorage error', e) }
  }

  closeLead(true);
  return false;
}

/* Start / Stop game */
function startGame(){
  if(playRunning) return;
  playRunning = true;
  spawnLoop();
}

/* Spawn falling items periodically */
function spawnLoop(){
  gameInterval = setInterval(()=> {
    spawnItem();
    // gradually increase difficulty
  }, 1100);
}

/* spawn single falling item */
function spawnItem(){
  const it = ITEM_TYPES[Math.floor(Math.random()*ITEM_TYPES.length)];
  const el = document.createElement('div');
  el.className = 'item';
  el.style.backgroundImage = `url(${it.img})`;
  el.dataset.reward = it.reward;
  el.style.left = Math.random() * (Math.max(320, window.innerWidth) - 60) + 'px';
  el.style.top = '-80px';
  itemsContainer.appendChild(el);
  activeFallers.push(el);
  animateFall(el);
}

/* falling animation and collision detection */
function animateFall(el){
  let speed = 2 + Math.random()*2; // px per frame
  function step(){
    if(!el.parentElement) return;
    const top = (parseFloat(el.style.top) || -80) + speed;
    el.style.top = top + 'px';
    // collision check
    const bRect = basket.getBoundingClientRect();
    const iRect = el.getBoundingClientRect();
    if(iRect.bottom >= bRect.top && iRect.right >= bRect.left && iRect.left <= bRect.right){
      // caught
      const reward = el.dataset.reward || "🎁 Special Offer";
      onCatch(reward);
      el.remove();
      activeFallers = activeFallers.filter(x=>x!==el);
      return;
    }
    // remove if passed
    if(top > window.innerHeight){
      el.remove();
      activeFallers = activeFallers.filter(x=>x!==el);
      return;
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* On catching item */
function onCatch(reward){
  // stop spawning for short time
  clearInterval(gameInterval);
  setTimeout(()=> {
    if(!playRunning) return;
    gameInterval = setInterval(()=> spawnItem(), 1200);
  }, 1200);

  // show reward popup
  const code = generateCode();
  winText.innerText = reward;
  winCode.innerText = code;

  // save win details along with last lead (if any)
  try {
    const leads = JSON.parse(localStorage.getItem('shr_leads')||'[]');
    const lastLead = leads.length ? leads[leads.length-1] : null;
    const wins = JSON.parse(localStorage.getItem('shr_wins')||'[]');
    wins.push({code, reward, ts: new Date().toISOString(), lead: lastLead});
    localStorage.setItem('shr_wins', JSON.stringify(wins));
  } catch(e){}

  // set WhatsApp link
  const msg = encodeURIComponent(`Hello Shrurush, I played the Christmas game and won: ${reward}. My code is ${code}. I want to redeem it.`);
  const wa = `https://wa.me/${CONFIG.WHATSAPP_PHONE}?text=${msg}`;
  document.getElementById('whatsappBtn').setAttribute('onclick', `window.open('${wa}','_blank')`);
  document.getElementById('whatsappLink').setAttribute('href', wa);

  rewardPopup.classList.remove('hidden');
}

/* close reward popup */
function closeReward(){
  rewardPopup.classList.add('hidden');
  // resume game
  if(!playRunning) startGame();
}

/* quick show store info - opens store page */
function showStoreInfo(){
  window.open('https://shrurush.com', '_blank');
}

/* open WhatsApp directly */
function openWhatsApp(){
  const wa = `https://wa.me/${CONFIG.WHATSAPP_PHONE}`;
  window.open(wa, '_blank');
}

/* keyboard & button controls */
let moving = 0;
leftBtn.addEventListener('touchstart', ()=> moving=-1);
leftBtn.addEventListener('touchend', ()=> moving=0);
rightBtn.addEventListener('touchstart', ()=> moving=1);
rightBtn.addEventListener('touchend', ()=> moving=0);
leftBtn.addEventListener('mousedown', ()=> moving=-1);
rightBtn.addEventListener('mousedown', ()=> moving=1);
leftBtn.addEventListener('mouseup', ()=> moving=0);
rightBtn.addEventListener('mouseup', ()=> moving=0);

playBtn.addEventListener('click', ()=> {
  if(!playRunning) startGame();
});

/* basket movement loop */
function basketLoop(){
  const step = 8;
  const leftBound = 6;
  const rightBound = (window.innerWidth - basket.clientWidth - 6);
  let cur = basket.getBoundingClientRect().left;
  function loop(){
    if(moving !== 0){
      cur += moving * step;
      if(cur < leftBound) cur = leftBound;
      if(cur > rightBound) cur = rightBound;
      basket.style.left = cur + 'px';
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
basketLoop();

/* drag / touch move for basket */
let dragging = false;
basket.addEventListener('touchstart', (e)=> { dragging=true; e.preventDefault(); });
basket.addEventListener('touchend', ()=> dragging=false);
basket.addEventListener('touchmove', (e)=> {
  if(!dragging) return;
  const touch = e.touches[0];
  let x = touch.clientX - (basket.clientWidth/2);
  if(x < 0) x = 0;
  if(x > window.innerWidth - basket.clientWidth) x = window.innerWidth - basket.clientWidth;
  basket.style.left = x + 'px';
});

basket.addEventListener('mousedown', ()=> dragging=true);
document.addEventListener('mouseup', ()=> dragging=false);
document.addEventListener('mousemove', (e)=> {
  if(!dragging) return;
  let x = e.clientX - (basket.clientWidth/2);
  if(x < 0) x = 0;
  if(x > window.innerWidth - basket.clientWidth) x = window.innerWidth - basket.clientWidth;
  basket.style.left = x + 'px';
});

/* gracefully stop on page hide */
window.addEventListener('pagehide', ()=> { clearInterval(gameInterval); playRunning=false; });

/* helper: close how modal */
function closeHow(){ howModal.style.display='none'; if(!playRunning) startGame(); }

/* allow skipping lead & opening play immediately */
function closeLeadSkip(){ leadModal.style.display='none'; startGame(); }

/* fallback: expose functions to window used by inline onclick attributes */
window.closeLead = closeLead;
window.onLeadSubmit = onLeadSubmit;
window.openWhatsApp = openWhatsApp;
window.closeHow = () => { howModal.style.display='none'; startGame(); };
window.closeReward = closeReward;
window.showStoreInfo = showStoreInfo;
