import dotenv from 'dotenv';
import { ImapConfig } from '../types';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3000'),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  elasticsearch: {
    node: process.env.ELASTICSEARCH_NODE || 'http://localhost:9200',
    index: process.env.ELASTICSEARCH_INDEX || 'emails'
  },
  
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || ''
  },
  
  slack: {
    webhookUrl: process.env.SLACK_WEBHOOK_URL || ''
  },
  
  webhook: {
    url: process.env.WEBHOOK_URL || ''
  },
  
  chroma: {
    host: process.env.CHROMA_HOST || 'localhost',
    port: parseInt(process.env.CHROMA_PORT || '8000')
  },
  
  sync: {
    lastDays: parseInt(process.env.SYNC_LAST_DAYS || '30')
  }
};

export function getImapAccounts(): ImapConfig[] {
  const accounts: ImapConfig[] = [];
  let i = 1;
  
  while (process.env[`IMAP_ACCOUNT_${i}_USER`]) {
    accounts.push({
      id: `account-${i}`,
      user: process.env[`IMAP_ACCOUNT_${i}_USER`] || '',
      password: process.env[`IMAP_ACCOUNT_${i}_PASSWORD`] || '',
      host: process.env[`IMAP_ACCOUNT_${i}_HOST`] || '',
      port: parseInt(process.env[`IMAP_ACCOUNT_${i}_PORT`] || '993'),
      tls: process.env[`IMAP_ACCOUNT_${i}_TLS`] === 'true'
    });
    i++;
  }
  
  return accounts;
}

export function validateConfig(): void {
  const required = [
    'GEMINI_API_KEY',
    'IMAP_ACCOUNT_1_USER',
    'IMAP_ACCOUNT_1_PASSWORD',
    'IMAP_ACCOUNT_2_USER',
    'IMAP_ACCOUNT_2_PASSWORD'
  ];
  
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}
