require('dotenv').config();

const http = require('http');
const WebSocket = require('ws');
const { generateCard, useMock } = require('./services/aiService');

const PORT = process.env.PORT || 8080;
const TOTAL_CARDS = 3;

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', mockMode: useMock }));
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found. This server only speaks WebSocket — connect to ws://<host>:' + PORT);
});

const wss = new WebSocket.Server({ server });

function send(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function generateAndSendCard(ws, topic, cardNumber, forceFail) {
  send(ws, { type: 'card_loading', cardNumber });

  try {
    if (forceFail) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      throw new Error('Simulated failure: the AI provider timed out generating Card 3.');
    }

    const card = await generateCard(topic, cardNumber);
    send(ws, { type: 'card_success', cardNumber, card });
    return true;
  } catch (err) {
    send(ws, {
      type: 'card_error',
      cardNumber,
      message: err.message || 'Failed to generate this card.',
    });
    return false;
  }
}

async function handleGenerate(ws, data) {
  const topic = (data.topic || '').trim();
  const mode = data.mode === 'failure' ? 'failure' : 'success';

  if (!topic) {
    send(ws, { type: 'error', message: 'Topic cannot be empty.' });
    return;
  }

  send(ws, {
    type: 'status',
    message: `Generating ${TOTAL_CARDS} learning cards for "${topic}"...`,
  });

  for (let cardNumber = 1; cardNumber <= TOTAL_CARDS; cardNumber++) {
    const forceFail = mode === 'failure' && cardNumber === 3;
    const ok = await generateAndSendCard(ws, topic, cardNumber, forceFail);

    if (!ok) {
      send(ws, {
        type: 'generation_halted',
        message: `Generation stopped at Card ${cardNumber}. Use Retry to continue.`,
      });
      return;
    }
  }

  send(ws, { type: 'complete', message: 'All cards generated successfully!' });
}

async function handleRetry(ws, data) {
  const topic = (data.topic || '').trim();
  const cardNumber = Number(data.cardNumber);

  if (!topic || !cardNumber || cardNumber < 1 || cardNumber > TOTAL_CARDS) {
    send(ws, { type: 'error', message: 'Invalid retry request.' });
    return;
  }

  const ok = await generateAndSendCard(ws, topic, cardNumber, false);

  if (ok) {
    send(ws, { type: 'complete', message: 'All cards generated successfully!' });
  }
}

wss.on('connection', (ws) => {
  console.log('[ws] client connected');
  send(ws, { type: 'connected', message: 'WebSocket connection established.', mockMode: useMock });

  ws.on('message', async (raw) => {
    let data;
    try {
      data = JSON.parse(raw.toString());
    } catch {
      send(ws, { type: 'error', message: 'Invalid message format. Expected JSON.' });
      return;
    }

    try {
      switch (data.type) {
        case 'generate':
          await handleGenerate(ws, data);
          break;
        case 'retry':
          await handleRetry(ws, data);
          break;
        default:
          send(ws, { type: 'error', message: `Unknown message type: ${data.type}` });
      }
    } catch (err) {
      console.error('[ws] unhandled error while processing message:', err);
      send(ws, { type: 'error', message: 'Unexpected server error.' });
    }
  });

  ws.on('close', () => console.log('[ws] client disconnected'));
});

server.listen(PORT, () => {
  console.log(`HTTP/WS server listening on http://localhost:${PORT}`);
  console.log(`WebSocket endpoint:        ws://localhost:${PORT}`);
  console.log(`AI mode:                   ${useMock ? 'MOCK (no OPENAI_API_KEY set)' : 'OpenAI live'}`);
});
