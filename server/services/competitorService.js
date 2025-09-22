const axios = require('axios');
const cheerio = require('cheerio');

class CompetitorService {
  constructor() {
    this.scrapers = {
      amazon: this.scrapeAmazon.bind(this),
      ebay: this.scrapeEbay.bind(this),
      bestbuy: this.scrapeBestBuy.bind(this),
    };
  }

  async scrapeCompetitorPrice(competitor, productUrl, selectors) {
    try {
      const response = await axios.get(productUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1',
        },
        timeout: 10000,
      });

      const $ = cheerio.load(response.data);

      // Extract price using provided selectors
      let price = null;
      for (const selector of selectors.price) {
        const priceText = $(selector).text().trim();
        if (priceText) {
          price = this.extractPrice(priceText);
          if (price) break;
        }
      }

      // Extract product title
      let title = null;
      for (const selector of selectors.title) {
        const titleText = $(selector).text().trim();
        if (titleText) {
          title = titleText;
          break;
        }
      }

      // Extract availability
      let availability = 'unknown';
      for (const selector of selectors.availability) {
        const availabilityText = $(selector).text().trim().toLowerCase();
        if (availabilityText) {
          if (availabilityText.includes('in stock') || availabilityText.includes('available')) {
            availability = 'in_stock';
          } else if (availabilityText.includes('out of stock') || availabilityText.includes('unavailable')) {
            availability = 'out_of_stock';
          }
          break;
        }
      }

      return {
        competitor,
        url: productUrl,
        price,
        title,
        availability,
        scrapedAt: new Date().toISOString(),
        success: price !== null
      };

    } catch (error) {
      console.error(`Error scraping ${competitor}:`, error.message);
      return {
        competitor,
        url: productUrl,
        price: null,
        title: null,
        availability: 'unknown',
        scrapedAt: new Date().toISOString(),
        success: false,
        error: error.message
      };
    }
  }

  extractPrice(priceText) {
    // Remove currency symbols and extract numeric price
    const priceMatch = priceText.match(/[\d,]+\.?\d*/);
    if (priceMatch) {
      return parseFloat(priceMatch[0].replace(/,/g, ''));
    }
    return null;
  }

  async scrapeAmazon(productUrl) {
    const selectors = {
      price: [
        '.a-price-whole',
        '.a-price .a-offscreen',
        '#priceblock_dealprice',
        '#priceblock_ourprice',
        '.a-price-range'
      ],
      title: [
        '#productTitle',
        '.product-title'
      ],
      availability: [
        '#availability span',
        '.a-color-success',
        '.a-color-state'
      ]
    };

    return this.scrapeCompetitorPrice('amazon', productUrl, selectors);
  }

  async scrapeEbay(productUrl) {
    const selectors = {
      price: [
        '.notranslate',
        '.u-flL.condText',
        '.tickerPrice'
      ],
      title: [
        '#x-title-label-lbl',
        '.x-item-title-value'
      ],
      availability: [
        '.u-flL.condText'
      ]
    };

    return this.scrapeCompetitorPrice('ebay', productUrl, selectors);
  }

  async scrapeBestBuy(productUrl) {
    const selectors = {
      price: [
        '.sr-only:contains("current price")',
        '.pricing-price__range',
        '.sr-only'
      ],
      title: [
        '.sku-title',
        'h1.sr-only'
      ],
      availability: [
        '.fulfillment-add-to-cart-button',
        '.btn-disabled'
      ]
    };

    return this.scrapeCompetitorPrice('bestbuy', productUrl, selectors);
  }

  async trackProductPrices(productMappings) {
    const results = [];

    for (const mapping of productMappings) {
      const { productId, competitor, url } = mapping;

      try {
        let result;
        if (this.scrapers[competitor.toLowerCase()]) {
          result = await this.scrapers[competitor.toLowerCase()](url);
        } else {
          // Generic scraper for unknown competitors
          result = await this.scrapeGeneric(competitor, url);
        }

        result.productId = productId;
        results.push(result);

        // Add delay between requests to avoid rate limiting
        await this.delay(1000 + Math.random() * 2000);

      } catch (error) {
        console.error(`Error tracking product ${productId} on ${competitor}:`, error);
        results.push({
          productId,
          competitor,
          url,
          price: null,
          success: false,
          error: error.message,
          scrapedAt: new Date().toISOString()
        });
      }
    }

    return results;
  }

  async scrapeGeneric(competitor, productUrl) {
    // Generic scraper for unknown sites
    const commonSelectors = {
      price: [
        '[class*="price"]',
        '[id*="price"]',
        '.price',
        '.cost',
        '.amount',
        '[data-price]'
      ],
      title: [
        'h1',
        '[class*="title"]',
        '[class*="name"]',
        '.product-name',
        '.item-title'
      ],
      availability: [
        '[class*="stock"]',
        '[class*="availability"]',
        '.in-stock',
        '.out-of-stock'
      ]
    };

    return this.scrapeCompetitorPrice(competitor, productUrl, commonSelectors);
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async analyzePriceHistory(productId, competitorData) {
    // Analyze price trends and patterns
    if (!competitorData || competitorData.length < 2) {
      return {
        trend: 'insufficient_data',
        averagePrice: null,
        volatility: 'unknown'
      };
    }

    const prices = competitorData
      .filter(data => data.price !== null)
      .map(data => data.price)
      .sort((a, b) => a - b);

    if (prices.length === 0) {
      return {
        trend: 'no_price_data',
        averagePrice: null,
        volatility: 'unknown'
      };
    }

    const averagePrice = prices.reduce((sum, price) => sum + price, 0) / prices.length;
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const priceRange = maxPrice - minPrice;
    const volatility = priceRange / averagePrice;

    // Determine trend
    let trend = 'stable';
    if (competitorData.length >= 3) {
      const recentPrices = competitorData.slice(-3).map(d => d.price).filter(p => p !== null);
      if (recentPrices.length >= 2) {
        const firstRecent = recentPrices[0];
        const lastRecent = recentPrices[recentPrices.length - 1];
        const change = (lastRecent - firstRecent) / firstRecent;

        if (change > 0.05) trend = 'increasing';
        else if (change < -0.05) trend = 'decreasing';
      }
    }

    return {
      trend,
      averagePrice: Math.round(averagePrice * 100) / 100,
      minPrice,
      maxPrice,
      volatility: volatility > 0.1 ? 'high' : volatility > 0.05 ? 'medium' : 'low',
      dataPoints: prices.length
    };
  }

  async generateCompetitorInsights(productId, competitorData, currentPrice) {
    const analysis = await this.analyzePriceHistory(productId, competitorData);
    const insights = [];

    // Price positioning insights
    if (analysis.averagePrice && currentPrice) {
      const positionVsAverage = (currentPrice - analysis.averagePrice) / analysis.averagePrice;

      if (positionVsAverage > 0.1) {
        insights.push({
          type: 'warning',
          message: `Your price is ${Math.round(positionVsAverage * 100)}% above competitor average`,
          impact: 'May impact competitiveness'
        });
      } else if (positionVsAverage < -0.1) {
        insights.push({
          type: 'opportunity',
          message: `Your price is ${Math.round(Math.abs(positionVsAverage) * 100)}% below competitor average`,
          impact: 'Opportunity for price increase'
        });
      }
    }

    // Trend insights
    if (analysis.trend === 'decreasing') {
      insights.push({
        type: 'alert',
        message: 'Competitor prices are trending downward',
        impact: 'Consider price adjustment'
      });
    } else if (analysis.trend === 'increasing') {
      insights.push({
        type: 'opportunity',
        message: 'Competitor prices are trending upward',
        impact: 'Good time for price increase'
      });
    }

    // Volatility insights
    if (analysis.volatility === 'high') {
      insights.push({
        type: 'info',
        message: 'High price volatility detected in competitor market',
        impact: 'Monitor closely for opportunities'
      });
    }

    return {
      analysis,
      insights,
      recommendations: this.generatePriceRecommendations(currentPrice, analysis)
    };
  }

  generatePriceRecommendations(currentPrice, analysis) {
    const recommendations = [];

    if (!analysis.averagePrice || !currentPrice) {
      return recommendations;
    }

    const avgPrice = analysis.averagePrice;
    const position = (currentPrice - avgPrice) / avgPrice;

    if (position > 0.15) {
      recommendations.push({
        action: 'decrease',
        targetPrice: Math.round(avgPrice * 1.05 * 100) / 100,
        confidence: 0.7,
        reasoning: 'Align closer to market average while maintaining premium'
      });
    } else if (position < -0.15) {
      recommendations.push({
        action: 'increase',
        targetPrice: Math.round(avgPrice * 0.95 * 100) / 100,
        confidence: 0.8,
        reasoning: 'Capture value opportunity while staying competitive'
      });
    }

    if (analysis.trend === 'increasing' && position < 0) {
      recommendations.push({
        action: 'increase',
        targetPrice: Math.round(avgPrice * 100) / 100,
        confidence: 0.75,
        reasoning: 'Market trend supports price increase'
      });
    }

    return recommendations;
  }
}

module.exports = new CompetitorService();