# Universal AI SDK - Advanced Features Guide

## 🚀 Enterprise-Grade AI SDK

Complete guide to all advanced features in the Universal AI SDK.

## 1. Function Calling & Tools

### Built-in Tools
```typescript
import { UniversalAI, ToolRegistry, builtInTools } from '@jutech-devs/universal-ai';

const registry = new ToolRegistry();
builtInTools.forEach(tool => registry.register(tool));

const ai = new UniversalAI({
  provider: 'openai',
  apiKey: 'your-key',
  model: 'gpt-4',
  tools: registry.getAll(),
});
```

### Custom Tools
```typescript
const customTool = {
  name: 'get_weather',
  description: 'Get current weather for a location',
  parameters: {
    type: 'object',
    properties: {
      location: { type: 'string', description: 'City name' },
    },
    required: ['location'],
  },
  handler: async ({ location }) => {
    // Your weather API call
    return { temperature: 22, condition: 'sunny' };
  },
};

registry.register(customTool);
```

## 2. Multi-Modal Support

### Image Input
```typescript
import { createUserMessage } from '@jutech-devs/universal-ai';

const message = createUserMessage([
  { type: 'text', data: 'What do you see in this image?' },
  { type: 'image', data: 'data:image/jpeg;base64,...', mimeType: 'image/jpeg' },
]);

const response = await ai.chat([message]);
```

### Audio Input
```typescript
const audioMessage = createUserMessage([
  { type: 'text', data: 'Transcribe this audio:' },
  { type: 'audio', data: 'data:audio/wav;base64,...', mimeType: 'audio/wav' },
]);
```

## 3. Advanced React Hooks

### Auto-Retry with Exponential Backoff
```tsx
import { useAIWithRetry } from '@jutech-devs/universal-ai';

function RetryComponent() {
  const { chat, isLoading, retryCount, error } = useAIWithRetry({
    provider: 'openai',
    apiKey: 'your-key',
    model: 'gpt-4',
    retryConfig: {
      maxRetries: 5,
      backoff: 'exponential',
      baseDelay: 1000,
    },
  });

  return (
    <div>
      {isLoading && <p>Loading... (Attempt: {retryCount + 1})</p>}
      {error && <p>Error: {error}</p>}
    </div>
  );
}
```

### Cost Tracking
```tsx
import { useAICostTracker } from '@jutech-devs/universal-ai';

function CostTracker() {
  const { totalCost, tokensUsed, requestCount, costByModel } = useAICostTracker();

  return (
    <div>
      <h3>Usage Analytics</h3>
      <p>Total Cost: ${totalCost.toFixed(4)}</p>
      <p>Tokens Used: {tokensUsed.toLocaleString()}</p>
      <p>Requests: {requestCount}</p>
      <div>
        <h4>Cost by Model:</h4>
        {Object.entries(costByModel).map(([model, cost]) => (
          <p key={model}>{model}: ${cost.toFixed(4)}</p>
        ))}
      </div>
    </div>
  );
}
```

### A/B Testing
```tsx
import { useAIComparison } from '@jutech-devs/universal-ai';

function AIComparison() {
  const { results, isLoading, compare } = useAIComparison([
    { provider: 'openai', apiKey: 'key1', model: 'gpt-4' },
    { provider: 'anthropic', apiKey: 'key2', model: 'claude-3-5-sonnet-20241022' },
    { provider: 'google', apiKey: 'key3', model: 'gemini-1.5-pro' },
  ]);

  const handleCompare = () => {
    compare([{ role: 'user', content: 'Explain quantum computing' }]);
  };

  return (
    <div>
      <button onClick={handleCompare} disabled={isLoading}>
        Compare Models
      </button>
      {results.map((result, index) => (
        <div key={index}>
          <h4>{result.config.model}</h4>
          <p>{result.response?.content || result.error}</p>
        </div>
      ))}
    </div>
  );
}
```

### Caching
```tsx
import { useAIWithCache } from '@jutech-devs/universal-ai';

function CachedAI() {
  const { chat, isLoading, cacheHit } = useAIWithCache({
    provider: 'openai',
    apiKey: 'your-key',
    model: 'gpt-4',
    cache: { enabled: true, ttl: 3600000 }, // 1 hour
  });

  return (
    <div>
      {cacheHit && <p>✅ Response from cache</p>}
      {isLoading && <p>Loading...</p>}
    </div>
  );
}
```

## 4. Embeddings & Vector Search

### Basic Usage
```typescript
import { EmbeddingProvider, VectorStore, SemanticSearch } from '@jutech-devs/universal-ai';

const embeddingProvider = new EmbeddingProvider('your-openai-key');
const search = new SemanticSearch(embeddingProvider);

// Index documents
await search.indexDocuments([
  { text: 'The cat sat on the mat', metadata: { category: 'animals' } },
  { text: 'Python is a programming language', metadata: { category: 'tech' } },
  { text: 'Machine learning is fascinating', metadata: { category: 'ai' } },
]);

// Search
const results = await search.search('feline animals', 5, 0.7);
console.log(results); // [{ text: 'The cat sat on the mat', similarity: 0.85, ... }]
```

## 5. Prompt Templates & Chains

### Templates
```typescript
import { PromptTemplate, builtInTemplates } from '@jutech-devs/universal-ai';

// Built-in template
const translation = builtInTemplates.format('translate', {
  sourceLanguage: 'English',
  targetLanguage: 'Spanish',
  text: 'Hello world',
});

// Custom template
const customTemplate = new PromptTemplate(
  'You are a {role}. Please {task} the following: {content}'
);

const prompt = customTemplate.format({
  role: 'senior developer',
  task: 'review',
  content: 'function add(a, b) { return a + b; }',
});
```

### AI Chains
```typescript
import { AIChain } from '@jutech-devs/universal-ai';

const chain = new AIChain({
  provider: 'openai',
  apiKey: 'your-key',
  model: 'gpt-4',
});

chain
  .step('summarize', 'Summarize this text in 2 sentences: {input}')
  .step('translate', 'Translate to Spanish: {input}', { model: 'gpt-3.5-turbo' })
  .step('sentiment', 'Analyze sentiment: {input}');

const result = await chain.execute('Long article text here...');
console.log(result.finalOutput);
console.log(result.steps); // Detailed step results
```

## 6. Caching & Performance

### Memory Cache
```typescript
import { AICache, MemoryCache } from '@jutech-devs/universal-ai';

const cache = new AICache(new MemoryCache());
const ai = new UniversalAI({
  provider: 'openai',
  apiKey: 'your-key',
  model: 'gpt-4',
  cache: { enabled: true, ttl: 3600000 },
});
```

### Request Batching
```typescript
import { AIBatcher } from '@jutech-devs/universal-ai';

const batcher = new AIBatcher(ai, { batchSize: 10, delay: 100 });

// Multiple requests will be batched automatically
const responses = await Promise.all([
  batcher.request([{ role: 'user', content: 'Hello 1' }]),
  batcher.request([{ role: 'user', content: 'Hello 2' }]),
  batcher.request([{ role: 'user', content: 'Hello 3' }]),
]);
```

## 7. Analytics & Monitoring

### Usage Analytics
```tsx
import { useAIAnalytics } from '@jutech-devs/universal-ai';

function Analytics() {
  const { 
    requestCount, 
    totalTokens, 
    totalCost, 
    avgLatency, 
    errorRate,
    modelUsage,
    refresh 
  } = useAIAnalytics();

  return (
    <div>
      <h3>AI Usage Analytics</h3>
      <div>Requests: {requestCount}</div>
      <div>Tokens: {totalTokens.toLocaleString()}</div>
      <div>Cost: ${totalCost.toFixed(4)}</div>
      <div>Avg Latency: {avgLatency.toFixed(0)}ms</div>
      <div>Error Rate: {(errorRate * 100).toFixed(1)}%</div>
      
      <h4>Model Usage:</h4>
      {Object.entries(modelUsage).map(([model, count]) => (
        <div key={model}>{model}: {count} requests</div>
      ))}
      
      <button onClick={refresh}>Refresh</button>
    </div>
  );
}
```

### Export Reports
```typescript
import { AIAnalyticsTracker } from '@jutech-devs/universal-ai';

const tracker = new AIAnalyticsTracker();
// ... track usage ...

const report = tracker.exportReport();
console.log(report); // JSON report with all metrics
```

## 8. Complete Example

```tsx
import React from 'react';
import {
  UniversalAI,
  useAIWithRetry,
  useAICostTracker,
  useAIAnalytics,
  ToolRegistry,
  builtInTools,
  AIChain,
  SemanticSearch,
  EmbeddingProvider,
} from '@jutech-devs/universal-ai';

function AdvancedAIApp() {
  const costTracker = useAICostTracker();
  const analytics = useAIAnalytics();
  
  const { chat, isLoading, retryCount } = useAIWithRetry({
    provider: 'openai',
    apiKey: process.env.REACT_APP_OPENAI_KEY!,
    model: 'gpt-4',
    retryConfig: { maxRetries: 3, backoff: 'exponential', baseDelay: 1000 },
    cache: { enabled: true, ttl: 3600000 },
  });

  return (
    <div>
      <h1>Advanced AI SDK Demo</h1>
      
      {/* Cost Tracking */}
      <div>
        <h3>Cost Tracking</h3>
        <p>Total: ${costTracker.totalCost.toFixed(4)}</p>
        <p>Tokens: {costTracker.tokensUsed.toLocaleString()}</p>
      </div>

      {/* Analytics */}
      <div>
        <h3>Analytics</h3>
        <p>Requests: {analytics.requestCount}</p>
        <p>Avg Latency: {analytics.avgLatency.toFixed(0)}ms</p>
        <p>Error Rate: {(analytics.errorRate * 100).toFixed(1)}%</p>
      </div>

      {/* Status */}
      <div>
        {isLoading && <p>Loading... (Retry: {retryCount})</p>}
      </div>
    </div>
  );
}

export default AdvancedAIApp;
```

## 🎯 Key Benefits

- **65+ AI Models** across 8 providers
- **Function Calling** with built-in and custom tools
- **Multi-Modal** support (text, image, audio)
- **Advanced Caching** with TTL and storage options
- **Request Batching** for performance optimization
- **Cost Tracking** with detailed analytics
- **A/B Testing** between models and providers
- **Retry Logic** with exponential backoff
- **Prompt Templates** and AI chains
- **Vector Search** and embeddings
- **Real-time Analytics** and monitoring

This makes it the most comprehensive AI SDK available for production applications!