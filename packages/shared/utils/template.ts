export class TemplateEngine {
  private templates: Map<string, string> = new Map();

  registerTemplate(name: string, template: string): void {
    this.templates.set(name, template);
  }

  render(templateName: string, data: Record<string, any>): string {
    const template = this.templates.get(templateName);
    if (!template) {
      throw new Error(`Template ${templateName} not found`);
    }

    return this.compile(template, data);
  }

  compile(template: string, data: Record<string, any>): string {
    let result = template;

    Object.entries(data).forEach(([key, value]) => {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      result = result.replace(regex, String(value));
    });

    result = this.processConditionals(result, data);
    result = this.processLoops(result, data);

    return result;
  }

  private processConditionals(template: string, data: Record<string, any>): string {
    const ifRegex = /{{#if\s+(\w+)}}([\s\S]*?){{\/if}}/g;
    
    return template.replace(ifRegex, (match, condition, content) => {
      return data[condition] ? content : '';
    });
  }

  private processLoops(template: string, data: Record<string, any>): string {
    const eachRegex = /{{#each\s+(\w+)}}([\s\S]*?){{\/each}}/g;
    
    return template.replace(eachRegex, (match, arrayName, content) => {
      const array = data[arrayName];
      if (!Array.isArray(array)) return '';

      return array.map(item => {
        let itemContent = content;
        Object.entries(item).forEach(([key, value]) => {
          const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
          itemContent = itemContent.replace(regex, String(value));
        });
        return itemContent;
      }).join('');
    });
  }

  renderEmailTemplate(type: string, data: Record<string, any>): string {
    const templates: Record<string, string> = {
      welcome: `
        <h1>Welcome {{name}}!</h1>
        <p>Thank you for joining our platform.</p>
        <p>Your email: {{email}}</p>
      `,
      passwordReset: `
        <h1>Password Reset Request</h1>
        <p>Hi {{name}},</p>
        <p>Click the link below to reset your password:</p>
        <a href="{{resetLink}}">Reset Password</a>
      `,
      bookingConfirmation: `
        <h1>Booking Confirmed</h1>
        <p>Hi {{customerName}},</p>
        <p>Your booking for {{serviceName}} has been confirmed.</p>
        <p>Date: {{date}}</p>
        <p>Time: {{time}}</p>
      `,
    };

    const template = templates[type];
    if (!template) {
      throw new Error(`Email template ${type} not found`);
    }

    return this.compile(template, data);
  }
}

export const templateEngine = new TemplateEngine();
