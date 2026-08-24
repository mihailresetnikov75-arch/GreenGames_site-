
const money = n => new Intl.NumberFormat('ru-RU').format(Math.round(n));
const key = 'wd_demo_state_v1';
let state = JSON.parse(localStorage.getItem(key) || 'null') || {balance:0, inventory:[], history:[]};
const save=()=>localStorage.setItem(key,JSON.stringify(state));
const app=document.getElementById('app');
let spinTimer=null;

function itemImg(i){return i.image}
function rarityClass(r){return ({'Обычный':'common','Необычный':'uncommon','Редкий':'rare','Эпический':'epic','Мифический':'mythic','Nameless':'nameless'})[r]||'common'}

function layout(content){
  const path=location.hash.slice(1)||'/';
  const active=p=>path.startsWith(p)?'active':'';
  app.innerHTML=`<div class="shell">
    <aside class="sidebar">
      <div class="logo"><b>WILD</b>DROP <span style="color:#73809a">LAB</span></div>
      <nav class="nav">
        <a class="${active('/')} " href="#/">⌂ Главная</a>
        <a class="${active('/inventory')}" href="#/inventory">▣ Инвентарь</a>
        <a class="${active('/contract')}" href="#/contract">◇ Контракт</a>
        <a class="${active('/upgrade')}" href="#/upgrade">↗ Апгрейд</a>
        <a class="${active('/tower')}" href="#/tower">♜ Башня</a>
        <a class="${active('/crash')}" href="#/crash">◉ Краш</a>
      </nav>
      <div class="side-bottom">Демо-режим · без реальных платежей<br>Все значения виртуальные.</div>
    </aside>
    <main class="main">
      <header class="top"><div class="muted">Кейсы · рулетка · инвентарь</div><div class="balance"><span class="gold">◉ ${money(state.balance)} Gold</span><button class="plus" onclick="openTopup()">+</button></div></header>
      ${content}
    </main>
  </div>
  <div id="modal" class="modal"></div>`;
}

function home(){
  layout(`<section class="page"><div class="title"><div><h1>Кейсы</h1><div class="muted">30 уникальных страниц с отдельными пулами предметов</div></div></div>
  <div class="grid">${CASES.map(c=>`<article class="card"><img class="case-img" src="${c.image}"><h3>${c.name}</h3><div class="muted" style="font-size:13px;min-height:38px">${c.description}</div><div class="row" style="margin-top:12px"><span class="price">${money(c.price)} Gold</span><a class="btn" href="#/case/${c.id}">Открыть</a></div></article>`).join('')}</div></section>`);
}

function casePage(id){
  const c=CASES.find(x=>x.id===id)||CASES[0];
  layout(`<section class="page"><div class="case-head">
    <div class="hero"><img src="${c.image}"><h1>${c.name}</h1><div class="muted">${c.description}</div><div class="price" style="font-size:20px;margin:12px">${money(c.price)} Gold</div><button class="btn gold" id="openCase" onclick="openCase('${c.id}')">ОТКРЫТЬ КЕЙС</button></div>
    <div class="sidepanel"><div class="row"><h2 style="margin:0">Рулетка</h2><span class="muted">шипение → замедление</span></div>
      <div class="roulette-wrap"><div class="pointer"></div><div class="roulette" id="roulette">${c.items.concat(c.items,c.items).map(i=>`<div class="r-item ${rarityClass(i.rarity)}"><img src="${itemImg(i)}"><span>${i.name}</span></div>`).join('')}</div></div>
      <div id="spinStatus" class="muted" style="margin-top:12px;text-align:center">Готово к открытию</div>
    </div>
  </div>
  <div class="pool"><div class="row"><h2>Содержимое кейса</h2><span class="muted">${c.items.length} предметов</span></div>
    <div class="item-grid">${c.items.map(i=>itemCard(i)).join('')}</div>
  </div></section>`);
}

function itemCard(i){
 return `<article class="item ${rarityClass(i.rarity)}"><img src="${itemImg(i)}"><small>${i.rarity}</small><div class="name">${i.name}</div><div class="price">${money(i.price)} Gold</div></article>`;
}

function openCase(id){
  const c=CASES.find(x=>x.id===id);
  if(state.balance<c.price){toast('Недостаточно Gold. Нажми +, чтобы пополнить демо-баланс.');return}
  state.balance-=c.price; save();
  const winner=c.items[Math.floor(Math.random()*c.items.length)];
  const track=document.getElementById('roulette'); const status=document.getElementById('spinStatus'); const btn=document.getElementById('openCase');
  btn.disabled=true; btn.textContent='ОТКРЫВАЕМ…'; status.textContent='Шипение… рулетка набирает скорость';
  // rebuild a long deterministic track with the winner near the end
  const seq=[]; for(let i=0;i<28;i++) seq.push(c.items[Math.floor(Math.random()*c.items.length)]); seq.push(winner);
  track.innerHTML=seq.map(i=>`<div class="r-item ${rarityClass(i.rarity)}"><img src="${itemImg(i)}"><span>${i.name}</span></div>`).join('');
  track.style.transition='none'; track.style.transform='translateX(0)';
  void track.offsetWidth;
  const targetIndex=seq.length-1, cardW=158, viewport=track.parentElement.clientWidth;
  const offset=-(targetIndex*cardW - (viewport/2-cardW/2));
  status.textContent='Вращение… звук постепенно затихает';
  track.style.transition='transform 6.5s cubic-bezier(.08,.78,.12,1)';
  track.style.transform=`translateX(${offset}px)`;
  clearTimeout(spinTimer);
  spinTimer=setTimeout(()=>finishDrop(winner,c),6700);
}

function finishDrop(winner,c){
  state.inventory.unshift({...winner,uid:Date.now()+Math.random()}); state.history.unshift(winner); save();
  const status=document.getElementById('spinStatus'); if(status) status.textContent=`Выпало: ${winner.name} · ${money(winner.price)} Gold`;
  const rarity=winner.rarity;
  if(rarity==='Nameless'||rarity==='Мифический') confetti();
  const modal=document.getElementById('modal');
  if(!modal)return;
  modal.className='modal open';
  modal.innerHTML=`<div class="modalbox" style="text-align:center"><div class="muted">ВЫПАЛ ПРЕДМЕТ</div><h2>${winner.name}</h2><img src="${winner.image}" style="width:100%;height:190px;object-fit:contain"><div class="price" style="font-size:24px">${money(winner.price)} Gold</div><div class="muted" style="margin:6px">${winner.rarity}</div><div class="modal-actions"><button class="btn danger" onclick="sellDrop(${winner.uid})">Продать</button><button class="btn" onclick="closeModal()">Оставить в инвентаре</button></div></div>`;
  const btn=document.getElementById('openCase'); if(btn){btn.disabled=false;btn.textContent='ОТКРЫТЬ КЕЙС'}
}

function sellDrop(uid){
 const idx=state.inventory.findIndex(x=>x.uid===uid); if(idx<0)return;
 const it=state.inventory[idx]; state.balance+=it.price; state.inventory.splice(idx,1); save(); closeModal(); toast(`Продано за ${money(it.price)} Gold`);
}
function closeModal(){const m=document.getElementById('modal');if(m)m.className='modal'}
function openTopup(){
 const m=document.getElementById('modal'); m.className='modal open';
 m.innerHTML=`<div class="modalbox"><h2>Пополнение Gold</h2><p class="muted">Это демонстрационный баланс. Реальной оплаты нет.</p><input id="amount" type="number" min="1" step="1" placeholder="Например, 10000"><div class="modal-actions"><button class="btn secondary" onclick="closeModal()">Отмена</button><button class="btn gold" onclick="topup()">Добавить Gold</button></div></div>`;
}
function topup(){const n=Math.max(0,Number(document.getElementById('amount').value||0));if(!n){toast('Введи сумму');return}state.balance+=n;save();closeModal();route();toast(`Добавлено ${money(n)} Gold`)}
function inventory(){
 layout(`<section class="page"><div class="title"><div><h1>Инвентарь</h1><div class="muted">${state.inventory.length} предметов</div></div></div>
 ${state.inventory.length?`<div class="inventory">${state.inventory.map(i=>`<article class="inv-card ${rarityClass(i.rarity)}"><img src="${i.image}"><small>${i.rarity}</small><h3>${i.name}</h3><div class="row"><span class="price">${money(i.price)} Gold</span><button class="btn danger" onclick="sellDrop(${i.uid})">Продать</button></div></article>`).join('')}</div>`:`<div class="hero"><h2>Пока пусто</h2><p class="muted">Открой кейс — выигранные предметы появятся здесь.</p><a class="btn" href="#/">К кейсам</a></div>`}</section>`);
}
function simpleGame(type){
 let title=type==='contract'?'Контракт':type==='upgrade'?'Апгрейд':type==='tower'?'Башня':'Краш';
 let body='';
 if(type==='contract') body=`<div class="gameboard"><h2>Контракт</h2><p class="muted">Выбери 3 предмета из инвентаря и обменяй их на один случайный более редкий предмет.</p><div class="inventory">${state.inventory.slice(0,6).map(i=>`<article class="inv-card"><img src="${i.image}"><div class="name">${i.name}</div></article>`).join('')||'<p class="muted">Добавь предметы через кейсы.</p>'}</div></div>`;
 if(type==='upgrade') body=`<div class="gameboard"><h2>Апгрейд</h2><p class="muted">Демо-механика: шанс успеха зависит от выбранного множителя.</p><div style="font-size:64px;text-align:center;margin:70px 0;color:var(--accent)">×2.00</div><button class="btn gold" onclick="toast('Апгрейд завершён в демо-режиме')">АПГРЕЙД</button></div>`;
 if(type==='tower') body=`<div class="gameboard"><h2>Башня</h2><p class="muted">Поднимайся этаж за этажом. Нажми на одну из плиток.</p><div class="tower">${Array.from({length:15},(_,i)=>`<button onclick="towerPick(this)">${i+1}</button>`).join('')}</div></div>`;
 if(type==='crash') body=`<div class="gameboard"><h2>Краш</h2><p class="muted">Виртуальная мини-игра. Никаких реальных ставок.</p><div id="crash" class="crash-chart">1.00×</div><button class="btn gold" style="margin-top:15px" onclick="runCrash()">ЗАПУСТИТЬ</button></div>`;
 layout(`<section class="page"><div class="title"><div><h1>${title}</h1><div class="muted">Демо-режим</div></div></div><div class="game">${body}<aside class="gamepanel"><h3>Ваш баланс</h3><div class="price" style="font-size:28px">${money(state.balance)} Gold</div><p class="muted">Все операции виртуальные. Вывод средств отключён.</p></aside></div></section>`);
}
function towerPick(el){el.textContent=Math.random()<.28?'✦':'✓';el.disabled=true;toast(el.textContent==='✦'?'Удача!':'Этаж пройден')}
function runCrash(){let x=1;const el=document.getElementById('crash');const stop=1.2+Math.random()*5;const t=setInterval(()=>{x+=.08+Math.random()*.12;el.textContent=x.toFixed(2)+'×';if(x>=stop){clearInterval(t);toast('Краш на '+x.toFixed(2)+'×');}},90)}
function confetti(){for(let i=0;i<24;i++){const s=document.createElement('span');s.style=`position:fixed;z-index:100;left:${50+Math.random()*30-15}%;top:45%;width:7px;height:14px;background:hsl(${Math.random()*360} 90% 60%);transform:rotate(${Math.random()*180}deg);transition:all 1.4s ease-out`;document.body.appendChild(s);setTimeout(()=>{s.style.transform=`translate(${(Math.random()-.5)*500}px,${Math.random()*500}px) rotate(720deg)`;s.style.opacity=0},30);setTimeout(()=>s.remove(),1500)}}
function toast(t){const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2400)}
function route(){
 const p=location.hash.slice(1)||'/';
 if(p==='/'){home();return}
 if(p==='/inventory'){inventory();return}
 if(p==='/contract'){simpleGame('contract');return}
 if(p==='/upgrade'){simpleGame('upgrade');return}
 if(p==='/tower'){simpleGame('tower');return}
 if(p==='/crash'){simpleGame('crash');return}
 if(p.startsWith('/case/')){casePage(p.split('/')[2]);return}
 home();
}
window.addEventListener('hashchange',route); window.addEventListener('load',route);
