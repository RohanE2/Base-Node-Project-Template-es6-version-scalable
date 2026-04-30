const fs = require('fs');
const crypto = require('crypto');

const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
});

// Convert PEM to single line string by replacing newlines with \n for .env storage
const privateKeyStr = privateKey.replace(/\n/g, '\\n');
const publicKeyStr = publicKey.replace(/\n/g, '\\n');

const envAddition = `
FRONTEND_URL=http://localhost:3000
CSRF_SECRET=${crypto.randomBytes(32).toString('hex')}
JWT_PRIVATE_KEY="${privateKeyStr}"
JWT_PUBLIC_KEY="${publicKeyStr}"
`;

fs.appendFileSync('.env', envAddition);
console.log('Successfully added RS256 keys and environment variables to .env');
