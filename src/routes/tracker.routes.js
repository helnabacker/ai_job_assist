const express = require('express');
const router = express.Router();
const { getAll, create, updateStatus, remove } = require('../controllers/tracker.controller');

router.get('/', getAll);
router.post('/', create);
router.patch('/:id', updateStatus);
router.delete('/:id', remove);

module.exports = router;
