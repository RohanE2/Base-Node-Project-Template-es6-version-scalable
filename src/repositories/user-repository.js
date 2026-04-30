const CrudRepository = require('./crud-repository');
const { User } = require('../models');

class UserRepository extends CrudRepository {
    constructor() {
        super(User);
    }

    async getUserByEmail(email) {
        const user = await User.findOne({
            where: { email: email }
        });
        return user;
    }

    async getUserByUsername(username) {
        const user = await User.findOne({
            where: { username: username }
        });
        return user;
    }

    async getUserWithPassword(email) {
        const user = await User.scope('withPassword').findOne({
            where: { email: email }
        });
        return user;
    }
}

module.exports = UserRepository;
