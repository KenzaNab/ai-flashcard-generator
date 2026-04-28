const db = require('../services/dbService');

/**
 * POST /api/cards/:id/answer
 * Record whether the user answered correctly
 */
function recordAnswer(req, res, next) {
  try {
    const { correct } = req.body;
    if (typeof correct !== 'boolean') {
      return res.status(400).json({ error: '"correct" must be a boolean.' });
    }
    const card = db.getCardById(req.params.id);
    if (!card) return res.status(404).json({ error: 'Card not found.' });

    db.recordAnswer(req.params.id, correct);
    const updated = db.getCardById(req.params.id);
    res.json({
      id: updated.id,
      times_seen: updated.times_seen,
      times_correct: updated.times_correct,
      accuracy: updated.times_seen > 0
        ? Math.round((updated.times_correct / updated.times_seen) * 100)
        : 0
    });
  } catch (err) { next(err); }
}

/**
 * GET /api/cards/:id
 */
function getCard(req, res, next) {
  try {
    const card = db.getCardById(req.params.id);
    if (!card) return res.status(404).json({ error: 'Card not found.' });
    res.json(card);
  } catch (err) { next(err); }
}

/**
 * DELETE /api/cards/:id
 */
function deleteCard(req, res, next) {
  try {
    const deleted = db.deleteCard(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Card not found.' });
    res.status(204).send();
  } catch (err) { next(err); }
}

module.exports = { recordAnswer, getCard, deleteCard };
