import { apiPost } from './apiClient';
import type { BlogAutomationConfig } from '../../shared/blogAutomation';

export interface NextArticle {
  kind: 'traveler-story' | 'editorial';
  tour: string;
  summary: string;
}

export interface AutomationState {
  config: BlogAutomationConfig;
  nextRunAt: string | null;
  next: NextArticle | null;
  planError?: string;
}

interface AutomationResponse extends Partial<AutomationState> {
  ok: boolean;
  error?: string;
}

const toState = (response: AutomationResponse): AutomationState => ({
  config: response.config as BlogAutomationConfig,
  nextRunAt: response.nextRunAt ?? null,
  next: response.next ?? null,
  planError: response.planError,
});

const request = async (body: Record<string, unknown>): Promise<AutomationState> => {
  const response = await apiPost<AutomationResponse>('blog-automation', body);
  if (!response.ok || !response.config) {
    throw new Error(response.error || 'No se pudo leer la configuración de generación automática.');
  }
  return toState(response);
};

export const loadBlogAutomation = (): Promise<AutomationState> =>
  request({ action: 'load' });

export const saveBlogAutomation = (
  config: Pick<BlogAutomationConfig, 'enabled' | 'intervalHours' | 'publishHour' | 'autoPublish' | 'style' | 'regions'>
): Promise<AutomationState> =>
  request({ action: 'save', ...config });

/**
 * Write one article now. Resolves with the new state either way; a failed
 * run carries the provider's reason in `error` alongside it.
 */
export const runBlogAutomationNow = async (): Promise<AutomationState & { error?: string }> => {
  const response = await apiPost<AutomationResponse>('blog-automation', { action: 'run' });
  if (!response.config) throw new Error(response.error || 'No se pudo escribir el artículo.');
  return { ...toState(response), error: response.ok ? undefined : response.error };
};
