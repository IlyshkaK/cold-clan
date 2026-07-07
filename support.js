(function(){
  const SUPPORT_API_URL = window.COLD_CLAN_SUPPORT_API_URL || 'https://YOUR-SUPPORT-BACKEND-DOMAIN.com';
  const SESSION_KEY = 'cold_clan_support_session_id';
  const HISTORY_KEY = 'cold_clan_support_history';
  let sessionId = localStorage.getItem(SESSION_KEY);
  if(!sessionId){sessionId='cc_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,9);localStorage.setItem(SESSION_KEY,sessionId);}
  const history = loadHistory();
  let lastMessageId = Number(localStorage.getItem('cold_clan_support_last_id') || 0);
  let pollTimer = null;

  function loadHistory(){try{return JSON.parse(localStorage.getItem(HISTORY_KEY)||'[]')}catch(e){return []}}
  function saveHistory(){localStorage.setItem(HISTORY_KEY,JSON.stringify(history.slice(-80)))}
  function iconChat(){return '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 6.5A3.5 3.5 0 0 1 7.5 3h9A3.5 3.5 0 0 1 20 6.5v6a3.5 3.5 0 0 1-3.5 3.5H11l-5 4v-4.2A3.5 3.5 0 0 1 4 12.5v-6Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 8h8M8 12h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'}
  function iconSend(){return '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m4 12 16-8-5 16-3-6-8-2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="m12 14 8-10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'}
  function createWidget(){
    const root=document.createElement('div');root.className='support-widget';root.innerHTML=`<div class="support-panel" role="dialog" aria-label="Чат поддержки"><div class="support-head"><div class="support-avatar">${iconChat()}</div><div><div class="support-title">Поддержка Cold Clan</div><div class="support-subtitle">Обычно отвечаем в течение нескольких минут</div></div><button class="support-close" type="button" aria-label="Закрыть">×</button></div><div class="support-messages" id="supportMessages"></div><form class="support-form" id="supportForm"><textarea class="support-input" id="supportInput" rows="1" placeholder="Напишите сообщение..." required></textarea><button class="support-send" type="submit" aria-label="Отправить">${iconSend()}</button></form></div><button class="support-button" type="button" aria-label="Открыть чат поддержки">${iconChat()}</button>`;
    document.body.appendChild(root);return root;
  }
  const root=createWidget();const messagesEl=root.querySelector('#supportMessages');const form=root.querySelector('#supportForm');const input=root.querySelector('#supportInput');const sendBtn=root.querySelector('.support-send');
  function render(){messagesEl.innerHTML='';if(!history.length){const s=document.createElement('div');s.className='support-system';s.textContent='Здравствуйте! Напишите вопрос, и сотрудник ответит прямо здесь.';messagesEl.appendChild(s);}history.forEach(m=>{const div=document.createElement('div');div.className='support-msg '+(m.from==='staff'?'staff':'client');div.textContent=m.text;messagesEl.appendChild(div);});messagesEl.scrollTop=messagesEl.scrollHeight;}
  function addMessage(from,text,id){if(id && history.some(m=>m.id===id))return;history.push({from,text,id:id||Date.now(),time:Date.now()});saveHistory();render();}
  async function sendMessage(text){sendBtn.disabled=true;try{const res=await fetch(SUPPORT_API_URL.replace(/\/$/,'')+'/api/support/message',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId,text,page:location.href,userAgent:navigator.userAgent})});if(!res.ok)throw new Error('Request failed');addMessage('client',text);input.value='';input.style.height='auto';poll();}catch(e){addMessage('staff','Не удалось отправить сообщение. Проверьте подключение или попробуйте позже.');}finally{sendBtn.disabled=false;}}
  async function poll(){try{const url=SUPPORT_API_URL.replace(/\/$/,'')+`/api/support/messages?sessionId=${encodeURIComponent(sessionId)}&after=${lastMessageId}`;const res=await fetch(url);if(!res.ok)return;const data=await res.json();(data.messages||[]).forEach(m=>{lastMessageId=Math.max(lastMessageId,Number(m.id)||0);localStorage.setItem('cold_clan_support_last_id',String(lastMessageId));addMessage(m.from,m.text,m.id);});}catch(e){}}
  root.querySelector('.support-button').addEventListener('click',()=>{root.classList.toggle('is-open');if(root.classList.contains('is-open')){render();poll();input.focus();pollTimer=setInterval(poll,4000);}else if(pollTimer){clearInterval(pollTimer);pollTimer=null;}});
  root.querySelector('.support-close').addEventListener('click',()=>{root.classList.remove('is-open');if(pollTimer){clearInterval(pollTimer);pollTimer=null;}});
  form.addEventListener('submit',e=>{e.preventDefault();const text=input.value.trim();if(text)sendMessage(text);});
  input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,120)+'px';});
  render();setInterval(poll,12000);
})();
