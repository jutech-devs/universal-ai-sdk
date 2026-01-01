import { useState, useCallback, useRef } from 'react';
import { UniversalAI } from '../core/client';
import { AIMessage, AIResponse, UniversalAIConfig } from '../core/types';

export function useAIWithRetry(config: UniversalAIConfig & { maxRetries?: number }) {
  const [state, setState] = useState({
    isLoading: false,
    error: null as string | null,
    retryCount: 0,
  });

  const clientRef = useRef<UniversalAI>();
  if (!clientRef.current) {
    clientRef.current = new UniversalAI(config);
  }

  const chat = useCallback(async (messages: AIMessage[]): Promise<AIResponse> => {
    const maxRetries = config.maxRetries || 3;
    let attempt = 0;

    const attemptRequest = async (): Promise<AIResponse> => {
      setState(prev => ({ ...prev, isLoading: true, retryCount: attempt }));
      
      try {
        const response = await clientRef.current!.chat(messages);
        setState(prev => ({ ...prev, isLoading: false, error: null, retryCount: 0 }));
        return response;
      } catch (error) {
        if (attempt < maxRetries) {
          attempt++;
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
          return attemptRequest();
        }
        
        setState(prev => ({ 
          ...prev, 
          isLoading: false, 
          error: error instanceof Error ? error.message : 'Unknown error',
          retryCount: attempt 
        }));
        throw error;
      }
    };

    return attemptRequest();
  }, [config]);

  return { ...state, chat };
}

export function useAICostTracker() {
  const [costs, setCosts] = useState({
    totalCost: 0,
    tokensUsed: 0,
    requestCount: 0,
  });

  const trackUsage = useCallback((response: AIResponse) => {
    if (response.usage) {
      setCosts(prev => ({
        totalCost: prev.totalCost + (response.usage!.totalTokens * 0.001),
        tokensUsed: prev.tokensUsed + response.usage!.totalTokens,
        requestCount: prev.requestCount + 1,
      }));
    }
  }, []);

  const reset = useCallback(() => {
    setCosts({ totalCost: 0, tokensUsed: 0, requestCount: 0 });
  }, []);

  return { ...costs, trackUsage, reset };
}

export function useAIComparison(configs: UniversalAIConfig[]) {
  const [results, setResults] = useState<Array<{ config: UniversalAIConfig; response: AIResponse | null; error: string | null }>>([]);
  const [isLoading, setIsLoading] = useState(false);

  const clientsRef = useRef<UniversalAI[]>();
  if (!clientsRef.current) {
    clientsRef.current = configs.map(config => new UniversalAI(config));
  }

  const compare = useCallback(async (messages: AIMessage[]) => {
    setIsLoading(true);
    setResults([]);

    const promises = clientsRef.current!.map(async (client, index) => {
      try {
        const response = await client.chat(messages);
        return { config: configs[index], response, error: null };
      } catch (error) {
        return { 
          config: configs[index], 
          response: null, 
          error: error instanceof Error ? error.message : 'Unknown error' 
        };
      }
    });

    const results = await Promise.all(promises);
    setResults(results);
    setIsLoading(false);
  }, [configs]);

  return { results, isLoading, compare };
}