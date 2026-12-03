const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const { randomInt } = require('node:crypto');

const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const suits = ['♠', '♥', '♦', '♣'];
const ranks = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
const deck = ranks.flatMap((rank, i) => suits.map((suit, si) => ({ rank, suit, value: i + 3, id: `${i + 3}-${si}` }))).concat([
  { rank: '小王', suit: '', value: 16, id: '16-0' }, { rank: '大王', suit: '', value: 17, id: '17-0' }
]);
const pokerDeck = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'].flatMap((rank, i) => suits.map((suit, si) => ({ rank, suit, value: i + 2, id: `p${i + 2}-${si}` })));
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };

function shuffle() {
  const cards = [...deck];
  for (let i = cards.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return { hands: [cards.slice(0, 17), cards.slice(17, 34), cards.slice(34, 51)], bottom: cards.slice(51) };
}

function handScore(hand) {
  const counts = new Map(); let score = 0;
  for (const card of hand) { counts.set(card.value, (counts.get(card.value) || 0) + 1); score += Math.pow(card.value - 2, 1.35); }
  for (const [value, count] of counts) if (count === 4) score += 16 + value;
  if (counts.has(16) && counts.has(17)) score += 24;
  return score;
}

function chooseDeal(bias, direction) {
  const biasApplied = randomInt(100) < bias;
  if (!biasApplied) return { ...shuffle(), biasApplied };
  let selected = shuffle(), selectedMargin = handScore(selected.hands[0]) - (handScore(selected.hands[1]) + handScore(selected.hands[2])) / 2;
  for (let attempt = 0; attempt < 240; attempt++) {
    const candidate = shuffle();
    const margin = handScore(candidate.hands[0]) - (handScore(candidate.hands[1]) + handScore(candidate.hands[2])) / 2;
    if ((direction === 'player' && margin > selectedMargin) || (direction === 'against' && margin < selectedMargin)) { selected = candidate; selectedMargin = margin; }
  }
  return { ...selected, biasApplied };
}

function sendJson(res, status, value) {
  res.writeHead(status, { 'Content-Type': mime['.json'], 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

function forcedTripleDemo() {
  const human = [0, 1, 2].map(i => pokerDeck.find(c => c.rank === '2' && suits.indexOf(c.suit) === i));
  const computerA = [0, 1, 2].map(i => pokerDeck.find(c => c.rank === 'A' && suits.indexOf(c.suit) === i));
  const used = new Set([...human, ...computerA].map(c => c.id));
  const rest = pokerDeck.filter(c => !used.has(c.id));
  for (let i = rest.length - 1; i > 0; i--) { const j = randomInt(i + 1); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  return { hands: [human, computerA, rest.slice(0, 3)], forcedDemo: true, winner: 1 };
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname === '/api/health') return sendJson(res, 200, { ok: true, service: '斗地主教育演示发牌服务' });
  if (req.method === 'POST' && url.pathname === '/api/zhajinhua/deal') return sendJson(res, 200, forcedTripleDemo());
  if (req.method === 'POST' && url.pathname === '/api/deal') {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 4096) req.destroy(); });
    req.on('end', () => {
      try {
        const input = JSON.parse(body || '{}');
        const bias = Number(input.bias);
        const direction = input.direction;
        if (!Number.isInteger(bias) || bias < 0 || bias > 100 || !['player', 'against'].includes(direction)) {
          return sendJson(res, 400, { error: 'bias 必须是 0 到 100 的整数，direction 必须是 player 或 against。' });
        }
        return sendJson(res, 200, { ...chooseDeal(bias, direction), direction, requestedBias: bias });
      } catch {
        return sendJson(res, 400, { error: '请求内容必须是有效 JSON。' });
      }
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return sendJson(res, 405, { error: 'Method not allowed' });
  const requested = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  const file = path.resolve(ROOT, requested);
  if (!file.startsWith(`${ROOT}${path.sep}`) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); return res.end('Not found');
  }
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
});

server.listen(PORT, () => console.log(`炸金花教育演示服务已启动：http://localhost:${PORT}`));

