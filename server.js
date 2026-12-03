const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const { randomInt } = require('node:crypto');

const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const suits = ['♠', '♥', '♦', '♣'];
const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const deck = ranks.flatMap(rank => suits.map(suit => ({ rank, suit })));
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };

function shuffle() {
  const cards = [...deck];
  for (let i = cards.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return [cards.slice(0, 3), cards.slice(3, 6), cards.slice(6, 9)];
}

function evaluate(hand) {
  const values = hand.map(card => card.rank === 'A' ? 14 : card.rank === 'K' ? 13 : card.rank === 'Q' ? 12 : card.rank === 'J' ? 11 : Number(card.rank)).sort((a, b) => b - a);
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  const groups = [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const flush = hand.every(card => card.suit === hand[0].suit);
  let straight = values[0] - values[2] === 2 && new Set(values).size === 3;
  let straightHigh = values[0];
  if (values.join(',') === '14,3,2') { straight = true; straightHigh = 3; }
  if (flush && straight) return { rank: 5, tie: [straightHigh] };
  if (groups[0][1] === 3) return { rank: 6, tie: [groups[0][0]] };
  if (flush) return { rank: 4, tie: values };
  if (straight) return { rank: 3, tie: [straightHigh] };
  if (groups[0][1] === 2) return { rank: 2, tie: [groups[0][0], groups[1][0]] };
  return { rank: 1, tie: values };
}

function compare(a, b) {
  const left = evaluate(a), right = evaluate(b);
  if (left.rank !== right.rank) return Math.sign(left.rank - right.rank);
  for (let i = 0; i < Math.max(left.tie.length, right.tie.length); i++) {
    if ((left.tie[i] || 0) !== (right.tie[i] || 0)) return Math.sign((left.tie[i] || 0) - (right.tie[i] || 0));
  }
  return 0;
}

function chooseDeal(bias, direction) {
  const biasApplied = randomInt(100) < bias;
  if (!biasApplied) return { hands: shuffle(), biasApplied };
  let hands = shuffle();
  for (let attempt = 0; attempt < 180; attempt++) {
    const candidate = shuffle();
    const playerWins = compare(candidate[0], candidate[1]) > 0 && compare(candidate[0], candidate[2]) > 0;
    const playerLoses = compare(candidate[0], candidate[1]) < 0 && compare(candidate[0], candidate[2]) < 0;
    if ((direction === 'player' && playerWins) || (direction === 'against' && playerLoses)) {
      hands = candidate;
      break;
    }
  }
  return { hands, biasApplied };
}

function sendJson(res, status, value) {
  res.writeHead(status, { 'Content-Type': mime['.json'], 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname === '/api/health') return sendJson(res, 200, { ok: true, service: '炸金花教育演示发牌服务' });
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

