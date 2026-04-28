const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const { extractText } = require('../services/extractorService');
const { generateFlashcards } = require('../services/aiService');
const db = require('../services/dbService');

/**
 * POST /api/decks/generate
 * Upload file + optional card count → AI generates a full deck
 */
async function generateDeck(req, res, next) {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded. Send a PDF or .txt file with key "file".' });
  }

  const count = Math.min(parseInt(req.body.count) || 10, 50);

  try {
    // Step 1 — Extract text from file
    const text = await extractText(req.file.path, req.file.mimetype);

    // Step 2 — AI generates cards
    const aiResult = await generateFlashcards(text, count);

    // Step 3 — Save deck + cards
    const deckId = uuidv4();
    db.createDeck({
      id: deckId,
      title: aiResult.title,
      description: aiResult.description,
      source: req.file.originalname,
      card_count: aiResult.cards.length
    });

    const cards = aiResult.cards.map(c => ({
      id: uuidv4(),
      deck_id: deckId,
      question: c.question,
      answer: c.answer,
      difficulty: c.difficulty || 'medium'
    }));
    db.insertCards(cards);

    fs.unlink(req.file.path, () => {});

    return res.status(201).json({
      deck: {
        id: deckId,
        title: aiResult.title,
        description: aiResult.description,
        source: req.file.originalname,
        card_count: cards.length
      },
      cards: cards.map(c => ({
        id: c.id,
        question: c.question,
        answer: c.answer,
        difficulty: c.difficulty
      }))
    });

  } catch (err) {
    if (req.file?.path) fs.unlink(req.file.path, () => {});
    next(err);
  }
}

/**
 * POST /api/decks/generate-text
 * Send raw text in body → AI generates a deck (no file upload needed)
 */
async function generateDeckFromText(req, res, next) {
  const { text, count = 10, title } = req.body;
  if (!text || text.trim().length < 50) {
    return res.status(400).json({ error: 'Please provide at least 50 characters of text.' });
  }

  try {
    const aiResult = await generateFlashcards(text, Math.min(count, 50));
    const deckId = uuidv4();

    db.createDeck({
      id: deckId,
      title: title || aiResult.title,
      description: aiResult.description,
      source: 'manual text input',
      card_count: aiResult.cards.length
    });

    const cards = aiResult.cards.map(c => ({
      id: uuidv4(),
      deck_id: deckId,
      question: c.question,
      answer: c.answer,
      difficulty: c.difficulty || 'medium'
    }));
    db.insertCards(cards);

    return res.status(201).json({
      deck: { id: deckId, title: title || aiResult.title, description: aiResult.description, card_count: cards.length },
      cards: cards.map(c => ({ id: c.id, question: c.question, answer: c.answer, difficulty: c.difficulty }))
    });

  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/decks
 */
function listDecks(req, res, next) {
  try {
    res.json(db.getAllDecks());
  } catch (err) { next(err); }
}

/**
 * GET /api/decks/:id
 */
function getDeck(req, res, next) {
  try {
    const deck = db.getDeckById(req.params.id);
    if (!deck) return res.status(404).json({ error: 'Deck not found.' });
    const cards = db.getCardsByDeck(req.params.id);
    const stats = db.getDeckStats(req.params.id);
    res.json({ deck, cards, stats });
  } catch (err) { next(err); }
}

/**
 * DELETE /api/decks/:id
 */
function deleteDeck(req, res, next) {
  try {
    const deleted = db.deleteDeck(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Deck not found.' });
    res.status(204).send();
  } catch (err) { next(err); }
}

module.exports = { generateDeck, generateDeckFromText, listDecks, getDeck, deleteDeck };
