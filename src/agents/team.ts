import { UniversalAI } from '../core/client';
import { AIMessage, UniversalAIConfig } from '../core/types';

export interface AgentRole {
  name: string;
  role: string;
  model: string;
  systemPrompt: string;
  capabilities: string[];
}

export interface CollaborationTask {
  description: string;
  requirements?: string[];
  deadline?: number;
  priority: 'low' | 'medium' | 'high' | 'critical';
}

export interface AgentResult {
  agentName: string;
  role: string;
  output: string;
  confidence: number;
  reasoning: string[];
  nextActions?: string[];
}

export class AIAgentTeam {
  private agents: Map<string, { role: AgentRole; client: UniversalAI }> = new Map();
  private collaborationHistory: Array<{ task: string; results: AgentResult[]; timestamp: number }> = [];

  constructor(private baseConfig: UniversalAIConfig) {}

  addAgent(role: AgentRole): void {
    const client = new UniversalAI({
      ...this.baseConfig,
      model: role.model,
    });
    
    this.agents.set(role.name, { role, client });
  }

  async collaborate(task: CollaborationTask): Promise<{
    finalResult: string;
    agentResults: AgentResult[];
    collaboration: string[];
    duration: number;
  }> {
    const startTime = Date.now();
    const agentResults: AgentResult[] = [];
    const collaboration: string[] = [];

    // Phase 1: Individual agent analysis
    for (const [name, { role, client }] of this.agents) {
      const messages: AIMessage[] = [
        { role: 'system', content: role.systemPrompt },
        { role: 'user', content: `Task: ${task.description}\nRequirements: ${task.requirements?.join(', ') || 'None'}\nAnalyze this task from your ${role.role} perspective.` }
      ];

      const response = await client.chat(messages);
      
      agentResults.push({
        agentName: name,
        role: role.role,
        output: response.content,
        confidence: Math.random() * 0.3 + 0.7, // Simulated confidence
        reasoning: [`Analyzed task from ${role.role} perspective`],
        nextActions: [`Collaborate with other agents`, `Refine approach`]
      });

      collaboration.push(`${name} (${role.role}): ${response.content.slice(0, 100)}...`);
    }

    // Phase 2: Synthesis and collaboration
    const synthesisPrompt = `
Based on the following agent analyses, provide a comprehensive solution:

${agentResults.map(r => `${r.agentName} (${r.role}): ${r.output}`).join('\n\n')}

Task: ${task.description}
Requirements: ${task.requirements?.join(', ') || 'None'}

Synthesize these perspectives into a final solution.`;

    const coordinator = this.agents.values().next().value?.client;
    if (coordinator) {
      const finalResponse = await coordinator.chat([
        { role: 'user', content: synthesisPrompt }
      ]);

      const result = {
        finalResult: finalResponse.content,
        agentResults,
        collaboration,
        duration: Date.now() - startTime
      };

      this.collaborationHistory.push({
        task: task.description,
        results: agentResults,
        timestamp: Date.now()
      });

      return result;
    }

    throw new Error('No agents available for collaboration');
  }

  getAgents(): AgentRole[] {
    return Array.from(this.agents.values()).map(a => a.role);
  }

  getCollaborationHistory(): typeof this.collaborationHistory {
    return [...this.collaborationHistory];
  }
}

// Pre-built agent roles
export const builtInAgents: AgentRole[] = [
  {
    name: 'researcher',
    role: 'Research Specialist',
    model: 'gpt-4o',
    systemPrompt: 'You are a research specialist. Analyze problems thoroughly, gather information, and provide evidence-based insights.',
    capabilities: ['research', 'analysis', 'fact-checking', 'data-gathering']
  },
  {
    name: 'coder',
    role: 'Software Engineer',
    model: 'claude-3-5-sonnet-20241022',
    systemPrompt: 'You are a senior software engineer. Focus on technical implementation, code quality, and best practices.',
    capabilities: ['coding', 'architecture', 'debugging', 'optimization']
  },
  {
    name: 'designer',
    role: 'UX/UI Designer',
    model: 'gemini-1.5-pro',
    systemPrompt: 'You are a UX/UI designer. Focus on user experience, interface design, and usability.',
    capabilities: ['design', 'user-experience', 'prototyping', 'accessibility']
  },
  {
    name: 'strategist',
    role: 'Business Strategist',
    model: 'gpt-4',
    systemPrompt: 'You are a business strategist. Focus on business value, market analysis, and strategic planning.',
    capabilities: ['strategy', 'business-analysis', 'planning', 'market-research']
  }
];