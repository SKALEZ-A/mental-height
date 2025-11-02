export interface TreeNode<T> {
  id: string;
  data: T;
  children: TreeNode<T>[];
  parent?: TreeNode<T>;
}

export class TreeService<T> {
  createNode(id: string, data: T): TreeNode<T> {
    return {
      id,
      data,
      children: [],
    };
  }

  addChild(parent: TreeNode<T>, child: TreeNode<T>): void {
    child.parent = parent;
    parent.children.push(child);
  }

  removeChild(parent: TreeNode<T>, childId: string): boolean {
    const index = parent.children.findIndex(child => child.id === childId);
    
    if (index !== -1) {
      parent.children.splice(index, 1);
      return true;
    }
    
    return false;
  }

  findNode(root: TreeNode<T>, id: string): TreeNode<T> | null {
    if (root.id === id) return root;

    for (const child of root.children) {
      const found = this.findNode(child, id);
      if (found) return found;
    }

    return null;
  }

  traverseDepthFirst(root: TreeNode<T>, callback: (node: TreeNode<T>) => void): void {
    callback(root);
    root.children.forEach(child => this.traverseDepthFirst(child, callback));
  }

  traverseBreadthFirst(root: TreeNode<T>, callback: (node: TreeNode<T>) => void): void {
    const queue: TreeNode<T>[] = [root];

    while (queue.length > 0) {
      const node = queue.shift()!;
      callback(node);
      queue.push(...node.children);
    }
  }

  getDepth(node: TreeNode<T>): number {
    if (node.children.length === 0) return 0;
    return 1 + Math.max(...node.children.map(child => this.getDepth(child)));
  }

  getPath(node: TreeNode<T>): TreeNode<T>[] {
    const path: TreeNode<T>[] = [];
    let current: TreeNode<T> | undefined = node;

    while (current) {
      path.unshift(current);
      current = current.parent;
    }

    return path;
  }

  toArray(root: TreeNode<T>): T[] {
    const result: T[] = [];
    this.traverseDepthFirst(root, node => result.push(node.data));
    return result;
  }

  clone(node: TreeNode<T>): TreeNode<T> {
    const cloned = this.createNode(node.id, node.data);
    cloned.children = node.children.map(child => this.clone(child));
    cloned.children.forEach(child => child.parent = cloned);
    return cloned;
  }
}

export const treeService = new TreeService();
