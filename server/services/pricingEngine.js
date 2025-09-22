const competitorService = require('./competitorService');

class PricingEngine {
  constructor() {
    this.strategies = {
      profit_maximization: this.profitMaximizationStrategy.bind(this),
      competitor_matching: this.competitorMatchingStrategy.bind(this),
      demand_based: this.demandBasedStrategy.bind(this),
      psychological: this.psychologicalPricingStrategy.bind(this),
      dynamic: this.dynamicPricingStrategy.bind(this)
    };

    this.constraints = {
      maxPriceChangePercent: 25,
      minProfitMarginPercent: 15,
      priceUpdateCooldown: 30 * 60 * 1000, // 30 minutes
    };
  }

  async generatePricingRecommendation(productData, strategy = 'dynamic') {
    try {
      const {
        productId,
        currentPrice,
        cost,
        inventory,
        salesVelocity,
        competitorPrices,
        historicalData,
        marketDemand
      } = productData;

      // Validate input data
      if (!currentPrice || currentPrice <= 0) {
        throw new Error('Invalid current price');
      }

      // Get strategy function
      const strategyFunction = this.strategies[strategy];
      if (!strategyFunction) {
        throw new Error(`Unknown pricing strategy: ${strategy}`);
      }

      // Apply strategy
      const recommendation = await strategyFunction(productData);

      // Apply constraints and validation
      const validatedRecommendation = this.validateRecommendation(
        recommendation,
        productData
      );

      // Calculate confidence score
      const confidence = this.calculateConfidence(validatedRecommendation, productData);

      return {
        productId,
        strategy,
        currentPrice,
        recommendedPrice: validatedRecommendation.price,
        confidence,
        reasoning: validatedRecommendation.reasoning,
        expectedImpact: await this.calculateExpectedImpact(
          currentPrice,
          validatedRecommendation.price,
          productData
        ),
        constraints: validatedRecommendation.constraints,
        generatedAt: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error generating pricing recommendation:', error);
      throw error;
    }
  }

  async profitMaximizationStrategy(productData) {
    const { currentPrice, cost, salesVelocity, inventory } = productData;

    if (!cost || cost <= 0) {
      throw new Error('Product cost is required for profit maximization');
    }

    const currentMargin = ((currentPrice - cost) / currentPrice) * 100;
    const targetMargin = Math.max(currentMargin * 1.1, 25); // Aim for 10% higher margin or 25% minimum

    const targetPrice = cost / (1 - targetMargin / 100);

    // Adjust based on inventory levels
    let inventoryMultiplier = 1;
    if (inventory < 10) {
      inventoryMultiplier = 1.1; // Increase price when inventory is low
    } else if (inventory > 100) {
      inventoryMultiplier = 0.95; // Decrease price when overstocked
    }

    const adjustedPrice = targetPrice * inventoryMultiplier;

    return {
      price: Math.round(adjustedPrice * 100) / 100,
      reasoning: `Optimized for ${targetMargin.toFixed(1)}% profit margin with inventory adjustment`,
      constraints: {
        minPrice: cost * 1.15, // Minimum 15% margin
        maxPrice: cost * 3 // Maximum 300% markup
      }
    };
  }

  async competitorMatchingStrategy(productData) {
    const { currentPrice, competitorPrices, cost } = productData;

    if (!competitorPrices || competitorPrices.length === 0) {
      throw new Error('Competitor price data is required for competitor matching');
    }

    const validPrices = competitorPrices
      .filter(cp => cp.price && cp.price > 0)
      .map(cp => cp.price);

    if (validPrices.length === 0) {
      throw new Error('No valid competitor prices found');
    }

    const averageCompetitorPrice = validPrices.reduce((sum, price) => sum + price, 0) / validPrices.length;
    const minCompetitorPrice = Math.min(...validPrices);
    const maxCompetitorPrice = Math.max(...validPrices);

    // Strategy: Price slightly below average but not below minimum margin
    const targetPrice = averageCompetitorPrice * 0.97; // 3% below average
    const minPriceForMargin = cost ? cost * 1.15 : targetPrice * 0.8; // 15% margin minimum

    const recommendedPrice = Math.max(targetPrice, minPriceForMargin);

    return {
      price: Math.round(recommendedPrice * 100) / 100,
      reasoning: `Priced 3% below competitor average of $${averageCompetitorPrice.toFixed(2)}`,
      constraints: {
        minPrice: minPriceForMargin,
        maxPrice: maxCompetitorPrice * 1.05
      }
    };
  }

  async demandBasedStrategy(productData) {
    const { currentPrice, salesVelocity, inventory, historicalData, marketDemand } = productData;

    // Calculate demand elasticity from historical data
    let elasticity = -1.5; // Default elasticity
    if (historicalData && historicalData.length > 5) {
      elasticity = this.calculatePriceElasticity(historicalData);
    }

    // Determine demand strength
    let demandMultiplier = 1;
    const avgVelocity = salesVelocity || 0;

    if (avgVelocity > 10) { // High demand
      demandMultiplier = 1.1;
    } else if (avgVelocity < 2) { // Low demand
      demandMultiplier = 0.9;
    }

    // Seasonal/market demand adjustment
    if (marketDemand) {
      if (marketDemand.trend === 'increasing') {
        demandMultiplier *= 1.05;
      } else if (marketDemand.trend === 'decreasing') {
        demandMultiplier *= 0.95;
      }
    }

    const optimizedPrice = currentPrice * demandMultiplier;

    return {
      price: Math.round(optimizedPrice * 100) / 100,
      reasoning: `Adjusted for demand elasticity (${elasticity.toFixed(2)}) and market conditions`,
      constraints: {
        minPrice: currentPrice * 0.85,
        maxPrice: currentPrice * 1.25
      }
    };
  }

  async psychologicalPricingStrategy(productData) {
    const { currentPrice, competitorPrices } = productData;

    // Apply psychological pricing rules
    const recommendations = [];

    // Rule 1: Charm pricing (ending in 9)
    const charmPrice = Math.floor(currentPrice) + 0.99;
    recommendations.push({
      price: charmPrice,
      rule: 'charm_pricing',
      reasoning: 'Psychological appeal of .99 ending'
    });

    // Rule 2: Round number pricing for premium products
    if (currentPrice > 50) {
      const roundPrice = Math.round(currentPrice / 5) * 5;
      recommendations.push({
        price: roundPrice,
        rule: 'round_pricing',
        reasoning: 'Round pricing for premium positioning'
      });
    }

    // Rule 3: Price anchoring - slightly below competitor max
    if (competitorPrices && competitorPrices.length > 0) {
      const maxCompetitor = Math.max(...competitorPrices.map(cp => cp.price));
      const anchoredPrice = maxCompetitor * 0.97;
      recommendations.push({
        price: anchoredPrice,
        rule: 'anchoring',
        reasoning: 'Positioned just below highest competitor'
      });
    }

    // Select best recommendation
    const bestRecommendation = recommendations.reduce((best, current) => {
      const bestDiff = Math.abs(best.price - currentPrice);
      const currentDiff = Math.abs(current.price - currentPrice);
      return currentDiff < bestDiff ? current : best;
    });

    return {
      price: Math.round(bestRecommendation.price * 100) / 100,
      reasoning: `${bestRecommendation.rule}: ${bestRecommendation.reasoning}`,
      constraints: {
        minPrice: currentPrice * 0.9,
        maxPrice: currentPrice * 1.15
      }
    };
  }

  async dynamicPricingStrategy(productData) {
    // Combination of all strategies with weighted approach
    const strategies = [
      { name: 'profit_maximization', weight: 0.3 },
      { name: 'competitor_matching', weight: 0.25 },
      { name: 'demand_based', weight: 0.3 },
      { name: 'psychological', weight: 0.15 }
    ];

    const recommendations = [];

    for (const strategy of strategies) {
      try {
        const rec = await this.strategies[strategy.name](productData);
        recommendations.push({
          ...rec,
          weight: strategy.weight,
          strategy: strategy.name
        });
      } catch (error) {
        console.warn(`Strategy ${strategy.name} failed:`, error.message);
      }
    }

    if (recommendations.length === 0) {
      throw new Error('All pricing strategies failed');
    }

    // Calculate weighted average price
    const totalWeight = recommendations.reduce((sum, rec) => sum + rec.weight, 0);
    const weightedPrice = recommendations.reduce((sum, rec) => {
      return sum + (rec.price * rec.weight);
    }, 0) / totalWeight;

    const reasoning = recommendations
      .map(rec => `${rec.strategy} ($${rec.price.toFixed(2)})`)
      .join(', ');

    return {
      price: Math.round(weightedPrice * 100) / 100,
      reasoning: `Dynamic pricing combining: ${reasoning}`,
      constraints: {
        minPrice: Math.min(...recommendations.map(rec => rec.constraints?.minPrice || rec.price)) * 0.9,
        maxPrice: Math.max(...recommendations.map(rec => rec.constraints?.maxPrice || rec.price)) * 1.1
      }
    };
  }

  validateRecommendation(recommendation, productData) {
    const { currentPrice, cost } = productData;
    let { price } = recommendation;

    // Apply maximum change constraint
    const maxChange = currentPrice * (this.constraints.maxPriceChangePercent / 100);
    const minPrice = currentPrice - maxChange;
    const maxPrice = currentPrice + maxChange;

    price = Math.max(minPrice, Math.min(maxPrice, price));

    // Apply minimum profit margin constraint
    if (cost) {
      const minPriceForMargin = cost * (1 + this.constraints.minProfitMarginPercent / 100);
      price = Math.max(price, minPriceForMargin);
    }

    // Apply recommendation constraints
    if (recommendation.constraints) {
      if (recommendation.constraints.minPrice) {
        price = Math.max(price, recommendation.constraints.minPrice);
      }
      if (recommendation.constraints.maxPrice) {
        price = Math.min(price, recommendation.constraints.maxPrice);
      }
    }

    return {
      ...recommendation,
      price: Math.round(price * 100) / 100,
      adjustments: {
        appliedMaxChange: price !== recommendation.price,
        appliedMinMargin: cost && price > recommendation.price
      }
    };
  }

  calculateConfidence(recommendation, productData) {
    let confidence = 0.5; // Base confidence

    const { competitorPrices, historicalData, salesVelocity } = productData;

    // Increase confidence based on data quality
    if (competitorPrices && competitorPrices.length > 2) {
      confidence += 0.2;
    }

    if (historicalData && historicalData.length > 10) {
      confidence += 0.15;
    }

    if (salesVelocity !== undefined) {
      confidence += 0.1;
    }

    // Decrease confidence for large price changes
    const priceChange = Math.abs(recommendation.price - productData.currentPrice) / productData.currentPrice;
    if (priceChange > 0.15) {
      confidence -= 0.2;
    }

    return Math.max(0.1, Math.min(1.0, confidence));
  }

  async calculateExpectedImpact(currentPrice, newPrice, productData) {
    const priceChange = (newPrice - currentPrice) / currentPrice;
    const { salesVelocity = 5, cost } = productData;

    // Estimate demand elasticity (simplified)
    const elasticity = -1.2; // Typical elasticity for retail products

    // Calculate expected changes
    const demandChange = elasticity * priceChange;
    const revenueChange = priceChange + demandChange + (priceChange * demandChange);

    let profitChange = null;
    if (cost) {
      const currentMargin = currentPrice - cost;
      const newMargin = newPrice - cost;
      profitChange = (newMargin - currentMargin) / currentMargin;
    }

    return {
      priceChange: `${priceChange >= 0 ? '+' : ''}${(priceChange * 100).toFixed(1)}%`,
      demandChange: `${demandChange >= 0 ? '+' : ''}${(demandChange * 100).toFixed(1)}%`,
      revenueChange: `${revenueChange >= 0 ? '+' : ''}${(revenueChange * 100).toFixed(1)}%`,
      profitChange: profitChange ? `${profitChange >= 0 ? '+' : ''}${(profitChange * 100).toFixed(1)}%` : null
    };
  }

  calculatePriceElasticity(historicalData) {
    // Simplified elasticity calculation from historical price and sales data
    if (historicalData.length < 2) return -1.5;

    let totalElasticity = 0;
    let validPoints = 0;

    for (let i = 1; i < historicalData.length; i++) {
      const prev = historicalData[i - 1];
      const curr = historicalData[i];

      if (prev.price && curr.price && prev.sales && curr.sales) {
        const priceChange = (curr.price - prev.price) / prev.price;
        const salesChange = (curr.sales - prev.sales) / prev.sales;

        if (priceChange !== 0) {
          const elasticity = salesChange / priceChange;
          if (elasticity < 0 && elasticity > -10) { // Reasonable bounds
            totalElasticity += elasticity;
            validPoints++;
          }
        }
      }
    }

    return validPoints > 0 ? totalElasticity / validPoints : -1.5;
  }

  async bulkGenerateRecommendations(productsData, strategy = 'dynamic') {
    const recommendations = [];

    for (const productData of productsData) {
      try {
        const recommendation = await this.generatePricingRecommendation(productData, strategy);
        recommendations.push(recommendation);
      } catch (error) {
        console.error(`Failed to generate recommendation for product ${productData.productId}:`, error);
        recommendations.push({
          productId: productData.productId,
          error: error.message,
          success: false
        });
      }
    }

    return recommendations;
  }
}

module.exports = new PricingEngine();