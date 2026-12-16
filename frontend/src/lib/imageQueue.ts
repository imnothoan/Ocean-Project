// Keep sockets available for navigation when a long history or roster mounts.
// Tasks for a screen the user left are skipped, including queued requests.
export class ImageQueue {
  private active = 0;
  private waiting: Array<() => void> = [];
  private pending = new Map<string, {
    controller: AbortController;
    result: Promise<string | undefined>;
    users: number;
  }>();

  constructor(private readonly slots: number) {}

  // Several notices can refer to the same report. Share the transfer, not
  // a cached permission. Each new session gets a separate queue.
  async thumbnail(key: string, signal: AbortSignal, read: (signal: AbortSignal) => Promise<string>) {
    if (signal.aborted) return;
    let task = this.pending.get(key);
    if (!task) {
      const controller = new AbortController();
      const result = this.run(controller.signal, () => read(controller.signal));
      task = { controller, result, users: 0 };
      this.pending.set(key, task);
    }
    const entry = task;
    entry.users++;
    const release = () => {
      if (--entry.users === 0) {
        if (this.pending.get(key) === entry) this.pending.delete(key);
        if (signal.aborted) entry.controller.abort();
      }
    };
    signal.addEventListener('abort', release, { once: true });
    try {
      const uri = await entry.result;
      if (!signal.aborted) return uri;
    } finally {
      signal.removeEventListener('abort', release);
      if (!signal.aborted) release();
    }
  }

  async run<T>(signal: AbortSignal, read: () => Promise<T>): Promise<T | undefined> {
    if (signal.aborted) return;
    if (this.active < this.slots) this.active++;
    else await new Promise<void>(resolve => this.waiting.push(resolve));
    try {
      if (!signal.aborted) return await read();
    } finally {
      const next = this.waiting.shift();
      if (next) next();
      else this.active--;
    }
  }
}
