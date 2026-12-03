const ranks = ['A','K','Q','J','10','9','8','7','6','5','4','3','2'];
const suits = [{s:'♠',c:'black'},{s:'♥',c:'red'},{s:'♦',c:'red'},{s:'♣',c:'black'}];
const deck = ranks.flatMap(rank => suits.map(suit => ({rank,...suit})));
let wins=0, losses=0, round=0;
const bias=document.querySelector('#bias');
function hand(){
  const shuffled=[...deck].sort(()=>Math.random()-.5);
  const cards=shuffled.slice(0,2);
  // This deliberately visible educational mechanic biases the demo toward weaker hands.
  if(Math.random()<Number(bias.value)/100){cards[0]=deck.find(c=>c.rank==='2'&&c.s==='♣');cards[1]=deck.find(c=>c.rank==='7'&&c.s==='♦');}
  return cards;
}
function isDemoWin(cards){return cards[0].rank===cards[1].rank || (cards[0].rank==='A'&&cards[1].rank==='K');}
function render(){document.querySelector('#wins').textContent=wins;document.querySelector('#losses').textContent=losses;document.querySelector('#rate').textContent=round?`${Math.round(wins/round*100)}%`:'—';}
bias.addEventListener('input',()=>document.querySelector('#bias-label').textContent=`${bias.value}%`);
document.querySelector('#deal').addEventListener('click',()=>{
  const cards=hand();round++;
  document.querySelector('#cards').innerHTML=cards.map(c=>`<div class="card ${c.c}">${c.rank}${c.s}</div>`).join('');
  const won=isDemoWin(cards); if(won) wins++; else losses++;
  document.querySelector('#round').textContent=`演示第 ${round} 局`;
  document.querySelector('#result').textContent=won?'这手牌获胜（演示规则）':'这手牌未获胜（演示规则）';render();
});
document.querySelector('#reset').addEventListener('click',()=>{wins=0;losses=0;round=0;document.querySelector('#cards').innerHTML='<div class="card back">?</div><div class="card back">?</div>';document.querySelector('#round').textContent='准备开始';document.querySelector('#result').textContent='点击发牌，看看一局结果';render();});

