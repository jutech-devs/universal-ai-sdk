import { UniversalAI } from '../core/client';
import { AIMessage, UniversalAIConfig } from '../core/types';

export interface CodeProject {
  name: string;
  description: string;
  requirements: string[];
  languages: string[];
  framework?: string;
  database?: string;
  deployment?: string;
}

export interface GeneratedFile {
  path: string;
  content: string;
  language: string;
  type: 'component' | 'service' | 'config' | 'test' | 'documentation';
}

export interface CodeGenResult {
  project: CodeProject;
  files: GeneratedFile[];
  tests: GeneratedFile[];
  documentation: string;
  deploymentInstructions: string;
  estimatedTime: number;
}

export class AutonomousCodeAgent {
  private client: UniversalAI;
  private supportedLanguages: string[];
  private capabilities: {
    testing: boolean;
    deployment: boolean;
    documentation: boolean;
  };

  constructor(config: UniversalAIConfig & {
    languages?: string[];
    testing?: boolean;
    deployment?: boolean;
    documentation?: boolean;
  }) {
    this.client = new UniversalAI(config);
    this.supportedLanguages = config.languages || ['typescript', 'python', 'javascript'];
    this.capabilities = {
      testing: config.testing ?? true,
      deployment: config.deployment ?? false,
      documentation: config.documentation ?? true,
    };
  }

  async buildApp(project: CodeProject): Promise<CodeGenResult> {
    const startTime = Date.now();

    // Phase 1: Architecture Planning
    const architecture = await this.planArchitecture(project);
    
    // Phase 2: Code Generation
    const files = await this.generateCode(project, architecture);
    
    // Phase 3: Test Generation
    const tests = this.capabilities.testing ? await this.generateTests(project, files) : [];
    
    // Phase 4: Documentation
    const documentation = this.capabilities.documentation ? await this.generateDocumentation(project, files) : '';
    
    // Phase 5: Deployment Instructions
    const deploymentInstructions = this.capabilities.deployment ? await this.generateDeployment(project) : '';

    return {
      project,
      files,
      tests,
      documentation,
      deploymentInstructions,
      estimatedTime: Date.now() - startTime
    };
  }

  private async planArchitecture(project: CodeProject): Promise<string> {
    const messages: AIMessage[] = [
      {
        role: 'system',
        content: 'You are a senior software architect. Plan the technical architecture for applications.'
      },
      {
        role: 'user',
        content: `Plan the architecture for: ${project.description}
Requirements: ${project.requirements.join(', ')}
Languages: ${project.languages.join(', ')}
Framework: ${project.framework || 'Choose best fit'}

Provide a detailed architecture plan including:
- Project structure
- Key components
- Data flow
- Technology choices`
      }
    ];

    const response = await this.client.chat(messages);
    return response.content;
  }

  private async generateCode(project: CodeProject, architecture: string): Promise<GeneratedFile[]> {
    const files: GeneratedFile[] = [];
    
    // Generate main application files
    const coreFiles = await this.generateCoreFiles(project, architecture);
    files.push(...coreFiles);

    // Generate configuration files
    const configFiles = await this.generateConfigFiles(project);
    files.push(...configFiles);

    return files;
  }

  private async generateCoreFiles(project: CodeProject, architecture: string): Promise<GeneratedFile[]> {
    const primaryLanguage = project.languages[0];
    const files: GeneratedFile[] = [];

    // Generate based on project type
    if (project.requirements.includes('web-app') || project.framework?.includes('react')) {
      files.push(...await this.generateReactApp(project, architecture));
    } else if (project.requirements.includes('api') || project.requirements.includes('backend')) {
      files.push(...await this.generateAPIService(project, architecture));
    }

    return files;
  }

  private async generateReactApp(project: CodeProject, architecture: string): Promise<GeneratedFile[]> {
    const appCode = await this.generateFileContent(
      'React App Component',
      `Generate a React application for: ${project.description}
Architecture: ${architecture}
Requirements: ${project.requirements.join(', ')}`
    );

    return [
      {
        path: 'src/App.tsx',
        content: appCode,
        language: 'typescript',
        type: 'component'
      },
      {
        path: 'src/index.tsx',
        content: this.generateReactIndex(),
        language: 'typescript',
        type: 'component'
      }
    ];
  }

  private async generateAPIService(project: CodeProject, architecture: string): Promise<GeneratedFile[]> {
    const serviceCode = await this.generateFileContent(
      'API Service',
      `Generate an API service for: ${project.description}
Architecture: ${architecture}
Requirements: ${project.requirements.join(', ')}`
    );

    return [
      {
        path: 'src/server.ts',
        content: serviceCode,
        language: 'typescript',
        type: 'service'
      }
    ];
  }

  private async generateConfigFiles(project: CodeProject): Promise<GeneratedFile[]> {
    const files: GeneratedFile[] = [];

    // Package.json
    files.push({
      path: 'package.json',
      content: this.generatePackageJson(project),
      language: 'json',
      type: 'config'
    });

    // TypeScript config
    if (project.languages.includes('typescript')) {
      files.push({
        path: 'tsconfig.json',
        content: this.generateTsConfig(),
        language: 'json',
        type: 'config'
      });
    }

    return files;
  }

  private async generateTests(project: CodeProject, files: GeneratedFile[]): Promise<GeneratedFile[]> {
    const tests: GeneratedFile[] = [];

    for (const file of files.filter(f => f.type === 'component' || f.type === 'service')) {
      const testContent = await this.generateFileContent(
        'Test File',
        `Generate comprehensive tests for this ${file.type}:
File: ${file.path}
Content: ${file.content.slice(0, 500)}...`
      );

      tests.push({
        path: file.path.replace(/\.(ts|tsx|js|jsx)$/, '.test.$1'),
        content: testContent,
        language: file.language,
        type: 'test'
      });
    }

    return tests;
  }

  private async generateDocumentation(project: CodeProject, files: GeneratedFile[]): Promise<string> {
    const messages: AIMessage[] = [
      {
        role: 'user',
        content: `Generate comprehensive documentation for this project:
Project: ${project.description}
Requirements: ${project.requirements.join(', ')}
Files: ${files.map(f => f.path).join(', ')}

Include:
- Project overview
- Installation instructions
- Usage examples
- API documentation
- Development setup`
      }
    ];

    const response = await this.client.chat(messages);
    return response.content;
  }

  private async generateDeployment(project: CodeProject): Promise<string> {
    const messages: AIMessage[] = [
      {
        role: 'user',
        content: `Generate deployment instructions for:
Project: ${project.description}
Languages: ${project.languages.join(', ')}
Deployment target: ${project.deployment || 'cloud'}

Include:
- Build process
- Environment setup
- Deployment steps
- Monitoring setup`
      }
    ];

    const response = await this.client.chat(messages);
    return response.content;
  }

  private async generateFileContent(fileType: string, prompt: string): Promise<string> {
    const messages: AIMessage[] = [
      {
        role: 'system',
        content: `You are an expert developer. Generate clean, production-ready code with proper error handling and best practices.`
      },
      {
        role: 'user',
        content: prompt
      }
    ];

    const response = await this.client.chat(messages);
    return response.content;
  }

  private generatePackageJson(project: CodeProject): string {
    return JSON.stringify({
      name: project.name.toLowerCase().replace(/\s+/g, '-'),
      version: '1.0.0',
      description: project.description,
      main: 'src/index.ts',
      scripts: {
        start: 'node dist/index.js',
        build: 'tsc',
        dev: 'ts-node src/index.ts',
        test: 'jest'
      },
      dependencies: {},
      devDependencies: {
        typescript: '^5.0.0',
        '@types/node': '^20.0.0'
      }
    }, null, 2);
  }

  private generateTsConfig(): string {
    return JSON.stringify({
      compilerOptions: {
        target: 'ES2020',
        module: 'commonjs',
        outDir: './dist',
        rootDir: './src',
        strict: true,
        esModuleInterop: true,
        skipLibCheck: true,
        forceConsistentCasingInFileNames: true
      },
      include: ['src/**/*'],
      exclude: ['node_modules', 'dist']
    }, null, 2);
  }

  private generateReactIndex(): string {
    return `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(<App />);`;
  }
}