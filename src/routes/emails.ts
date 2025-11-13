import { Router, Request, Response } from 'express';
import { elasticsearchService } from '../services/elasticsearch';
import { aiCategorizer } from '../services/ai/categorizer';
import { ragService } from '../services/ai/rag';
import { slackService } from '../services/integrations/slack';
import { webhookService } from '../services/integrations/webhook';
import { EmailCategory } from '../types';
import { logger } from '../utils/logger';

const router = Router();

// Get all emails with search and filters
router.get('/emails', async (req: Request, res: Response) => {
  try {
    const { query, account, folder, category, from, size } = req.query;

    const searchQuery = {
      query: query as string,
      account: account as string,
      folder: folder as string,
      category: category as EmailCategory,
      from: from ? parseInt(from as string) : 0,
      size: size ? parseInt(size as string) : 20
    };

    const result = await elasticsearchService.searchEmails(searchQuery);

    res.json({
      success: true,
      data: result.emails,
      total: result.total,
      from: searchQuery.from,
      size: searchQuery.size
    });
  } catch (error) {
    logger.error('Failed to search emails:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search emails'
    });
  }
});

// Get single email by ID
router.get('/emails/:id', async (req: Request, res: Response) => {
  try {
    const email = await elasticsearchService.getEmailById(req.params.id);

    if (!email) {
      return res.status(404).json({
        success: false,
        error: 'Email not found'
      });
    }

    res.json({
      success: true,
      data: email
    });
  } catch (error) {
    logger.error('Failed to get email:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get email'
    });
  }
});

// Update email category
router.put('/emails/:id/category', async (req: Request, res: Response) => {
  try {
    const { category } = req.body;

    if (!Object.values(EmailCategory).includes(category)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid category'
      });
    }

    await elasticsearchService.updateEmailCategory(req.params.id, category);

    // Trigger integrations if category is "Interested"
    if (category === EmailCategory.INTERESTED) {
      const email = await elasticsearchService.getEmailById(req.params.id);
      if (email) {
        await slackService.notifyInterestedEmail(email);
        await webhookService.triggerInterestedWebhook(email);
      }
    }

    res.json({
      success: true,
      message: 'Category updated successfully'
    });
  } catch (error) {
    logger.error('Failed to update category:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update category'
    });
  }
});

// Recategorize email with AI
router.post('/emails/:id/recategorize', async (req: Request, res: Response) => {
  try {
    const email = await elasticsearchService.getEmailById(req.params.id);

    if (!email) {
      return res.status(404).json({
        success: false,
        error: 'Email not found'
      });
    }

    const category = await aiCategorizer.categorizeEmail(email);
    await elasticsearchService.updateEmailCategory(email.messageId, category);

    // Trigger integrations if category is "Interested"
    if (category === EmailCategory.INTERESTED) {
      await slackService.notifyInterestedEmail(email);
      await webhookService.triggerInterestedWebhook(email);
    }

    res.json({
      success: true,
      data: { category }
    });
  } catch (error) {
    logger.error('Failed to recategorize email:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to recategorize email'
    });
  }
});

// Get AI-powered reply suggestion
router.post('/emails/:id/suggest-reply', async (req: Request, res: Response) => {
  try {
    const email = await elasticsearchService.getEmailById(req.params.id);

    if (!email) {
      return res.status(404).json({
        success: false,
        error: 'Email not found'
      });
    }

    const suggestion = await ragService.suggestReply(email);

    res.json({
      success: true,
      data: suggestion
    });
  } catch (error) {
    logger.error('Failed to generate reply suggestion:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate reply suggestion'
    });
  }
});

// Get statistics
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const categories = Object.values(EmailCategory);
    const stats: any = {
      total: 0,
      byCategory: {}
    };

    // Get counts for each category
    for (const category of categories) {
      const result = await elasticsearchService.searchEmails({
        category,
        from: 0,
        size: 0
      });
      stats.byCategory[category] = result.total;
      stats.total += result.total;
    }

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    logger.error('Failed to get statistics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get statistics'
    });
  }
});

export default router;
