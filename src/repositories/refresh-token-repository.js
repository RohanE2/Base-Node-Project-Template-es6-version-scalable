const CrudRepository = require('./crud-repository');
const { RefreshToken } = require('../models');

class RefreshTokenRepository extends CrudRepository {
    constructor() {
        super(RefreshToken);
    }

    async findByToken(token) {
        return await RefreshToken.findOne({ where: { token } });
    }

    async revokeToken(token) {
        return await RefreshToken.update({ revoked: true }, { where: { token } });
    }

    async revokeAllForUser(user_id) {
        return await RefreshToken.update({ revoked: true }, { where: { user_id } });
    }
}

module.exports = RefreshTokenRepository;
