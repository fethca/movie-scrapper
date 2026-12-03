import { MockedLogger, mockAction } from '@fethcat/logger'
import { SensCritiqueAccount, syncSensCritiqueActivity } from '@fethcat/shared/senscritique'
import { SensCritiqueJob } from '../../../src/jobs/SensCritiqueJob.js'

vi.mock('@fethcat/shared/senscritique', async (importOriginal) => ({
  ...(await importOriginal()),
  syncSensCritiqueActivity: vi.fn(),
}))

describe('SensCritiqueJob', () => {
  function createJob() {
    const job = new SensCritiqueJob()
    job['logger'] = new MockedLogger()
    return job
  }

  beforeEach(() => {
    vi.useFakeTimers()
    const accounts = [{ username: 'aaduduv' }, { username: 'zoe' }]
    vi.spyOn(SensCritiqueAccount, 'find').mockReturnValue({ lean: vi.fn().mockResolvedValue(accounts) } as never)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should sync the recent activity of every account', async () => {
    await createJob().run()
    expect(syncSensCritiqueActivity).toHaveBeenCalledWith('https://apollo.senscritique.com/', 'aaduduv')
    expect(syncSensCritiqueActivity).toHaveBeenCalledWith('https://apollo.senscritique.com/', 'zoe')
  })

  it('should keep syncing the other accounts when one fails', async () => {
    vi.mocked(syncSensCritiqueActivity).mockRejectedValueOnce(new Error('500'))
    const job = createJob()
    const { failure } = mockAction(job['logger'])
    await job.run()
    expect(failure).toHaveBeenCalledWith(new Error('500'))
    expect(syncSensCritiqueActivity).toHaveBeenCalledWith('https://apollo.senscritique.com/', 'zoe')
  })

  it('should run again after the sync interval', async () => {
    await createJob().run()
    vi.mocked(syncSensCritiqueActivity).mockClear()
    await vi.advanceTimersByTimeAsync(86400 * 1000)
    expect(syncSensCritiqueActivity).toHaveBeenCalledTimes(2)
  })
})
