const express = require('express');
const router = express.Router();

// Get competitor tracking overview
router.get('/', async (req, res) => {
  try {
    const { productId } = req.query;

    const competitors = [
      {
        id: 'comp_1',
        name: 'Amazon',
        domain: 'amazon.com',
        status: 'active',
        lastScraped: '2024-02-01T12:00:00Z',
        productsTracked: 45,
        averageResponseTime: '2.3s',
        reliability: 98.5
      },
      {
        id: 'comp_2',
        name: 'Best Buy',
        domain: 'bestbuy.com',
        status: 'active',
        lastScraped: '2024-02-01T11:45:00Z',
        productsTracked: 32,
        averageResponseTime: '1.8s',
        reliability: 96.2
      },
      {
        id: 'comp_3',
        name: 'Target',
        domain: 'target.com',
        status: 'error',
        lastScraped: '2024-02-01T08:30:00Z',
        productsTracked: 28,
        averageResponseTime: '4.1s',
        reliability: 89.7,
        error: 'Rate limit exceeded'
      }
    ];

    res.json({ competitors });
  } catch (error) {
    console.error('Get competitors error:', error);
    res.status(500).json({ error: 'Failed to fetch competitors' });
  }
});

// Add new competitor
router.post('/', async (req, res) => {
  try {
    const { name, domain, productMatches } = req.body;

    if (!name || !domain) {
      return res.status(400).json({ error: 'Name and domain are required' });
    }

    const competitor = {
      id: `comp_${Date.now()}`,
      name,
      domain,
      status: 'pending',
      createdAt: new Date().toISOString(),
      productsTracked: 0,
      productMatches: productMatches || []
    };

    res.status(201).json({ competitor });
  } catch (error) {
    console.error('Add competitor error:', error);
    res.status(500).json({ error: 'Failed to add competitor' });
  }
});

// Get competitor price data for a product
router.get('/:competitorId/prices/:productId', async (req, res) => {
  try {
    const { competitorId, productId } = req.params;
    const { period = '7d' } = req.query;

    const priceData = {
      competitorId,
      productId,
      currentPrice: 127.99,
      priceHistory: [
        { date: '2024-01-25', price: 129.99 },
        { date: '2024-01-26', price: 129.99 },
        { date: '2024-01-27', price: 127.99 },
        { date: '2024-01-28', price: 127.99 },
        { date: '2024-01-29', price: 127.99 },
        { date: '2024-01-30', price: 125.99 },
        { date: '2024-01-31', price: 127.99 }
      ],
      statistics: {
        averagePrice: 128.42,
        minPrice: 125.99,
        maxPrice: 129.99,
        priceChanges: 3,
        trend: 'stable'
      },
      lastUpdated: '2024-02-01T12:00:00Z'
    };

    res.json(priceData);
  } catch (error) {
    console.error('Get competitor prices error:', error);
    res.status(500).json({ error: 'Failed to fetch competitor prices' });
  }
});

// Update competitor product mapping
router.put('/:competitorId/products', async (req, res) => {
  try {
    const { competitorId } = req.params;
    const { productMappings } = req.body;

    if (!Array.isArray(productMappings)) {
      return res.status(400).json({ error: 'Product mappings must be an array' });
    }

    const updated = {
      competitorId,
      productMappings,
      updatedAt: new Date().toISOString(),
      totalMappings: productMappings.length
    };

    res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    console.error('Update product mappings error:', error);
    res.status(500).json({ error: 'Failed to update product mappings' });
  }
});

// Trigger manual price scraping
router.post('/:competitorId/scrape', async (req, res) => {
  try {
    const { competitorId } = req.params;
    const { productIds } = req.body;

    // Mock scraping job initiation
    const job = {
      id: `job_${Date.now()}`,
      competitorId,
      productIds: productIds || [],
      status: 'queued',
      startedAt: new Date().toISOString(),
      estimatedDuration: '2-5 minutes'
    };

    res.json({
      success: true,
      job,
      message: 'Scraping job initiated'
    });
  } catch (error) {
    console.error('Manual scrape error:', error);
    res.status(500).json({ error: 'Failed to initiate scraping' });
  }
});

// Get scraping job status
router.get('/jobs/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;

    const job = {
      id: jobId,
      status: 'completed',
      startedAt: '2024-02-01T12:00:00Z',
      completedAt: '2024-02-01T12:03:45Z',
      duration: '3m 45s',
      results: {
        totalProducts: 15,
        successful: 14,
        failed: 1,
        priceChanges: 3
      },
      errors: [
        {
          productId: 'prod_5',
          error: 'Product not found on competitor site'
        }
      ]
    };

    res.json(job);
  } catch (error) {
    console.error('Get job status error:', error);
    res.status(500).json({ error: 'Failed to fetch job status' });
  }
});

// Get price alerts
router.get('/alerts', async (req, res) => {
  try {
    const { status = 'active' } = req.query;

    const alerts = [
      {
        id: 'alert_1',
        productId: 'prod_1',
        productTitle: 'Premium Headphones',
        competitorName: 'Amazon',
        alertType: 'price_drop',
        threshold: 130.00,
        currentPrice: 127.99,
        ourPrice: 129.99,
        triggered: true,
        triggeredAt: '2024-02-01T11:30:00Z',
        status: 'active',
        action: 'notify'
      },
      {
        id: 'alert_2',
        productId: 'prod_2',
        productTitle: 'Wireless Mouse',
        competitorName: 'Best Buy',
        alertType: 'price_increase',
        threshold: 55.00,
        currentPrice: 56.99,
        ourPrice: 52.99,
        triggered: true,
        triggeredAt: '2024-02-01T09:15:00Z',
        status: 'resolved',
        action: 'auto_adjust'
      }
    ];

    res.json({
      alerts: alerts.filter(alert => status === 'all' || alert.status === status),
      summary: {
        total: alerts.length,
        active: alerts.filter(a => a.status === 'active').length,
        triggered: alerts.filter(a => a.triggered).length
      }
    });
  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

// Create price alert
router.post('/alerts', async (req, res) => {
  try {
    const {
      productId,
      competitorId,
      alertType,
      threshold,
      action = 'notify'
    } = req.body;

    if (!productId || !competitorId || !alertType || !threshold) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const alert = {
      id: `alert_${Date.now()}`,
      productId,
      competitorId,
      alertType,
      threshold,
      action,
      status: 'active',
      triggered: false,
      createdAt: new Date().toISOString()
    };

    res.status(201).json({ alert });
  } catch (error) {
    console.error('Create alert error:', error);
    res.status(500).json({ error: 'Failed to create alert' });
  }
});

module.exports = router;