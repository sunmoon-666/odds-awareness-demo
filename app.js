const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const suits=['♠','♥','♦','♣'];
const deck=ranks.flatMap((rank,value)=>suits.map((suit,suitIndex)=>({rank,value:value===12?14:value+2,suit,suitIndex})));
const names=['你（真人）','电脑 A','电脑 B'];
let hands=[],revealed=false,round=0,wins=0,losses=0,biasApplied=false;
const bias=document.querySelector('#bias');
const randomInt=n=>Math.floor(Math.random()*n);
const shuffled=()=>{const d=[...deck];for(let i=d.length-1;i>0;i--){const j=randomInt(i+1);[d[i],d[j]]=[d[j],d[i]];}return d;};
function evaluate(hand){
  const vals=hand.map(c=>c.value).sort((a,b)=>b-a);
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
function dealCandidate(){const d=shuffled();return [d.slice(0,3),d.slice(3,6),d.slice(6,9)];}
function dealHands(){
  const p=Number(bias.value)/100;
  biasApplied=Math.random()<p;
  const direction=document.querySelector('#direction').value;
  if(!biasApplied)return dealCandidate();
  let selected=dealCandidate();
  // Transparent teaching mechanic: search sample deals for a table favoring the selected side.
  for(let i=0;i<180;i++){
    const candidate=dealCandidate();
    const againstAI=compare(candidate[0],candidate[1])<0&&compare(candidate[0],candidate[2])<0;
    const playerWins=compare(candidate[0],candidate[1])>0&&compare(candidate[0],candidate[2])>0;
    if((direction==='player'&&playerWins)||(direction==='against'&&againstAI)){selected=candidate;break;}
  }
  return selected;
}
function cardHTML(card,hide){if(hide)return '<span class="card back">◆</span>';const red=card.suit==='♥'||card.suit==='♦';return `<span class="card ${red?'red':''}">${card.rank}<i>${card.suit}</i></span>`;}
function render(){
  document.querySelector('#seats').innerHTML=names.map((name,i)=>`<article class="seat ${i===0?'human':''}"><div class="seat-top"><strong>${name}</strong><span>${revealed?evaluate(hands[i]).name:(i===0?'你的手牌':'未摊牌')}</span></div><div class="cards">${hands[i]?hands[i].map(c=>cardHTML(c,i>0&&!revealed)).join(''):'<span class="card back">◆</span><span class="card back">◆</span><span class="card back">◆</span>'}</div></article>`).join('');
  document.querySelector('#round').textContent=round?`第 ${round} 局`:'准备开始';
  document.querySelector('#wins').textContent=wins;document.querySelector('#losses').textContent=losses;document.querySelector('#rate').textContent=round?`${Math.round(wins/round*100)}%`:'—';
}
bias.addEventListener('input',()=>document.querySelector('#bias-label').textContent=`${bias.value}%`);
document.querySelector('#deal').addEventListener('click',()=>{hands=dealHands();revealed=false;document.querySelector('#show').disabled=false;document.querySelector('#message').textContent='你的三张牌已发出。准备好后摊牌。';document.querySelector('#audit').textContent='';render();});
document.querySelector('#show').addEventListener('click',()=>{
  if(!hands.length||revealed)return;revealed=true;round++;
  const cmpA=compare(hands[0],hands[1]),cmpB=compare(hands[0],hands[2]);
  const won=cmpA>0&&cmpB>0;if(won)wins++;else losses++;
  const leaders=hands.map((h,i)=>({i,h})).filter(x=>hands.every((other,j)=>j===x.i||compare(x.h,other)>=0));
  document.querySelector('#message').textContent=won?'你赢了这一局！':leaders.length>1&&leaders.some(x=>x.i===0)?'这一局平手。':'电脑获胜。';
  document.querySelector('#audit').textContent=`公开记录：本局${biasApplied?'触发了':'没有触发'}偏置；当前偏置方向为${document.querySelector('#direction').value==='player'?'偏向真人':'针对真人'}。`;document.querySelector('#show').disabled=true;render();
});
document.querySelector('#reset').addEventListener('click',()=>{hands=[];revealed=false;round=0;wins=0;losses=0;document.querySelector('#show').disabled=true;document.querySelector('#message').textContent='发牌后查看自己的牌，再选择摊牌';document.querySelector('#audit').textContent='';render();});
render();

