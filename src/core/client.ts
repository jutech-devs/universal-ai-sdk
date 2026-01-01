import { AIMessage, AIResponse, AIStreamChunk, UniversalAIConfig, AIProvider } from './types';
import { OpenAIProvider } from '../providers/openai';
import { AnthropicProvider } from '../providers/anthropic';
import { GoogleProvider } from '../providers/google';
import { CohereProvider } from '../providers/cohere';
import { MistralProvider } from '../providers/mistral';
import { GroqProvider } from '../providers/groq';
import { XAIProvider } from '../providers/xai';
import { DeepSeekProvider } from '../providers/deepseek';

export class UniversalAI {
  private provider: AIProvider;
  private config: UniversalAIConfig;

  constructor(config: UniversalAIConfig) {
    this.config = config;
    this.provider = this.createProvider(config);
  }

  private createProvider(config: UniversalAIConfig): AIProvider {
    switch (config.provider) {
      case 'openai':
        return new OpenAIProvider();
      case 'anthropic':
        return new AnthropicProvider();
      case 'google':
        return new GoogleProvider();
      case 'cohere':
        return new CohereProvider();
      case 'mistral':
        return new MistralProvider();
      case 'groq':
        return new GroqProvider();
      case 'xai':
        return new XAIProvider();
      case 'deepseek':
        return new DeepSeekProvider();
      default:
        throw new Error(`Unsupported provider: ${config.provider}`);
    }
  }

  async chat(messages: AIMessage[]): Promise<AIResponse> {
    return this.provider.chat(messages, this.config);
  }

  async *stream(messages: AIMessage[]): AsyncGenerator<AIStreamChunk> {
    yield* this.provider.stream(messages, this.config);
  }

  getModels(): string[] {
    return this.provider.models;
  }

  updateConfig(newConfig: Partial<UniversalAIConfig>): void {
    this.config = { ...this.config, ...newConfig };
    if (newConfig.provider && newConfig.provider !== this.config.provider) {
      this.provider = this.createProvider(this.config);
    }
  }
}