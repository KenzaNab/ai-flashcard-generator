const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const {
  generateDeck,
  generateDeckFromText,
  listDecks,
  getDeck,
  deleteDeck
} = require('../controllers/deckController');

router.post('/generate', upload.single('file'), generateDeck);
router.post('/generate-text', generateDeckFromText);
router.get('/', listDecks);
router.get('/:id', getDeck);
router.delete('/:id', deleteDeck);

module.exports = router;
