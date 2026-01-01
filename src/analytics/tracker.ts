import { AIResponse } from '../core/types';

export class AIAnalyticsTracker {
  private metrics = {
    requestCount: 0,
    totalTokens: 0,
    totalCost: 0,
    avgLatency: 0,
    errorRate: 0,
    modelUsage: {} as Record<string, number>,
  };

  trackRequest(model: string, provider: string, latency: number, response?: AIResponse, error?: Error): void {
    this.metrics.requestCount++;
    this.metrics.modelUsage[model] = (this.metrics.modelUsage[model] || 0) + 1;
    
    if (response?.usage) {
      this.metrics.totalTokens += response.usage.totalTokens;
      this.metrics.totalCost += response.usage.totalTokens * 0.001;
    }
    
    this.metrics.avgLatency = (this.metrics.avgLatency + latency) / 2;
  }

  getAnalytics() {
    return { ...this.metrics };
  }

  reset(): void {
    this.metrics = {
      requestCount: 0,
      totalTokens: 0,
      totalCost: 0,
      avgLatency: 0,
      errorRate: 0,
      modelUsage: {},
    };
  }
}