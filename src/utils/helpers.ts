import { AIMessage, AIContent } from '../core/types';

export function createSystemMessage(content: string | AIContent[]): AIMessage {
  return {
    role: 'system',
    content,
    id: Math.random().toString(36),
    timestamp: Date.now(),
  };
}

export function createUserMessage(content: string | AIContent[]): AIMessage {
  return {
    role: 'user',
    content,
    id: Math.random().toString(36),
    timestamp: Date.now(),
  };
}

export function createToolMessage(toolCallId: string, content: string): AIMessage {
  return {
    role: 'tool',
    content,
    toolCallId,
    id: Math.random().toString(36),
    timestamp: Date.now(),
  };
}

export function formatTokenUsage(usage?: { promptTokens: number; completionTokens: number; totalTokens: number }) {
  if (!usage) return 'No usage data';
  return `Tokens: ${usage.totalTokens} (${usage.promptTokens} prompt + ${usage.completionTokens} completion)`;
}

export function estimateTokens(text: string): number {
  // Rough estimation: ~4 characters per token
  return Math.ceil(text.length / 4);
}

export function truncateMessage(content: string, maxTokens: number): string {
  const estimatedTokens = estimateTokens(content);
  if (estimatedTokens <= maxTokens) return content;
  
  const maxChars = maxTokens * 4;
  return content.slice(0, maxChars) + '...';
}

export function getProviderModels(provider: string): string[] {
  const models: Record<string, string[]> = {
    openai: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-4', 'gpt-3.5-turbo', 'o1-preview', 'o1-mini'],
    anthropic: ['claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022', 'claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307'],
    google: ['gemini-2.0-flash-exp', 'gemini-1.5-pro-002', 'gemini-1.5-pro', 'gemini-1.5-flash-002', 'gemini-1.5-flash'],
    cohere: ['command-r-plus', 'command-r', 'command', 'command-light'],
    mistral: ['mistral-large-latest', 'mistral-medium-latest', 'mistral-small-latest', 'open-mixtral-8x22b', 'codestral-latest'],
    groq: ['llama-3.3-70b-versatile', 'llama-3.2-90b-text-preview', 'llama-3.1-70b-versatile', 'mixtral-8x7b-32768'],
    xai: ['grok-beta', 'grok-vision-beta'],
    deepseek: ['deepseek-chat', 'deepseek-coder', 'deepseek-reasoner'],
  };
  
  return models[provider] || [];
}