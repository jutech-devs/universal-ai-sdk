// Core classes
export { UniversalAI } from './core/client';
export type {
  AIMessage,
  AIContent,
  AIToolCall,
  AITool,
  AIResponse,
  AIStreamChunk,
  AIConfig,
  AIProvider,
  AIProviderType,
  UniversalAIConfig,
  CacheConfig,
  RetryConfig,
  AIEmbedding,
  AIAnalytics,
} from './core/types';

// Providers
export { OpenAIProvider } from './providers/openai';
export { AnthropicProvider } from './providers/anthropic';
export { GoogleProvider } from './providers/google';
export { CohereProvider } from './providers/cohere';
export { MistralProvider } from './providers/mistral';
export { GroqProvider } from './providers/groq';
export { XAIProvider } from './providers/xai';
export { DeepSeekProvider } from './providers/deepseek';

// React Hooks - Current Generation
export { useAI, useAIStream } from './hooks/use-ai';
export type { UseAIState } from './hooks/use-ai';
export {
  useAIWithRetry,
  useAICostTracker,
  useAIComparison,
} from './hooks/advanced-hooks';

// React Hooks - Next Generation (2026+)
export {
  useAIAgentTeam,
  useAIReasoner,
  useAutonomousCodeGen,
  useMultiModalAI,
  useMemoryAI,
  usePredictiveScaling,
  useEthicalAI,
  useQuantumAI,
} from './hooks/next-gen-hooks';

// Next-Gen AI Systems
export { AIAgentTeam, builtInAgents } from './agents/team';
export { AIReasoner } from './reasoning/reasoner';
export { AutonomousCodeAgent } from './autonomous/code-agent';
export { MultiModalAI } from './multimodal/fusion';
export { MemoryAI } from './memory/memory-ai';

// Advanced Features
export { ToolRegistry, builtInTools } from './tools/registry';
export { AICache, MemoryCache } from './cache/cache';
export { AIAnalyticsTracker } from './analytics/tracker';

// Utilities
export {
  createSystemMessage,
  createUserMessage,
  formatTokenUsage,
  estimateTokens,
  truncateMessage,
  getProviderModels,
} from './utils/helpers';