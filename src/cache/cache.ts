import { AIResponse } from '../core/types';

export class MemoryCache {
  private cache: Map<string, { value: AIResponse; timestamp: number; ttl: number }> = new Map();

  async get(key: string): Promise<AIResponse | null> {
    const entry = this.cache.get(key);
    if (!entry) return null;
    
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }
    
    return entry.value;
  }

  async set(key: string, value: AIResponse, ttl: number = 3600000): Promise<void> {
    this.cache.set(key, { value, timestamp: Date.now(), ttl });
  }

  async clear(): Promise<void> {
    this.cache.clear();
  }
}

export class AICache {
  private storage: MemoryCache;

  constructor(storage: MemoryCache = new MemoryCache()) {
    this.storage = storage;
  }

  generateKey(messages: any[], config: any): string {
    return JSON.stringify({ messages, config }).slice(0, 50);
  }

  async get(key: string): Promise<AIResponse | null> {
    return this.storage.get(key);
  }

  async set(key: string, response: AIResponse, ttl?: number): Promise<void> {
    return this.storage.set(key, response, ttl);
  }
}