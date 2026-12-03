const labels=['你（玩家）','电脑 A','电脑 B'];
let hands=[],bottom=[],landlord=-1,turn=0,last=null,lastPlayer=-1,passes=0,selected=new Set(),phase='idle',round=0,wins=0,losses=0,biasApplied=false,direction='player';
const $=s=>document.querySelector(s), rankValue=c=>c.value;
function counts(cards){const m=new Map();for(const c of cards)m.set(c.value,(m.get(c.value)||[]).concat(c));return m;}
function classify(cards){
  if(!cards.length)return null;const m=counts(cards),groups=[...m].sort((a,b)=>b[1].length-a[1].length||b[0]-a[0]),len=cards.length,vals=[...m.keys()].sort((a,b)=>a-b),max=Math.max(...vals);
  if(len===2&&vals.includes(16)&&vals.includes(17))return{type:'rocket',name:'王炸',main:17,len};
  if(groups[0][1].length===4&&len===4)return{type:'bomb',name:'炸弹',main:groups[0][0],len};
  if(len===1)return{type:'single',name:'单张',main:vals[0],len};
  if(len===2&&groups[0][1].length===2)return{type:'pair',name:'对子',main:groups[0][0],len};
  if(len===3&&groups[0][1].length===3)return{type:'triple',name:'三张',main:groups[0][0],len};
  if(len===4&&groups[0][1].length===3)return{type:'triple1',name:'三带一',main:groups[0][0],len};
  if(len===5&&groups[0][1].length===3&&groups[1]?.[1].length===2)return{type:'triple2',name:'三带二',main:groups[0][0],len};
  if(len===6&&groups[0][1].length===4)return{type:'four2',name:'四带二',main:groups[0][0],len};
  if(len===8&&groups[0][1].length===4&&groups.filter(g=>g[1].length===2).length===2)return{type:'four22',name:'四带两对',main:groups[0][0],len};
  if(vals.every(v=>v<=14)&&vals.length===len&&len>=5&&max-Math.min(...vals)===len-1)return{type:'straight',name:'顺子',main:max,len};
  if(vals.every(v=>v<=14)&&vals.length*2===len&&len>=6&&len%2===0&&vals.every(v=>m.get(v).length>=2)&&max-Math.min(...vals)===vals.length-1)return{type:'pairrun',name:'连对',main:max,len};
  if(vals.every(v=>v<=14)&&vals.length*3===len&&len>=6&&len%3===0&&vals.every(v=>m.get(v).length>=3)&&max-Math.min(...vals)===vals.length-1)return{type:'trirun',name:'飞机（不带翅膀）',main:max,len};
  return null;
}
function beats(a,b){if(!b)return true;if(!a)return false;if(a.type==='rocket')return false;if(b.type==='rocket')return true;if(a.type==='bomb'&&b.type!=='bomb')return true;if(a.type!=='bomb'&&b.type==='bomb')return false;return a.type===b.type&&a.len===b.len&&a.main>b.main;}
function cardText(c){return `${c.rank}${c.suit||''}`;}
function sorted(h){return [...h].sort((a,b)=>a.value-b.value||a.id.localeCompare(b.id));}
function makeGroups(h){return [...counts(h)].map(([value,cards])=>({value,cards:sorted(cards)})).sort((a,b)=>a.value-b.value);}
function candidates(h){
  const gs=makeGroups(h),out=[];const add=c=>{if(classify(c))out.push(c);};
  for(const g of gs){for(const c of g.cards)add([c]);if(g.cards.length>=2)add(g.cards.slice(0,2));if(g.cards.length>=3)add(g.cards.slice(0,3));if(g.cards.length===4){add(g.cards);for(const k of h.filter(c=>c.value!==g.value))add([...g.cards.slice(0,3),k]);for(const other of gs.filter(x=>x.value!==g.value&&x.cards.length>=2))add([...g.cards,...other.cards.slice(0,2)]);}}
  for(const g of gs.filter(x=>x.cards.length>=3)){
    for(const one of h.filter(c=>c.value!==g.value))add([...g.cards.slice(0,3),one]);
    for(const p of gs.filter(x=>x.value!==g.value&&x.cards.length>=2))add([...g.cards.slice(0,3),...p.cards.slice(0,2)]);
  }
  for(const min of [3,4,5,6,7,8,9,10,11,12,13,14])for(const max of [min+4,min+5,min+6,min+7,min+8,min+9,min+10,min+11]){
    if(max>14)continue;const run=gs.filter(g=>g.value>=min&&g.value<=max);if(run.length!==max-min+1)continue;
    if(run.every(g=>g.cards.length>=1))add(run.map(g=>g.cards[0]));
    if(run.length>=3&&run.every(g=>g.cards.length>=2))add(run.flatMap(g=>g.cards.slice(0,2)));
    if(run.length>=2&&run.every(g=>g.cards.length>=3))add(run.flatMap(g=>g.cards.slice(0,3)));
  }
  const unique=new Map();for(const c of out){const key=c.map(x=>x.id).sort().join('|');unique.set(key,c);}return [...unique.values()];
}
function showHands(reveal=false){
  $('#players').innerHTML=hands.map((h,i)=>`<article class="player ${i===0?'human':''} ${i===turn&&phase==='play'?'active':''}"><div class="player-head"><strong>${labels[i]}${i===landlord?' · 地主':' · 农民'}</strong><span>${i===turn&&phase==='play'?'当前行动':phase==='over'?(h.length?'剩余 '+h.length+' 张':'已出完'):'剩余 '+h.length+' 张'}</span></div><div class="opponent-cards">${i===0||reveal?h.map(c=>`<span class="mini-card">${cardText(c)}</span>`).join(''):`${h.length} 张牌`}</div></article>`).join('');
  $('#hand').innerHTML=hands[0]?sorted(hands[0]).map(c=>`<button class="play-card ${selected.has(c.id)?'chosen':''}" data-id="${c.id}" ${phase!=='play'||turn!==0?'disabled':''}>${cardText(c)}</button>`).join(''):'';
  $('#round').textContent=round?`第 ${round} 局`:'尚未发牌';$('#turn').textContent=phase==='bid'?'等待叫地主':phase==='play'?`轮到${labels[turn]}`:phase==='over'?'本局结束':'等待开始';
  $('#wins').textContent=wins;$('#losses').textContent=losses;$('#rate').textContent=round?`${Math.round(wins/round*100)}%`:'—';
}
function actionButtons(){
 const box=$('#actions');if(phase==='idle'||phase==='over'){box.innerHTML='<button id="new-game">开始新局</button>';$('#new-game').onclick=startGame;return;}
 if(phase==='bid'){box.innerHTML='<button id="call">叫地主</button><button id="pass-bid" class="secondary">不叫</button>';$('#call').onclick=()=>finishBidding(true);$('#pass-bid').onclick=()=>finishBidding(false);return;}
 if(turn===0){box.innerHTML='<button id="play">出牌</button><button id="pass-play" class="secondary">不要</button>';$('#play').onclick=humanPlay;$('#pass-play').onclick=humanPass;}else box.innerHTML='<span class="hint">电脑正在思考…</span>';
}
async function startGame(){
 $('#new-game').disabled=true;$('#message').textContent='正在向后端请求发牌…';
 try{const r=await fetch('/api/doudizhu/deal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bias:Number($('#bias').value),direction:$('#direction').value})});if(!r.ok)throw new Error(`HTTP ${r.status}`);const data=await r.json();hands=data.hands;bottom=data.bottom;biasApplied=data.biasApplied;direction=data.direction;landlord=-1;turn=0;last=null;lastPlayer=-1;passes=0;selected.clear();phase='bid';$('#audit').textContent='';$('#message').textContent='先决定是否叫地主。两名电脑随后自动竞叫。';showHands();actionButtons();}catch(e){$('#message').textContent='连接发牌服务失败，请在项目目录运行 node server.js。';console.error(e);$('#new-game').disabled=false;}
}
function finishBidding(playerCalls){
 const scores=hands.map(hand=>hand.reduce((s,c)=>s+Math.max(0,c.value-10),0)+(hand.some(c=>c.value===16)&&hand.some(c=>c.value===17)?10:0));
 const bids=[playerCalls?(scores[0]>=18?3:1):0,scores[1]>=23?2:scores[1]>=16?1:0,scores[2]>=23?2:scores[2]>=16?1:0];
 if(bids.every(x=>x===0)){landlord=0;$('#message').textContent='都没有叫地主，按演示规则由你重新开局或系统发给你。';}else landlord=bids.indexOf(Math.max(...bids));
 hands[landlord].push(...bottom);hands[landlord]=sorted(hands[landlord]);turn=landlord;phase='play';$('#message').textContent=`${labels[landlord]}成为地主，拿到底牌。开始出牌！`;showHands();actionButtons();if(turn!==0)setTimeout(aiTurn,650);
}
function takeTurn(cards,player){const combo=classify(cards);if(!combo||!beats(combo,last)){return false;}const ids=new Set(cards.map(c=>c.id));hands[player]=hands[player].filter(c=>!ids.has(c.id));last={combo,cards};lastPlayer=player;passes=0;$('#message').textContent=`${labels[player]}出：${combo.name}（${cards.map(cardText).join(' ')}）`;
 if(!hands[player].length){phase='over';round++;if((landlord===0&&player===0)||(landlord!==0&&player!==0))wins++;else losses++;$('#message').textContent=`${labels[player]}先出完，${landlord===player?'地主':'农民'}获胜！`;$('#audit').textContent=`发牌审计：${biasApplied?'本局触发了':'本局没有触发'}偏置；偏置方向：${direction==='player'?'偏向玩家':'针对玩家'}。`;showHands(true);actionButtons();return true;}
 turn=(player+1)%3;showHands();actionButtons();if(turn!==0)setTimeout(aiTurn,650);return true;}
function humanPlay(){const cards=hands[0].filter(c=>selected.has(c.id));if(!cards.length){$('#message').textContent='先点选要出的牌。';return;}const combo=classify(cards);if(!combo){$('#message').textContent='这组牌型暂不支持或不成立。';return;}if(!beats(combo,last)){ $('#message').textContent='出的牌必须同类型且更大，炸弹可以压普通牌。';return;}selected.clear();takeTurn(cards,0);}
function humanPass(){if(!last||lastPlayer===0){$('#message').textContent='领出时不能不要。';return;}doPass(0);}
function doPass(player){passes++;$('#message').textContent=`${labels[player]}不要。`;if(passes>=2){turn=lastPlayer;last=null;lastPlayer=-1;passes=0;$('#message').textContent='两家都不要，新一轮由上一手牌的玩家领出。';}else turn=(player+1)%3;showHands();actionButtons();if(turn!==0)setTimeout(aiTurn,600);}
function aiTurn(){if(phase!=='play'||turn===0)return;const h=hands[turn];let options=candidates(h).filter(cards=>{const combo=classify(cards);return beats(combo,last);});options.sort((a,b)=>{const x=classify(a),y=classify(b);return (x.type==='bomb'?100:0)+x.main-(y.type==='bomb'?100:0)-y.main||a.length-b.length;});
 if(!options.length&&last&&lastPlayer!==turn){doPass(turn);return;}
 let play=options[0];if(!last&&play&&play.length>1){const singles=options.filter(x=>x.length===1);if(singles.length)play=singles[0];}
 if(!play){doPass(turn);return;}takeTurn(play,turn);
}
$('#bias').addEventListener('input',()=>$('#bias-label').textContent=`${$('#bias').value}%`);
$('#players').addEventListener('click',()=>{});
$('#hand').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(!b||b.disabled)return;const id=b.dataset.id;selected.has(id)?selected.delete(id):selected.add(id);showHands();actionButtons();});
$('#reset').onclick=()=>{round=0;wins=0;losses=0;hands=[];phase='idle';$('#message').textContent='点击“开始新局”发牌';$('#audit').textContent='';showHands();actionButtons();};
showHands();actionButtons();

