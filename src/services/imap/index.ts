import { ImapConnection } from './connection';
import { ImapConfig, Email } from '../../types';
import { logger } from '../../utils/logger';
import { EventEmitter } from 'events';

export class ImapService extends EventEmitter {
  private connections: Map<string, ImapConnection> = new Map();
  private accounts: ImapConfig[];

  constructor(accounts: ImapConfig[]) {
    super();
    this.accounts = accounts;
  }

  async initialize(): Promise<void> {
    logger.info(`Initializing IMAP service with ${this.accounts.length} accounts`);

    for (const account of this.accounts) {
      const connection = new ImapConnection(account);
      
      connection.on('new-mail', async (count: number) => {
        logger.info(`New mail event from ${account.id}: ${count} messages`);
        try {
          const emails = await connection.fetchNewEmails();
          this.emit('new-emails', emails);
        } catch (error) {
          logger.error(`Failed to fetch new emails from ${account.id}:`, error);
        }
      });

      connection.on('max-reconnect-failed', () => {
        logger.error(`Connection failed permanently for ${account.id}`);
      });

      try {
        await connection.connect();
        this.connections.set(account.id, connection);
        logger.info(`Successfully connected account: ${account.id}`);
      } catch (error) {
        logger.error(`Failed to connect account ${account.id}:`, error);
      }
    }
  }

  async syncRecentEmails(days: number = 30): Promise<Email[]> {
    const allEmails: Email[] = [];

    for (const [accountId, connection] of this.connections) {
      try {
        logger.info(`Syncing last ${days} days of emails for ${accountId}`);
        const emails = await connection.fetchRecentEmails(days);
        allEmails.push(...emails);
        logger.info(`Synced ${emails.length} emails from ${accountId}`);
      } catch (error) {
        logger.error(`Failed to sync emails from ${accountId}:`, error);
      }
    }

    return allEmails;
  }

  async fetchNewEmailsFromAccount(accountId: string): Promise<Email[]> {
    const connection = this.connections.get(accountId);
    if (!connection) {
      throw new Error(`Account ${accountId} not found`);
    }

    return connection.fetchNewEmails();
  }

  getConnectedAccounts(): string[] {
    return Array.from(this.connections.keys());
  }

  disconnect(): void {
    for (const connection of this.connections.values()) {
      connection.disconnect();
    }
    this.connections.clear();
    logger.info('All IMAP connections closed');
  }
}
