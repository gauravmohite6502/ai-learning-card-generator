const OpenAI = require('openai');


const useMock = process.env.MOCK_MODE === 'true' || !process.env.OPENAI_API_KEY;

let client = null;
if (!useMock) {
  client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

const ANGLES = [
  'a clear, beginner-friendly overview of what it is and why it exists',
  'how it actually works under the hood, step by step',
  'why it matters in the real world, with a practical example',
];

function buildPrompt(topic, cardNumber) {
  const angle = ANGLES[(cardNumber - 1) % ANGLES.length];
  return `You are an educational content writer creating a set of 3 progressive learning cards about "${topic}".

This is card ${cardNumber} of 3. This specific card should focus on: ${angle}.

Respond with ONLY raw JSON (no markdown, no code fences, no commentary) matching exactly this shape:
{"title": "short, punchy card title (max 8 words)", "keyConcept": "2-3 sentences explaining this angle of the topic in plain language", "funFact": "one short, genuinely surprising fun fact related to this angle"}`;
}

async function callOpenAI(topic, cardNumber) {
  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    messages: [{ role: 'user', content: buildPrompt(topic, cardNumber) }],
    temperature: 0.7,
    response_format: { type: 'json_object' },
  });

  const raw = completion.choices?.[0]?.message?.content;
  if (!raw) {
    throw new Error('OpenAI returned an empty response');
  }

  const parsed = JSON.parse(raw);
  return {
    title: parsed.title || `${topic} - Card ${cardNumber}`,
    keyConcept: parsed.keyConcept || '',
    funFact: parsed.funFact || '',
  };
}

function mockCard(topic, cardNumber) {
  const labels = ['Overview', 'How It Works', 'Why It Matters'];
  const label = labels[(cardNumber - 1) % labels.length];

  const concepts = [
    `${topic} is a concept worth breaking down from first principles. This card gives you the core idea in plain language, so you have solid footing before going deeper.`,
    `Here's the mechanism behind ${topic}: once you see the moving parts, the "how" starts to make a lot more sense than just memorizing the definition.`,
    `Beyond the theory, ${topic} shows up in real situations and decisions. Seeing where it actually matters is what makes the concept stick.`,
  ];

  return {
    title: `${topic}: ${label}`,
    keyConcept: concepts[(cardNumber - 1) % concepts.length],
    funFact: `Mock fun fact #${cardNumber}: this is placeholder content generated locally because no OPENAI_API_KEY was set (or MOCK_MODE=true).`,
  };
}

async function generateCard(topic, cardNumber) {
  
  await new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 600));

  if (useMock) {
    return mockCard(topic, cardNumber);
  }

  try {
    return await callOpenAI(topic, cardNumber);
  } catch (err) {
    console.error(`[aiService] OpenAI generation failed for card ${cardNumber}:`, err.message);
    throw new Error('The AI provider failed to generate this card. Please try again.');
  }
}

module.exports = { generateCard, useMock };
