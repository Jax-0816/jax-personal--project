import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from 'cloudflare:workers';
import type { KnowledgeEnv, ProcessSourceParams } from './env';
import { extractSourceText, generateAndSaveSuggestion } from './ai';
import { updateSourceProcessing } from './db';

export class ProcessSourceWorkflow extends WorkflowEntrypoint<KnowledgeEnv, ProcessSourceParams> {
  async run(event: Readonly<WorkflowEvent<ProcessSourceParams>>, step: WorkflowStep) {
    const { sourceId, itemId } = event.payload;
    await step.do('mark source processing', async () => {
      await updateSourceProcessing(this.env.DB, sourceId, '', 'processing', null);
      return { sourceId };
    });

    try {
      await step.do('extract source text', { retries: { limit: 2, delay: '3 seconds', backoff: 'exponential' } }, async () => {
        await extractSourceText(this.env, sourceId, itemId);
        return { itemId };
      });
      await step.do('generate knowledge suggestions', { retries: { limit: 2, delay: '5 seconds', backoff: 'exponential' } }, async () => {
        await generateAndSaveSuggestion(this.env, itemId);
        return { itemId };
      });
      await step.do('mark job ready', async () => {
        await this.env.DB.prepare("UPDATE processing_jobs SET status = 'ready', updated_at = ? WHERE source_id = ?")
          .bind(new Date().toISOString(), sourceId).run();
        return { sourceId };
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '处理失败';
      await step.do('record processing failure', async () => {
        await updateSourceProcessing(this.env.DB, sourceId, '', message.includes('手工补录') ? 'needs_input' : 'failed', message);
        await this.env.DB.prepare("UPDATE processing_jobs SET status = ?, attempts = attempts + 1, error = ?, updated_at = ? WHERE source_id = ?")
          .bind(message.includes('手工补录') ? 'needs_input' : 'failed', message, new Date().toISOString(), sourceId).run();
        return { sourceId, message };
      });
    }
  }
}
