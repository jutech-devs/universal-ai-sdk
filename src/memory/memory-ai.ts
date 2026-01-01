import { UniversalAI } from '../core/client';
import { AIMessage, UniversalAIConfig } from '../core/types';

export interface MemoryEntry {
  id: string;
  content: string;
  context: string;
  timestamp: number;
  importance: number;
  tags: string[];
  embedding?: number[];
}

export interface MemoryConfig extends UniversalAIConfig {
  storage: 'memory' | 'persistent' | 'distributed';
  retention: 'session' | 'infinite' | number; // number = days
  context: 'local' | 'global' | 'shared';
  maxMemories?: number;
}

export class MemoryAI {
  private client: UniversalAI;
  private config: MemoryConfig;
  private memories: Map<string, MemoryEntry> = new Map();
  private conversationHistory: AIMessage[] = [];
  private contextWindow: number = 10;

  constructor(config: MemoryConfig) {
    this.config = {
      maxMemories: 1000,
      ...config
    };
    this.client = new UniversalAI(config);
    this.loadMemories();
  }

  async chat(message: string, context?: string): Promise<string> {
    // Add user message to history
    const userMessage: AIMessage = {
      role: 'user',
      content: message,
      timestamp: Date.now()
    };
    this.conversationHistory.push(userMessage);

    // Retrieve relevant memories
    const relevantMemories = await this.retrieveRelevantMemories(message, context);
    
    // Build context-aware prompt
    const contextualPrompt = this.buildContextualPrompt(message, relevantMemories);
    
    // Get AI response
    const messages: AIMessage[] = [
      {
        role: 'system',
        content: 'You are an AI with persistent memory. Use your memories and context to provide personalized, contextual responses.'
      },
      ...this.getRecentHistory(),
      {
        role: 'user',
        content: contextualPrompt
      }
    ];

    const response = await this.client.chat(messages);
    
    // Add AI response to history
    const aiMessage: AIMessage = {
      role: 'assistant',
      content: response.content,
      timestamp: Date.now()
    };
    this.conversationHistory.push(aiMessage);

    // Store important information in memory
    await this.storeMemory(message, response.content, context);
    
    return response.content;
  }

  async storeMemory(input: string, output: string, context?: string): Promise<void> {
    const importance = await this.calculateImportance(input, output);
    
    if (importance > 0.3) { // Only store moderately important memories
      const memory: MemoryEntry = {
        id: this.generateId(),
        content: `User: ${input}\nAI: ${output}`,
        context: context || 'general',
        timestamp: Date.now(),
        importance,
        tags: await this.extractTags(input + ' ' + output),
        embedding: await this.generateEmbedding(input + ' ' + output)
      };

      this.memories.set(memory.id, memory);
      
      // Cleanup old memories if needed
      if (this.memories.size > this.config.maxMemories!) {
        this.cleanupMemories();
      }
      
      this.saveMemories();
    }
  }

  async retrieveRelevantMemories(query: string, context?: string, limit: number = 5): Promise<MemoryEntry[]> {
    const queryEmbedding = await this.generateEmbedding(query);
    const memories = Array.from(this.memories.values());
    
    // Filter by context if provided
    const contextFiltered = context 
      ? memories.filter(m => m.context === context || m.context === 'global')
      : memories;
    
    // Calculate similarity scores
    const scored = contextFiltered.map(memory => ({
      memory,
      score: this.calculateSimilarity(queryEmbedding, memory.embedding || []) * memory.importance
    }));
    
    // Sort by relevance and return top results
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(item => item.memory);
  }

  async forgetMemory(id: string): Promise<void> {
    this.memories.delete(id);
    this.saveMemories();
  }

  async updateMemoryImportance(id: string, importance: number): Promise<void> {
    const memory = this.memories.get(id);
    if (memory) {
      memory.importance = importance;
      this.memories.set(id, memory);
      this.saveMemories();
    }
  }

  getMemoryStats(): {
    totalMemories: number;
    averageImportance: number;
    oldestMemory: number;
    newestMemory: number;
    contextBreakdown: Record<string, number>;
  } {
    const memories = Array.from(this.memories.values());
    
    return {
      totalMemories: memories.length,
      averageImportance: memories.reduce((sum, m) => sum + m.importance, 0) / memories.length || 0,
      oldestMemory: Math.min(...memories.map(m => m.timestamp)),
      newestMemory: Math.max(...memories.map(m => m.timestamp)),
      contextBreakdown: memories.reduce((acc, m) => {
        acc[m.context] = (acc[m.context] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    };
  }

  private buildContextualPrompt(message: string, memories: MemoryEntry[]): string {
    if (memories.length === 0) return message;
    
    const memoryContext = memories
      .map(m => `[Memory from ${new Date(m.timestamp).toLocaleDateString()}]: ${m.content}`)
      .join('\n\n');
    
    return `Based on our previous conversations and your memories:

${memoryContext}

Current message: ${message}

Please respond considering our history and context.`;
  }

  private getRecentHistory(): AIMessage[] {
    return this.conversationHistory.slice(-this.contextWindow);
  }

  private async calculateImportance(input: string, output: string): Promise<number> {
    // Simple heuristic - could be enhanced with ML model
    const factors = {
      length: Math.min(1, (input.length + output.length) / 500),
      questions: (input.match(/\?/g) || []).length * 0.1,
      personal: (input.toLowerCase().match(/\b(i|my|me|personal|remember)\b/g) || []).length * 0.2,
      emotional: (output.toLowerCase().match(/\b(sorry|excited|happy|sad|frustrated)\b/g) || []).length * 0.15
    };
    
    return Math.min(1, Object.values(factors).reduce((sum, val) => sum + val, 0.3));
  }

  private async extractTags(text: string): Promise<string[]> {
    // Simple keyword extraction - could be enhanced with NLP
    const words = text.toLowerCase().match(/\b\w{4,}\b/g) || [];
    const frequency = words.reduce((acc, word) => {
      acc[word] = (acc[word] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return Object.entries(frequency)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([word]) => word);
  }

  private async generateEmbedding(text: string): Promise<number[]> {
    // Simplified embedding - in production, use proper embedding model
    const words = text.toLowerCase().split(/\s+/);
    const embedding = new Array(384).fill(0);
    
    words.forEach((word, i) => {
      const hash = this.simpleHash(word);
      embedding[hash % 384] += 1;
    });
    
    // Normalize
    const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
    return embedding.map(val => val / (magnitude || 1));
  }

  private calculateSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0;
    
    const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
    const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
    const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
    
    return dotProduct / (magnitudeA * magnitudeB || 1);
  }

  private simpleHash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  private cleanupMemories(): void {
    const memories = Array.from(this.memories.entries());
    
    // Sort by importance and age (lower importance and older = more likely to be removed)
    memories.sort(([,a], [,b]) => {
      const scoreA = a.importance * (1 - (Date.now() - a.timestamp) / (365 * 24 * 60 * 60 * 1000));
      const scoreB = b.importance * (1 - (Date.now() - b.timestamp) / (365 * 24 * 60 * 60 * 1000));
      return scoreA - scoreB;
    });
    
    // Remove bottom 10%
    const toRemove = Math.floor(memories.length * 0.1);
    for (let i = 0; i < toRemove; i++) {
      this.memories.delete(memories[i][0]);
    }
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  private loadMemories(): void {
    // In production, load from persistent storage
    if (this.config.storage === 'persistent') {
      // Load from database/file system
    }
  }

  private saveMemories(): void {
    // In production, save to persistent storage
    if (this.config.storage === 'persistent') {
      // Save to database/file system
    }
  }
}