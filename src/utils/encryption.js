const crypto = require('crypto');

// The key must be exactly 32 bytes long for aes-256-gcm
let ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;
if (!ENCRYPTION_KEY) {
  console.warn('WARNING: ENCRYPTION_KEY not found in environment. Using an insecure fallback key.');
  ENCRYPTION_KEY = '12345678901234567890123456789012'; // 32 chars fallback
}

const key = Buffer.from(ENCRYPTION_KEY.padEnd(32, '0').slice(0, 32), 'utf-8');
const ALGORITHM = 'aes-256-gcm';

function encrypt(text) {
  if (text === null || text === undefined) return text;
  const str = String(text);
  const iv = crypto.randomBytes(12); // Standard for GCM is 12 bytes
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(str, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag().toString('hex');
  
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

function decrypt(hash) {
  if (hash === null || hash === undefined) return hash;
  if (typeof hash !== 'string' || !hash.includes(':')) return hash; // Support unencrypted legacy data
  
  const parts = hash.split(':');
  if (parts.length !== 3) return hash;
  
  const [ivHex, authTagHex, encrypted] = parts;
  try {
    const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (error) {
    console.error('Decryption error:', error.message);
    return hash; // fallback
  }
}

module.exports = { encrypt, decrypt };
