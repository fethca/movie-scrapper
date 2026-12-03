import { ILogger, Logger } from '@fethcat/logger'
import { SCAccountModel, syncSCActivity } from '@fethcat/shared/sc'
import { Message, settings } from '../settings.js'

const { instanceId, logs, metadata } = settings

export class SCJob {
  protected logger: ILogger<Message> = Logger.create<Message>(instanceId, logs, metadata)
  static id: NodeJS.Timeout

  async run(): Promise<void> {
    clearTimeout(SCJob.id)
    const { success, failure } = this.logger.action('senscritique_sync_job')
    try {
      const accounts = await SCAccountModel.find({}, { username: 1 }).lean<{ username: string }[]>()
      for (const { username } of accounts) await this.sync(username)
      success()
    } catch (error) {
      failure(error)
    }

    SCJob.id = setTimeout(() => void this.run(), settings.sc.syncInterval)
  }

  private async sync(username: string) {
    const { success, failure } = this.logger.action('senscritique_sync', { username })
    try {
      await syncSCActivity(settings.sc.url, username)
      success()
    } catch (error) {
      failure(error)
    }
  }
}
