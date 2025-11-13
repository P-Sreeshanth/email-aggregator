import { Router, Request, Response } from 'express';
import { getImapAccounts } from '../config';
import { logger } from '../utils/logger';

const router = Router();

// Get all configured accounts
router.get('/accounts', async (req: Request, res: Response) => {
  try {
    const accounts = getImapAccounts();

    const accountsData = accounts.map(acc => ({
      id: acc.id,
      email: acc.user,
      host: acc.host,
      status: 'connected' // In a real app, check actual connection status
    }));

    res.json({
      success: true,
      data: accountsData
    });
  } catch (error) {
    logger.error('Failed to get accounts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get accounts'
    });
  }
});

export default router;
