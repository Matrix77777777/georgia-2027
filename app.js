'use strict';
const config=JSON.parse(document.getElementById('family-config').textContent);
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const L=(ru,en)=>lang?en:ru;
const tr=a=>a[lang];
const safeRead=k=>{try{return localStorage.getItem(k)}catch{return null}};
const safeWrite=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
let lang=Number(safeRead('geo2027_lang_v2'))===1?1:0, person=safeRead('geo2027_person_v2');
person=person===null?-1:Number(person); if(!Number.isInteger(person)||person<0||person>=5) person=-1;
let writeQueue=Promise.resolve();
let view='explore', region='all', filter=-1, state=Object.assign({},config), pending=0, failed=false, activePlace=null, slide=0, swipe=0, toastTimer, lastFocus;
const invite="";
const colors=['#d58e44','#e57eaa','#5299cb','#84ae77','#c09b70'];
const regions={all:['Все места','All places'],b:['Боржоми · горы','Borjomi · Mountains'],s:['Кобулети и Батуми · море','Kobuleti & Batumi · Sea'],t:['Тбилиси · город','Tbilisi · City']};
const regionShort={b:['Горы','Mountains'],s:['Море','Sea'],t:['Тбилиси','Tbilisi']};
const tagNames=[['Детский драйв','Kids thrill'],['Лёгкая прогулка','Easy walk for grandpa'],['Активный поход','Active hike'],['Отдых','Chill time']];
const effortNames=[['Отдых','Relaxed'],['Легко','Easy'],['Умеренно','Moderate'],['Активно','Active']];
const questIcons={central:'⛲',cable:'🔭',forest:'🍃',picnic:'🧺',castle:'🏰',caves:'🗝️',bakuriani:'🏡',beach:'🐚',rides:'🎡',boulevard:'📸',statue:'⏳',garden:'🌿',gonio:'🏰',waterfall:'💧',mini:'🧩',oldtown:'📷',funicular:'🎡',bridge:'🌉',rike:'🧭'};
const isFamily=()=>state.ok===true;
if(state.ok){try{const saved=JSON.parse(localStorage.getItem('geo2027_offline_family_v1')||'{}');state.votes=Array.isArray(saved.votes)?saved.votes:[];state.plan=Array.isArray(saved.plan)?saved.plan:[];state.notes=Array.isArray(saved.notes)?saved.notes:[]}catch{state.votes=[];state.plan=[];state.notes=[]}}
const votesFor=id=>(state.votes||[]).filter(v=>v.activity===id).map(v=>v.person);
const liked=id=>person>=0&&votesFor(id).includes(person);
const named=i=>state.names?.[i]?.[lang]||'';
const photo=id=>'images/'+id+'.jpg';
const tagMarkup=p=>p.tags.map(i=>'<span class="tag t'+i+'">'+tr(tagNames[i])+'</span>').join('');
const effort=p=>tr(effortNames[p.effort]);
const credit=id=>{const c=credits[id];if(!c)return '';return '<a class="photo-credit" href="https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(c[0].replaceAll(' ','_'))+'" target="_blank" rel="noopener noreferrer">'+esc(c[1])+' · CC '+esc(c[2])+'</a>'};
const second=p=>p.id==='rides'?'rides':credits[p.id+'-2']?p.id+'-2':p.id==='bridge'?'city':p.photo;
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2800)}
function setLang(x){lang=x;safeWrite('geo2027_lang_v2',lang);renderAll();if(activePlace)renderDetail()}
function pickPerson(i){person=i;safeWrite('geo2027_person_v2',i);if(i===1&&!safeRead('geo2027_lang_v2')){lang=1;safeWrite('geo2027_lang_v2',1)}renderAll();if(activePlace)renderDetail()}
function renderFamily(){
 if(!isFamily()){$('family').innerHTML='<div class="family-inner"><span class="privacy-msg">'+(state.unavailable?L('Общий план временно недоступен. Обновите страницу.','The family plan is temporarily unavailable. Reload the page.'):L('Резервный путеводитель · без общего семейного плана','Backup travel guide · no shared family plan'))+'</span></div>';return}
 $('family').innerHTML='<div class="family-inner"><span class="family-label">'+L('Кто смотрит?','Who’s exploring?')+'</span><div class="profiles">'+state.names.map((n,i)=>'<button class="profile '+(i===person?'active':'')+'" style="--p:'+colors[i]+'" aria-pressed="'+(i===person)+'" onclick="pickPerson('+i+')"><span class="dot"></span>'+esc(n[lang])+'</button>').join('')+'</div><span class="sync" id="syncStatus">'+(failed?L('⚠ Не сохранено','⚠ Not saved'):pending?L('Сохраняем…','Saving…'):L('Офлайн · на этом устройстве','Offline · this device only'))+'</span>'+(invite?'<button class="share-link" onclick="shareFamily()">'+L('Поделиться','Share')+'</button>':'')+'</div>';
}
async function shareFamily(){if(!invite)return;try{if(navigator.share){await navigator.share({title:L('Грузия 2027','Georgia 2027'),url:invite});return}await navigator.clipboard.writeText(invite);toast(L('Ссылка скопирована','Link copied'))}catch(e){if(e?.name!=='AbortError')toast(L('Скопируйте адрес этой страницы','Copy this page address'))}}
function renderAll(){
 document.documentElement.lang=lang?'en':'ru';
 document.title=L('Грузия 2027 — семейное путешествие','Georgia 2027 — family adventure');$('ru').classList.toggle('on',!lang);$('en').classList.toggle('on',!!lang);
 $('brandSub').textContent=L('Грузия · Июль','The country · July');
 $('heroEyebrow').textContent=L('Июль 2027 · Грузия','July 2027 · Georgia');
 $('heroTitle').innerHTML=L('Лето, полное<br><em>приключений.</em>','A summer of<br><em>adventure.</em>');
 $('heroText').textContent=L('От горных троп до Чёрного моря. Выбираем места, которые хочется исследовать вместе.','From mountain trails to the Black Sea. Pick the places we’d love to explore together.');
 $('start').textContent=L('Исследовать места →','Explore places →');$('seaHero').textContent=L('К морю','To the sea');$('cityHero').textContent=L('В старый город','To the old city');$('creditBtn').textContent=L('Фотографии и авторы','Photo credits');
 renderFamily();renderNav();renderContent();
}
function renderNav(){const items=[['explore',L('🧭 Места','🧭 Explore')],['favorites',L('♡ Избранное','♡ Favorites')],['together',L('Выбор на устройстве','Picks on this device')],['plan',L('План июля','July plan')],['route',L('Маршруты','Routes')]];
 $('nav').innerHTML=items.filter(x=>x[0]==='explore'||x[0]==='route').map(([id,name])=>'<button class="nav-btn '+(id===view?'active':'')+'" aria-current="'+(id===view?'page':'false')+'" onclick="selectView(\''+id+'\',true)">'+name+'</button>').join('');
}
function selectView(v,scroll=false){view=v;renderNav();renderContent();if(scroll)$('nav').scrollIntoView({behavior:'smooth',block:'start'})}
function chooseRegion(r,scroll=false){region=r;filter=-1;selectView('explore',scroll)}
function chooseFilter(i){filter=i;renderContent()}
function card(p){const count=votesFor(p.id).length;return '<article class="place"><div class="photo-box"><button class="photo-open" onclick="openPlace(\''+p.id+'\')" aria-label="'+esc(tr(p.title))+'"><img src="'+photo(p.photo)+'" alt="'+esc(tr(p.title))+'" loading="lazy"></button><span class="photo-label">'+tr(regionShort[p.region])+' · '+L('3 страницы','3 chapters')+'</span>'+(isFamily()?'<button class="heart '+(liked(p.id)?'liked':'')+'" aria-label="'+(liked(p.id)?L('Убрать из избранного','Remove favorite'):L('В избранное','Favorite'))+'" aria-pressed="'+liked(p.id)+'" onclick="toggleVote(\''+p.id+'\')">'+(liked(p.id)?'♥':'♡')+'</button>':'')+'</div><div class="card-copy"><h3>'+esc(tr(p.title))+'</h3><p>'+esc(tr(p.desc))+'</p><div class="tags">'+tagMarkup(p)+'</div>'+(count?'<div class="votes">♥ '+votesFor(p.id).map(named).map(esc).join(', ')+'</div>':'')+'<div class="card-bottom"><span class="load">◉ '+effort(p)+'</span><button class="open-btn" onclick="openPlace(\''+p.id+'\')">'+L('Смотреть →','Discover →')+'</button></div></div></article>'}
function head(title,sub){return '<div class="section-head"><div><h2>'+title+'</h2><p>'+sub+'</p></div></div>'}
function renderContent(){
 const c=$('content');
 if(view==='explore'){
  let list=places.filter(p=>(region==='all'||p.region===region)&&(filter===-1||p.tags.includes(filter)));
  c.innerHTML=head(L('Куда отправимся?','Where shall we go?'),L('Нажми на место, чтобы открыть его мини-презентацию.','Tap a place to open its mini adventure.'))+'<div class="region-pills">'+Object.entries(regions).map(([k,t])=>'<button class="pill '+(region===k?'active':'')+'" onclick="chooseRegion(\''+k+'\')">'+tr(t)+'</button>').join('')+'</div><div class="filter-row"><span class="filter-label">'+L('Настроение:','Mood:')+'</span><button class="pill '+(filter===-1?'active':'')+'" onclick="chooseFilter(-1)">'+L('Любое','Any')+'</button>'+tagNames.map((t,i)=>'<button class="pill '+(filter===i?'active':'')+'" onclick="chooseFilter('+i+')">'+tr(t)+'</button>').join('')+'</div><div class="grid">'+list.map(card).join('')+'</div>'+(list.length?'':'<div class="empty">'+L('Нет мест с таким фильтром.','No places match this filter.')+'</div>');
 }else if(view==='favorites'||view==='together'){
  if(!isFamily()){c.innerHTML=head(L('Семейный план','Family plan'),L('Откройте семейную ссылку, чтобы голосовать вместе.','Open the family link to vote together.'));return}
  const mine=view==='favorites';let list=mine?places.filter(p=>liked(p.id)):places.filter(p=>votesFor(p.id).length).sort((a,b)=>votesFor(b.id).length-votesFor(a.id).length);
  c.innerHTML=head(mine?L('Мои любимые места','My favorites'):L('Что нравится всем','Family picks'),mine?L('Сердечки сохраняются только здесь, без синхронизации.','Hearts stay on this device, without sync.'):L('Здесь видны отметки, сделанные на этом устройстве.','See picks made on this device.'))+(mine&&person<0?'<div class="empty">'+L('Сначала нажми своё имя наверху.','Choose your name above first.')+'</div>':list.length?'<div class="grid">'+list.map(card).join('')+'</div>':'<div class="empty">'+L('Пока ничего не выбрано. Открой места и нажми сердечко.','Nothing picked yet. Explore and tap a heart.')+'</div>');
 }else if(view==='plan'){
  if(!isFamily()){c.innerHTML=head(L('План июля','July plan'),L('Откройте семейную ссылку.','Open the family link.'));return}
  c.innerHTML=head(L('Июль 2027','July 2027'),L('Свободный план — добавляем идеи, а не обязательства.','Flexible plans — ideas, not obligations.'))+'<div class="day-grid">'+Array.from({length:31},(_,i)=>i+1).map(day=>'<section class="day '+(day===18?'birthday':'')+'"><h3>'+day+' '+L('июля','July')+(day===18?' 🎂 '+L('День рождения','Birthday'):'')+'</h3>'+((state.plan||[]).filter(x=>x.day===day).map(x=>{let p=places.find(z=>z.id===x.activity);return p?'<div class="plan-item"><button onclick="openPlace(\''+p.id+'\')">'+esc(tr(p.title))+'</button><button aria-label="'+L('Удалить','Remove')+'" onclick="setPlan('+day+',\''+p.id+'\',false)">×</button></div>':''}).join(''))+'<select aria-label="'+L('Добавить место','Add a place')+'" onchange="if(this.value)setPlan('+day+',this.value,true);this.value=\'\'"><option value="">＋ '+L('Добавить идею','Add an idea')+'</option>'+places.map(p=>'<option value="'+p.id+'">'+esc(tr(p.title))+'</option>').join('')+'</select><textarea maxlength="350" aria-label="'+L('Заметка на день','Day note')+'" placeholder="'+L('Заметка…','Note…')+'" onchange="saveNote('+day+',this.value)">'+esc((state.notes||[]).find(x=>x.day===day)?.body||'')+'</textarea></section>').join('')+'</div>';
 }else{
  c.innerHTML=head(L('Две дороги — одна страна','Two routes, one country'),L('Предварительные маршруты. Билеты, пересадки и расписание проверим позже.','Tentative routes. We’ll check tickets, connections and schedules later.'))+'<div class="route-grid"><article class="route-card"><h3>✈ Boston</h3><strong>Boston, USA</strong><span class="route-arrow">↓</span><strong>İstanbul, Türkiye</strong><span class="route-arrow">↓</span><strong>Georgia / Грузия</strong></article><article class="route-card"><h3>✈ Tomsk</h3><strong>Tomsk, Russia</strong><span class="route-arrow">↓</span><strong>Novosibirsk, Russia</strong><span class="route-arrow">↓</span><strong>Georgia / Грузия</strong></article><article class="route-card route-destination"><h3>'+L('Грузия: горы, море, город','Georgia: mountains, sea, city')+'</h3><p>'+L('Базы: Боржоми и Кобулети / Батуми. Тбилиси — по желанию, на один день.','Bases: Borjomi and Kobuleti / Batumi. Tbilisi is an optional day.')+'</p><img class="route-img" src="'+photo('hero')+'" alt="Borjomi"></article></div>';
 }
}
function mutate(op){writeQueue=writeQueue.then(()=>sendMutation(op));return writeQueue;}
async function sendMutation(op){
 if(!isFamily())return;
 try{
 if(op.op==='vote'){state.votes=state.votes.filter(v=>!(v.person===op.person&&v.activity===op.activity));if(op.on)state.votes.push({person:op.person,activity:op.activity})}
 if(op.op==='plan'){state.plan=state.plan.filter(v=>!(v.day===op.day&&v.activity===op.activity));if(op.on)state.plan.push({day:op.day,activity:op.activity})}
 if(op.op==='note'){state.notes=state.notes.filter(v=>v.day!==op.day);if(op.body.trim())state.notes.push({day:op.day,body:op.body})}
 try{localStorage.setItem('geo2027_offline_family_v1',JSON.stringify({votes:state.votes,plan:state.plan,notes:state.notes}));toast(L('Сохранено на этом устройстве','Saved on this device'))}catch{toast(L('Отметка только до закрытия страницы','Pick retained until this page closes'))}
 }finally{renderFamily();renderContent();if(activePlace)renderDetail()}
}
function toggleVote(id){if(!isFamily())return toast(L('Откройте семейную ссылку','Open the family link'));if(person<0){toast(L('Нажми своё имя наверху','Choose your name above'));if(activePlace)closePlace();$('family').scrollIntoView({behavior:'smooth'});return}if(!pending)mutate({op:'vote',person,activity:id,on:!liked(id)})}
function setPlan(day,id,on){mutate({op:'plan',day:Number(day),activity:id,on})}
function saveNote(day,body){mutate({op:'note',day,body})}
function openPlace(id){activePlace=places.find(p=>p.id===id);if(!activePlace)return;slide=0;lastFocus=document.activeElement;renderDetail();$('detail').showModal();document.body.classList.add('no-scroll')}
function closePlace(){if($('detail').open)$('detail').close()}
$('detail').addEventListener('close',()=>{activePlace=null;document.body.classList.remove('no-scroll');lastFocus?.focus()});
function goSlide(i){slide=(i+3)%3;renderDetail();$('detail').scrollTop=0}
function renderDetail(){
 const p=activePlace;if(!p)return;const st=stories[p.id],image=slide===0?p.photo:second(p);const caption=slide===0?tr(p.title):p.id==='rides'?L('Парк со стороны дороги','The park from the road'):tr(st[0]);const title=slide===0?tr(p.title):slide===1?L('Что здесь делать?','What can we do here?'):L('Маленькое приключение','A little adventure');const desc=slide===0?tr(p.desc):slide===1?tr(st[1]):tr(st[2]);
 const visual=slide===2?'<div class="quest-art"><span>'+questIcons[p.id]+'</span><p>'+L('Попробуем, если захочется!','Try it if we feel like it!')+'</p></div>':'<img src="'+photo(image)+'" alt="'+esc(caption)+'"><div class="visual-caption">'+esc(caption)+credit(image)+'</div>';
 $('detailInner').innerHTML='<div class="detail-top"><strong>'+esc(tr(p.title))+' · '+(slide+1)+'/3</strong><button class="close" aria-label="'+L('Закрыть','Close')+'" onclick="closePlace()">×</button></div><div class="detail-grid"><div class="detail-visual" ontouchstart="swipe=event.changedTouches[0].clientX" ontouchend="let d=event.changedTouches[0].clientX-swipe;if(Math.abs(d)>50)goSlide(slide+(d<0?1:-1))">'+visual+'</div><div class="detail-copy"><div class="eyebrow">'+tr(regionShort[p.region])+' · '+effort(p)+'</div><h2>'+esc(title)+'</h2><p>'+esc(desc)+'</p><div class="tags">'+tagMarkup(p)+'</div>'+(slide===0?'<a class="link" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.map+', Georgia')+'" target="_blank" rel="noopener noreferrer">'+L('Посмотреть на карте','View on map')+' ↗</a>':'')+'</div></div><div class="detail-tabs">'+[L('Виды','Views'),L('Занятия','Things to do'),L('Мини-квест','Mini quest')].map((n,i)=>'<button class="'+(slide===i?'active':'')+'" onclick="goSlide('+i+')">'+n+'</button>').join('')+'</div><div class="story-controls"><button class="arrow-btn" onclick="goSlide(slide-1)" aria-label="'+L('Назад','Previous')+'">←</button><div class="dots">'+[0,1,2].map(i=>'<button class="'+(i===slide?'active':'')+'" aria-label="'+(i+1)+'" onclick="goSlide('+i+')"></button>').join('')+'</div><button class="arrow-btn" onclick="goSlide(slide+1)" aria-label="'+L('Дальше','Next')+'">→</button></div>'+(isFamily()?'<div class="detail-actions"><button class="primary" onclick="toggleVote(\''+p.id+'\')">'+(liked(p.id)?L('♥ Хочу!','♥ I want to!'):L('♡ Хочу попробовать','♡ I want to try'))+'</button><select aria-label="'+L('Добавить в план','Add to plan')+'" onchange="if(this.value)setPlan(this.value,\''+p.id+'\',true);this.value=\'\'"><option value="">＋ '+L('В план июля','July plan')+'</option>'+Array.from({length:31},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+' '+L('июля','July')+'</option>').join('')+'</select></div>':'');
}
document.addEventListener('keydown',e=>{if($('detail').open&&e.key==='ArrowRight')goSlide(slide+1);if($('detail').open&&e.key==='ArrowLeft')goSlide(slide-1)});
function showCredits(){$('creditsInner').innerHTML='<div class="detail-top"><strong>'+L('Фотографии Wikimedia Commons','Wikimedia Commons photographs')+'</strong><button class="close" onclick="document.getElementById(\'creditsDialog\').close()">×</button></div><ul>'+Object.entries(credits).map(([id,c])=>'<li><a href="https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(c[0].replaceAll(' ','_'))+'" target="_blank" rel="noopener noreferrer">'+esc(c[0])+'</a> — '+esc(c[1])+' · <a href="https://creativecommons.org/licenses/'+esc(c[2])+'/" target="_blank" rel="noopener noreferrer">CC '+esc(c[2])+'</a></li>').join('')+'</ul>';$('creditsDialog').showModal()}

renderAll();
