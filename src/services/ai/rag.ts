import { ChromaClient } from 'chromadb';
import { config } from '../../config';
import { Email, SuggestedReply } from '../../types';
import { logger } from '../../utils/logger';

export class RAGService {
  private chroma: ChromaClient;
  private apiKey: string;
  private apiEndpoint: string;
  private model: string;
  private collectionName = 'email_templates';

  constructor() {
    this.chroma = new ChromaClient({
      path: `http://${config.chroma.host}:${config.chroma.port}`
    });
    
    // Use same AI provider as categorizer
    this.apiKey = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY || config.gemini.apiKey;
    
    if (process.env.GROQ_API_KEY) {
      this.apiEndpoint = 'https://api.groq.com/openai/v1/chat/completions';
      this.model = 'llama-3.1-70b-versatile'; // Better model for reply generation
      logger.info('RAG using Groq AI');
    } else if (process.env.OPENAI_API_KEY) {
      this.apiEndpoint = 'https://api.openai.com/v1/chat/completions';
      this.model = 'gpt-3.5-turbo';
      logger.info('RAG using OpenAI');
    } else {
      this.apiEndpoint = 'gemini';
      this.model = 'gemini-pro';
      logger.warn('RAG using Gemini (limited)');
    }
  }

  async initialize(): Promise<void> {
    try {
      // Try to get existing collection, create if doesn't exist
      try {
        await this.chroma.getOrCreateCollection({ 
          name: this.collectionName
        });
        logger.info('ChromaDB collection ready');
      } catch (error) {
        logger.error('Failed to initialize ChromaDB collection:', error);
      }
    } catch (error) {
      logger.error('Failed to initialize ChromaDB:', error);
    }
  }

  async seedDefaultTemplates(): Promise<void> {
    const templates = [
      {
        id: 'job-interested',
        text: 'I am applying for a job position. If the lead is interested, share the meeting booking link: https://cal.com/example',
        metadata: { category: 'job-application', intent: 'interested' }
      },
      {
        id: 'meeting-confirm',
        text: 'Thank you for your interest! I would be happy to schedule a meeting. You can book a convenient time slot here: https://cal.com/example',
        metadata: { category: 'meeting', intent: 'schedule' }
      },
      {
        id: 'interview-available',
        text: 'Thank you for considering my application! I am available for an interview. Please find my calendar link to schedule: https://cal.com/example',
        metadata: { category: 'interview', intent: 'schedule' }
      },
      {
        id: 'follow-up',
        text: 'Thank you for reaching out! I would love to discuss this opportunity further. When would be a good time for you? Here is my calendar: https://cal.com/example',
        metadata: { category: 'follow-up', intent: 'interested' }
      }
    ];

    try {
      const collection = await this.chroma.getOrCreateCollection({ 
        name: this.collectionName
      });
      
      await collection.add({
        ids: templates.map(t => t.id),
        documents: templates.map(t => t.text),
        metadatas: templates.map(t => t.metadata)
      });

      logger.info(`Seeded ${templates.length} default templates into ChromaDB`);
    } catch (error) {
      logger.error('Failed to seed templates:', error);
    }
  }

  async suggestReply(email: Email): Promise<SuggestedReply> {
    try {
      // 1. Build context from email
      const emailContext = `
From: ${email.from}
Subject: ${email.subject}
Body: ${email.body}
`;

      // 2. Query vector DB for relevant templates
      const collection = await this.chroma.getOrCreateCollection({ 
        name: this.collectionName
      });
      
      // First get all documents to check if collection has data
      const allDocs = await collection.get();
      
      let relevantTemplates: string[] = [];
      
      if (allDocs.documents && allDocs.documents.length > 0) {
        // Collection has data, perform semantic search
        try {
          const results = await collection.query({
            queryTexts: [emailContext],
            nResults: Math.min(3, allDocs.documents.length)
          });
          relevantTemplates = (results.documents[0] || []).filter((doc): doc is string => doc !== null);
        } catch (queryError) {
          logger.warn('Vector search failed, using all templates:', queryError);
          relevantTemplates = allDocs.documents.slice(0, 3) as string[];
        }
      } else {
        // Collection is empty, seed it first
        logger.info('Collection empty, seeding templates');
        await this.seedDefaultTemplates();
        // Use default templates directly
        relevantTemplates = [
          "Thank you for your interest! I'd be happy to discuss this further. You can book a meeting with me at: https://cal.com/example",
          "I appreciate you reaching out. Based on your message, I think we could collaborate. Let's schedule a call: https://cal.com/example",
          "Thanks for contacting me regarding the opportunity. I'm currently exploring options. Here's my calendar: https://cal.com/example"
        ];
      }
      
      // 3. Use LLM with RAG to generate personalized reply
      const prompt = `You are an AI assistant that helps draft professional email replies.

Use the provided templates as context to generate a personalized, natural-sounding reply.
The reply should:
- Be professional and concise
- Address the sender's message directly
- Include relevant meeting links if appropriate
- Match the tone of the incoming email
- Be 2-4 sentences long

Retrieved templates for context:
${relevantTemplates.join('\n\n')}

Generate a reply for this email:
${emailContext}

Reply:`;

      // Call AI API
      const response = await fetch(this.apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: 'system', content: 'You are a professional email reply assistant.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 200
        })
      });

      if (!response.ok) {
        throw new Error(`AI API error: ${response.status}`);
      }

      const data: any = await response.json();
      const suggestedReply = data.choices[0].message.content.trim();

      return {
        emailId: email.messageId,
        suggestedReply,
        confidence: 0.85,
        context: relevantTemplates.filter((t): t is string => t !== null)
      };
    } catch (error) {
      logger.error('Failed to generate reply suggestion:', error);
      return {
        emailId: email.messageId,
        suggestedReply: 'Unable to generate reply at this time.',
        confidence: 0,
        context: []
      };
    }
  }

  async addTemplate(id: string, text: string, metadata: any): Promise<void> {
    try {
      const collection = await this.chroma.getOrCreateCollection({ 
        name: this.collectionName
      });
      await collection.add({
        ids: [id],
        documents: [text],
        metadatas: [metadata]
      });
      logger.info(`Added template: ${id}`);
    } catch (error) {
      logger.error('Failed to add template:', error);
      throw error;
    }
  }
}

export const ragService = new RAGService();
