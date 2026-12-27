import {KEY,initialState,shanghaiDate,dailyIds,searchWords,latestResult,record} from './core.js';
const app=document.querySelector('#app');
let state, storageOK=true;
try {const saved=localStorage.getItem(KEY);state=saved?JSON.parse(saved):initialState();if(state.version!==1||!Array.isArray(state.words)||!state.daily||!Array.isArray(state.history))throw Error('invalid');}
catch {storageOK=false;state=initialState();}
let tab='review',session=null,query='',onlyAgain=false,lesson='',installPrompt=null,noticeTimer;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function notify(message){document.querySelector('#notice').textContent=message;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>document.querySelector('#notice').textContent='',5500);}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;return true;}catch{storageOK=false;notify('저장 공간에 접근할 수 없습니다. 이번 기록은 앱을 닫으면 사라질 수 있어요.');return false;}}
function today(){const date=shanghaiDate();if(!Object.hasOwn(state.daily,date)){dailyIds(state,date);save();}return {date,ids:state.daily[date]};}
function start(ids,mode='free'){session={ids:[...ids],mode,index:0,revealed:false};tab='review';render();}
function dailySession(){const {date,ids}=today();return {ids:[...ids],mode:'daily',date,index:0,revealed:false};}
function render(){
 document.querySelectorAll('[data-tab]').forEach(b=>{if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
 if(tab==='review')renderReview();if(tab==='words')renderWords();if(tab==='settings')renderSettings();
}
function renderReview(){
 const {date}=today();if(!session||(session.mode==='daily'&&session.date!==date))session=dailySession();
 const s=session;const word=state.words.find(w=>w.id===s.ids[s.index]);
 app.innerHTML=`<div class="eyebrow">A LITTLE, EVERY DAY</div><div class="heading"><h1>${s.mode==='daily'?'오늘의 5개':'자유 복습'}</h1><span class="date">${date.slice(5).replace('-',' / ')} · 상하이</span></div><p>${s.mode==='daily'?'한 정거장만큼의 시간, 오늘도 조금씩.':'선택한 목록을 나만의 속도로 복습해요.'}</p><div class="progress"><span style="width:${s.ids.length?s.index/s.ids.length*100:0}%"></span></div>`;
 if(!word){
  app.innerHTML+=`<section class="panel complete"><div class="seal">✓</div><h2>${s.ids.length?'한 번 더 가까워졌어요':'아직 복습할 단어가 없어요'}</h2><p>${s.ids.length?`${s.ids.length}개 단어를 모두 복습했어요.<br>오늘의 단어와 순서는 그대로예요.`:'단어장에서 다른 목록을 선택해 주세요.'}</p>${s.ids.length?'<button class="primary" id="repeat">같은 목록 다시 복습</button>':''}</section><button class="link full" id="back-today">오늘의 5개로</button>`;
  document.querySelector('#repeat')?.addEventListener('click',()=>{s.index=0;s.revealed=false;render();});document.querySelector('#back-today').onclick=()=>{session=dailySession();render();};return;
 }
 app.innerHTML+=`<div class="meta"><span>${s.mode==='daily'?'오늘의 고정 목록':'선택한 목록'} · ${s.ids.length}개</span><span>${s.index+1} / ${s.ids.length}</span></div><div class="card" id="card" role="button" tabindex="0" aria-label="${esc(word.hanzi)}, 탭하여 정답 보기. 길게 누르면 중국어 발음." aria-expanded="${s.revealed}"><div class="hanzi" lang="zh-CN">${esc(word.hanzi)}</div><div class="answer">${s.revealed?`<div class="pinyin" lang="zh-Latn">${esc(word.pinyin)}</div><div class="meaning">${esc(word.meaning)}</div>`:'<div class="hint">탭해서 병음과 뜻 확인</div>'}</div></div><div class="actions"><button id="again">← 다시 볼래요</button><button class="primary" id="remember">기억나요 →</button></div><p class="help">좌우로 밀어 기록 · 길게 눌러 중국어 듣기</p><button class="link full" id="speak">발음 듣기</button>${s.mode==='free'?'<button class="link full" id="back-today">오늘의 5개로 돌아가기</button>':''}`;
 function grade(result){record(state,word.id,result,s.mode);save();s.index++;s.revealed=false;render();}
 document.querySelector('#again').onclick=()=>grade('again');document.querySelector('#remember').onclick=()=>grade('remember');document.querySelector('#speak').onclick=()=>speak(word.hanzi);
 document.querySelector('#back-today')?.addEventListener('click',()=>{session=dailySession();render();});
 const card=document.querySelector('#card');let gesture=null,timer=null,suppressUntil=0;
 const reveal=()=>{s.revealed=!s.revealed;render();};
 card.onpointerdown=e=>{if(e.button!==0||gesture)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,long:false};timer=setTimeout(()=>{if(gesture&&!gesture.moved){gesture.long=true;suppressUntil=Date.now()+800;speak(word.hanzi);}},500);};
 card.onpointermove=e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.hypot(dx,dy)>10){gesture.moved=true;clearTimeout(timer);}};
 card.onpointerup=e=>{if(!gesture||gesture.id!==e.pointerId)return;clearTimeout(timer);const g=gesture;gesture=null;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(g.long||g.moved){suppressUntil=Date.now()+800;if(!g.long&&Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)grade(dx>0?'remember':'again');}};
 const cancel=()=>{clearTimeout(timer);if(gesture)suppressUntil=Date.now()+800;gesture=null;};
 card.onpointercancel=cancel;card.onpointerleave=cancel;card.oncontextmenu=e=>e.preventDefault();card.onclick=()=>{if(Date.now()>suppressUntil)reveal();};card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();reveal();}};
}
function visibleWords(){return searchWords(state.words,query).filter(w=>(!onlyAgain||latestResult(state,w.id)==='again')&&(!lesson||(w.lessonDate||'sample')===lesson));}
function renderWords(){
 app.innerHTML=`<div class="eyebrow">MY COLLECTION</div><h1>나의 단어장</h1><p>배운 단어를 모아, 오래 기억하도록.</p><input id="search" type="search" placeholder="한자, 한국어, 병음으로 검색" aria-label="단어 검색" value="${esc(query)}"><div class="toolbar"><select id="lesson" aria-label="수업 날짜"><option value="">모든 수업</option>${[...new Set(state.words.map(w=>w.lessonDate||'sample'))].sort().reverse().map(d=>`<option value="${esc(d)}" ${lesson===d?'selected':''}>${d==='sample'?'예시 단어장 · 수업일 미지정':esc(d)}</option>`).join('')}</select><label class="filter"><input id="filter" type="checkbox" ${onlyAgain?'checked':''}> 다시 볼 단어</label></div><div id="word-results"></div>`;
 function results(){const words=visibleWords();document.querySelector('#word-results').innerHTML=`<div class="heading"><p>${words.length}개 단어</p><button id="study-list" class="primary" ${words.length?'':'disabled'}>이 목록 복습하기</button></div>${!words.length?'<div class="panel"><p>조건에 맞는 단어가 없어요.</p></div>':''}${[...new Set(words.map(w=>w.lessonDate||'sample'))].sort().reverse().map(d=>`<h2 class="group">${d==='sample'?'예시 단어장 · 수업일 미지정':esc(d)}</h2>${words.filter(w=>(w.lessonDate||'sample')===d).map(w=>`<article class="word"><div><span class="hanzi" lang="zh-CN">${esc(w.hanzi)}</span><span class="pinyin">${esc(w.pinyin)}</span><p>${esc(w.meaning)}</p>${latestResult(state,w.id)==='again'?'<span class="badge">다시 볼 단어</span>':''}</div><button data-speak="${esc(w.id)}" aria-label="${esc(w.hanzi)} 발음 듣기">듣기</button></article>`).join('')}`).join('')}`;
 document.querySelector('#study-list').onclick=()=>start(words.map(w=>w.id));document.querySelectorAll('[data-speak]').forEach(b=>b.onclick=()=>speak(state.words.find(w=>w.id===b.dataset.speak).hanzi));}
 document.querySelector('#search').oninput=e=>{query=e.target.value;results();};document.querySelector('#filter').onchange=e=>{onlyAgain=e.target.checked;results();};document.querySelector('#lesson').onchange=e=>{lesson=e.target.value;results();};results();
}
let voices=[];
function refreshVoices(){voices=window.speechSynthesis?.getVoices()||[];}
refreshVoices();window.speechSynthesis?.addEventListener('voiceschanged',refreshVoices);
function localVoice(){refreshVoices();return voices.find(v=>/^zh[-_](CN|Hans)([-_]|$)/i.test(v.lang)&&v.localService);}
function speak(text){const voice=localVoice();if(!voice){notify('기기 내 중국어 보통화 음성이 없어요. 기기 TTS 설정에서 중국어 음성을 설치해 주세요.');return;}const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;u.rate=.85;u.onerror=()=>notify('발음을 재생하지 못했어요. 기기의 중국어 TTS 설정을 확인해 주세요.');window.speechSynthesis.cancel();window.speechSynthesis.speak(u);}
function renderSettings(){app.innerHTML=`<div class="eyebrow">MAKE IT YOURS</div><h1>설정</h1><section class="panel"><h2>오프라인으로, 가볍게</h2><p id="cache-state">캐시 상태 확인 중…</p><p>앱과 글꼴의 최초 저장에는 약 25MB가 필요해요. 저장이 끝나면 네트워크 없이 복습할 수 있어요.</p><button id="install" class="primary full">홈 화면에 설치</button><p class="small">Chrome 메뉴의 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 이용할 수도 있어요. Mac에서는 Chrome의 설치 메뉴를 이용하세요.</p></section><section class="panel"><h2>중국어 발음</h2><p>${localVoice()?'기기 내 보통화 음성을 사용할 수 있어요.':'기기 내 보통화 음성이 감지되지 않았어요. 기기 TTS 설정에서 중국어 음성을 설치해 주세요.'}</p><button id="test-voice">발음 확인 · 缓解</button></section><section class="panel"><h2>이 기기에 보관 중</h2><p>단어 ${state.words.length}개 · 복습 기록 ${state.history.length}개<br>${storageOK?'기기 저장소 사용 가능':'기기 저장소 접근 실패'} · 날짜 기준: Asia/Shanghai</p><p>현재는 로그인 없는 개인 기기용 앱이에요. Google Sheets 연결과 계정별 동기화는 2단계에서 제공됩니다. 브라우저 데이터를 삭제하면 학습 기록도 지워져요.</p><button id="export">단어와 기록 백업</button><p class="small">학습 알림은 갤럭시 루틴으로 설정해 주세요.</p></section>`;
 document.querySelector('#install').onclick=async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;}else notify('브라우저 메뉴에서 앱 설치 또는 홈 화면에 추가를 선택해 주세요.');};document.querySelector('#test-voice').onclick=()=>speak('缓解');document.querySelector('#export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`mywordbook-${shanghaiDate()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};updateCacheStatus();}
async function updateCacheStatus(){const el=document.querySelector('#cache-state');if(!el)return;try{const reg=await navigator.serviceWorker.getRegistration();const ready=reg?.active&&await caches.has('mywordbook-shell-v1');el.textContent=ready?'앱과 글꼴 저장 완료 · 오프라인 재실행 가능':'아직 저장 중이거나 저장되지 않았어요. 온라인 상태에서 잠시 기다려 주세요.';}catch{el.textContent='오프라인 저장은 HTTPS 또는 localhost에서 지원돼요.';}}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
function network(){document.querySelector('#network').textContent=navigator.onLine?'기기 저장':'오프라인';}window.addEventListener('online',network);window.addEventListener('offline',network);network();
window.addEventListener('storage',e=>{if(e.key===KEY){notify('다른 탭에서 기록이 변경되었어요. 새로고침하여 최신 기록을 불러와 주세요.');}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&tab==='review')render();});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(reg=>{const observe=worker=>worker?.addEventListener('statechange',()=>{if(worker.state==='activated'){notify('앱과 글꼴 저장 완료. 이제 오프라인에서도 복습할 수 있어요.');updateCacheStatus();}});observe(reg.installing);reg.addEventListener('updatefound',()=>observe(reg.installing));}).catch(()=>notify('오프라인 저장에 실패했어요. 온라인에서 앱을 다시 열어 주세요.'));
save();render();if(!storageOK)notify('기기 저장소를 사용할 수 없어요. 브라우저 저장 권한을 확인해 주세요.');
