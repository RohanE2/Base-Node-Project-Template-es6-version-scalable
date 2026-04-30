const express = require('express');

const {InfoController} = require('../../controllers');

const router = express.Router();

const authRoutes = require('./auth-routes');

router.get('/info',InfoController.info);
router.use('/auth', authRoutes);

module.exports = router;
