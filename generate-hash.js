// Simple script to generate bcrypt hashes
const bcrypt = require('bcrypt');

async function generateHashes() {
  console.log('Generating bcrypt hashes...\n');
  
  const passwords = ['admin123', 'password123', 'admin', 'password'];
  
  for (const password of passwords) {
    const hash = await bcrypt.hash(password, 10);
    console.log(`Password: "${password}"`);
    console.log(`Hash: ${hash}\n`);
  }
}

generateHashes().catch(console.error);
