export interface Command {
  execute(): void | Promise<void>;
  undo?(): void | Promise<void>;
}

export class CommandInvoker {
  private history: Command[] = [];
  private currentIndex: number = -1;

  async execute(command: Command): Promise<void> {
    await command.execute();

    this.history = this.history.slice(0, this.currentIndex + 1);
    this.history.push(command);
    this.currentIndex++;
  }

  async undo(): Promise<void> {
    if (this.currentIndex < 0) {
      return;
    }

    const command = this.history[this.currentIndex];
    if (command.undo) {
      await command.undo();
      this.currentIndex--;
    }
  }

  async redo(): Promise<void> {
    if (this.currentIndex >= this.history.length - 1) {
      return;
    }

    this.currentIndex++;
    const command = this.history[this.currentIndex];
    await command.execute();
  }

  canUndo(): boolean {
    return this.currentIndex >= 0;
  }

  canRedo(): boolean {
    return this.currentIndex < this.history.length - 1;
  }

  clear(): void {
    this.history = [];
    this.currentIndex = -1;
  }

  getHistory(): Command[] {
    return this.history.slice(0, this.currentIndex + 1);
  }
}
