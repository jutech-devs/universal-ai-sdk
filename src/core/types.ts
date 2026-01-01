// Core AI types
export interface AIMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | AIContent[];
  id?: string;
  timestamp?: number;
  toolCalls?: AIToolCall[];
  toolCallId?: string;
}

export interface AIContent {
  type: 'text' | 'image' | 'audio' | 'video';
  data: string;
  mimeType?: string;
}

export interface AIToolCall {
  id: string;
  name: string;
  arguments: Record<string, any>;
}

export interface AITool {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
  handler: (params: any) => Promise<any>;
}

export interface AIStreamChunk {
  content: string;
  done: boolean;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface AIResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
  finishReason?: 'stop' | 'length' | 'content_filter';
}

export interface AIConfig {
  apiKey: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  stream?: boolean;
  baseURL?: string;
  tools?: AITool[];
  cache?: CacheConfig;
  retryConfig?: RetryConfig;
}

export interface CacheConfig {
  enabled: boolean;
  ttl: number;
  key?: string;
  storage?: 'memory' | 'redis' | 'custom';
}

export interface RetryConfig {
  maxRetries: number;
  backoff: 'linear' | 'exponential';
  baseDelay: number;
}

export interface AIEmbedding {
  vector: number[];
  text: string;
  metadata?: Record<string, any>;
}

export interface AIAnalytics {
  requestCount: number;
  totalTokens: number;
  totalCost: number;
  avgLatency: number;
  errorRate: number;
  modelUsage: Record<string, number>;
}

export interface AIProvider {
  name: string;
  chat(messages: AIMessage[], config: AIConfig): Promise<AIResponse>;
  stream(messages: AIMessage[], config: AIConfig): AsyncGenerator<AIStreamChunk>;
  models: string[];
}

export type AIProviderType = 'openai' | 'anthropic' | 'google' | 'cohere' | 'huggingface' | 'mistral' | 'perplexity' | 'together' | 'groq' | 'replicate' | 'fireworks' | 'deepseek' | 'xai';

export interface UniversalAIConfig {
  provider: AIProviderType;
  apiKey: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  stream?: boolean;
  baseURL?: string;
}