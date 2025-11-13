import { config } from '../../config';
import { Email, EmailCategory } from '../../types';
import { logger } from '../../utils/logger';

export class AICategorizer {
  private apiKey: string;
  private apiEndpoint: string;
  private model: string;
  private requestDelay = 200; // Much faster with Groq

  constructor() {
    // Support multiple AI providers: Groq (recommended), OpenAI, Gemini
    this.apiKey = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY || config.gemini.apiKey;
    
    if (process.env.GROQ_API_KEY) {
      this.apiEndpoint = 'https://api.groq.com/openai/v1/chat/completions';
      this.model = 'llama-3.1-8b-instant'; // Fast and accurate
      logger.info('Using Groq AI (FREE, 30 req/min)');
    } else if (process.env.OPENAI_API_KEY) {
      this.apiEndpoint = 'https://api.openai.com/v1/chat/completions';
      this.model = 'gpt-3.5-turbo';
      logger.info('Using OpenAI GPT-3.5');
    } else {
      // Fallback to Gemini (very limited)
      this.apiEndpoint = 'gemini';
      this.model = 'gemini-pro';
      logger.warn('Using Gemini (limited to 0 req/min - expect failures)');
    }
  }

  private async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private async callAI(prompt: string): Promise<string> {
    const response = await fetch(this.apiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are an expert email classifier. Respond with ONLY one of these categories: Interested, Meeting Booked, Not Interested, Spam, Out of Office'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 50
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`AI API error: ${response.status} - ${error}`);
    }

    const data: any = await response.json();
    return data.choices[0].message.content.trim();
  }

  async categorizeEmail(email: Email, retries = 3): Promise<EmailCategory> {
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const prompt = this.buildCategorizationPrompt(email);
        
        // Add delay before each request to respect rate limits
        if (attempt > 0) {
          const backoffDelay = this.requestDelay * Math.pow(2, attempt);
          logger.info(`Retrying categorization (attempt ${attempt + 1}/${retries}) after ${backoffDelay}ms`);
          await this.delay(backoffDelay);
        }
        
        const category = await this.callAI(prompt);
        
        return this.mapToCategory(category);
      } catch (error: any) {
        const isRateLimit = error.message?.includes('429') || error.message?.includes('RATE_LIMIT');
        
        if (isRateLimit && attempt < retries - 1) {
          logger.warn(`Rate limit hit, will retry (${attempt + 1}/${retries})...`);
          continue;
        }
        
        if (attempt === retries - 1) {
          logger.error('Failed to categorize email with AI after retries:', error.message?.substring(0, 200));
        }
        
        return EmailCategory.UNCATEGORIZED;
      }
    }
    return EmailCategory.UNCATEGORIZED;
  }

  async categorizeBatch(emails: Email[]): Promise<Map<string, EmailCategory>> {
    const results = new Map<string, EmailCategory>();
    
    logger.info(`Starting AI categorization for ${emails.length} emails (with rate limiting)...`);
    
    // Process ONE at a time with delays for free tier API
    for (let i = 0; i < emails.length; i++) {
      const email = emails[i];
      
      try {
        const category = await this.categorizeEmail(email);
        results.set(email.messageId, category);
        
        // Log progress every 10 emails
        if ((i + 1) % 10 === 0) {
          logger.info(`Categorized ${i + 1}/${emails.length} emails`);
        }
        
        // Delay between requests to respect free tier limits
        if (i < emails.length - 1) {
          await this.delay(this.requestDelay);
        }
      } catch (error) {
        logger.error(`Error categorizing email ${email.messageId}:`, error);
        results.set(email.messageId, EmailCategory.UNCATEGORIZED);
      }
    }
    
    return results;
  }

  private buildCategorizationPrompt(email: Email): string {
    return `You are an expert email categorization assistant. Analyze the following email and categorize it into exactly one of these categories:

- Interested: The sender shows interest in a product, service, or opportunity
- Meeting Booked: The email confirms or schedules a meeting
- Not Interested: The sender explicitly declines or shows no interest
- Spam: Promotional, unsolicited, or irrelevant emails
- Out of Office: Automated out-of-office replies

Respond with ONLY the category name, nothing else.

Email to categorize:
From: ${email.from}
Subject: ${email.subject}
Body: ${email.body.substring(0, 500)}

Category:`;
  }

  private mapToCategory(categoryString: string): EmailCategory {
    const normalized = categoryString.toLowerCase().trim();
    
    if (normalized.includes('interested') && !normalized.includes('not')) {
      return EmailCategory.INTERESTED;
    }
    if (normalized.includes('meeting') || normalized.includes('booked')) {
      return EmailCategory.MEETING_BOOKED;
    }
    if (normalized.includes('not interested') || normalized.includes('decline')) {
      return EmailCategory.NOT_INTERESTED;
    }
    if (normalized.includes('spam')) {
      return EmailCategory.SPAM;
    }
    if (normalized.includes('out of office') || normalized.includes('ooo')) {
      return EmailCategory.OUT_OF_OFFICE;
    }
    
    return EmailCategory.UNCATEGORIZED;
  }
}

export const aiCategorizer = new AICategorizer();
