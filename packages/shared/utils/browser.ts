export class BrowserDetector {
  detectBrowser(userAgent: string): string {
    if (userAgent.includes('Firefox')) return 'Firefox';
    if (userAgent.includes('Chrome')) return 'Chrome';
    if (userAgent.includes('Safari')) return 'Safari';
    if (userAgent.includes('Edge')) return 'Edge';
    if (userAgent.includes('Opera') || userAgent.includes('OPR')) return 'Opera';
    return 'Unknown';
  }

  detectOS(userAgent: string): string {
    if (userAgent.includes('Windows')) return 'Windows';
    if (userAgent.includes('Mac')) return 'macOS';
    if (userAgent.includes('Linux')) return 'Linux';
    if (userAgent.includes('Android')) return 'Android';
    if (userAgent.includes('iOS') || userAgent.includes('iPhone') || userAgent.includes('iPad')) return 'iOS';
    return 'Unknown';
  }

  isMobile(userAgent: string): boolean {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
  }

  isTablet(userAgent: string): boolean {
    return /iPad|Android(?!.*Mobile)/i.test(userAgent);
  }

  isDesktop(userAgent: string): boolean {
    return !this.isMobile(userAgent) && !this.isTablet(userAgent);
  }

  getBrowserVersion(userAgent: string): string {
    const browser = this.detectBrowser(userAgent);
    let match;

    switch (browser) {
      case 'Chrome':
        match = userAgent.match(/Chrome\/(\d+)/);
        break;
      case 'Firefox':
        match = userAgent.match(/Firefox\/(\d+)/);
        break;
      case 'Safari':
        match = userAgent.match(/Version\/(\d+)/);
        break;
      case 'Edge':
        match = userAgent.match(/Edge\/(\d+)/);
        break;
      default:
        return 'Unknown';
    }

    return match ? match[1] : 'Unknown';
  }

  getDeviceType(userAgent: string): 'mobile' | 'tablet' | 'desktop' {
    if (this.isMobile(userAgent)) return 'mobile';
    if (this.isTablet(userAgent)) return 'tablet';
    return 'desktop';
  }
}

export const browserDetector = new BrowserDetector();
