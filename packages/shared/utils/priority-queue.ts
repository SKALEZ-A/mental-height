/**
 * Priority Queue implementation with heap-based structure
 */

export interface PriorityQueueItem<T> {
  value: T;
  priority: number;
}

export class PriorityQueue<T> {
  private heap: PriorityQueueItem<T>[] = [];
  private comparator: (a: number, b: number) => number;

  constructor(comparator: (a: number, b: number) => number = (a, b) => b - a) {
    this.comparator = comparator;
  }

  enqueue(value: T, priority: number): void {
    const item: PriorityQueueItem<T> = { value, priority };
    this.heap.push(item);
    this.bubbleUp(this.heap.length - 1);
  }

  dequeue(): T | undefined {
    if (this.isEmpty()) {
      return undefined;
    }

    const root = this.heap[0];
    const last = this.heap.pop();

    if (this.heap.length > 0 && last) {
      this.heap[0] = last;
      this.bubbleDown(0);
    }

    return root.value;
  }

  peek(): T | undefined {
    return this.heap[0]?.value;
  }

  isEmpty(): boolean {
    return this.heap.length === 0;
  }

  size(): number {
    return this.heap.length;
  }

  clear(): void {
    this.heap = [];
  }

  private bubbleUp(index: number): void {
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      
      if (this.comparator(this.heap[index].priority, this.heap[parentIndex].priority) <= 0) {
        break;
      }

      [this.heap[index], this.heap[parentIndex]] = [this.heap[parentIndex], this.heap[index]];
      index = parentIndex;
    }
  }

  private bubbleDown(index: number): void {
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let largest = index;

      if (
        leftChild < this.heap.length &&
        this.comparator(this.heap[leftChild].priority, this.heap[largest].priority) > 0
      ) {
        largest = leftChild;
      }

      if (
        rightChild < this.heap.length &&
        this.comparator(this.heap[rightChild].priority, this.heap[largest].priority) > 0
      ) {
        largest = rightChild;
      }

      if (largest === index) {
        break;
      }

      [this.heap[index], this.heap[largest]] = [this.heap[largest], this.heap[index]];
      index = largest;
    }
  }

  toArray(): T[] {
    return this.heap.map(item => item.value);
  }
}

export class MinPriorityQueue<T> extends PriorityQueue<T> {
  constructor() {
    super((a, b) => a - b);
  }
}

export class MaxPriorityQueue<T> extends PriorityQueue<T> {
  constructor() {
    super((a, b) => b - a);
  }
}
