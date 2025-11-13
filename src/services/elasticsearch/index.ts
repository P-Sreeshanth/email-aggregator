import { Client } from '@elastic/elasticsearch';
import { config } from '../../config';
import { Email, SearchQuery } from '../../types';
import { logger } from '../../utils/logger';

export class ElasticsearchService {
  private client: Client;
  private index: string;

  constructor() {
    this.client = new Client({ node: config.elasticsearch.node });
    this.index = config.elasticsearch.index;
  }

  async initialize(): Promise<void> {
    try {
      const indexExists = await this.client.indices.exists({ index: this.index });
      
      if (!indexExists) {
        await this.client.indices.create({
          index: this.index,
          body: {
            mappings: {
              properties: {
                messageId: { type: 'keyword' },
                from: { type: 'text' },
                to: { type: 'text' },
                cc: { type: 'text' },
                subject: { type: 'text' },
                body: { type: 'text' },
                textBody: { type: 'text' },
                htmlBody: { type: 'text' },
                folder: { type: 'keyword' },
                accountId: { type: 'keyword' },
                receivedDate: { type: 'date' },
                aiCategory: { type: 'keyword' },
                raw: { type: 'text', index: false }
              }
            }
          }
        });
        logger.info(`Created Elasticsearch index: ${this.index}`);
      }
    } catch (error) {
      logger.error('Failed to initialize Elasticsearch', error);
      throw error;
    }
  }

  async indexEmail(email: Email): Promise<void> {
    try {
      await this.client.index({
        index: this.index,
        id: email.messageId,
        document: email
      });
      logger.debug(`Indexed email: ${email.messageId}`);
    } catch (error) {
      logger.error(`Failed to index email: ${email.messageId}`, error);
      throw error;
    }
  }

  async bulkIndexEmails(emails: Email[]): Promise<void> {
    if (emails.length === 0) return;

    try {
      const body = emails.flatMap(email => [
        { index: { _index: this.index, _id: email.messageId } },
        email
      ]);

      const result = await this.client.bulk({ body, refresh: true });
      
      if (result.errors) {
        logger.error('Bulk indexing had errors', result.items);
      } else {
        logger.info(`Bulk indexed ${emails.length} emails`);
      }
    } catch (error) {
      logger.error('Failed to bulk index emails', error);
      throw error;
    }
  }

  async searchEmails(searchQuery: SearchQuery): Promise<{ emails: Email[]; total: number }> {
    try {
      const must: any[] = [];

      if (searchQuery.query) {
        must.push({
          multi_match: {
            query: searchQuery.query,
            fields: ['subject^2', 'body', 'from', 'to']
          }
        });
      }

      if (searchQuery.account) {
        must.push({ term: { accountId: searchQuery.account } });
      }

      if (searchQuery.folder) {
        must.push({ term: { folder: searchQuery.folder } });
      }

      if (searchQuery.category) {
        must.push({ term: { aiCategory: searchQuery.category } });
      }

      const response = await this.client.search({
        index: this.index,
        body: {
          query: must.length > 0 ? { bool: { must } } : { match_all: {} },
          from: searchQuery.from || 0,
          size: searchQuery.size || 20,
          sort: [{ receivedDate: { order: 'desc' } }]
        }
      });

      const emails = response.hits.hits.map((hit: any) => hit._source as Email);
      const total = typeof response.hits.total === 'object' 
        ? response.hits.total.value 
        : response.hits.total;

      return { emails, total: total || 0 };
    } catch (error) {
      logger.error('Failed to search emails', error);
      throw error;
    }
  }

  async getEmailById(messageId: string): Promise<Email | null> {
    try {
      const response = await this.client.get({
        index: this.index,
        id: messageId
      });
      return response._source as Email;
    } catch (error: any) {
      if (error.meta?.statusCode === 404) {
        return null;
      }
      logger.error(`Failed to get email: ${messageId}`, error);
      throw error;
    }
  }

  async updateEmailCategory(messageId: string, category: string): Promise<void> {
    try {
      await this.client.update({
        index: this.index,
        id: messageId,
        body: {
          doc: { aiCategory: category }
        }
      });
      logger.info(`Updated email category: ${messageId} -> ${category}`);
    } catch (error) {
      logger.error(`Failed to update email category: ${messageId}`, error);
      throw error;
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const health = await this.client.cluster.health();
      return health.status === 'green' || health.status === 'yellow';
    } catch (error) {
      logger.error('Elasticsearch health check failed', error);
      return false;
    }
  }
}

export const elasticsearchService = new ElasticsearchService();
