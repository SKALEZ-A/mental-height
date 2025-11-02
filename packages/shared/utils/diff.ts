export interface DiffResult {
  added: any[];
  removed: any[];
  modified: Array<{ key: string; oldValue: any; newValue: any }>;
  unchanged: any[];
}

export class DiffService {
  compareArrays<T>(oldArray: T[], newArray: T[]): {
    added: T[];
    removed: T[];
    common: T[];
  } {
    const added = newArray.filter(item => !oldArray.includes(item));
    const removed = oldArray.filter(item => !newArray.includes(item));
    const common = oldArray.filter(item => newArray.includes(item));

    return { added, removed, common };
  }

  compareObjects(oldObj: any, newObj: any): DiffResult {
    const result: DiffResult = {
      added: [],
      removed: [],
      modified: [],
      unchanged: [],
    };

    const allKeys = new Set([...Object.keys(oldObj), ...Object.keys(newObj)]);

    allKeys.forEach(key => {
      const oldValue = oldObj[key];
      const newValue = newObj[key];

      if (!(key in oldObj)) {
        result.added.push({ key, value: newValue });
      } else if (!(key in newObj)) {
        result.removed.push({ key, value: oldValue });
      } else if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
        result.modified.push({ key, oldValue, newValue });
      } else {
        result.unchanged.push({ key, value: oldValue });
      }
    });

    return result;
  }

  deepEqual(obj1: any, obj2: any): boolean {
    if (obj1 === obj2) return true;

    if (typeof obj1 !== 'object' || typeof obj2 !== 'object' || obj1 === null || obj2 === null) {
      return false;
    }

    const keys1 = Object.keys(obj1);
    const keys2 = Object.keys(obj2);

    if (keys1.length !== keys2.length) return false;

    for (const key of keys1) {
      if (!keys2.includes(key)) return false;
      if (!this.deepEqual(obj1[key], obj2[key])) return false;
    }

    return true;
  }

  generatePatch(oldObj: any, newObj: any): Array<{
    op: 'add' | 'remove' | 'replace';
    path: string;
    value?: any;
  }> {
    const patches: Array<{ op: 'add' | 'remove' | 'replace'; path: string; value?: any }> = [];
    const diff = this.compareObjects(oldObj, newObj);

    diff.added.forEach(item => {
      patches.push({ op: 'add', path: `/${item.key}`, value: item.value });
    });

    diff.removed.forEach(item => {
      patches.push({ op: 'remove', path: `/${item.key}` });
    });

    diff.modified.forEach(item => {
      patches.push({ op: 'replace', path: `/${item.key}`, value: item.newValue });
    });

    return patches;
  }

  applyPatch(obj: any, patches: Array<{
    op: 'add' | 'remove' | 'replace';
    path: string;
    value?: any;
  }>): any {
    const result = JSON.parse(JSON.stringify(obj));

    patches.forEach(patch => {
      const key = patch.path.substring(1);

      switch (patch.op) {
        case 'add':
        case 'replace':
          result[key] = patch.value;
          break;
        case 'remove':
          delete result[key];
          break;
      }
    });

    return result;
  }
}

export const diffService = new DiffService();
