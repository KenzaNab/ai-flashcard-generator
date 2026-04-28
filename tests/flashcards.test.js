const request = require('supertest');
const fs = require('fs');
const path = require('path');

process.env.NODE_ENV = 'test';
process.env.DB_PATH = './data/test-flashcards.db';
process.env.OPENAI_API_KEY = '';

jest.mock('../src/services/aiService', () => ({
  generateFlashcards: jest.fn().mockResolvedValue({
    title: 'Test Deck',
    description: 'A test deck about JavaScript',
    cards: [
      { question: 'What is a closure?', answer: 'A function with access to outer scope.', difficulty: 'medium' },
      { question: 'What is hoisting?', answer: 'Variable declarations moved to top of scope.', difficulty: 'easy' },
      { question: 'What is the event loop?', answer: 'Mechanism that handles async callbacks.', difficulty: 'hard' }
    ]
  })
}));

jest.mock('../src/services/extractorService', () => ({
  extractText: jest.fn().mockResolvedValue('JavaScript closures, hoisting, and event loop explained.')
}));

const app = require('../src/app');

const TEST_FILE = path.join(__dirname, 'test.txt');
beforeAll(() => fs.writeFileSync(TEST_FILE, 'JavaScript closures are functions with access to outer scope.'));
afterAll(() => {
  if (fs.existsSync(TEST_FILE)) fs.unlinkSync(TEST_FILE);
  if (fs.existsSync('./data/test-flashcards.db')) fs.unlinkSync('./data/test-flashcards.db');
});

let createdDeckId;
let createdCardId;

describe('GET /api/health', () => {
  it('returns 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('POST /api/decks/generate', () => {
  it('returns 400 with no file', async () => {
    const res = await request(app).post('/api/decks/generate');
    expect(res.status).toBe(400);
  });

  it('generates a deck from a text file', async () => {
    const res = await request(app)
      .post('/api/decks/generate')
      .attach('file', TEST_FILE)
      .field('count', '3');

    expect(res.status).toBe(201);
    expect(res.body.deck).toHaveProperty('id');
    expect(res.body.cards).toHaveLength(3);
    expect(res.body.cards[0]).toHaveProperty('question');
    createdDeckId = res.body.deck.id;
    createdCardId = res.body.cards[0].id;
  });
});

describe('POST /api/decks/generate-text', () => {
  it('returns 400 for short text', async () => {
    const res = await request(app).post('/api/decks/generate-text').send({ text: 'too short' });
    expect(res.status).toBe(400);
  });

  it('generates deck from raw text', async () => {
    const res = await request(app).post('/api/decks/generate-text').send({
      text: 'JavaScript is a programming language. '.repeat(5),
      count: 3
    });
    expect(res.status).toBe(201);
    expect(res.body.cards).toHaveLength(3);
  });
});

describe('GET /api/decks', () => {
  it('returns array of decks', async () => {
    const res = await request(app).get('/api/decks');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe('GET /api/decks/:id', () => {
  it('returns deck with cards and stats', async () => {
    const res = await request(app).get(`/api/decks/${createdDeckId}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('deck');
    expect(res.body).toHaveProperty('cards');
    expect(res.body).toHaveProperty('stats');
  });

  it('returns 404 for unknown id', async () => {
    const res = await request(app).get('/api/decks/does-not-exist');
    expect(res.status).toBe(404);
  });
});

describe('POST /api/cards/:id/answer', () => {
  it('records a correct answer', async () => {
    const res = await request(app)
      .post(`/api/cards/${createdCardId}/answer`)
      .send({ correct: true });
    expect(res.status).toBe(200);
    expect(res.body.times_seen).toBe(1);
    expect(res.body.times_correct).toBe(1);
    expect(res.body.accuracy).toBe(100);
  });

  it('records an incorrect answer', async () => {
    const res = await request(app)
      .post(`/api/cards/${createdCardId}/answer`)
      .send({ correct: false });
    expect(res.status).toBe(200);
    expect(res.body.times_seen).toBe(2);
    expect(res.body.accuracy).toBe(50);
  });
});
