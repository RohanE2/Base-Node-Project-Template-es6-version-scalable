const CrudRepository = require('./crud-repository');
const { AuditLog } = require('../models');

class AuditRepository extends CrudRepository {
    constructor() {
        super(AuditLog);
    }

    async logEvent(data) {
        try {
            return await AuditLog.create(data);
        } catch (error) {
            console.error("Failed to write to AuditLog", error);
            // We usually don't want audit log failures to crash the whole request
            return null;
        }
    }
}

module.exports = AuditRepository;
