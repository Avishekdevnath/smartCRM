#!/usr/bin/env node
/**
 * Setup Environment Variables Script
 * Run: node setup-env.js
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

console.log('🔧 SmartCRM Backend - Environment Setup\n');

// Generate secure random secrets
const jwtSecret = crypto.randomBytes(32).toString('hex');
const refreshSecret = crypto.randomBytes(32).toString('hex');

console.log('✅ Generated JWT secrets\n');

// Default environment variables
const envContent = `# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/smartcrm_dev"
# Note: Update this with your Supabase or PostgreSQL connection string

# JWT Secrets (Auto-generated - DO NOT SHARE)
JWT_SECRET="${jwtSecret}"
REFRESH_SECRET="${refreshSecret}"

# JWT Expiration (in seconds)
JWT_EXPIRES_IN="900"
REFRESH_EXPIRES_IN="604800"

# Server
PORT=3000
NODE_ENV=development

# SMTP Configuration (Update with your email service)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"

# Email Settings
EMAIL_FROM="noreply@smartcrm.com"
EMAIL_REPLY_TO="support@smartcrm.com"

# Frontend URL
APP_URL="http://localhost:3001"

# Timezone
TZ="Asia/Dhaka"

# CORS Origins (comma-separated)
CORS_ORIGINS="http://localhost:3001,http://localhost:3000"

# Swagger
SWAGGER_ENABLED=true
`;

// Write .env file
const envPath = path.join(__dirname, '.env');

if (fs.existsSync(envPath)) {
  console.log('⚠️  .env file already exists!');
  console.log('Creating .env.example instead...\n');
  fs.writeFileSync(path.join(__dirname, '.env.new'), envContent);
  console.log('✅ Created .env.new with generated secrets');
  console.log('\n📝 To use it:');
  console.log('   1. Review .env.new');
  console.log('   2. Update DATABASE_URL');
  console.log('   3. Rename .env.new to .env (or merge with existing .env)');
} else {
  fs.writeFileSync(envPath, envContent);
  console.log('✅ Created .env file with generated secrets');
}

console.log('\n🔐 Your Generated Secrets:');
console.log('─────────────────────────────────────────────────────────');
console.log(`JWT_SECRET="${jwtSecret}"`);
console.log(`REFRESH_SECRET="${refreshSecret}"`);
console.log('─────────────────────────────────────────────────────────');

console.log('\n⚠️  IMPORTANT: Next Steps');
console.log('─────────────────────────────────────────────────────────');
console.log('1. Update DATABASE_URL in .env with your database:');
console.log('   - Supabase: Get from Settings → Database');
console.log('   - Local: postgresql://postgres:password@localhost:5432/smartcrm_dev');
console.log('');
console.log('2. Run database migrations:');
console.log('   npm run db:migrate');
console.log('');
console.log('3. Start the server:');
console.log('   npm run dev');
console.log('─────────────────────────────────────────────────────────\n');

