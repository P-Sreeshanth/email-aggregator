import express from 'express';
import cors from 'cors';
import { config, getImapAccounts, validateConfig } from './config';
import { logger } from './utils/logger';
import { elasticsearchService } from './services/elasticsearch';
import { ImapService } from './services/imap';
import { aiCategorizer } from './services/ai/categorizer';
import { ragService } from './services/ai/rag';
import { slackService } from './services/integrations/slack';
import { webhookService } from './services/integrations/webhook';
import { Email, EmailCategory } from './types';

// Routes
import emailRoutes from './routes/emails';
import accountRoutes from './routes/accounts';
import healthRoutes from './routes/health';

class Application {
  private app: express.Application;
  private imapService: ImapService | null = null;

  constructor() {
    this.app = express();
    this.setupMiddleware();
    this.setupRoutes();
  }

  private setupMiddleware(): void {
    this.app.use(cors());
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));

    // Request logging
    this.app.use((req, res, next) => {
      logger.info(`${req.method} ${req.path}`);
      next();
    });
  }

  private setupRoutes(): void {
    this.app.use('/api', emailRoutes);
    this.app.use('/api', accountRoutes);
    this.app.use('/api', healthRoutes);

    // Root endpoint
    this.app.get('/', (req, res) => {
      res.json({
        name: 'ReachInbox Email Onebox',
        version: '1.0.0',
        status: 'running',
        endpoints: {
          emails: '/api/emails',
          accounts: '/api/accounts',
          health: '/api/health'
        }
      });
    });

    // 404 handler
    this.app.use((req, res) => {
      res.status(404).json({
        success: false,
        error: 'Route not found'
      });
    });
  }

  async initialize(): Promise<void> {
    try {
      logger.info('Starting ReachInbox Email Onebox...');

      // Validate configuration
      validateConfig();
      logger.info('Configuration validated');

      // Initialize Elasticsearch
      await elasticsearchService.initialize();
      logger.info('Elasticsearch initialized');

      // Initialize RAG service (ChromaDB)
      await ragService.initialize();
      logger.info('RAG service initialized');

      // Initialize IMAP service
      const accounts = getImapAccounts();
      this.imapService = new ImapService(accounts);

      // Listen for new emails
      this.imapService.on('new-emails', async (emails: Email[]) => {
        await this.processNewEmails(emails);
      });

      await this.imapService.initialize();
      logger.info(`IMAP service initialized with ${accounts.length} accounts`);

      // Skip initial sync on startup - emails already indexed from previous runs
      // IMAP IDLE mode will catch any new emails in real-time
      logger.info('Skipping initial email sync (emails already indexed). IDLE mode active for real-time updates.');

      logger.info('Application initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize application:', error);
      throw error;
    }
  }

  private async processNewEmails(emails: Email[]): Promise<void> {
    try {
      logger.info(`Processing ${emails.length} new emails`);

      // Categorize emails with AI
      const categories = await aiCategorizer.categorizeBatch(emails);
      
      // Update emails with categories
      emails.forEach(email => {
        email.aiCategory = categories.get(email.messageId) || EmailCategory.UNCATEGORIZED;
      });

      // Index in Elasticsearch
      await elasticsearchService.bulkIndexEmails(emails);

      // Trigger integrations for "Interested" emails
      const interestedEmails = emails.filter(
        email => email.aiCategory === EmailCategory.INTERESTED
      );

      for (const email of interestedEmails) {
        await slackService.notifyInterestedEmail(email);
        await webhookService.triggerInterestedWebhook(email);
      }

      logger.info(`Processed ${emails.length} emails (${interestedEmails.length} interested)`);
    } catch (error) {
      logger.error('Failed to process new emails:', error);
    }
  }

  start(): void {
    const port = config.port;

    this.app.listen(port, () => {
      logger.info(`Server running on http://localhost:${port}`);
      logger.info(`API documentation: http://localhost:${port}/api`);
    });
  }

  async shutdown(): Promise<void> {
    logger.info('Shutting down application...');
    
    if (this.imapService) {
      this.imapService.disconnect();
    }

    logger.info('Application shutdown complete');
    process.exit(0);
  }
}

// Main execution
const app = new Application();

app.initialize()
  .then(() => {
    app.start();
  })
  .catch((error) => {
    logger.error('Failed to start application:', error);
    process.exit(1);
  });

// Graceful shutdown
process.on('SIGINT', () => app.shutdown());
process.on('SIGTERM', () => app.shutdown());
