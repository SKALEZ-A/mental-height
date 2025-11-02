export class PhoneService {
  private countryCodes: Map<string, string> = new Map([
    ['US', '+1'],
    ['GB', '+44'],
    ['CA', '+1'],
    ['AU', '+61'],
    ['DE', '+49'],
    ['FR', '+33'],
    ['IT', '+39'],
    ['ES', '+34'],
    ['JP', '+81'],
    ['CN', '+86'],
  ]);

  format(phoneNumber: string, countryCode: string = 'US'): string {
    const cleaned = phoneNumber.replace(/\D/g, '');
    
    if (countryCode === 'US' && cleaned.length === 10) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    }

    return phoneNumber;
  }

  formatInternational(phoneNumber: string, countryCode: string): string {
    const cleaned = phoneNumber.replace(/\D/g, '');
    const prefix = this.countryCodes.get(countryCode) || '';
    
    return `${prefix} ${cleaned}`;
  }

  validate(phoneNumber: string): boolean {
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    const cleaned = phoneNumber.replace(/\D/g, '');
    return phoneRegex.test(cleaned);
  }

  normalize(phoneNumber: string): string {
    return phoneNumber.replace(/\D/g, '');
  }

  addCountryCode(phoneNumber: string, countryCode: string): string {
    const cleaned = this.normalize(phoneNumber);
    const prefix = this.countryCodes.get(countryCode) || '';
    
    if (cleaned.startsWith(prefix.replace('+', ''))) {
      return `+${cleaned}`;
    }
    
    return `${prefix}${cleaned}`;
  }

  removeCountryCode(phoneNumber: string): string {
    const cleaned = this.normalize(phoneNumber);
    
    for (const code of this.countryCodes.values()) {
      const codeDigits = code.replace('+', '');
      if (cleaned.startsWith(codeDigits)) {
        return cleaned.slice(codeDigits.length);
      }
    }
    
    return cleaned;
  }

  mask(phoneNumber: string, visibleDigits: number = 4): string {
    const cleaned = this.normalize(phoneNumber);
    if (cleaned.length <= visibleDigits) {
      return '*'.repeat(cleaned.length);
    }
    
    const masked = '*'.repeat(cleaned.length - visibleDigits);
    return masked + cleaned.slice(-visibleDigits);
  }
}

export const phoneService = new PhoneService();
