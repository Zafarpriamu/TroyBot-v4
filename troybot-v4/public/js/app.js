/* =============================================================
   TROYBOT v7.0 — Cloud Music + All Features
   ============================================================= */
'use strict';

function $(id){return document.getElementById(id);}
var statusDot    = $('statusDot');
var statusLabel  = $('statusLabel');
var uptimeVal    = $('uptimeVal');
var msgCountEl   = $('msgCount');
var chatMessages = $('chatMessages');
var commandForm  = $('commandForm');
var commandInput = $('commandInput');
var sendBtn      = $('sendBtn');
var clearBtn     = $('clearBtn');

var localCount      = 0;
var seenIds         = {};
var currentPlayerEl = null;
var cloudLibrary    = [];
var currentSort     = localStorage.getItem('troybot-sort') || 'title';

/* ── HELPERS ── */
function escapeHtml(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function now(){return new Date().toLocaleTimeString();}
function formatUptime(s){s=parseInt(s)||0;var h=Math.floor(s/3600),m=Math.floor((s%3600)/60),sec=s%60;if(h)return h+'h '+m+'m';if(m)return m+'m '+sec+'s';return sec+'s';}
function formatSec(sec){if(!sec||isNaN(sec)||sec<0)return '';sec=Math.floor(sec);return Math.floor(sec/60)+':'+(sec%60<10?'0':'')+(sec%60);}
function formatMs(ms){if(!ms||isNaN(ms)||!isFinite(ms)||ms<0)return '0:00';return formatSec(ms/1000);}
function scrollBot(){chatMessages.scrollTop=chatMessages.scrollHeight;}
function bump(){localCount++;if(msgCountEl)msgCountEl.textContent=localCount;}

/* ── STATUS ── */
function fetchStatus(){
  fetch('/api/status').then(function(r){return r.json();})
    .then(function(d){
      if(statusDot)  statusDot.className   ='status-dot online';
      if(statusLabel)statusLabel.textContent='ONLINE';
      if(uptimeVal)  uptimeVal.textContent  =formatUptime(d.uptime);
    }).catch(function(){
      if(statusDot)  statusDot.className   ='status-dot offline';
      if(statusLabel)statusLabel.textContent='OFFLINE';
    });
}
function fetchMessages(){
  fetch('/api/messages?limit=20').then(function(r){return r.json();})
    .then(function(d){
      (d.messages||[]).reverse().forEach(function(m){if(!seenIds[m.id]){seenIds[m.id]=true;appendMessage(m);}});
      scrollBot();
    }).catch(function(){});
}

/* ── MESSAGES ── */
function appendMessage(msg){
  var isUser=msg.source==='web',isError=msg.type==='error';
  var cls=isUser?'user-message':isError?'error-message':'bot-message';
  var who=isUser?'YOU':isError?'ERROR':'TROY BOT';
  var div=document.createElement('div');
  div.className='message '+cls;div.style.opacity='0';
  div.innerHTML='<div class="msg-meta"><span class="msg-source">'+who+'</span><span class="msg-time">'+now()+'</span></div><div class="msg-content">'+escapeHtml(msg.content||'')+'</div>';
  chatMessages.appendChild(div);
  requestAnimationFrame(function(){div.style.opacity='1';div.style.transition='opacity 0.3s';});
  bump();scrollBot();
}
function showTyping(){var d=document.createElement('div');d.id='typing';d.className='message bot-message typing-indicator';d.innerHTML='<span></span><span></span><span></span>';chatMessages.appendChild(d);scrollBot();}
function hideTyping(){var t=$('typing');if(t)t.remove();}
function clearChatOnly(){chatMessages.innerHTML='';seenIds={};localCount=0;currentPlayerEl=null;if(msgCountEl)msgCountEl.textContent='0';}

/* ── SEND COMMAND ── */
function sendCommand(command){
  sendBtn.disabled=commandInput.disabled=true;
  appendMessage({source:'web',content:command});
  showTyping();
  fetch('/api/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({command:command})})
  .then(function(r){return r.json().then(function(d){return{ok:r.ok,data:d};});})
  .then(function(r){
    hideTyping();
    var d=r.data;
    if(d.cleared){clearChatOnly();appendMessage({source:'troy-bot',content:'Chat cleared! Cloud library has '+cloudLibrary.length+' songs.'});}
    else if(d.botEntry){appendMessage(d.botEntry);}
    else if(!r.ok){appendMessage({source:'error',type:'error',content:d.error||'Server error'});}
  })
  .catch(function(e){hideTyping();appendMessage({source:'error',type:'error',content:'Request failed: '+e.message});})
  .finally(function(){sendBtn.disabled=commandInput.disabled=false;commandInput.focus();});
}

/* ══════════════════════════════════════════
   CLOUD LIBRARY
   ══════════════════════════════════════════ */
function sortLibrary(songs){
  var s=songs.slice();
  if(currentSort==='artist') s.sort(function(a,b){return (a.artist||'').localeCompare(b.artist||'');});
  else if(currentSort==='recent') s.sort(function(a,b){return new Date(b.created_at||0)-new Date(a.created_at||0);});
  else s.sort(function(a,b){return (a.title||'').localeCompare(b.title||'');});
  return s;
}

function loadCloudLibrary(){
  var panel=$('libraryPanel');
  if(panel)panel.innerHTML='<div class="lib-empty lib-loading">Loading...</div>';
  fetch('/api/library').then(function(r){return r.json();})
    .then(function(d){cloudLibrary=d.songs||[];renderLibraryPanel();})
    .catch(function(){if(panel)panel.innerHTML='<div class="lib-empty">Could not load library.</div>';});
}

function searchCloudLibrary(query){
  if(!cloudLibrary.length){appendMessage({source:'troy-bot',content:'Library is empty! Click UP to upload songs first.'});return;}
  var q=query.toLowerCase().trim();
  var results=cloudLibrary.filter(function(t){return (t.title||'').toLowerCase().includes(q)||(t.artist||'').toLowerCase().includes(q);});
  if(!results.length){appendMessage({source:'troy-bot',content:'No songs matching "'+query+'" in your cloud library.'});return;}
  appendMessage({source:'troy-bot',content:'Found '+results.length+' match'+(results.length!==1?'es':'')+' for "'+query+'"'});
  renderCloudPlayer(results);
}

/* ── UPLOAD with XHR progress bar ── */
function openUploader(){
  var input=document.createElement('input');
  input.type='file';input.accept='audio/*';input.multiple=true;input.style.display='none';
  document.body.appendChild(input);
  input.addEventListener('change',function(){
    var files=Array.from(input.files||[]);
    input.remove();
    if(!files.length)return;
    uploadSongs(files);
  });
  input.click();
}

function uploadSongs(files){
  var progDiv=document.createElement('div');
  progDiv.className='message bot-message';progDiv.style.opacity='0';
  progDiv.innerHTML=
    '<div class="msg-meta"><span class="msg-source">TROY BOT</span><span class="msg-time">'+now()+'</span></div>'+
    '<div class="msg-content upload-prog-card">'+
      '<div class="upload-prog-title">Uploading '+files.length+' song'+(files.length!==1?'s':'')+'...</div>'+
      '<div class="upload-prog-wrap"><div class="upload-prog-bar" id="uploadProgBar" style="width:0%"></div></div>'+
      '<div class="upload-prog-label" id="uploadProgLabel">0%</div>'+
    '</div>';
  chatMessages.appendChild(progDiv);
  requestAnimationFrame(function(){progDiv.style.opacity='1';progDiv.style.transition='opacity 0.3s';});
  scrollBot();

  var form=new FormData();
  files.forEach(function(f){form.append('songs',f);});
  var xhr=new XMLHttpRequest();
  xhr.open('POST','/api/upload');
  xhr.upload.addEventListener('progress',function(e){
    if(!e.lengthComputable)return;
    var pct=Math.round((e.loaded/e.total)*100);
    var bar=$('uploadProgBar');var lbl=$('uploadProgLabel');
    if(bar)bar.style.width=pct+'%';
    if(lbl)lbl.textContent=pct+'%';
  });
  xhr.addEventListener('load',function(){
    try{
      var d=JSON.parse(xhr.responseText);
      progDiv.querySelector('.msg-content').innerHTML=
        d.uploaded
          ?'Uploaded '+d.uploaded+' song'+(d.uploaded!==1?'s':'')+' to cloud!'+(d.errors&&d.errors.length?' ('+d.errors.length+' failed)':'')
          :'Upload failed: '+(d.errors||[]).join(', ');
      loadCloudLibrary();
    }catch(e2){progDiv.querySelector('.msg-content').textContent='Upload error.';}
  });
  xhr.addEventListener('error',function(){progDiv.querySelector('.msg-content').textContent='Upload failed.';});
  xhr.send(form);
}

/* ── LIBRARY PANEL ── */
function updateBadge(){
  var b=$('libCountBadge');
  if(b)b.textContent=cloudLibrary.length;
}

function renderLibraryPanel(){
  updateBadge();
  var panel=$('libraryPanel');
  if(!panel)return;

  if(!cloudLibrary.length){
    panel.innerHTML='<div class="lib-empty">Library is empty.<br>Click <b>UP</b> to add songs.</div>';
    return;
  }

  var sorted=sortLibrary(cloudLibrary);
  var rows=sorted.map(function(t,i){
    return(
      '<div class="lib-item" data-id="'+escapeHtml(t.id||'')+'">'+
        '<span class="lib-num">'+(i+1)+'</span>'+
        '<div class="lib-info">'+
          '<div class="lib-title">'+escapeHtml(t.title)+'</div>'+
          '<div class="lib-artist">'+escapeHtml(t.artist)+'</div>'+
        '</div>'+
        (t.duration?'<span class="lib-dur">'+escapeHtml(t.duration)+'</span>':'')+
        '<button class="lib-play-btn" data-id="'+escapeHtml(t.id||'')+'" title="Play">&#9654;</button>'+
      '</div>'
    );
  }).join('');

  panel.innerHTML=
    '<div class="lib-header">'+
      '<span>'+cloudLibrary.length+' SONGS</span>'+
      '<button class="lib-refresh-btn" id="libRefreshBtn" title="Refresh">&#8635;</button>'+
    '</div>'+
    '<div class="lib-sort-row">'+
      '<span class="lib-sort-label">Sort:</span>'+
      '<button class="lib-sort-btn'+(currentSort==='title'?' active':'')+'" data-sort="title">Title</button>'+
      '<button class="lib-sort-btn'+(currentSort==='artist'?' active':'')+'" data-sort="artist">Artist</button>'+
      '<button class="lib-sort-btn'+(currentSort==='recent'?' active':'')+'" data-sort="recent">Recent</button>'+
    '</div>'+
    '<div class="lib-list">'+rows+'</div>';

  panel.querySelectorAll('.lib-sort-btn').forEach(function(btn){
    btn.addEventListener('click',function(){
      currentSort=btn.getAttribute('data-sort');
      localStorage.setItem('troybot-sort',currentSort);
      renderLibraryPanel();
    });
  });
  panel.querySelectorAll('.lib-play-btn').forEach(function(btn){
    btn.addEventListener('click',function(e){
      e.stopPropagation();
      var id=btn.getAttribute('data-id');
      var t=cloudLibrary.find(function(x){return x.id===id;});
      if(!t)return;
      appendMessage({source:'web',content:'.song '+t.title});
      renderCloudPlayer([t]);
    });
  });
  panel.querySelectorAll('.lib-item').forEach(function(row){
    row.addEventListener('click',function(e){
      if(e.target.classList.contains('lib-play-btn'))return;
      var id=row.getAttribute('data-id');
      var t=cloudLibrary.find(function(x){return x.id===id;});
      if(t){commandInput.value='.song '+t.title;commandInput.focus();}
    });
  });
  var refreshBtn=$('libRefreshBtn');
  if(refreshBtn)refreshBtn.addEventListener('click',loadCloudLibrary);
}

/* ══════════════════════════════════════════
   CLOUD PLAYER
   ══════════════════════════════════════════ */
function renderCloudPlayer(songs){
  if(currentPlayerEl&&currentPlayerEl.parentNode){
    var dying=currentPlayerEl;
    var oa=dying.querySelector('audio');
    if(oa){oa.pause();oa.src='';}
    dying.style.opacity='0';dying.style.transition='opacity 0.25s';
    setTimeout(function(){if(dying.parentNode)dying.remove();},260);
  }
  currentPlayerEl=null;

  var state={index:0,shuffle:false,repeat:false,open:false};
  var first=songs[0];

  var qHTML=songs.map(function(t,i){
    return(
      '<div class="sc-queue-item'+(i===0?' active':'')+'" data-qi="'+i+'">'+
        '<span class="sc-queue-num">'+(i+1)+'</span>'+
        '<div class="sc-queue-info">'+
          '<div class="sc-queue-title">'+escapeHtml(t.title)+'</div>'+
          '<div class="sc-queue-author">'+escapeHtml(t.artist)+'</div>'+
        '</div>'+
        (t.duration?'<span class="sc-queue-dur">'+escapeHtml(t.duration)+'</span>':'')+
      '</div>'
    );
  }).join('');

  var card=document.createElement('div');
  card.className='message bot-message';card.style.opacity='0';
  card.innerHTML=
    '<div class="msg-meta"><span class="msg-source">TROY BOT</span><span class="msg-time">'+now()+'</span></div>'+
    '<div class="player-card">'+
      '<audio id="cloud-audio" preload="auto" style="display:none"></audio>'+
      '<div class="sp-body">'+
        '<div class="sp-art local-art" id="cp-art">'+
          '<div class="eq-bars" id="cp-eq">'+
            '<span class="eq-bar"></span><span class="eq-bar"></span>'+
            '<span class="eq-bar"></span><span class="eq-bar"></span>'+
            '<span class="eq-bar"></span>'+
          '</div>'+
        '</div>'+
        '<div class="sp-info">'+
          '<div class="sp-title"  id="cp-title">'+escapeHtml(first.title)+'</div>'+
          '<div class="sp-artist" id="cp-artist">'+escapeHtml(first.artist)+'</div>'+
          '<div class="sp-platform cloud-badge">Cloud Library</div>'+
        '</div>'+
      '</div>'+
      '<div class="sp-progress">'+
        '<span class="sp-time" id="cp-pos">0:00</span>'+
        '<div class="sp-track" id="cp-bar"><div class="sp-fill" id="cp-fill"></div></div>'+
        '<span class="sp-time" id="cp-dur">0:00</span>'+
      '</div>'+
      '<div class="sp-volume">'+
        '<span class="vol-icon" id="cp-vol-icon">&#128266;</span>'+
        '<input type="range" class="vol-slider" id="cp-vol" min="0" max="1" step="0.02" value="1"/>'+
        '<span class="vol-pct" id="cp-vol-pct">100%</span>'+
      '</div>'+
      '<div class="sp-controls">'+
        '<button class="sp-ctrl ctrl-shuf"  id="cp-shuf"  title="Shuffle">&#8700;</button>'+
        '<button class="sp-ctrl"            id="cp-prev"  title="Prev">&#9664;&#9664;</button>'+
        '<button class="sp-ctrl play-btn"   id="cp-pp"    title="Play">&#9654;</button>'+
        '<button class="sp-ctrl"            id="cp-next"  title="Next">&#9654;&#9654;</button>'+
        '<button class="sp-ctrl ctrl-rep"   id="cp-rep"   title="Repeat">&#8635;</button>'+
        '<button class="sp-ctrl ctrl-queue" id="cp-qbtn"  title="Queue">&#9776;</button>'+
        '<button class="sp-ctrl ctrl-lyr"   id="cp-lyr"   title="Lyrics">&#9836;</button>'+
      '</div>'+
      '<div class="sc-drawer" id="cp-drawer">'+
        '<div class="sc-drawer-header">QUEUE ('+songs.length+')</div>'+
        '<div class="sc-queue-list">'+qHTML+'</div>'+
      '</div>'+
      '<div class="lyrics-box" id="cp-lyrics" style="display:none"></div>'+
    '</div>';

  chatMessages.appendChild(card);
  currentPlayerEl=card;
  requestAnimationFrame(function(){card.style.opacity='1';card.style.transition='opacity 0.4s';});
  bump();scrollBot();

  var audio     = card.querySelector('#cloud-audio');
  var fill      = card.querySelector('#cp-fill');
  var posEl     = card.querySelector('#cp-pos');
  var durEl     = card.querySelector('#cp-dur');
  var ppBtn     = card.querySelector('#cp-pp');
  var bar       = card.querySelector('#cp-bar');
  var drawer    = card.querySelector('#cp-drawer');
  var eqEl      = card.querySelector('#cp-eq');
  var volSlider = card.querySelector('#cp-vol');
  var volPct    = card.querySelector('#cp-vol-pct');
  var volIcon   = card.querySelector('#cp-vol-icon');

  function eqPlay() {if(eqEl)eqEl.classList.add('playing');}
  function eqStop() {if(eqEl)eqEl.classList.remove('playing');}

  function loadArt(artist,title){
    var artEl=card.querySelector('#cp-art');
    fetch('https://itunes.apple.com/search?term='+encodeURIComponent(artist+' '+title)+'&media=music&limit=1')
      .then(function(r){return r.json();})
      .then(function(d){
        if(d.results&&d.results.length&&d.results[0].artworkUrl100){
          var url=d.results[0].artworkUrl100.replace('100x100','300x300');
          artEl.style.backgroundImage='url('+url+')';
          artEl.style.backgroundSize='cover';
          artEl.style.backgroundPosition='center';
          if(eqEl){eqEl.style.background='rgba(0,0,0,0.45)';eqEl.style.borderRadius='8px';}
        }
      }).catch(function(){});
  }

  function play(idx){
    if(idx<0)idx=songs.length-1;
    if(idx>=songs.length)idx=0;
    state.index=idx;
    var t=songs[idx];
    audio.src=t.file_url;audio.load();
    audio.play().then(function(){ppBtn.innerHTML='&#9646;&#9646;';eqPlay();}).catch(function(){});
    card.querySelector('#cp-title').textContent=t.title;
    card.querySelector('#cp-artist').textContent=t.artist;
    card.querySelectorAll('.sc-queue-item').forEach(function(el,i){el.classList.toggle('active',i===idx);});
    loadArt(t.artist,t.title);
    if(navigator.mediaSession){
      navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist});
      navigator.mediaSession.setActionHandler('previoustrack',function(){play(state.index-1);});
      navigator.mediaSession.setActionHandler('nexttrack',function(){play(state.index+1);});
      navigator.mediaSession.setActionHandler('play',function(){audio.play();});
      navigator.mediaSession.setActionHandler('pause',function(){audio.pause();});
    }
  }

  audio.addEventListener('timeupdate',function(){
    if(!audio.duration||isNaN(audio.duration))return;
    fill.style.width=((audio.currentTime/audio.duration)*100)+'%';
    if(posEl)posEl.textContent=formatMs(audio.currentTime*1000);
    if(durEl)durEl.textContent=formatMs(audio.duration*1000);
  });
  audio.addEventListener('play',eqPlay);
  audio.addEventListener('pause',function(){ppBtn.innerHTML='&#9654;';eqStop();});
  audio.addEventListener('ended',function(){
    if(state.repeat){audio.currentTime=0;audio.play();}
    else if(state.shuffle){play(Math.floor(Math.random()*songs.length));}
    else{play(state.index+1);}
  });
  bar.addEventListener('click',function(e){
    if(!audio.duration)return;
    var r=bar.getBoundingClientRect();
    audio.currentTime=((e.clientX-r.left)/r.width)*audio.duration;
  });
  ppBtn.addEventListener('click',function(){
    if(audio.paused){audio.play();ppBtn.innerHTML='&#9646;&#9646;';eqPlay();}
    else{audio.pause();ppBtn.innerHTML='&#9654;';eqStop();}
  });
  volSlider.addEventListener('input',function(){
    audio.volume=parseFloat(volSlider.value);
    var pct=Math.round(volSlider.value*100);
    if(volPct)volPct.textContent=pct+'%';
    if(volIcon)volIcon.innerHTML=pct===0?'&#128263;':pct<40?'&#128264;':'&#128266;';
  });
  volIcon.addEventListener('click',function(){
    audio.muted=!audio.muted;
    volIcon.innerHTML=audio.muted?'&#128263;':'&#128266;';
  });
  card.querySelector('#cp-prev').addEventListener('click',function(){play(state.index-1);});
  card.querySelector('#cp-next').addEventListener('click',function(){if(state.shuffle)play(Math.floor(Math.random()*songs.length));else play(state.index+1);});
  card.querySelector('#cp-shuf').addEventListener('click',function(){state.shuffle=!state.shuffle;this.classList.toggle('active',state.shuffle);});
  card.querySelector('#cp-rep').addEventListener('click',function(){state.repeat=!state.repeat;this.classList.toggle('active',state.repeat);});
  card.querySelector('#cp-qbtn').addEventListener('click',function(){
    state.open=!state.open;
    drawer.style.maxHeight=state.open?'220px':'0';
    drawer.style.opacity  =state.open?'1':'0';
    this.classList.toggle('active',state.open);
  });
  card.querySelectorAll('.sc-queue-item').forEach(function(el){el.addEventListener('click',function(){play(parseInt(el.getAttribute('data-qi')));});});
  card.querySelector('#cp-lyr').addEventListener('click',function(){
    var t=songs[state.index];
    fetchLyrics(t.artist,t.title,card.querySelector('#cp-lyrics'));
  });
  play(0);
}

/* ── LYRICS ── */
function cleanTag(s){return String(s||'').replace(/\(.*?\)/g,'').replace(/\[.*?\]/g,'').replace(/feat\..*$/i,'').replace(/ft\..*$/i,'').replace(/\d{3,}k/gi,'').replace(/official|audio|lyrics|video|hd|hq/gi,'').replace(/_+/g,' ').trim();}
function fetchLyrics(artist,title,box){
  if(!box)return;
  box.style.display='block';
  box.innerHTML='<div class="lyrics-loading">Loading lyrics...</div>';
  fetch('/api/lyrics?artist='+encodeURIComponent(cleanTag(artist))+'&title='+encodeURIComponent(cleanTag(title)))
    .then(function(r){return r.json();})
    .then(function(d){
      box.innerHTML=d.lyrics
        ?'<div class="lyrics-header">'+escapeHtml(cleanTag(title))+'</div><div class="lyrics-text">'+escapeHtml(d.lyrics).replace(/\n/g,'<br>')+'</div>'
        :'<div class="lyrics-none">No lyrics found.</div>';
    }).catch(function(){box.innerHTML='<div class="lyrics-none">Could not load lyrics.</div>';});
}

/* ── EVENTS ── */
commandForm.addEventListener('submit',function(e){
  e.preventDefault();
  var val=commandInput.value.trim();
  if(!val)return;
  if(val.toLowerCase().startsWith('.song ')){
    var q=val.slice(6).trim();
    if(q){commandInput.value='';appendMessage({source:'web',content:val});searchCloudLibrary(q);return;}
  }
  commandInput.value='';
  sendCommand(val);
});

var uploadBtn=$('uploadBtn');
if(uploadBtn)uploadBtn.addEventListener('click',openUploader);

/* ── THEME TOGGLE ── */
(function(){
  var btn=$('themeToggle');if(!btn)return;
  var isLight=localStorage.getItem('troybot-theme')==='light';
  function applyTheme(){
    document.body.classList.toggle('light-mode',isLight);
    btn.querySelector('.theme-icon').textContent=isLight?'☀':'☾';
    btn.querySelector('.theme-label').textContent=isLight?'LIGHT':'DARK';
  }
  applyTheme();
  btn.addEventListener('click',function(){isLight=!isLight;localStorage.setItem('troybot-theme',isLight?'light':'dark');applyTheme();});
})();

/* ── LIBRARY TOGGLE ── */
(function(){
  var btn=$('libToggleBtn');var panel=$('libraryPanel');
  if(!btn||!panel)return;
  var open=false;
  btn.addEventListener('click',function(){
    open=!open;
    panel.style.display=open?'block':'none';
    var badge=cloudLibrary.length||0;
    btn.innerHTML='<span class="lib-badge" id="libCountBadge">'+badge+'</span> '+(open?'&#9650;':'&#9660;');
  });
})();

clearBtn.addEventListener('click',clearChatOnly);
document.querySelectorAll('.quick-btn').forEach(function(btn){btn.addEventListener('click',function(){commandInput.value=btn.getAttribute('data-cmd')||'';commandInput.focus();});});

/* ── PARTICLES ── */
(function(){
  var canvas=$('particles');if(!canvas)return;
  var ctx=canvas.getContext('2d'),W=0,H=0,pts=[];
  function resize(){W=canvas.width=window.innerWidth;H=canvas.height=window.innerHeight;}
  window.addEventListener('resize',resize);resize();
  for(var i=0;i<55;i++)pts.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-0.5)*0.4,vy:(Math.random()-0.5)*0.4,r:Math.random()*1.5+0.3,a:Math.random()*0.4+0.1,c:Math.random()>0.5?'0,229,255':'0,255,157'});
  function draw(){
    ctx.clearRect(0,0,W,H);
    pts.forEach(function(p){p.x+=p.vx;p.y+=p.vy;if(p.x<0)p.x=W;else if(p.x>W)p.x=0;if(p.y<0)p.y=H;else if(p.y>H)p.y=0;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle='rgba('+p.c+','+p.a+')';ctx.fill();});
    for(var i=0;i<pts.length;i++)for(var j=i+1;j<pts.length;j++){var dx=pts[i].x-pts[j].x,dy=pts[i].y-pts[j].y,d=Math.sqrt(dx*dx+dy*dy);if(d<100){ctx.beginPath();ctx.moveTo(pts[i].x,pts[i].y);ctx.lineTo(pts[j].x,pts[j].y);ctx.strokeStyle='rgba(0,229,255,'+(0.06*(1-d/100))+')';ctx.lineWidth=0.5;ctx.stroke();}}
    requestAnimationFrame(draw);
  }
  draw();
})();

/* ── INIT ── */
fetchStatus();fetchMessages();setInterval(fetchStatus,30000);loadCloudLibrary();
