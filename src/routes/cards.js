const express = require('express');
const router = express.Router();
const { recordAnswer, getCard, deleteCard } = require('../controllers/cardController');

router.get('/:id', getCard);
router.post('/:id/answer', recordAnswer);
router.delete('/:id', deleteCard);

module.exports = router;
