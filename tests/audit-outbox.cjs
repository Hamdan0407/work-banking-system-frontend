const { randomUUID } = require('node:crypto');

/** Bounded local emulator queue. Production delivery needs a durable trusted source. */
class AuditOutbox {
  constructor(write, options = {}) {
    this.write = write;
    this.capacity = options.capacity ?? 1000;
    this.retryMs = options.retryMs ?? 250;
    this.maximumRetries = options.maximumRetries ?? 8;
    this.pending = [];
    this.timer = null;
    this.processing = false;
  }

  enqueue(event) {
    if (this.pending.length >= this.capacity) {
      console.error('Local audit queue full');
      return false;
    }
    this.pending.push({ id: randomUUID(), event, attempts: 0 });
    this.schedule(0);
    return true;
  }

  schedule(delay) {
    if (this.timer) return;
    this.timer = setTimeout(() => { this.timer = null; void this.flush(); }, delay);
    this.timer.unref?.();
  }

  async flush() {
    if (this.processing) return;
    this.processing = true;
    try {
      while (this.pending.length) {
        const item = this.pending[0];
        try {
          await this.write(item.id, item.event);
          this.pending.shift();
        } catch {
          item.attempts++;
          if (item.attempts === 1) console.error('Local audit database write retrying');
          if (item.attempts >= this.maximumRetries) {
            console.error('Local audit observation exhausted retries');
            this.pending.shift();
            continue;
          }
          this.schedule(Math.min(this.retryMs * 2 ** (item.attempts - 1), 30000));
          break;
        }
      }
    } finally { this.processing = false; }
  }

  async close() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    while (this.processing) await new Promise(resolve => setTimeout(resolve, 10));
    while (this.pending.length) {
      await this.flush();
      if (this.timer) clearTimeout(this.timer);
      this.timer = null;
      if (this.pending.length) await new Promise(resolve => setTimeout(resolve, Math.min(this.retryMs, 1000)));
    }
  }
}

module.exports = { AuditOutbox };
