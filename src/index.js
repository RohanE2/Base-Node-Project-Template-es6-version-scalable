require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const { ServerConfig, Logger } = require('./config');
const { CsrfMiddleware } = require('./middlewares');
const startCleanupJobs = require('./jobs/cleanup-job');
const apiRoutes = require('./routes');
const app = express();

app.use(helmet());

// Strict CORS: Only allow the specific frontend URL defined in .env
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-csrf-token']
}));

app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(cookieParser());

// Apply CSRF protection globally for all POST/PUT/DELETE requests
app.use(CsrfMiddleware.csrfProtection);

app.use('/api',apiRoutes);

// Start background cron jobs
startCleanupJobs();

app.listen(ServerConfig.PORT,() =>{
    console.log(`Successfully started the server on PORT: ${ServerConfig.PORT}`);
    Logger.info("Successfully started the server",{});
});