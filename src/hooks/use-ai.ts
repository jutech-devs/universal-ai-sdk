import { useState, useCallback, useRef } from 'react';
import { UniversalAI } from '../core/client';
import { AIMessage, AIResponse, UniversalAIConfig } from '../core/types';

export interface UseAIState {
  messages: AIMessage[];
  isLoading: boolean;
  error: string | null;
  response: AIResponse | null;
}

export function useAI(config: UniversalAIConfig) {
  const [state, setState] = useState<UseAIState>({
    messages: [],
    isLoading: false,
    error: null,
    response: null,
  });

  const clientRef = useRef<UniversalAI>();
  if (!clientRef.current) {
    clientRef.current = new UniversalAI(config);
  }

  const sendMessage = useCallback(async (content: string, role: 'user' | 'system' = 'user') => {
    const newMessage: AIMessage = {
      role,
      content,
      id: Math.random().toString(36),
      timestamp: Date.now(),
    };

    const updatedMessages = [...state.messages, newMessage];
    setState(prev => ({
      ...prev,
      messages: updatedMessages,
      isLoading: true,
      error: null,
    }));

    try {
      const response = await clientRef.current!.chat(updatedMessages);
      const assistantMessage: AIMessage = {
        role: 'assistant',
        content: response.content,
        id: Math.random().toString(36),
        timestamp: Date.now(),
      };

      setState(prev => ({
        ...prev,
        messages: [...updatedMessages, assistantMessage],
        isLoading: false,
        response,
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }));
    }
  }, [state.messages]);

  const clearMessages = useCallback(() => {
    setState({
      messages: [],
      isLoading: false,
      error: null,
      response: null,
    });
  }, []);

  const updateConfig = useCallback((newConfig: Partial<UniversalAIConfig>) => {
    clientRef.current!.updateConfig(newConfig);
  }, []);

  return {
    ...state,
    sendMessage,
    clearMessages,
    updateConfig,
    models: clientRef.current.getModels(),
  };
}

export function useAIStream(config: UniversalAIConfig) {
  const [state, setState] = useState<UseAIState & { streamingContent: string }>({
    messages: [],
    isLoading: false,
    error: null,
    response: null,
    streamingContent: '',
  });

  const clientRef = useRef<UniversalAI>();
  if (!clientRef.current) {
    clientRef.current = new UniversalAI(config);
  }

  const sendMessage = useCallback(async (content: string, role: 'user' | 'system' = 'user') => {
    const newMessage: AIMessage = {
      role,
      content,
      id: Math.random().toString(36),
      timestamp: Date.now(),
    };

    const updatedMessages = [...state.messages, newMessage];
    setState(prev => ({
      ...prev,
      messages: updatedMessages,
      isLoading: true,
      error: null,
      streamingContent: '',
    }));

    try {
      let fullContent = '';
      for await (const chunk of clientRef.current!.stream(updatedMessages)) {
        if (!chunk.done) {
          fullContent += chunk.content;
          setState(prev => ({
            ...prev,
            streamingContent: fullContent,
          }));
        } else {
          const assistantMessage: AIMessage = {
            role: 'assistant',
            content: fullContent,
            id: Math.random().toString(36),
            timestamp: Date.now(),
          };

          setState(prev => ({
            ...prev,
            messages: [...updatedMessages, assistantMessage],
            isLoading: false,
            streamingContent: '',
            response: {
              content: fullContent,
              model: config.model,
              usage: chunk.usage,
            },
          }));
        }
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        streamingContent: '',
      }));
    }
  }, [state.messages, config.model]);

  const clearMessages = useCallback(() => {
    setState({
      messages: [],
      isLoading: false,
      error: null,
      response: null,
      streamingContent: '',
    });
  }, []);

  return {
    ...state,
    sendMessage,
    clearMessages,
    models: clientRef.current.getModels(),
  };
}