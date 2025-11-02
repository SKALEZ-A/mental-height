export interface FeatureFlag {
  name: string;
  enabled: boolean;
  description?: string;
  rolloutPercentage?: number;
  enabledFor?: string[];
}

export class FeatureFlagService {
  private flags: Map<string, FeatureFlag> = new Map();

  registerFlag(flag: FeatureFlag): void {
    this.flags.set(flag.name, flag);
  }

  isEnabled(flagName: string, userId?: string): boolean {
    const flag = this.flags.get(flagName);
    
    if (!flag) return false;
    if (!flag.enabled) return false;

    if (flag.enabledFor && userId) {
      return flag.enabledFor.includes(userId);
    }

    if (flag.rolloutPercentage !== undefined && userId) {
      const hash = this.hashUserId(userId);
      return hash < flag.rolloutPercentage;
    }

    return true;
  }

  private hashUserId(userId: string): number {
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      hash = ((hash << 5) - hash) + userId.charCodeAt(i);
      hash = hash & hash;
    }
    return Math.abs(hash % 100);
  }

  enableFlag(flagName: string): void {
    const flag = this.flags.get(flagName);
    if (flag) {
      flag.enabled = true;
    }
  }

  disableFlag(flagName: string): void {
    const flag = this.flags.get(flagName);
    if (flag) {
      flag.enabled = false;
    }
  }

  setRolloutPercentage(flagName: string, percentage: number): void {
    const flag = this.flags.get(flagName);
    if (flag) {
      flag.rolloutPercentage = Math.max(0, Math.min(100, percentage));
    }
  }

  addUserToFlag(flagName: string, userId: string): void {
    const flag = this.flags.get(flagName);
    if (flag) {
      if (!flag.enabledFor) {
        flag.enabledFor = [];
      }
      if (!flag.enabledFor.includes(userId)) {
        flag.enabledFor.push(userId);
      }
    }
  }

  removeUserFromFlag(flagName: string, userId: string): void {
    const flag = this.flags.get(flagName);
    if (flag && flag.enabledFor) {
      flag.enabledFor = flag.enabledFor.filter(id => id !== userId);
    }
  }

  getAllFlags(): FeatureFlag[] {
    return Array.from(this.flags.values());
  }

  getFlag(flagName: string): FeatureFlag | undefined {
    return this.flags.get(flagName);
  }
}

export const featureFlagService = new FeatureFlagService();
