import Imap from 'imap';
import { simpleParser, ParsedMail } from 'mailparser';
import { ImapConfig, Email } from '../../types';
import { logger } from '../../utils/logger';
import { EventEmitter } from 'events';

export class ImapConnection extends EventEmitter {
  private imap: Imap | null = null;
  private config: ImapConfig;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 3;
  private reconnectDelay = 30000; // 30 seconds
  private isConnecting = false;

  constructor(config: ImapConfig) {
    super();
    this.config = config;
  }

  async connect(): Promise<void> {
    if (this.isConnecting) {
      logger.debug(`Already connecting to ${this.config.id}`);
      return;
    }

    this.isConnecting = true;

    return new Promise((resolve, reject) => {
      this.imap = new Imap({
        user: this.config.user,
        password: this.config.password,
        host: this.config.host,
        port: this.config.port,
        tls: this.config.tls,
        tlsOptions: { rejectUnauthorized: false },
        keepalive: {
          interval: 10000,
          idleInterval: 300000,
          forceNoop: true
        }
      });

      this.imap.once('ready', () => {
        logger.info(`IMAP connected: ${this.config.id} (${this.config.user})`);
        this.reconnectAttempts = 0;
        this.isConnecting = false;
        this.setupIdleMode();
        resolve();
      });

      this.imap.once('error', (err: Error) => {
        logger.error(`IMAP error for ${this.config.id}:`, err);
        this.isConnecting = false;
        this.handleDisconnect();
      });

      this.imap.once('end', () => {
        logger.info(`IMAP connection ended: ${this.config.id}`);
        this.isConnecting = false;
        this.handleDisconnect();
      });

      this.imap.connect();
    });
  }

  private setupIdleMode(): void {
    if (!this.imap) return;

    this.imap.openBox('INBOX', false, (err, box) => {
      if (err) {
        logger.error(`Failed to open INBOX for ${this.config.id}:`, err);
        return;
      }

      logger.info(`INBOX opened for ${this.config.id}, starting IDLE mode`);

      const startIdle = () => {
        if (this.imap?.state === 'authenticated') {
          this.imap.on('mail', (numNewMsgs: number) => {
            logger.info(`New mail notification: ${numNewMsgs} messages in ${this.config.id}`);
            this.emit('new-mail', numNewMsgs);
          });

          this.imap.on('update', (seqno: number, info: any) => {
            logger.debug(`Mail update in ${this.config.id}: ${seqno}`);
          });
        }
      };

      startIdle();
    });
  }

  private handleDisconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      logger.info(
        `Attempting to reconnect ${this.config.id} (${this.reconnectAttempts}/${this.maxReconnectAttempts})`
      );
      setTimeout(() => this.connect(), this.reconnectDelay);
    } else {
      logger.error(`Max reconnection attempts reached for ${this.config.id}`);
      this.emit('max-reconnect-failed');
    }
  }

  async fetchRecentEmails(days: number = 30): Promise<Email[]> {
    return new Promise((resolve, reject) => {
      if (!this.imap) {
        return reject(new Error('IMAP not connected'));
      }

      this.imap.openBox('INBOX', true, (err, box) => {
        if (err) return reject(err);

        const since = new Date();
        since.setDate(since.getDate() - days);

        this.imap!.search(['UNSEEN', ['SINCE', since]], (err, results) => {
          if (err) return reject(err);

          if (results.length === 0) {
            logger.info(`No recent emails found for ${this.config.id}`);
            return resolve([]);
          }

          const fetch = this.imap!.fetch(results, {
            bodies: '',
            struct: true
          });

          const emails: Email[] = [];

          fetch.on('message', (msg, seqno) => {
            msg.on('body', (stream) => {
              simpleParser(stream, async (err, parsed) => {
                if (err) {
                  logger.error(`Failed to parse email ${seqno}:`, err);
                  return;
                }

                const email = this.parseEmail(parsed);
                emails.push(email);
              });
            });
          });

          fetch.once('error', (err) => {
            logger.error(`Fetch error for ${this.config.id}:`, err);
            reject(err);
          });

          fetch.once('end', () => {
            logger.info(`Fetched ${emails.length} emails from ${this.config.id}`);
            resolve(emails);
          });
        });
      });
    });
  }

  async fetchNewEmails(): Promise<Email[]> {
    return new Promise((resolve, reject) => {
      if (!this.imap) {
        return reject(new Error('IMAP not connected'));
      }

      this.imap.openBox('INBOX', true, (err, box) => {
        if (err) return reject(err);

        this.imap!.search(['UNSEEN'], (err, results) => {
          if (err) return reject(err);

          if (results.length === 0) {
            return resolve([]);
          }

          const fetch = this.imap!.fetch(results, {
            bodies: '',
            struct: true,
            markSeen: false
          });

          const emails: Email[] = [];

          fetch.on('message', (msg, seqno) => {
            msg.on('body', (stream) => {
              simpleParser(stream, async (err, parsed) => {
                if (err) {
                  logger.error(`Failed to parse email ${seqno}:`, err);
                  return;
                }

                const email = this.parseEmail(parsed);
                emails.push(email);
              });
            });
          });

          fetch.once('error', (err) => {
            logger.error(`Fetch error for ${this.config.id}:`, err);
            reject(err);
          });

          fetch.once('end', () => {
            logger.info(`Fetched ${emails.length} new emails from ${this.config.id}`);
            resolve(emails);
          });
        });
      });
    });
  }

  private parseEmail(parsed: ParsedMail): Email {
    const messageId = parsed.messageId || `${Date.now()}-${Math.random()}`;
    
    return {
      messageId,
      from: parsed.from?.text || '',
      to: parsed.to?.text ? [parsed.to.text] : [],
      cc: parsed.cc?.text ? [parsed.cc.text] : [],
      subject: parsed.subject || '(No Subject)',
      body: parsed.text || parsed.html || '',
      textBody: parsed.text,
      htmlBody: parsed.html || undefined,
      folder: 'INBOX',
      accountId: this.config.id,
      receivedDate: parsed.date || new Date(),
      raw: parsed.text
    };
  }

  disconnect(): void {
    if (this.imap) {
      this.imap.end();
      this.imap = null;
    }
  }

  getAccountId(): string {
    return this.config.id;
  }
}
