const $=id=>document.getElementById(id);
const STORE='jarvis_mobile_v1';
let history=JSON.parse(localStorage.getItem(STORE+'_history')||'[]');
let memories=JSON.parse(localStorage.getItem(STORE+'_memory')||'{}');
let voiceOn=true,recognition=null;
function clock(){ $('clock').textContent=new Date().toLocaleTimeString('ja-JP',{hour12:false});}
setInterval(clock,1000);clock();
function status(s){$('status').textContent=s;}
function renderChat(){const box=$('chat');box.innerHTML='';if(!history.length){box.innerHTML='<div class="msg bot">こんにちは。JARVISです。何をお手伝いしましょうか？</div>';return;}history.slice(-30).forEach(m=>{let d=document.createElement('div');d.className='msg '+(m.role==='user'?'user':'bot');d.textContent=m.content;box.append(d)});box.scrollTop=box.scrollHeight;}
function renderMemory(){$('memories').innerHTML='';Object.entries(memories).forEach(([k,v])=>{let d=document.createElement('div');d.className='memoryitem';let s=document.createElement('span');s.textContent=v;let b=document.createElement('button');b.className='small danger';b.textContent='削除';b.onclick=()=>{delete memories[k];persistMemory();};d.append(s,b);$('memories').append(d)});$('memcount').textContent=Object.keys(memories).length+' ITEMS';}
function persistMemory(){localStorage.setItem(STORE+'_memory',JSON.stringify(memories));renderMemory();}
function persistHistory(){localStorage.setItem(STORE+'_history',JSON.stringify(history));}
function speak(t){if(!voiceOn||!('speechSynthesis'in window))return;speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';u.rate=1.02;speechSynthesis.speak(u);}
function add(role,content){history.push({role,content});persistHistory();renderChat();}
async function ask(){let q=$('prompt').value.trim();if(!q)return;$('prompt').value='';add('user',q);status('PROCESSING');$('send').disabled=true;
try{let key=localStorage.getItem(STORE+'_key');if(!key)throw Error('AI APIキーが未設定です。下の AI CONFIGURATION でGroq APIキーを登録してください。');
let mem=Object.entries(memories).map(([k,v])=>`${k}: ${v}`).join('\n');
let msgs=[{role:'system',content:'あなたはJARVISという日本語の有能なパーソナルAIアシスタントです。簡潔で丁寧に答えます。端末で実行できない操作は実行できると偽らず、可能な代替案を示します。ユーザーの保存メモ:\n'+(mem||'なし')},...history.slice(-16)];
let model=$('model').value;
let res=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},body:JSON.stringify({model,messages:msgs,temperature:.6})});
let data=await res.json();if(!res.ok)throw Error(data.error?.message||'APIエラー '+res.status);
let a=data.choices?.[0]?.message?.content||'応答を取得できませんでした。';add('assistant',a);speak(a);status('SYSTEM ONLINE');
}catch(e){add('assistant','接続エラー：'+e.message);status('CHECK CONFIG');}finally{$('send').disabled=false;}}
$('send').onclick=ask;$('prompt').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();ask();}});
$('clear').onclick=()=>{history=[];persistHistory();renderChat();};
$('savekey').onclick=()=>{let k=$('apikey').value.trim();if(!k){alert('APIキーを入力してください');return;}localStorage.setItem(STORE+'_key',k);$('apikey').value='';alert('この端末に保存しました');};
$('speak').onclick=()=>{voiceOn=!voiceOn;$('speak').textContent=voiceOn?'🔊 音声返答 ON':'🔇 音声返答 OFF';$('speak').classList.toggle('off',!voiceOn);};
$('remember').onclick=()=>{let v=$('memory').value.trim();if(!v)return;memories['メモ'+Date.now()]=v;$('memory').value='';persistMemory();};
$('forget').onclick=()=>{if(confirm('保存した記憶をすべて削除しますか？')){memories={};persistMemory();}};
$('mic').onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){alert('このブラウザでは音声認識が利用できない場合があります。iOSの音声入力キーボードをお使いください。');$('prompt').focus();return;}if(recognition){recognition.stop();recognition=null;return;}recognition=new SR();recognition.lang='ja-JP';recognition.interimResults=false;recognition.onstart=()=>{status('LISTENING');$('mic').textContent='■ 音声入力停止';};recognition.onresult=e=>{$('prompt').value=e.results[0][0].transcript;ask();};recognition.onerror=e=>{status('MIC ERROR');};recognition.onend=()=>{$('mic').textContent='🎙 音声入力';recognition=null;if($('status').textContent==='LISTENING')status('SYSTEM ONLINE');};recognition.start();};
const quick={search:'https://www.google.com/search?q=',weather:'https://www.google.com/search?q=天気',news:'https://news.google.com/',youtube:'https://www.youtube.com/',maps:'https://maps.google.com/',mail:'https://mail.google.com/'};
document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{let a=b.dataset.action;if(a==='search'){let q=prompt('検索キーワードを入力');if(q)window.open(quick.search+encodeURIComponent(q),'_blank','noopener');}else window.open(quick[a],'_blank','noopener');});
if(localStorage.getItem(STORE+'_key'))status('AI LINK READY');renderChat();renderMemory();
if('serviceWorker'in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
