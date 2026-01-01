import { AIProvider, AIMessage, AIResponse, AIStreamChunk, AIConfig } from '../core/types';

export class CohereProvider implements AIProvider {
  name = 'cohere';
  models = [
    'command-r-plus',
    'command-r',
    'command',
    'command-nightly',
    'command-light',
    'command-light-nightly'
  ];

  async chat(messages: AIMessage[], config: AIConfig): Promise<AIResponse> {
    const response = await fetch(`${config.baseURL || 'https://api.cohere.ai'}/v1/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        message: messages[messages.length - 1].content,
        chat_history: messages.slice(0, -1).map(m => ({
          role: m.role === 'assistant' ? 'CHATBOT' : 'USER',
          message: m.content,
        })),
        temperature: config.temperature || 0.7,
        max_tokens: config.maxTokens,
        p: config.topP,
        stream: false,
      }),
    });

    if (!response.ok) {
      throw new Error(`Cohere API error: ${response.statusText}`);
    }

    const data = await response.json();
    return {
      content: data.text,
      usage: data.meta?.tokens ? {
        promptTokens: data.meta.tokens.input_tokens,
        completionTokens: data.meta.tokens.output_tokens,
        totalTokens: data.meta.tokens.input_tokens + data.meta.tokens.output_tokens,
      } : undefined,
      model: config.model,
      finishReason: data.finish_reason,
    };
  }

  async *stream(messages: AIMessage[], config: AIConfig): AsyncGenerator<AIStreamChunk> {
    const response = await fetch(`${config.baseURL || 'https://api.cohere.ai'}/v1/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        message: messages[messages.length - 1].content,
        chat_history: messages.slice(0, -1).map(m => ({
          role: m.role === 'assistant' ? 'CHATBOT' : 'USER',
          message: m.content,
        })),
        temperature: config.temperature || 0.7,
        max_tokens: config.maxTokens,
        p: config.topP,
        stream: true,
      }),
    });

    if (!response.ok) {
      throw new Error(`Cohere API error: ${response.statusText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response body');

    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            try {
              const parsed = JSON.parse(data);
              if (parsed.event_type === 'text-generation') {
                yield { content: parsed.text, done: false };
              } else if (parsed.event_type === 'stream-end') {
                yield { content: '', done: true };
                return;
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }
}