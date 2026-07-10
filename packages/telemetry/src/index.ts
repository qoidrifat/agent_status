/**
 * @claude-status/telemetry
 * Telemetry collection and aggregation for Claude Status
 */

export const version = '1.0.0';

// Collectors
export { BaseCollector, type CollectorConfig, type MetricData } from '../collectors/base-collector';
export { ProviderCollector, type ProviderMetrics } from '../collectors/provider-collector';
export { ModelCollector, type ModelMetrics } from '../collectors/model-collector';

// Aggregators
export { BaseAggregator, type AggregationConfig, type AggregatedMetric } from '../aggregators/base-aggregator';
export { TimeSeriesAggregator } from '../aggregators/time-series-aggregator';

// Analytics Engine
export { AnalyticsEngine } from '../analytics/analytics-engine';
export { TrendAnalyzer } from '../analytics/trend-analyzer';
export { AnomalyDetector } from '../analytics/anomaly-detector';
export { CostAnalyzer } from '../analytics/cost-analyzer';
