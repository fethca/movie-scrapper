import { ILogger, Logger } from '@fethcat/logger'
import { SensCritiqueAccount, syncSensCritiqueActivity } from '@fethcat/shared/senscritique'
import { Message, settings } from '../settings.js'

const { instanceId, logs, metadata } = settings

export class SensCritiqueJob {
  protected logger: ILogger<Message> = Logger.create<Message>(instanceId, logs, metadata)
  static id: NodeJS.Timeout

  async run(): Promise<void> {
    clearTimeout(SensCritiqueJob.id)
    const { success, failure } = this.logger.action('senscritique_sync_job')
    try {
      const accounts = await SensCritiqueAccount.find({}, { username: 1 }).lean<{ username: string }[]>()
      for (const { username } of accounts) await this.sync(username)
      success()
    } catch (error) {
      failure(error)
    }
    SensCritiqueJob.id = setTimeout(() => void this.run(), settings.senscritique.syncInterval)
  }

  private async sync(username: string) {
    const { success, failure } = this.logger.action('senscritique_sync', { username })
    try {
      await syncSensCritiqueActivity(settings.senscritique.url, username)
      success()
    } catch (error) {
      failure(error)
    }
  }
}
