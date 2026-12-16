// Keep sockets available for navigation when a long history or roster mounts.
// Tasks for a screen the user left are skipped, including queued requests.
export class ImageQueue {
  private active = 0;
  private waiting: Array<() => void> = [];

  constructor(private readonly slots: number) {}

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

export const imageQueue = new ImageQueue(3);
