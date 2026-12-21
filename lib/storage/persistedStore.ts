export type StorageLike = Pick<Storage, "getItem" | "setItem">;
export type StorageSource = () => StorageLike | undefined;

const browserStorage: StorageSource = () => (typeof window === "undefined" ? undefined : window.localStorage);

/**
 * A value kept in localStorage, which is the source of truth.
 * Every edit starts from `current()`, a fresh read, so a change made in another tab is never
 * overwritten; the `storage` event tells this tab when another one wrote.
 */
export abstract class PersistedStore<T> {
  // shortcut: two tabs editing at the same instant resolve as last-write-wins; fine for one user.
  private value: T | null = null;
  private lastRaw: string | null | undefined; // the stored text `value` was built from
  private memoryOnly = false; // storage refused a write: keep working in memory
  private readonly listeners = new Set<() => void>();

  protected constructor(
    private readonly key: string,
    private readonly storage: StorageSource = browserStorage,
  ) {}

  /** The value for a first visit, or when the stored data is missing or unusable. */
  protected abstract seed(): T;
  /** Turns parsed JSON into a valid value, or null when it can't be used. */
  protected abstract parse(raw: unknown): T | null;

  /** null until read on the client, so the server and first client render match. */
  getSnapshot = () => (this.value ??= this.current());

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    if (this.listeners.size === 1 && typeof window !== "undefined") window.addEventListener("storage", this.onStorage);
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && typeof window !== "undefined") {
        window.removeEventListener("storage", this.onStorage);
      }
    };
  };

  /** Re-reads storage after another tab wrote to `key` (null means storage was cleared). */
  sync = (key: string | null) => {
    if (key !== null && key !== this.key) return;
    const before = this.value;
    this.value = this.current();
    if (this.value !== before) this.emit();
  };

  /** The stored value, read fresh; the seed when nothing was ever saved or the data is unusable. */
  protected current(): T {
    if (this.memoryOnly && this.value) return this.value;

    let raw: string | null;
    try {
      raw = this.storage()?.getItem(this.key) ?? null;
    } catch {
      this.memoryOnly = true;
      return this.value ?? this.seed();
    }
    if (this.value && raw === this.lastRaw) return this.value; // unchanged: keep the same object

    let parsed: T | null = null;
    try {
      parsed = raw === null ? null : this.parse(JSON.parse(raw));
    } catch {
      // corrupt JSON falls through to the seed
    }
    this.lastRaw = raw;
    return parsed ?? this.seed();
  }

  /** Saves `next` (read from `current`) and tells subscribers. The same object means no change. */
  protected commit(current: T, next: T) {
    if (next === current) {
      // nothing to save, but a fresh read may have changed what this tab shows
      if (this.value !== current) {
        this.value = current;
        this.emit();
      }
      return;
    }
    this.value = next;
    this.lastRaw = JSON.stringify(next);
    try {
      this.storage()?.setItem(this.key, this.lastRaw);
    } catch {
      this.memoryOnly = true; // quota or blocked storage: this visit still works, it just won't persist
    }
    this.emit();
  }

  private onStorage = (e: StorageEvent) => this.sync(e.key);

  private emit() {
    this.listeners.forEach((l) => l());
  }
}
