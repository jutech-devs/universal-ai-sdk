import { AIProvider, AIMessage, AIResponse, AIStreamChunk, AIConfig } from '../core/types';

export class GoogleProvider implements AIProvider {
  name = 'google';
  models = [
    'gemini-2.0-flash-exp',
    'gemini-1.5-pro-002',
    'gemini-1.5-pro',
    'gemini-1.5-flash-002',
    'gemini-1.5-flash',
    'gemini-1.5-flash-8b',
    'gemini-pro',
    'gemini-pro-vision',
    'gemini-ultra'
  ];

  async chat(messages: AIMessage[], config: AIConfig): Promise<AIResponse> {
    const contents = this.formatMessages(messages);
    
    const response = await fetch(`${config.baseURL || 'https://generativelanguage.googleapis.com'}/v1beta/models/${config.model}:generateContent?key=${config.apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents,
        generationConfig: {
          temperature: config.temperature || 0.7,
          maxOutputTokens: config.maxTokens,
          topP: config.topP,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Google API error: ${response.statusText}`);
    }

    const data = await response.json();
    return {
      content: data.candidates[0].content.parts[0].text,
      usage: data.usageMetadata ? {
        promptTokens: data.usageMetadata.promptTokenCount,
        completionTokens: data.usageMetadata.candidatesTokenCount,
        totalTokens: data.usageMetadata.totalTokenCount,
      } : undefined,
      model: config.model,
      finishReason: data.candidates[0].finishReason,
    };
  }

  async *stream(messages: AIMessage[], config: AIConfig): AsyncGenerator<AIStreamChunk> {
    const contents = this.formatMessages(messages);
    
    const response = await fetch(`${config.baseURL || 'https://generativelanguage.googleapis.com'}/v1beta/models/${config.model}:streamGenerateContent?key=${config.apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents,
        generationConfig: {
          temperature: config.temperature || 0.7,
          maxOutputTokens: config.maxTokens,
          topP: config.topP,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Google API error: ${response.statusText}`);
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
          if (line.trim()) {
            try {
              const parsed = JSON.parse(line);
              if (parsed.candidates && parsed.candidates[0].content) {
                const content = parsed.candidates[0].content.parts[0].text || '';
                const isFinished = parsed.candidates[0].finishReason;
                yield { content, done: !!isFinished };
                if (isFinished) return;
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

  private formatMessages(messages: AIMessage[]) {
    return messages.map(message => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content }],
    }));
  }
}