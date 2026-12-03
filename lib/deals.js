const { randomInt } = require('node:crypto');
const suits=['♠','♥','♦','♣'];
const ranks=['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
const deck=ranks.flatMap((rank,i)=>suits.map((suit,si)=>({rank,suit,value:i+3,id:`${i+3}-${si}`}))).concat([{rank:'小王',suit:'',value:16,id:'16-0'},{rank:'大王',suit:'',value:17,id:'17-0'}]);
const pokerRanks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const pokerDeck=pokerRanks.flatMap((rank,i)=>suits.map((suit,si)=>({rank,suit,value:i+2,id:`p${i+2}-${si}`})));
function shuffle(){const cards=[...deck];for(let i=cards.length-1;i>0;i--){const j=randomInt(i+1);[cards[i],cards[j]]=[cards[j],cards[i]];}return{hands:[cards.slice(0,17),cards.slice(17,34),cards.slice(34,51)],bottom:cards.slice(51)};}
function score(hand){const counts=new Map();let n=0;for(const c of hand){counts.set(c.value,(counts.get(c.value)||0)+1);n+=Math.pow(c.value-2,1.35);}for(const[v,k]of counts)if(k===4)n+=16+v;if(counts.has(16)&&counts.has(17))n+=24;return n;}
function doudizhuDeal(bias,direction){const biasApplied=randomInt(100)<bias;if(!biasApplied)return{...shuffle(),biasApplied};let best=shuffle(),margin=score(best.hands[0])-(score(best.hands[1])+score(best.hands[2]))/2;for(let i=0;i<240;i++){const candidate=shuffle(),next=score(candidate.hands[0])-(score(candidate.hands[1])+score(candidate.hands[2]))/2;if((direction==='player'&&next>margin)||(direction==='against'&&next<margin)){best=candidate;margin=next;}}return{...best,biasApplied};}
function zhajinhuaForcedDeal(){const human=[0,1,2].map(i=>pokerDeck.find(c=>c.rank==='2'&&suits.indexOf(c.suit)===i));const bot=[0,1,2].map(i=>pokerDeck.find(c=>c.rank==='A'&&suits.indexOf(c.suit)===i));const used=new Set([...human,...bot].map(c=>c.id));const rest=pokerDeck.filter(c=>!used.has(c.id));for(let i=rest.length-1;i>0;i--){const j=randomInt(i+1);[rest[i],rest[j]]=[rest[j],rest[i]];}return{hands:[human,bot,rest.slice(0,3)],forcedDemo:true,winner:1};}
module.exports={doudizhuDeal,zhajinhuaForcedDeal};

