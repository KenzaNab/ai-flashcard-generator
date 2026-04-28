const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || './data/flashcards.db';
const DB_DIR = path.dirname(DB_PATH);

let db;

function initDB() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS decks (
      id          TEXT PRIMARY KEY,
      title       TEXT NOT NULL,
      description TEXT,
      source      TEXT,
      card_count  INTEGER DEFAULT 0,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cards (
      id          TEXT PRIMARY KEY,
      deck_id     TEXT NOT NULL,
      question    TEXT NOT NULL,
      answer      TEXT NOT NULL,
      difficulty  TEXT DEFAULT 'medium',
      times_seen  INTEGER DEFAULT 0,
      times_correct INTEGER DEFAULT 0,
      created_at  TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (deck_id) REFERENCES decks(id) ON DELETE CASCADE
    );
  `);

  console.log(`✅ Database ready at ${DB_PATH}`);
}

// ── Decks ────────────────────────────────────────────────────────────────────
function createDeck(deck) {
  db.prepare(`INSERT INTO decks (id, title, description, source, card_count) VALUES (?, ?, ?, ?, ?)`)
    .run(deck.id, deck.title, deck.description || null, deck.source || null, deck.card_count || 0);
}

function getAllDecks() {
  return db.prepare('SELECT * FROM decks ORDER BY created_at DESC').all();
}

function getDeckById(id) {
  return db.prepare('SELECT * FROM decks WHERE id = ?').get(id) || null;
}

function deleteDeck(id) {
  const info = db.prepare('DELETE FROM decks WHERE id = ?').run(id);
  return info.changes > 0;
}

// ── Cards ────────────────────────────────────────────────────────────────────
function insertCards(cards) {
  const stmt = db.prepare(`
    INSERT INTO cards (id, deck_id, question, answer, difficulty)
    VALUES (@id, @deck_id, @question, @answer, @difficulty)
  `);
  const insertMany = db.transaction((list) => list.forEach(c => stmt.run(c)));
  insertMany(cards);
}

function getCardsByDeck(deckId) {
  return db.prepare('SELECT * FROM cards WHERE deck_id = ? ORDER BY created_at').all(deckId);
}

function getCardById(id) {
  return db.prepare('SELECT * FROM cards WHERE id = ?').get(id) || null;
}

function recordAnswer(id, correct) {
  db.prepare(`
    UPDATE cards
    SET times_seen = times_seen + 1,
        times_correct = times_correct + ?
    WHERE id = ?
  `).run(correct ? 1 : 0, id);
}

function getDeckStats(deckId) {
  const row = db.prepare(`
    SELECT
      COUNT(*)                                          AS total,
      SUM(times_seen)                                   AS total_seen,
      SUM(times_correct)                                AS total_correct,
      COUNT(CASE WHEN times_seen = 0 THEN 1 END)        AS not_studied,
      COUNT(CASE WHEN difficulty = 'easy' THEN 1 END)   AS easy,
      COUNT(CASE WHEN difficulty = 'medium' THEN 1 END) AS medium,
      COUNT(CASE WHEN difficulty = 'hard' THEN 1 END)   AS hard
    FROM cards WHERE deck_id = ?
  `).get(deckId);
  return row;
}

function deleteCard(id) {
  const info = db.prepare('DELETE FROM cards WHERE id = ?').run(id);
  return info.changes > 0;
}

module.exports = {
  initDB,
  createDeck, getAllDecks, getDeckById, deleteDeck,
  insertCards, getCardsByDeck, getCardById, recordAnswer, getDeckStats, deleteCard
};
