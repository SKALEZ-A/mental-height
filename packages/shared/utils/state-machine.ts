export interface Transition<S, E> {
  from: S;
  to: S;
  event: E;
  guard?: () => boolean;
  action?: () => void;
}

export class StateMachine<S, E> {
  private currentState: S;
  private transitions: Transition<S, E>[] = [];
  private listeners: Map<S, Array<() => void>> = new Map();

  constructor(initialState: S) {
    this.currentState = initialState;
  }

  addTransition(transition: Transition<S, E>): void {
    this.transitions.push(transition);
  }

  trigger(event: E): boolean {
    const transition = this.transitions.find(
      t => t.from === this.currentState && t.event === event
    );

    if (!transition) {
      return false;
    }

    if (transition.guard && !transition.guard()) {
      return false;
    }

    this.currentState = transition.to;

    if (transition.action) {
      transition.action();
    }

    this.notifyListeners(this.currentState);
    return true;
  }

  getState(): S {
    return this.currentState;
  }

  setState(state: S): void {
    this.currentState = state;
    this.notifyListeners(state);
  }

  canTransition(event: E): boolean {
    const transition = this.transitions.find(
      t => t.from === this.currentState && t.event === event
    );

    if (!transition) {
      return false;
    }

    return !transition.guard || transition.guard();
  }

  onEnter(state: S, callback: () => void): void {
    if (!this.listeners.has(state)) {
      this.listeners.set(state, []);
    }
    this.listeners.get(state)!.push(callback);
  }

  private notifyListeners(state: S): void {
    const callbacks = this.listeners.get(state);
    if (callbacks) {
      callbacks.forEach(callback => callback());
    }
  }

  reset(initialState: S): void {
    this.currentState = initialState;
  }
}
