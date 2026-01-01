import { UniversalAI } from '../core/client';
import { AIMessage, UniversalAIConfig } from '../core/types';

export interface ReasoningStep {
  step: number;
  thought: string;
  reasoning: string;
  confidence: number;
  evidence: string[];
  nextSteps: string[];
}

export interface ReasoningConfig extends UniversalAIConfig {
  showThinking: boolean;
  reasoningDepth: 'shallow' | 'medium' | 'deep';
  maxSteps: number;
  confidenceThreshold: number;
}

export class AIReasoner {
  private client: UniversalAI;
  private config: ReasoningConfig;

  constructor(config: ReasoningConfig) {
    this.config = {
      ...config,
      maxSteps: config.maxSteps || 10,
      confidenceThreshold: config.confidenceThreshold || 0.8,
    };
    this.client = new UniversalAI(config);
  }

  async *think(problem: string): AsyncGenerator<ReasoningStep> {
    let currentStep = 1;
    let context = problem;
    let confidence = 0.5;

    while (currentStep <= this.config.maxSteps && confidence < this.config.confidenceThreshold) {
      const reasoningPrompt = this.buildReasoningPrompt(problem, context, currentStep);
      
      const messages: AIMessage[] = [
        { 
          role: 'system', 
          content: 'You are an advanced reasoning AI. Think step by step, show your reasoning process, and build upon previous thoughts.' 
        },
        { role: 'user', content: reasoningPrompt }
      ];

      const response = await this.client.chat(messages);
      
      // Parse reasoning response (simplified)
      const thought = this.extractThought(response.content);
      const reasoning = this.extractReasoning(response.content);
      const evidence = this.extractEvidence(response.content);
      const nextSteps = this.extractNextSteps(response.content);
      
      confidence = Math.min(0.95, confidence + (0.1 * currentStep));

      const step: ReasoningStep = {
        step: currentStep,
        thought,
        reasoning,
        confidence,
        evidence,
        nextSteps
      };

      yield step;

      context += `\n\nStep ${currentStep}: ${thought}\nReasoning: ${reasoning}`;
      currentStep++;

      // Add delay for realistic thinking simulation
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }

  async reason(problem: string): Promise<{
    solution: string;
    steps: ReasoningStep[];
    confidence: number;
    reasoning_chain: string[];
  }> {
    const steps: ReasoningStep[] = [];
    const reasoning_chain: string[] = [];

    for await (const step of this.think(problem)) {
      steps.push(step);
      reasoning_chain.push(`Step ${step.step}: ${step.thought}`);
    }

    const finalStep = steps[steps.length - 1];
    
    return {
      solution: finalStep?.thought || 'Unable to reach conclusion',
      steps,
      confidence: finalStep?.confidence || 0,
      reasoning_chain
    };
  }

  private buildReasoningPrompt(problem: string, context: string, step: number): string {
    const depthInstructions = {
      shallow: 'Provide a quick analysis',
      medium: 'Think through this carefully with 2-3 reasoning steps',
      deep: 'Analyze this deeply with detailed reasoning, considering multiple perspectives'
    };

    return `
Problem: ${problem}

Previous context: ${context}

Current step: ${step}

${depthInstructions[this.config.reasoningDepth]}

Format your response as:
THOUGHT: [Your main thought/insight]
REASONING: [Your reasoning process]
EVIDENCE: [Supporting evidence or facts]
NEXT: [What to consider next]
`;
  }

  private extractThought(content: string): string {
    const match = content.match(/THOUGHT:\s*(.+?)(?=\nREASONING:|$)/s);
    return match?.[1]?.trim() || content.slice(0, 100);
  }

  private extractReasoning(content: string): string {
    const match = content.match(/REASONING:\s*(.+?)(?=\nEVIDENCE:|$)/s);
    return match?.[1]?.trim() || 'Reasoning not provided';
  }

  private extractEvidence(content: string): string[] {
    const match = content.match(/EVIDENCE:\s*(.+?)(?=\nNEXT:|$)/s);
    const evidence = match?.[1]?.trim() || '';
    return evidence.split('\n').filter(e => e.trim()).slice(0, 3);
  }

  private extractNextSteps(content: string): string[] {
    const match = content.match(/NEXT:\s*(.+?)$/s);
    const next = match?.[1]?.trim() || '';
    return next.split('\n').filter(n => n.trim()).slice(0, 2);
  }
}