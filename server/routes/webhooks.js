const express = require('express');
const crypto = require('crypto');
const router = express.Router();

// Webhook verification middleware
const verifyWebhook = (req, res, next) => {
  const hmac = crypto.createHmac('sha256', process.env.SHOPIFY_WEBHOOK_SECRET);
  const body = JSON.stringify(req.body);
  const hash = hmac.update(body, 'utf8').digest('base64');

  const shopifyHmac = req.get('X-Shopify-Hmac-Sha256');

  if (hash !== shopifyHmac) {
    return res.status(401).json({ error: 'Unauthorized webhook' });
  }

  next();
};

// Product creation webhook
router.post('/products/create', verifyWebhook, async (req, res) => {
  try {
    const product = req.body;

    console.log('Product created:', product.id, product.title);

    // Initialize pricing data for new product
    const pricingData = {
      productId: product.id,
      initialPrice: parseFloat(product.variants[0]?.price || 0),
      competitorTracking: false,
      aiOptimization: false,
      createdAt: new Date().toISOString()
    };

    // TODO: Save to database

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Product create webhook error:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

// Product update webhook
router.post('/products/update', verifyWebhook, async (req, res) => {
  try {
    const product = req.body;

    console.log('Product updated:', product.id, product.title);

    // Check if price was changed manually
    const currentPrice = parseFloat(product.variants[0]?.price || 0);
    // TODO: Compare with stored price and handle manual overrides

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Product update webhook error:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

// Product deletion webhook
router.post('/products/delete', verifyWebhook, async (req, res) => {
  try {
    const product = req.body;

    console.log('Product deleted:', product.id);

    // Clean up pricing data and competitor tracking
    // TODO: Remove from database and stop tracking

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Product delete webhook error:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

// Order creation webhook
router.post('/orders/create', verifyWebhook, async (req, res) => {
  try {
    const order = req.body;

    console.log('Order created:', order.id, 'Total:', order.total_price);

    // Update analytics and AI learning data
    const orderData = {
      orderId: order.id,
      totalPrice: parseFloat(order.total_price),
      lineItems: order.line_items.map(item => ({
        productId: item.product_id,
        variantId: item.variant_id,
        quantity: item.quantity,
        price: parseFloat(item.price)
      })),
      createdAt: order.created_at
    };

    // TODO: Process for pricing algorithm learning

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Order create webhook error:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

// App uninstall webhook
router.post('/app/uninstalled', verifyWebhook, async (req, res) => {
  try {
    const shop = req.get('X-Shopify-Shop-Domain');

    console.log('App uninstalled from shop:', shop);

    // Clean up all data for this shop
    // TODO: Remove shop data, stop all tracking, cancel subscriptions

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('App uninstall webhook error:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

// GDPR webhooks
router.post('/customers/data_request', verifyWebhook, async (req, res) => {
  try {
    const request = req.body;

    console.log('Customer data request:', request.customer.id);

    // TODO: Compile and send customer data

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Customer data request webhook error:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

router.post('/customers/redact', verifyWebhook, async (req, res) => {
  try {
    const request = req.body;

    console.log('Customer redact request:', request.customer.id);

    // TODO: Remove customer data

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Customer redact webhook error:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

router.post('/shop/redact', verifyWebhook, async (req, res) => {
  try {
    const request = req.body;

    console.log('Shop redact request:', request.shop_domain);

    // TODO: Remove all shop data

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Shop redact webhook error:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

module.exports = router;