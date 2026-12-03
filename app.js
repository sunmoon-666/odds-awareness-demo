const names=['你（真人）','电脑 A','电脑 B'];
let hands=[],revealed=false,round=0,wins=0,losses=0,biasApplied=false,dealDirection='player';
const bias=document.querySelector('#bias');
const valueOf=rank=>rank==='A'?14:rank==='K'?13:rank==='Q'?12:rank==='J'?11:Number(rank);
function evaluate(hand){
  const vals=hand.map(c=>valueOf(c.rank)).sort((a,b)=>b-a);
  const counts=new Map(); for(const v of vals)counts.set(v,(counts.get(v)||0)+1);
  const groups=[...counts].sort((a,b)=>b[1]-a[1]||b[0]-a[0]);
  const flush=hand.every(c=>c.suit===hand[0].suit);
  let straight=vals[0]-vals[2]===2&&new Set(vals).size===3;
  let straightHigh=vals[0];
  if(vals.join(',')==='14,3,2'){straight=true;straightHigh=3;}
  if(flush&&straight)return {rank:5,tie:[straightHigh],name:'顺金'};
  if(groups[0][1]===3)return {rank:6,tie:[groups[0][0]],name:'豹子'};
  if(flush)return {rank:4,tie:vals,name:'金花'};
  if(straight)return {rank:3,tie:[straightHigh],name:'顺子'};
  if(groups[0][1]===2)return {rank:2,tie:[groups[0][0],groups[1][0]],name:'对子'};
  return {rank:1,tie:vals,name:'单张'};
}
function compare(a,b){const x=evaluate(a),y=evaluate(b);if(x.rank!==y.rank)return Math.sign(x.rank-y.rank);for(let i=0;i<Math.max(x.tie.length,y.tie.length);i++){if((x.tie[i]||0)!==(y.tie[i]||0))return Math.sign((x.tie[i]||0)-(y.tie[i]||0));}return 0;}
function cardHTML(card,hide){if(hide)return '<span class="card back">◆</span>';const red=card.suit==='♥'||card.suit==='♦';return `<span class="card ${red?'red':''}">${card.rank}<i>${card.suit}</i></span>`;}
function render(){
  document.querySelector('#seats').innerHTML=names.map((name,i)=>`<article class="seat ${i===0?'human':''}"><div class="seat-top"><strong>${name}</strong><span>${revealed?evaluate(hands[i]).name:(i===0?'你的手牌':'未摊牌')}</span></div><div class="cards">${hands[i]?hands[i].map(c=>cardHTML(c,i>0&&!revealed)).join(''):'<span class="card back">◆</span><span class="card back">◆</span><span class="card back">◆</span>'}</div></article>`).join('');
  document.querySelector('#round').textContent=round?`第 ${round} 局`:'准备开始';
  document.querySelector('#wins').textContent=wins;document.querySelector('#losses').textContent=losses;document.querySelector('#rate').textContent=round?`${Math.round(wins/round*100)}%`:'—';
}
bias.addEventListener('input',()=>document.querySelector('#bias-label').textContent=`${bias.value}%`);
document.querySelector('#deal').addEventListener('click',async()=>{
  const button=document.querySelector('#deal');button.disabled=true;document.querySelector('#message').textContent='正在向发牌服务请求…';
  try{
    const response=await fetch('/api/deal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bias:Number(bias.value),direction:document.querySelector('#direction').value})});
    if(!response.ok)throw new Error(`发牌服务返回 ${response.status}`);
    const deal=await response.json();hands=deal.hands;biasApplied=deal.biasApplied;dealDirection=deal.direction;revealed=false;document.querySelector('#show').disabled=false;document.querySelector('#message').textContent='你的三张牌已发出。准备好后摊牌。';document.querySelector('#audit').textContent='';render();
  }catch(error){document.querySelector('#message').textContent='无法连接发牌服务。请确认已运行 npm start。';console.error(error);}
  finally{button.disabled=false;}
});
document.querySelector('#show').addEventListener('click',()=>{
  if(!hands.length||revealed)return;revealed=true;round++;
  const cmpA=compare(hands[0],hands[1]),cmpB=compare(hands[0],hands[2]);
  const won=cmpA>0&&cmpB>0;if(won)wins++;else losses++;
  const leaders=hands.map((h,i)=>({i,h})).filter(x=>hands.every((other,j)=>j===x.i||compare(x.h,other)>=0));
  document.querySelector('#message').textContent=won?'你赢了这一局！':leaders.length>1&&leaders.some(x=>x.i===0)?'这一局平手。':'电脑获胜。';
  document.querySelector('#audit').textContent=`公开记录：本局${biasApplied?'触发了':'没有触发'}偏置；偏置方向为${dealDirection==='player'?'偏向真人':'针对真人'}。`;document.querySelector('#show').disabled=true;render();
});
document.querySelector('#reset').addEventListener('click',()=>{hands=[];revealed=false;round=0;wins=0;losses=0;document.querySelector('#show').disabled=true;document.querySelector('#message').textContent='发牌后查看自己的牌，再选择摊牌';document.querySelector('#audit').textContent='';render();});
render();

