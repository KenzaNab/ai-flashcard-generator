const OpenAI = require('openai');

let client = null;

function getClient() {
  if (!client) {
    if (!process.env.OPENAI_API_KEY) return null;
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return client;
}

const SYSTEM_PROMPT = `You are an expert teacher and flashcard creator.
Given a text, generate high-quality study flashcards.

Rules:
- Each flashcard has a clear, specific QUESTION and a concise ANSWER
- Questions should test understanding, not just memorization
- Vary difficulty: some easy (definitions), some medium (explanations), some hard (application)
- NEVER include more than ${50} cards
- Return ONLY valid JSON — no prose, no markdown fences

JSON shape:
{
  "title": "short descriptive title for this deck",
  "description": "one sentence about what this deck covers",
  "cards": [
    {
      "question": "...",
      "answer": "...",
      "difficulty": "easy" | "medium" | "hard"
    }
  ]
}`;

/**
 * Generate flashcards from raw text using OpenAI.
 * @param {string} text - Extracted content
 * @param {number} count - How many cards to generate (default 10)
 * @returns {object} { title, description, cards[] }
 */
async function generateFlashcards(text, count = 10) {
  const ai = getClient();

  if (!ai) {
    console.warn('⚠️  No OPENAI_API_KEY — returning mock flashcards.');
    return mockFlashcards(count);
  }

  // Trim text to avoid huge token usage
  const trimmed = text.slice(0, 8000);

  const completion = await ai.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    temperature: 0.7,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Generate exactly ${count} flashcards from this text:\n\n${trimmed}` }
    ]
  });

  const content = completion.choices[0]?.message?.content || '';

  try {
    const cleaned = content.replace(/```json|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (e) {
    throw new Error(`AI returned invalid JSON: ${content.slice(0, 200)}`);
  }
}

function mockFlashcards(count) {
  const cards = Array.from({ length: count }, (_, i) => ({
    question: `Sample question ${i + 1} — what is concept ${i + 1}?`,
    answer: `This is the answer to question ${i + 1}. Set OPENAI_API_KEY for real cards.`,
    difficulty: ['easy', 'medium', 'hard'][i % 3]
  }));
  return {
    title: 'Mock Deck (no API key)',
    description: 'Set OPENAI_API_KEY in .env to generate real flashcards.',
    cards
  };
}

module.exports = { generateFlashcards };
