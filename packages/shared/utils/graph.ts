export interface GraphNode<T> {
  id: string;
  data: T;
}

export interface GraphEdge {
  from: string;
  to: string;
  weight?: number;
}

export class Graph<T> {
  private nodes: Map<string, GraphNode<T>> = new Map();
  private adjacencyList: Map<string, Set<string>> = new Map();
  private edges: Map<string, GraphEdge> = new Map();

  addNode(id: string, data: T): void {
    this.nodes.set(id, { id, data });
    if (!this.adjacencyList.has(id)) {
      this.adjacencyList.set(id, new Set());
    }
  }

  removeNode(id: string): boolean {
    if (!this.nodes.has(id)) return false;

    this.nodes.delete(id);
    this.adjacencyList.delete(id);

    this.adjacencyList.forEach(neighbors => {
      neighbors.delete(id);
    });

    const edgesToRemove: string[] = [];
    this.edges.forEach((edge, key) => {
      if (edge.from === id || edge.to === id) {
        edgesToRemove.push(key);
      }
    });

    edgesToRemove.forEach(key => this.edges.delete(key));

    return true;
  }

  addEdge(from: string, to: string, weight?: number): void {
    if (!this.nodes.has(from) || !this.nodes.has(to)) {
      throw new Error('Both nodes must exist before adding an edge');
    }

    this.adjacencyList.get(from)!.add(to);
    const edgeKey = `${from}-${to}`;
    this.edges.set(edgeKey, { from, to, weight });
  }

  removeEdge(from: string, to: string): boolean {
    const neighbors = this.adjacencyList.get(from);
    if (!neighbors) return false;

    const removed = neighbors.delete(to);
    if (removed) {
      this.edges.delete(`${from}-${to}`);
    }

    return removed;
  }

  getNode(id: string): GraphNode<T> | undefined {
    return this.nodes.get(id);
  }

  getNeighbors(id: string): string[] {
    return Array.from(this.adjacencyList.get(id) || []);
  }

  hasPath(from: string, to: string): boolean {
    if (!this.nodes.has(from) || !this.nodes.has(to)) return false;

    const visited = new Set<string>();
    const queue: string[] = [from];

    while (queue.length > 0) {
      const current = queue.shift()!;
      
      if (current === to) return true;
      if (visited.has(current)) continue;

      visited.add(current);
      const neighbors = this.getNeighbors(current);
      queue.push(...neighbors);
    }

    return false;
  }

  getAllNodes(): GraphNode<T>[] {
    return Array.from(this.nodes.values());
  }

  getAllEdges(): GraphEdge[] {
    return Array.from(this.edges.values());
  }

  getNodeCount(): number {
    return this.nodes.size;
  }

  getEdgeCount(): number {
    return this.edges.size;
  }
}
