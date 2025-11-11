import { config } from 'dotenv';

config();

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '3000', 10),
  
  // Database
  DATABASE_URL: process.env.DATABASE_URL!,
  SESSION_POOLER: process.env.SESSION_POOLER!,
  TRANSACTION_POOLER: process.env.TRANSACTION_POOLER,
  
  // JWT
  JWT_SECRET: process.env.JWT_SECRET!,
  REFRESH_SECRET: process.env.REFRESH_SECRET!,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '900', // 15 minutes
  REFRESH_EXPIRES_IN: process.env.REFRESH_EXPIRES_IN || '604800', // 7 days
  
  // SMTP (supports both old and new variable names)
  SMTP_HOST: process.env.EMAIL_HOST || process.env.SMTP_HOST || 'smtp.gmail.com',
  SMTP_PORT: parseInt(process.env.EMAIL_PORT || process.env.SMTP_PORT || '587', 10),
  SMTP_SECURE: process.env.EMAIL_SECURE === 'true' || process.env.SMTP_SECURE === 'true',
  SMTP_USER: process.env.GMAIL_USER || process.env.SMTP_USER!,
  SMTP_PASS: process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS!,
  
  // Email
  EMAIL_FROM: process.env.EMAIL_FROM || process.env.GMAIL_USER || 'noreply@smartcrm.com',
  EMAIL_FROM_NAME: process.env.EMAIL_FROM_NAME || 'SmartCRM',
  EMAIL_REPLY_TO: process.env.EMAIL_REPLY_TO || process.env.GMAIL_USER || 'support@smartcrm.com',
  DOMAIN: process.env.DOMAIN || 'gmail.com',
  
  // App
  APP_URL: process.env.APP_URL || 'http://localhost:3001',
  
  // CORS
  CORS_ORIGINS: (process.env.CORS_ORIGINS || 'http://localhost:3001').split(','),
  
  // Timezone
  TZ: process.env.TZ || 'Asia/Dhaka',
  
  // Swagger
  SWAGGER_ENABLED: process.env.SWAGGER_ENABLED !== 'false',
  
  // Cron
  CRON_SECRET: process.env.CRON_SECRET || '',
} as const;

// Validate required env vars
const requiredEnvVars = [
  'SESSION_POOLER',
  'JWT_SECRET',
  'REFRESH_SECRET',
];

// Validate CRON_SECRET in production
if (env.NODE_ENV === 'production' && !process.env.CRON_SECRET) {
  throw new Error('CRON_SECRET is required in production');
}

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
}

