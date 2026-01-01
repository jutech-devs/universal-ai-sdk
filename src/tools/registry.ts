import { AITool } from '../core/types';

export class ToolRegistry {
  private tools: Map<string, AITool> = new Map();

  register(tool: AITool): void {
    this.tools.set(tool.name, tool);
  }

  get(name: string): AITool | undefined {
    return this.tools.get(name);
  }

  getAll(): AITool[] {
    return Array.from(this.tools.values());
  }
}

export const builtInTools: AITool[] = [
  {
    name: 'get_time',
    description: 'Get current time',
    parameters: { type: 'object', properties: {} },
    handler: async () => new Date().toISOString(),
  },
];