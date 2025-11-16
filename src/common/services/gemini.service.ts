import { GoogleGenerativeAI } from '@google/generative-ai';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface GeminiGenerationResult {
  content: string;
  tokensUsed?: number;
  responseTime: number;
  model: string;
}

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private readonly genAI: GoogleGenerativeAI;
  private readonly model: string = 'gemini-1.5-flash';

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('GOOGLE_AI_STUDIO_API_KEY');
    if (!apiKey) {
      throw new Error('GOOGLE_AI_STUDIO_API_KEY no está configurada en .env');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async generateContent(prompt: string, platform?: string): Promise<GeminiGenerationResult> {
    const startTime = Date.now();

    try {
      const model = this.genAI.getGenerativeModel({ model: this.model });

      // Construir prompt completo con contexto de plataforma
      const fullPrompt = platform
        ? `Genera contenido para ${platform}. Considera los límites de caracteres y el estilo de la plataforma.\n\n${prompt}`
        : prompt;

      const result = await model.generateContent(fullPrompt);
      const response = await result.response;
      const content = response.text();

      const responseTime = Date.now() - startTime;

      this.logger.log(`Generación exitosa en ${responseTime}ms para plataforma: ${platform || 'generic'}`);

      return {
        content,
        tokensUsed: response.usageMetadata?.totalTokenCount,
        responseTime,
        model: this.model,
      };
    } catch (error) {
      this.logger.error(`Error en generación: ${error.message}`, error.stack);
      throw new Error(`Error al generar contenido con Gemini: ${error.message}`);
    }
  }

  async generateFromTemplate(templatePrompt: string, userInput: string, platform?: string): Promise<GeminiGenerationResult> {
    const combinedPrompt = `${templatePrompt}\n\nInput del usuario: ${userInput}`;
    return this.generateContent(combinedPrompt, platform);
  }
}