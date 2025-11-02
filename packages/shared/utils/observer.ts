export type Observer<T> = (data: T) => void;

export class Observable<T> {
  private observers: Observer<T>[] = [];

  subscribe(observer: Observer<T>): () => void {
    this.observers.push(observer);

    return () => {
      this.unsubscribe(observer);
    };
  }

  unsubscribe(observer: Observer<T>): void {
    const index = this.observers.indexOf(observer);
    if (index !== -1) {
      this.observers.splice(index, 1);
    }
  }

  notify(data: T): void {
    this.observers.forEach(observer => observer(data));
  }

  getObserverCount(): number {
    return this.observers.length;
  }

  clear(): void {
    this.observers = [];
  }
}

export class Subject<T> extends Observable<T> {
  private value?: T;

  getValue(): T | undefined {
    return this.value;
  }

  next(value: T): void {
    this.value = value;
    this.notify(value);
  }
}

export class BehaviorSubject<T> extends Subject<T> {
  constructor(initialValue: T) {
    super();
    this.next(initialValue);
  }

  subscribe(observer: Observer<T>): () => void {
    const value = this.getValue();
    if (value !== undefined) {
      observer(value);
    }
    return super.subscribe(observer);
  }
}
