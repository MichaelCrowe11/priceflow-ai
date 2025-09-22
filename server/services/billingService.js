class BillingService {
  constructor() {
    this.plans = {
      starter: {
        id: 'starter',
        name: 'Starter',
        price: 99,
        currency: 'USD',
        interval: 'month',
        features: {
          maxProducts: 100,
          competitorTracking: true,
          aiOptimization: true,
          abTesting: false,
          advancedAnalytics: false,
          prioritySupport: false
        },
        usageFees: {
          priceDecision: 0.01, // per decision beyond plan limit
          competitorScrape: 0.005 // per scrape beyond plan limit
        }
      },
      professional: {
        id: 'professional',
        name: 'Professional',
        price: 199,
        currency: 'USD',
        interval: 'month',
        features: {
          maxProducts: 1000,
          competitorTracking: true,
          aiOptimization: true,
          abTesting: true,
          advancedAnalytics: true,
          prioritySupport: false
        },
        usageFees: {
          priceDecision: 0.008,
          competitorScrape: 0.003
        }
      },
      enterprise: {
        id: 'enterprise',
        name: 'Enterprise',
        price: 299,
        currency: 'USD',
        interval: 'month',
        features: {
          maxProducts: -1, // unlimited
          competitorTracking: true,
          aiOptimization: true,
          abTesting: true,
          advancedAnalytics: true,
          prioritySupport: true,
          customIntegrations: true
        },
        usageFees: {
          priceDecision: 0.005,
          competitorScrape: 0.002
        }
      }
    };

    this.subscriptions = new Map();
    this.usageMetrics = new Map();
    this.invoices = new Map();
  }

  createSubscription(shopId, planId, billingAddress) {
    const plan = this.plans[planId];
    if (!plan) {
      throw new Error(`Invalid plan: ${planId}`);
    }

    const subscriptionId = `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const subscription = {
      id: subscriptionId,
      shopId,
      planId,
      plan: { ...plan },
      status: 'active',
      billingAddress,
      currentPeriodStart: new Date().toISOString(),
      currentPeriodEnd: this.calculateNextBillingDate(new Date(), plan.interval),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      usage: {
        priceDecisions: 0,
        competitorScrapes: 0,
        productsTracked: 0
      },
      billing: {
        nextBillingDate: this.calculateNextBillingDate(new Date(), plan.interval),
        lastBillingDate: null,
        failedPayments: 0
      }
    };

    this.subscriptions.set(subscriptionId, subscription);
    this.initializeUsageTracking(subscriptionId);

    return subscription;
  }

  getSubscription(subscriptionId) {
    return this.subscriptions.get(subscriptionId);
  }

  getSubscriptionByShop(shopId) {
    for (const subscription of this.subscriptions.values()) {
      if (subscription.shopId === shopId) {
        return subscription;
      }
    }
    return null;
  }

  updateSubscription(subscriptionId, updates) {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) {
      throw new Error('Subscription not found');
    }

    // Handle plan changes
    if (updates.planId && updates.planId !== subscription.planId) {
      const newPlan = this.plans[updates.planId];
      if (!newPlan) {
        throw new Error(`Invalid plan: ${updates.planId}`);
      }

      subscription.planId = updates.planId;
      subscription.plan = { ...newPlan };

      // Calculate prorated amount for plan change
      const proratedAmount = this.calculateProration(subscription, newPlan);
      if (proratedAmount !== 0) {
        this.createUsageInvoice(subscriptionId, 'plan_change', proratedAmount);
      }
    }

    // Update other fields
    Object.keys(updates).forEach(key => {
      if (key !== 'planId' && updates[key] !== undefined) {
        subscription[key] = updates[key];
      }
    });

    subscription.updatedAt = new Date().toISOString();
    this.subscriptions.set(subscriptionId, subscription);

    return subscription;
  }

  cancelSubscription(subscriptionId, cancelAt = 'period_end') {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) {
      throw new Error('Subscription not found');
    }

    if (cancelAt === 'immediately') {
      subscription.status = 'canceled';
      subscription.canceledAt = new Date().toISOString();
    } else {
      subscription.status = 'canceled';
      subscription.cancelAtPeriodEnd = true;
      subscription.canceledAt = subscription.currentPeriodEnd;
    }

    subscription.updatedAt = new Date().toISOString();
    this.subscriptions.set(subscriptionId, subscription);

    return subscription;
  }

  trackUsage(subscriptionId, usageType, quantity = 1) {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription || subscription.status !== 'active') {
      return false;
    }

    // Update usage metrics
    if (!this.usageMetrics.has(subscriptionId)) {
      this.initializeUsageTracking(subscriptionId);
    }

    const usage = this.usageMetrics.get(subscriptionId);
    const currentPeriod = this.getCurrentBillingPeriod(subscription);

    if (!usage[currentPeriod]) {
      usage[currentPeriod] = {
        priceDecisions: 0,
        competitorScrapes: 0,
        productsTracked: 0,
        period: currentPeriod
      };
    }

    usage[currentPeriod][usageType] += quantity;
    subscription.usage[usageType] = usage[currentPeriod][usageType];

    this.usageMetrics.set(subscriptionId, usage);
    this.subscriptions.set(subscriptionId, subscription);

    return true;
  }

  calculateUsageBilling(subscriptionId) {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) {
      throw new Error('Subscription not found');
    }

    const plan = subscription.plan;
    const usage = subscription.usage;

    let totalUsageFees = 0;
    const breakdown = {};

    // Calculate price decision fees
    const freeDecisions = this.getFreePriceDecisions(plan);
    const extraDecisions = Math.max(0, usage.priceDecisions - freeDecisions);
    if (extraDecisions > 0) {
      const decisionFees = extraDecisions * plan.usageFees.priceDecision;
      totalUsageFees += decisionFees;
      breakdown.priceDecisions = {
        used: usage.priceDecisions,
        included: freeDecisions,
        extra: extraDecisions,
        rate: plan.usageFees.priceDecision,
        amount: decisionFees
      };
    }

    // Calculate competitor scraping fees
    const freeScrapes = this.getFreeCompetitorScrapes(plan);
    const extraScrapes = Math.max(0, usage.competitorScrapes - freeScrapes);
    if (extraScrapes > 0) {
      const scrapeFees = extraScrapes * plan.usageFees.competitorScrape;
      totalUsageFees += scrapeFees;
      breakdown.competitorScrapes = {
        used: usage.competitorScrapes,
        included: freeScrapes,
        extra: extraScrapes,
        rate: plan.usageFees.competitorScrape,
        amount: scrapeFees
      };
    }

    return {
      subscriptionFee: plan.price,
      usageFees: Math.round(totalUsageFees * 100) / 100,
      totalAmount: plan.price + Math.round(totalUsageFees * 100) / 100,
      breakdown,
      period: this.getCurrentBillingPeriod(subscription)
    };
  }

  generateInvoice(subscriptionId) {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) {
      throw new Error('Subscription not found');
    }

    const billing = this.calculateUsageBilling(subscriptionId);
    const invoiceId = `inv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const invoice = {
      id: invoiceId,
      subscriptionId,
      shopId: subscription.shopId,
      planId: subscription.planId,
      status: 'pending',
      amount: billing.totalAmount,
      currency: subscription.plan.currency,
      period: billing.period,
      lineItems: [
        {
          description: `${subscription.plan.name} Plan`,
          amount: billing.subscriptionFee,
          quantity: 1,
          type: 'subscription'
        }
      ],
      createdAt: new Date().toISOString(),
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
      paidAt: null
    };

    // Add usage line items
    if (billing.breakdown.priceDecisions) {
      const pd = billing.breakdown.priceDecisions;
      invoice.lineItems.push({
        description: `Price Decisions (${pd.extra} extra)`,
        amount: pd.amount,
        quantity: pd.extra,
        rate: pd.rate,
        type: 'usage'
      });
    }

    if (billing.breakdown.competitorScrapes) {
      const cs = billing.breakdown.competitorScrapes;
      invoice.lineItems.push({
        description: `Competitor Scrapes (${cs.extra} extra)`,
        amount: cs.amount,
        quantity: cs.extra,
        rate: cs.rate,
        type: 'usage'
      });
    }

    this.invoices.set(invoiceId, invoice);
    return invoice;
  }

  processPayment(invoiceId, paymentMethod) {
    const invoice = this.invoices.get(invoiceId);
    if (!invoice) {
      throw new Error('Invoice not found');
    }

    // Simulate payment processing
    const success = Math.random() > 0.1; // 90% success rate

    if (success) {
      invoice.status = 'paid';
      invoice.paidAt = new Date().toISOString();
      invoice.paymentMethod = paymentMethod;

      // Update subscription billing dates
      const subscription = this.subscriptions.get(invoice.subscriptionId);
      if (subscription) {
        subscription.billing.lastBillingDate = new Date().toISOString();
        subscription.billing.nextBillingDate = this.calculateNextBillingDate(
          new Date(),
          subscription.plan.interval
        );
        subscription.billing.failedPayments = 0;

        // Reset usage for new billing period
        this.resetUsageForNewPeriod(invoice.subscriptionId);
      }
    } else {
      invoice.status = 'failed';
      invoice.failureReason = 'Payment declined';

      // Handle failed payment
      const subscription = this.subscriptions.get(invoice.subscriptionId);
      if (subscription) {
        subscription.billing.failedPayments += 1;

        // Suspend after 3 failed payments
        if (subscription.billing.failedPayments >= 3) {
          subscription.status = 'suspended';
        }
      }
    }

    this.invoices.set(invoiceId, invoice);
    return invoice;
  }

  checkLimits(subscriptionId, action) {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription || subscription.status !== 'active') {
      return { allowed: false, reason: 'Subscription not active' };
    }

    const plan = subscription.plan;
    const usage = subscription.usage;

    switch (action) {
      case 'add_product':
        if (plan.features.maxProducts !== -1 && usage.productsTracked >= plan.features.maxProducts) {
          return {
            allowed: false,
            reason: `Product limit reached (${plan.features.maxProducts})`,
            upgradeRequired: true
          };
        }
        break;

      case 'ab_test':
        if (!plan.features.abTesting) {
          return {
            allowed: false,
            reason: 'A/B testing not included in current plan',
            upgradeRequired: true
          };
        }
        break;

      case 'advanced_analytics':
        if (!plan.features.advancedAnalytics) {
          return {
            allowed: false,
            reason: 'Advanced analytics not included in current plan',
            upgradeRequired: true
          };
        }
        break;
    }

    return { allowed: true };
  }

  // Utility methods
  calculateNextBillingDate(currentDate, interval) {
    const date = new Date(currentDate);
    if (interval === 'month') {
      date.setMonth(date.getMonth() + 1);
    } else if (interval === 'year') {
      date.setFullYear(date.getFullYear() + 1);
    }
    return date.toISOString();
  }

  getCurrentBillingPeriod(subscription) {
    const start = new Date(subscription.currentPeriodStart);
    return `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;
  }

  initializeUsageTracking(subscriptionId) {
    this.usageMetrics.set(subscriptionId, {});
  }

  resetUsageForNewPeriod(subscriptionId) {
    const subscription = this.subscriptions.get(subscriptionId);
    if (subscription) {
      subscription.usage = {
        priceDecisions: 0,
        competitorScrapes: 0,
        productsTracked: 0
      };
      subscription.currentPeriodStart = new Date().toISOString();
      subscription.currentPeriodEnd = this.calculateNextBillingDate(
        new Date(),
        subscription.plan.interval
      );
      this.subscriptions.set(subscriptionId, subscription);
    }
  }

  getFreePriceDecisions(plan) {
    // Base free decisions based on plan
    const baseFree = {
      starter: 1000,
      professional: 5000,
      enterprise: 20000
    };
    return baseFree[plan.id] || 0;
  }

  getFreeCompetitorScrapes(plan) {
    // Base free scrapes based on plan
    const baseFree = {
      starter: 500,
      professional: 2000,
      enterprise: 10000
    };
    return baseFree[plan.id] || 0;
  }

  calculateProration(subscription, newPlan) {
    const currentPlan = subscription.plan;
    const daysRemaining = Math.ceil(
      (new Date(subscription.currentPeriodEnd) - new Date()) / (1000 * 60 * 60 * 24)
    );
    const totalDays = 30; // Assume monthly billing

    const currentPlanDailyRate = currentPlan.price / totalDays;
    const newPlanDailyRate = newPlan.price / totalDays;

    const proratedAmount = (newPlanDailyRate - currentPlanDailyRate) * daysRemaining;
    return Math.round(proratedAmount * 100) / 100;
  }

  createUsageInvoice(subscriptionId, type, amount) {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) return null;

    const invoiceId = `inv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const invoice = {
      id: invoiceId,
      subscriptionId,
      shopId: subscription.shopId,
      type,
      status: 'pending',
      amount,
      currency: subscription.plan.currency,
      createdAt: new Date().toISOString(),
      dueDate: new Date().toISOString() // Due immediately
    };

    this.invoices.set(invoiceId, invoice);
    return invoice;
  }

  getAllPlans() {
    return Object.values(this.plans);
  }

  getUsageReport(subscriptionId) {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) {
      throw new Error('Subscription not found');
    }

    const usage = this.usageMetrics.get(subscriptionId) || {};
    const currentPeriod = this.getCurrentBillingPeriod(subscription);

    return {
      subscription: {
        id: subscriptionId,
        plan: subscription.plan.name,
        status: subscription.status
      },
      currentPeriod: currentPeriod,
      usage: usage[currentPeriod] || {},
      limits: {
        maxProducts: subscription.plan.features.maxProducts,
        freePriceDecisions: this.getFreePriceDecisions(subscription.plan),
        freeCompetitorScrapes: this.getFreeCompetitorScrapes(subscription.plan)
      },
      billing: this.calculateUsageBilling(subscriptionId)
    };
  }
}

module.exports = new BillingService();