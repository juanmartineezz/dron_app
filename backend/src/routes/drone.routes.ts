import { Router, Request, Response } from 'express';
import { logger } from '../utils/logger';

const router = Router();

// GET all drones
router.get('/', async (req: Request, res: Response) => {
  try {
    res.json({ message: 'Get all drones', drones: [] });
  } catch (error) {
    logger.error('Error fetching drones', error);
    res.status(500).json({ error: 'Failed to fetch drones' });
  }
});

// GET drone by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    res.json({ message: `Get drone ${id}`, drone: null });
  } catch (error) {
    logger.error('Error fetching drone', error);
    res.status(500).json({ error: 'Failed to fetch drone' });
  }
});

// GET available drones
router.get('/available', async (req: Request, res: Response) => {
  try {
    res.json({ message: 'Get available drones', drones: [] });
  } catch (error) {
    logger.error('Error fetching available drones', error);
    res.status(500).json({ error: 'Failed to fetch available drones' });
  }
});

export default router;
