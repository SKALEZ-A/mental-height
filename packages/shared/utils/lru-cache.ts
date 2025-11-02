/**
 * LRU (Least Recently Used) Cache implementation
 */

class LRUNode<K, V> {
  constructor(
    public key: K,
    public value: V,
    public prev: LRUNode<K, V> | null = null,
    public next: LRUNode<K, V> | null = null
  ) {}
}

export class LRUCache<K, V> {
  private capacity: number;
  private cache = new Map<K, LRUNode<K, V>>();
  private head: LRUNode<K, V> | null = null;
  private tail: LRUNode<K, V> | null = null;
  private ttl: number | null;
  private timestamps = new Map<K, number>();

  constructor(capacity: number = 100, ttl: number | null = null) {
    this.capacity = capacity;
    this.ttl = ttl;
  }

  get(key: K): V | undefined {
    const node = this.cache.get(key);

    if (!node) {
      return undefined;
    }

    if (this.ttl !== null) {
      const timestamp = this.timestamps.get(key);
      if (timestamp && Date.now() - timestamp > this.ttl) {
        this.delete(key);
        return undefined;
      }
    }

    this.moveToFront(node);
    return node.value;
  }

  set(key: K, value: V): void {
    let node = this.cache.get(key);

    if (node) {
      node.value = value;
      this.moveToFront(node);
    } else {
      node = new LRUNode(key, value);
      this.cache.set(key, node);
      this.addToFront(node);

      if (this.cache.size > this.capacity) {
        this.removeLRU();
      }
    }

    if (this.ttl !== null) {
      this.timestamps.set(key, Date.now());
    }
  }

  has(key: K): boolean {
    if (!this.cache.has(key)) {
      return false;
    }

    if (this.ttl !== null) {
      const timestamp = this.timestamps.get(key);
      if (timestamp && Date.now() - timestamp > this.ttl) {
        this.delete(key);
        return false;
      }
    }

    return true;
  }

  delete(key: K): boolean {
    const node = this.cache.get(key);

    if (!node) {
      return false;
    }

    this.removeNode(node);
    this.cache.delete(key);
    this.timestamps.delete(key);

    return true;
  }

  clear(): void {
    this.cache.clear();
    this.timestamps.clear();
    this.head = null;
    this.tail = null;
  }

  size(): number {
    return this.cache.size;
  }

  keys(): K[] {
    const keys: K[] = [];
    let current = this.head;

    while (current) {
      keys.push(current.key);
      current = current.next;
    }

    return keys;
  }

  values(): V[] {
    const values: V[] = [];
    let current = this.head;

    while (current) {
      values.push(current.value);
      current = current.next;
    }

    return values;
  }

  entries(): [K, V][] {
    const entries: [K, V][] = [];
    let current = this.head;

    while (current) {
      entries.push([current.key, current.value]);
      current = current.next;
    }

    return entries;
  }

  peek(key: K): V | undefined {
    const node = this.cache.get(key);
    return node?.value;
  }

  private moveToFront(node: LRUNode<K, V>): void {
    if (node === this.head) {
      return;
    }

    this.removeNode(node);
    this.addToFront(node);
  }

  private addToFront(node: LRUNode<K, V>): void {
    node.next = this.head;
    node.prev = null;

    if (this.head) {
      this.head.prev = node;
    }

    this.head = node;

    if (!this.tail) {
      this.tail = node;
    }
  }

  private removeNode(node: LRUNode<K, V>): void {
    if (node.prev) {
      node.prev.next = node.next;
    } else {
      this.head = node.next;
    }

    if (node.next) {
      node.next.prev = node.prev;
    } else {
      this.tail = node.prev;
    }
  }

  private removeLRU(): void {
    if (!this.tail) {
      return;
    }

    this.cache.delete(this.tail.key);
    this.timestamps.delete(this.tail.key);

    if (this.tail.prev) {
      this.tail.prev.next = null;
      this.tail = this.tail.prev;
    } else {
      this.head = null;
      this.tail = null;
    }
  }
}

export function createLRUCache<K, V>(capacity?: number, ttl?: number): LRUCache<K, V> {
  return new LRUCache<K, V>(capacity, ttl);
}
