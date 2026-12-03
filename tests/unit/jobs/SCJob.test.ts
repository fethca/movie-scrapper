import { MockedLogger, mockAction } from '@fethcat/logger'
import { SCAccountModel, syncSCActivity } from '@fethcat/shared/sc'
import { SCJob } from '../../../src/jobs/SCJob.js'

vi.mock('@fethcat/shared/sc', async (importOriginal) => ({
  ...(await importOriginal()),
  syncSCActivity: vi.fn(),
}))

describe('SCJob', () => {
  function createJob() {
    const job = new SCJob()
    job['logger'] = new MockedLogger()
    return job
  }

  beforeEach(() => {
    vi.useFakeTimers()
    const accounts = [{ username: 'aaduduv' }, { username: 'zoe' }]
    vi.spyOn(SCAccountModel, 'find').mockReturnValue({ lean: vi.fn().mockResolvedValue(accounts) } as never)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should sync the recent activity of every account', async () => {
    await createJob().run()
    expect(syncSCActivity).toHaveBeenCalledWith('https://apollo.senscritique.com/', 'aaduduv')
    expect(syncSCActivity).toHaveBeenCalledWith('https://apollo.senscritique.com/', 'zoe')
  })

  it('should keep syncing the other accounts when one fails', async () => {
    vi.mocked(syncSCActivity).mockRejectedValueOnce(new Error('500'))
    const job = createJob()
    const { failure } = mockAction(job['logger'])
    await job.run()
    expect(failure).toHaveBeenCalledWith(new Error('500'))
    expect(syncSCActivity).toHaveBeenCalledWith('https://apollo.senscritique.com/', 'zoe')
  })

  it('should run again after the sync interval', async () => {
    await createJob().run()
    vi.mocked(syncSCActivity).mockClear()
    await vi.advanceTimersByTimeAsync(86400 * 1000)
    expect(syncSCActivity).toHaveBeenCalledTimes(2)
  })
})
