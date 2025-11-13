import axios from 'axios';
import { config } from '../../config';
import { Email } from '../../types';
import { logger } from '../../utils/logger';

export class WebhookService {
  private webhookUrl: string;

  constructor() {
    this.webhookUrl = config.webhook.url;
  }

  async triggerInterestedWebhook(email: Email): Promise<void> {
    if (!this.webhookUrl) {
      logger.warn('Webhook URL not configured');
      return;
    }

    try {
      const payload = {
        event: 'email.interested',
        timestamp: new Date().toISOString(),
        data: {
          messageId: email.messageId,
          from: email.from,
          to: email.to,
          subject: email.subject,
          body: email.body.substring(0, 500),
          accountId: email.accountId,
          receivedDate: email.receivedDate,
          category: email.aiCategory
        }
      };

      await axios.post(this.webhookUrl, payload, {
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'ReachInbox-Email-Onebox/1.0'
        },
        timeout: 5000
      });

      logger.info(`Webhook triggered for email: ${email.messageId}`);
    } catch (error) {
      logger.error('Failed to trigger webhook:', error);
    }
  }

  async triggerCategorizedWebhook(email: Email, category: string): Promise<void> {
    if (!this.webhookUrl) {
      return;
    }

    try {
      const payload = {
        event: 'email.categorized',
        timestamp: new Date().toISOString(),
        data: {
          messageId: email.messageId,
          from: email.from,
          subject: email.subject,
          category,
          accountId: email.accountId
        }
      };

      await axios.post(this.webhookUrl, payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 5000
      });

      logger.debug(`Categorization webhook triggered: ${email.messageId}`);
    } catch (error) {
      logger.error('Failed to trigger categorization webhook:', error);
    }
  }
}

export const webhookService = new WebhookService();
