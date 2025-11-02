export class CurrencyService {
  private exchangeRates: Map<string, number> = new Map([
    ['USD', 1.0],
    ['EUR', 0.85],
    ['GBP', 0.73],
    ['JPY', 110.0],
    ['CAD', 1.25],
    ['AUD', 1.35],
  ]);

  format(amount: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  }

  convert(amount: number, fromCurrency: string, toCurrency: string): number {
    const fromRate = this.exchangeRates.get(fromCurrency) || 1;
    const toRate = this.exchangeRates.get(toCurrency) || 1;
    
    const usdAmount = amount / fromRate;
    return usdAmount * toRate;
  }

  round(amount: number, decimals: number = 2): number {
    return Math.round(amount * Math.pow(10, decimals)) / Math.pow(10, decimals);
  }

  calculateTax(amount: number, taxRate: number): number {
    return this.round(amount * (taxRate / 100));
  }

  calculateDiscount(amount: number, discountPercent: number): number {
    return this.round(amount * (discountPercent / 100));
  }

  applyDiscount(amount: number, discountPercent: number): number {
    const discount = this.calculateDiscount(amount, discountPercent);
    return this.round(amount - discount);
  }

  addTax(amount: number, taxRate: number): number {
    const tax = this.calculateTax(amount, taxRate);
    return this.round(amount + tax);
  }

  calculateTotal(subtotal: number, taxRate: number, discountPercent: number = 0): {
    subtotal: number;
    discount: number;
    tax: number;
    total: number;
  } {
    const discount = this.calculateDiscount(subtotal, discountPercent);
    const afterDiscount = subtotal - discount;
    const tax = this.calculateTax(afterDiscount, taxRate);
    const total = afterDiscount + tax;

    return {
      subtotal: this.round(subtotal),
      discount: this.round(discount),
      tax: this.round(tax),
      total: this.round(total),
    };
  }

  parseCurrency(currencyString: string): number {
    return parseFloat(currencyString.replace(/[^0-9.-]+/g, ''));
  }
}

export const currencyService = new CurrencyService();
