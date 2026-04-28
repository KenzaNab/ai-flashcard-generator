# AI Flashcard Generator API

Upload a PDF or text file — GPT-4o-mini automatically generates smart study flashcards.  
Track your progress per card with accuracy stats and study sessions.

> Built with Node.js · Express · OpenAI GPT-4o-mini · SQLite · pdf-parse

---

## Features

- **File upload** — PDF or `.txt` input via multipart or raw JSON text
- **AI generation** — GPT-4o-mini creates varied flashcards (easy / medium / hard)
- **Progress tracking** — record correct/incorrect answers, view accuracy per card
- **Deck stats** — total cards, studied count, accuracy breakdown by difficulty
- **Swagger docs** — interactive API at `/api/docs`
- **Tested** — Jest + Supertest with mocked AI service

---

## Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/decks/generate` | Upload PDF or .txt → generate deck |
| `POST` | `/api/decks/generate-text` | Send raw text in JSON → generate deck |
| `GET` | `/api/decks` | List all decks |
| `GET` | `/api/decks/:id` | Deck + all cards + progress stats |
| `DELETE` | `/api/decks/:id` | Delete deck and all its cards |
| `GET` | `/api/cards/:id` | Single card |
| `POST` | `/api/cards/:id/answer` | Record study answer `{ "correct": true }` |
| `DELETE` | `/api/cards/:id` | Delete a card |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/docs` | Swagger UI |

---

## Quick start

```bash
git clone https://github.com/KenzaNab/ai-flashcard-generator.git
cd ai-flashcard-generator
npm install
cp .env.example .env   # Windows: copy .env.example .env
# Add your OPENAI_API_KEY in .env
npm run dev
```

API runs at **http://localhost:3000** · Docs at **http://localhost:3000/api/docs**

---

## Example — generate from text

```bash
curl -X POST http://localhost:3000/api/decks/generate-text \
  -H "Content-Type: application/json" \
  -d '{
    "text": "A closure is a function that retains access to variables from its outer scope. Promises represent eventual completion of async operations. The event loop processes the call stack and callback queue.",
    "count": 5,
    "title": "JavaScript Concepts"
  }'
```

### Response

```json
{
  "deck": {
    "id": "d1e2f3...",
    "title": "JavaScript Concepts",
    "card_count": 5
  },
  "cards": [
    {
      "id": "c1a2b3...",
      "question": "What is a closure and why is it useful?",
      "answer": "A closure is a function that retains access to its outer scope variables after the outer function returns. Useful for data encapsulation and factory functions.",
      "difficulty": "medium"
    }
  ]
}
```

---

## Study session flow

```bash
# 1. Get a deck's cards
GET /api/decks/:id

# 2. Study each card, then record your answer
POST /api/cards/:cardId/answer
{ "correct": true }

# 3. Check your accuracy
GET /api/decks/:id  →  stats.total_correct / stats.total_seen
```

---

## Project structure

```
src/
├── app.js
├── routes/
│   ├── decks.js
│   └── cards.js
├── controllers/
│   ├── deckController.js
│   └── cardController.js
├── services/
│   ├── aiService.js         ← OpenAI GPT-4o-mini
│   ├── extractorService.js  ← PDF + TXT parsing
│   └── dbService.js         ← SQLite
└── middleware/
    └── upload.js            ← Multer
tests/
└── flashcards.test.js
swagger.yaml
```

---

## Run tests

```bash
npm test
```

---

## License

MIT
