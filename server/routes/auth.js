const express = require('express');
const router = express.Router();

// Shopify OAuth installation
router.get('/install', (req, res) => {
  const { shop } = req.query;

  if (!shop) {
    return res.status(400).json({ error: 'Shop parameter is required' });
  }

  // Build Shopify OAuth URL
  const scopes = process.env.SHOPIFY_SCOPES || 'read_products,write_products';
  const redirectUri = `${process.env.SHOPIFY_APP_URL}/api/auth/callback`;
  const state = Math.random().toString(36).substring(7);

  const authUrl = `https://${shop}.myshopify.com/admin/oauth/authorize?` +
    `client_id=${process.env.SHOPIFY_API_KEY}&` +
    `scope=${scopes}&` +
    `redirect_uri=${redirectUri}&` +
    `state=${state}`;

  res.redirect(authUrl);
});

// Shopify OAuth callback
router.get('/callback', async (req, res) => {
  const { code, shop, state } = req.query;

  if (!code || !shop) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch(`https://${shop}.myshopify.com/admin/oauth/access_token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: process.env.SHOPIFY_API_KEY,
        client_secret: process.env.SHOPIFY_API_SECRET,
        code
      })
    });

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      throw new Error('Failed to obtain access token');
    }

    // Store shop and token in database (to be implemented)
    // await shopService.createOrUpdateShop({ shop, accessToken: tokenData.access_token });

    // Redirect to app
    res.redirect(`https://${shop}.myshopify.com/admin/apps`);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

// Verify shop session
router.get('/verify', (req, res) => {
  // Implement session verification
  res.json({ authenticated: true });
});

module.exports = router;