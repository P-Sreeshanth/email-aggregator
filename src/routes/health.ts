import { Router, Request, Response } from 'express';
import { elasticsearchService } from '../services/elasticsearch';
import { logger } from '../utils/logger';

const router = Router();

// Health check endpoint
router.get('/health', async (req: Request, res: Response) => {
  try {
    const elasticsearchHealthy = await elasticsearchService.healthCheck();

    const status = {
      status: elasticsearchHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      services: {
        api: 'healthy',
        elasticsearch: elasticsearchHealthy ? 'healthy' : 'unhealthy'
      }
    };

    res.status(elasticsearchHealthy ? 200 : 503).json(status);
  } catch (error) {
    logger.error('Health check failed:', error);
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: 'Health check failed'
    });
  }
});

export default router;
