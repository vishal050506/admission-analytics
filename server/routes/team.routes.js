const express = require('express');
const teamController = require('../controllers/team.controller');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(authenticate);
router.get('/', teamController.getTeams);

module.exports = router;
