const cron = require('node-cron');
const { Op } = require('sequelize');
const { RefreshToken, AuditLog } = require('../models');

function startCleanupJobs() {
    // Run every day at midnight (0 0 * * *)
    cron.schedule('0 0 * * *', async () => {
        console.log('Running nightly database cleanup job...');
        try {
            // 1. Delete all refresh tokens that have expired
            const deletedTokensCount = await RefreshToken.destroy({
                where: {
                    expiresAt: {
                        [Op.lt]: new Date()
                    }
                }
            });
            console.log(`Cleanup: Deleted ${deletedTokensCount} expired refresh tokens.`);

            // 2. Delete audit logs older than 90 days to prevent infinite bloat
            const ninetyDaysAgo = new Date();
            ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
            const deletedAuditLogs = await AuditLog.destroy({
                where: {
                    createdAt: {
                        [Op.lt]: ninetyDaysAgo
                    }
                }
            });
            console.log(`Cleanup: Deleted ${deletedAuditLogs} old audit logs.`);

        } catch (error) {
            console.error('Error during cleanup job:', error);
        }
    });
}

module.exports = startCleanupJobs;
