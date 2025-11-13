import { IncomingWebhook } from '@slack/webhook';
import { config } from '../../config';
import { Email } from '../../types';
import { logger } from '../../utils/logger';

export class SlackService {
  private webhook: IncomingWebhook | null = null;

  constructor() {
    if (config.slack.webhookUrl) {
      this.webhook = new IncomingWebhook(config.slack.webhookUrl);
    }
  }

  async notifyInterestedEmail(email: Email): Promise<void> {
    if (!this.webhook) {
      logger.warn('Slack webhook not configured');
      return;
    }

    try {
      await this.webhook.send({
        text: '🎯 New Interested Email!',
        blocks: [
          {
            type: 'header',
            text: {
              type: 'plain_text',
              text: '🎯 New Interested Email Received'
            }
          },
          {
            type: 'section',
            fields: [
              {
                type: 'mrkdwn',
                text: `*From:*\n${email.from}`
              },
              {
                type: 'mrkdwn',
                text: `*Account:*\n${email.accountId}`
              },
              {
                type: 'mrkdwn',
                text: `*Subject:*\n${email.subject}`
              },
              {
                type: 'mrkdwn',
                text: `*Received:*\n${email.receivedDate.toLocaleString()}`
              }
            ]
          },
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `*Preview:*\n${email.body.substring(0, 200)}...`
            }
          },
          {
            type: 'divider'
          }
        ]
      });

      logger.info(`Slack notification sent for email: ${email.messageId}`);
    } catch (error) {
      logger.error('Failed to send Slack notification:', error);
    }
  }
}

export const slackService = new SlackService();
