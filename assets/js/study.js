import { boot, $, html, link, empty, soundButton, wordDetails, filterWords, scopeOptions, collectionControls, bindCollections, query, ipaLabel } from './shared.js?v=20261223.1';
import { studyQueue } from './quiz-engine.js?v=20261223.2';
const ctx=await boot('study');
if(ctx) {
  const counts=['10','15','20','all'];
  let initialCount=query.get('studyCount');
  try{initialCount=initialCount??localStorage.getItem('zo_recall_round_count');}catch{}
  if(!counts.includes(initialCount))initialCount='10';
  const countOptions=counts.map(n=>`<option value="${n}" ${n===initialCount?'selected':''}>${n==='all'?'全部义项':n+' 个单词'}</option>`).join('');
  const fitWord=()=>{const title=$('#word-answer .word-title h2');if(!title||!title.clientWidth)return;title.style.fontSize='';title.style.whiteSpace='nowrap';const font=parseFloat(getComputedStyle(title).fontSize);if(title.scrollWidth>title.clientWidth){const size=Math.floor(font*title.clientWidth/title.scrollWidth)-1;title.style.fontSize=Math.max(14,size)+'px';if(title.scrollWidth>title.clientWidth)title.style.whiteSpace='normal';}};
  window.addEventListener('resize',fitWord);
  document.fonts?.ready.then(fitWord);
  $('#app').innerHTML=`<details class="study-settings"><summary><h1>背单词</h1><span id="study-selection"></span><span class="settings-label">筛选</span></summary><form id="study-filters" class="inline-filters"><label class="field">范围<select name="scope">${scopeOptions(query.get('scope')??'all')}</select></label>${collectionControls(ctx)}<label class="field">每轮词量<select name="studyCount">${countOptions}</select></label><label class="check-label"><input type="checkbox" id="reverse" ${query.get('reverse')==='1'?'checked':''}> 看释义背词</label><button class="text-button" type="button" id="reset-range" ${query.has('word')?'':'hidden'}>显示全部词</button></form></details><div id="study-content"></div>`;
  bindCollections($('#study-filters'),ctx);
  const refreshSelection=()=>{const form=$('#study-filters');const selected=['exam','source','batch','scope','studyCount'].map(name=>form.elements[name]?.selectedOptions?.[0]?.textContent).filter(Boolean);if($('#reverse').checked)selected.push('释义背词');$('#study-selection').textContent=selected.join(' · ');};
  let queue=[],index=0,wordId=query.get('word'),revealed=false;
  const build=()=>{refreshSelection();const values=Object.fromEntries(new FormData($('#study-filters')));let words=filterWords(ctx,values);if(wordId)words=words.filter(w=>w.id===wordId);queue=studyQueue(words,ctx.store.value,{count:wordId?'all':values.studyCount,review:['review','wrong'].includes(values.scope)});index=0;render(true);};
  const render=(seen=false)=>{
    if(!queue.length){$('#study-content').innerHTML=empty('当前范围没有可学习词条。',ctx);return;}
    const {word:w,sense:s}=queue[index], reverse=$('#reverse').checked, favorite=ctx.store.value.words[w.id]?.favorite;
    revealed=!reverse;
    $('#study-content').innerHTML=`<div class="study-progress"><span>${index+1} / ${queue.length}</span><progress value="${index+1}" max="${queue.length}" aria-label="学习进度"></progress></div><section class="study-card"><div class="card-top"><span class="pos">${html(w.partOfSpeech)}<span id="study-ipa" ${reverse?'hidden':''}>${ipaLabel(w)}<span class="study-sound">${soundButton(w)}</span></span>${w.level?` · ${html(w.level)}`:''}</span><button class="star ${favorite?'selected':''}" data-favorite="${html(w.id)}" aria-pressed="${!!favorite}" aria-label="${favorite?'取消收藏':'收藏'} ${html(w.word)}">${favorite?'★':'☆'}</button></div>${s.senseHintEn?`<p class="sense-hint">${html(s.senseHintEn)}</p>`:''}<div id="word-answer" ${reverse?'hidden':''}><div class="word-title"><h2 class="english">${html(w.word)}</h2></div></div><p class="card-definition english">${html(s.definitionEn)}</p><p class="zh card-meaning">${html(s.definitionZh ?? s.meaningZh)}</p><button class="text-button reveal-chinese" id="show-chinese">显示中文</button><p id="chinese-answer" hidden>${html(s.definitionZh ?? s.meaningZh)}</p>${reverse?'<button class="button" id="reveal-word">显示单词</button>':''}</section><div class="rating-row" id="ratings" ${reverse?'hidden':''}><button class="rating unknown" data-rating="unknown">不认识</button><button class="rating unsure" data-rating="unsure">有点模糊</button><button class="rating known" data-rating="known">认识</button></div><div class="study-controls"><button class="button" id="previous" ${index===0?'disabled':''}>← 上一词</button><span id="rated" role="status"></span><button class="button primary" id="next">${index===queue.length-1?'完成学习':'下一词 →'}</button></div><details class="full-details"><summary>详细解析</summary>${wordDetails(w,s)}</details>`;
    if(!reverse)fitWord();
    if(seen&&!reverse)ctx.store.seen(w,s);
    $('#show-chinese').onclick=()=>{$('#chinese-answer').hidden=!$('#chinese-answer').hidden;$('#show-chinese').textContent=$('#chinese-answer').hidden?'显示中文':'隐藏中文';};
    if(reverse)$('#reveal-word').onclick=()=>{$('#word-answer').hidden=false;$('#study-ipa').hidden=false;fitWord();$('#ratings').hidden=false;$('#reveal-word').hidden=true;if(!revealed){ctx.store.seen(w,s);revealed=true;}};
    document.querySelectorAll('[data-rating]').forEach(button=>button.onclick=()=>{ctx.store.rate(w,s,button.dataset.rating);document.querySelectorAll('[data-rating]').forEach(b=>b.disabled=true);$('#rated').textContent='已记录';});
    $('#previous').onclick=()=>{index--;render(true);};
    $('#next').onclick=()=>{if(index<queue.length-1){index++;render(true);}else{$('#study-content').innerHTML=`<div class="session-result"><div class="result-symbol">✓</div><h2>本轮完成</h2><p>${queue.length} ${wordId||$('#study-filters').elements.studyCount.value==='all'?'个义项':'个单词'}</p><div class="button-row"><a class="button primary" href="${link('quiz.html',Object.fromEntries(new FormData($('#study-filters'))))}">开始四选一</a><a class="button" href="${link('review.html')}">去复习</a><button class="text-button" id="restart">再学一轮</button></div></div>`;$('#restart').onclick=build;}};
  };
  $('#study-filters').onchange=e=>{if(e.target.id==='reverse'){refreshSelection();render(true);}else {if(e.target.name==='studyCount'){try{localStorage.setItem('zo_recall_round_count',e.target.value);}catch{}}build();}};$('#study-filters').onsubmit=e=>e.preventDefault();$('#reset-range').onclick=()=>{wordId=null;$('#reset-range').hidden=true;build();};build();
}
