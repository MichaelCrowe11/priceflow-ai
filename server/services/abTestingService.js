class ABTestingService {
  constructor() {
    this.activeTests = new Map();
    this.testResults = new Map();
  }

  createABTest({
    name,
    description,
    productIds,
    controlPrice,
    variantPrices,
    trafficSplit = 50,
    duration = 14,
    targetMetrics = ['conversion_rate', 'revenue'],
    minSampleSize = 100
  }) {
    const testId = `test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const test = {
      id: testId,
      name,
      description,
      productIds: Array.isArray(productIds) ? productIds : [productIds],
      variants: [
        {
          id: 'control',
          name: 'Control',
          price: controlPrice,
          trafficAllocation: trafficSplit
        },
        ...variantPrices.map((price, index) => ({
          id: `variant_${index + 1}`,
          name: `Variant ${index + 1}`,
          price: price,
          trafficAllocation: (100 - trafficSplit) / variantPrices.length
        }))
      ],
      status: 'active',
      targetMetrics,
      minSampleSize,
      duration,
      createdAt: new Date().toISOString(),
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + duration * 24 * 60 * 60 * 1000).toISOString(),
      metrics: {
        visitors: {},
        conversions: {},
        revenue: {},
        orders: {}
      },
      statisticalSignificance: null,
      winner: null
    };

    // Initialize metrics for each variant
    test.variants.forEach(variant => {
      test.metrics.visitors[variant.id] = 0;
      test.metrics.conversions[variant.id] = 0;
      test.metrics.revenue[variant.id] = 0;
      test.metrics.orders[variant.id] = 0;
    });

    this.activeTests.set(testId, test);
    return test;
  }

  assignVariant(testId, userId, productId) {
    const test = this.activeTests.get(testId);
    if (!test || test.status !== 'active') {
      return null;
    }

    if (!test.productIds.includes(productId)) {
      return null;
    }

    // Check if user is already assigned to this test
    const existingAssignment = this.getUserAssignment(testId, userId);
    if (existingAssignment) {
      return existingAssignment;
    }

    // Assign user to variant based on traffic allocation
    const random = this.hashUserId(userId, testId);
    let cumulativeAllocation = 0;

    for (const variant of test.variants) {
      cumulativeAllocation += variant.trafficAllocation;
      if (random <= cumulativeAllocation) {
        const assignment = {
          testId,
          userId,
          productId,
          variantId: variant.id,
          variantName: variant.name,
          price: variant.price,
          assignedAt: new Date().toISOString()
        };

        this.storeUserAssignment(assignment);
        return assignment;
      }
    }

    // Fallback to control
    return {
      testId,
      userId,
      productId,
      variantId: 'control',
      variantName: 'Control',
      price: test.variants[0].price,
      assignedAt: new Date().toISOString()
    };
  }

  trackEvent(testId, userId, eventType, data = {}) {
    const test = this.activeTests.get(testId);
    if (!test || test.status !== 'active') {
      return false;
    }

    const assignment = this.getUserAssignment(testId, userId);
    if (!assignment) {
      return false;
    }

    const variantId = assignment.variantId;

    switch (eventType) {
      case 'page_view':
        test.metrics.visitors[variantId] = (test.metrics.visitors[variantId] || 0) + 1;
        break;

      case 'add_to_cart':
        // Track engagement but not conversion yet
        break;

      case 'purchase':
        test.metrics.conversions[variantId] = (test.metrics.conversions[variantId] || 0) + 1;
        test.metrics.orders[variantId] = (test.metrics.orders[variantId] || 0) + 1;

        if (data.revenue) {
          test.metrics.revenue[variantId] = (test.metrics.revenue[variantId] || 0) + data.revenue;
        }
        break;

      case 'revenue':
        if (data.amount) {
          test.metrics.revenue[variantId] = (test.metrics.revenue[variantId] || 0) + data.amount;
        }
        break;
    }

    // Check if test should be analyzed
    this.checkTestCompletion(testId);
    return true;
  }

  analyzeTest(testId) {
    const test = this.activeTests.get(testId);
    if (!test) {
      return null;
    }

    const analysis = {
      testId,
      status: test.status,
      duration: this.calculateDuration(test.startDate),
      variants: [],
      statisticalSignificance: {},
      winner: null,
      recommendation: null
    };

    // Calculate metrics for each variant
    test.variants.forEach(variant => {
      const visitors = test.metrics.visitors[variant.id] || 0;
      const conversions = test.metrics.conversions[variant.id] || 0;
      const revenue = test.metrics.revenue[variant.id] || 0;
      const orders = test.metrics.orders[variant.id] || 0;

      const conversionRate = visitors > 0 ? (conversions / visitors) * 100 : 0;
      const averageOrderValue = orders > 0 ? revenue / orders : 0;
      const revenuePerVisitor = visitors > 0 ? revenue / visitors : 0;

      analysis.variants.push({
        id: variant.id,
        name: variant.name,
        price: variant.price,
        visitors,
        conversions,
        revenue,
        orders,
        conversionRate,
        averageOrderValue,
        revenuePerVisitor,
        trafficAllocation: variant.trafficAllocation
      });
    });

    // Calculate statistical significance
    if (analysis.variants.length >= 2) {
      const control = analysis.variants.find(v => v.id === 'control');
      const variants = analysis.variants.filter(v => v.id !== 'control');

      variants.forEach(variant => {
        const significance = this.calculateStatisticalSignificance(control, variant);
        analysis.statisticalSignificance[variant.id] = significance;
      });

      // Determine winner
      analysis.winner = this.determineWinner(analysis.variants, analysis.statisticalSignificance);
      analysis.recommendation = this.generateRecommendation(analysis);
    }

    return analysis;
  }

  calculateStatisticalSignificance(control, variant) {
    // Simplified statistical significance calculation
    // In production, use proper statistical tests like Chi-square or t-test

    const controlConversionRate = control.conversionRate / 100;
    const variantConversionRate = variant.conversionRate / 100;

    const controlSampleSize = control.visitors;
    const variantSampleSize = variant.visitors;

    if (controlSampleSize < 30 || variantSampleSize < 30) {
      return {
        isSignificant: false,
        pValue: null,
        confidenceLevel: null,
        reason: 'Insufficient sample size (minimum 30 per variant)'
      };
    }

    // Calculate z-score for proportion difference
    const pooledProportion = (control.conversions + variant.conversions) /
                            (controlSampleSize + variantSampleSize);

    const standardError = Math.sqrt(
      pooledProportion * (1 - pooledProportion) *
      (1/controlSampleSize + 1/variantSampleSize)
    );

    const zScore = Math.abs(variantConversionRate - controlConversionRate) / standardError;

    // Calculate p-value (simplified)
    const pValue = 2 * (1 - this.normalCDF(Math.abs(zScore)));

    const confidenceLevel = (1 - pValue) * 100;
    const isSignificant = pValue < 0.05; // 95% confidence level

    return {
      isSignificant,
      pValue,
      confidenceLevel,
      zScore,
      effect: variantConversionRate - controlConversionRate,
      effectPercent: ((variantConversionRate - controlConversionRate) / controlConversionRate) * 100
    };
  }

  determineWinner(variants, significance) {
    const control = variants.find(v => v.id === 'control');
    let bestVariant = control;
    let bestMetric = control.revenuePerVisitor;

    variants.forEach(variant => {
      if (variant.id !== 'control') {
        const sig = significance[variant.id];
        if (sig && sig.isSignificant && variant.revenuePerVisitor > bestMetric) {
          bestVariant = variant;
          bestMetric = variant.revenuePerVisitor;
        }
      }
    });

    return {
      variantId: bestVariant.id,
      variantName: bestVariant.name,
      price: bestVariant.price,
      improvement: bestVariant.id !== 'control' ?
        ((bestMetric - control.revenuePerVisitor) / control.revenuePerVisitor) * 100 : 0,
      isSignificant: bestVariant.id !== 'control' ?
        significance[bestVariant.id]?.isSignificant : false
    };
  }

  generateRecommendation(analysis) {
    const { winner, variants } = analysis;
    const control = variants.find(v => v.id === 'control');

    if (winner.isSignificant && winner.improvement > 5) {
      return {
        action: 'implement_winner',
        message: `Implement ${winner.variantName} price of $${winner.price}`,
        expectedImpact: `${winner.improvement.toFixed(1)}% improvement in revenue per visitor`,
        confidence: 'high'
      };
    } else if (winner.improvement > 0 && winner.improvement < 5) {
      return {
        action: 'extend_test',
        message: 'Extend test duration to gather more data',
        expectedImpact: `Current improvement: ${winner.improvement.toFixed(1)}%`,
        confidence: 'low'
      };
    } else {
      return {
        action: 'keep_control',
        message: 'Keep current pricing strategy',
        expectedImpact: 'No significant improvement found',
        confidence: 'medium'
      };
    }
  }

  stopTest(testId, reason = 'manual_stop') {
    const test = this.activeTests.get(testId);
    if (!test) {
      return false;
    }

    test.status = 'completed';
    test.endDate = new Date().toISOString();
    test.completionReason = reason;

    const finalAnalysis = this.analyzeTest(testId);
    this.testResults.set(testId, finalAnalysis);

    return finalAnalysis;
  }

  checkTestCompletion(testId) {
    const test = this.activeTests.get(testId);
    if (!test || test.status !== 'active') {
      return;
    }

    const now = new Date();
    const endDate = new Date(test.endDate);

    // Check if test duration is complete
    if (now >= endDate) {
      this.stopTest(testId, 'duration_complete');
      return;
    }

    // Check if minimum sample size is reached for all variants
    const allVariantsHaveMinSample = test.variants.every(variant => {
      const visitors = test.metrics.visitors[variant.id] || 0;
      return visitors >= test.minSampleSize;
    });

    if (allVariantsHaveMinSample) {
      const analysis = this.analyzeTest(testId);

      // Check for strong statistical significance
      const hasStrongSignificance = Object.values(analysis.statisticalSignificance || {})
        .some(sig => sig.isSignificant && sig.confidenceLevel > 99);

      if (hasStrongSignificance) {
        this.stopTest(testId, 'statistical_significance_reached');
      }
    }
  }

  // Utility methods
  hashUserId(userId, testId) {
    // Simple hash function to consistently assign users to variants
    const str = userId + testId;
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash) % 100;
  }

  normalCDF(x) {
    // Approximation of the cumulative distribution function of standard normal distribution
    return 0.5 * (1 + this.erf(x / Math.sqrt(2)));
  }

  erf(x) {
    // Approximation of the error function
    const a1 =  0.254829592;
    const a2 = -0.284496736;
    const a3 =  1.421413741;
    const a4 = -1.453152027;
    const a5 =  1.061405429;
    const p  =  0.3275911;

    const sign = x >= 0 ? 1 : -1;
    x = Math.abs(x);

    const t = 1.0 / (1.0 + p * x);
    const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

    return sign * y;
  }

  calculateDuration(startDate) {
    const start = new Date(startDate);
    const now = new Date();
    const diffMs = now - start;
    return {
      days: Math.floor(diffMs / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
      totalHours: Math.floor(diffMs / (1000 * 60 * 60))
    };
  }

  storeUserAssignment(assignment) {
    // In production, store in database
    // For now, store in memory
    if (!this.userAssignments) {
      this.userAssignments = new Map();
    }

    const key = `${assignment.testId}_${assignment.userId}`;
    this.userAssignments.set(key, assignment);
  }

  getUserAssignment(testId, userId) {
    if (!this.userAssignments) {
      return null;
    }

    const key = `${testId}_${userId}`;
    return this.userAssignments.get(key);
  }

  getActiveTests() {
    return Array.from(this.activeTests.values());
  }

  getTestResults(testId) {
    if (testId) {
      return this.testResults.get(testId) || this.analyzeTest(testId);
    }
    return Array.from(this.testResults.values());
  }

  getTestHistory() {
    const active = this.getActiveTests();
    const completed = Array.from(this.testResults.values());

    return {
      active,
      completed,
      total: active.length + completed.length
    };
  }
}

module.exports = new ABTestingService();