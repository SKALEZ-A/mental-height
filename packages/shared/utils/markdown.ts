export class MarkdownService {
  toHTML(markdown: string): string {
    let html = markdown;

    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

    html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2">$1</a>');

    html = html.replace(/!\[(.*?)\]\((.*?)\)/g, '<img src="$2" alt="$1" />');

    html = html.replace(/^\* (.*$)/gim, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

    html = html.replace(/^\d+\. (.*$)/gim, '<li>$1</li>');

    html = html.replace(/`(.*?)`/g, '<code>$1</code>');

    html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');

    html = html.replace(/\n\n/g, '</p><p>');
    html = '<p>' + html + '</p>';

    return html;
  }

  stripMarkdown(markdown: string): string {
    let text = markdown;

    text = text.replace(/^#{1,6}\s+/gm, '');
    text = text.replace(/\*\*(.*?)\*\*/g, '$1');
    text = text.replace(/\*(.*?)\*/g, '$1');
    text = text.replace(/\[(.*?)\]\(.*?\)/g, '$1');
    text = text.replace(/!\[.*?\]\(.*?\)/g, '');
    text = text.replace(/`(.*?)`/g, '$1');
    text = text.replace(/```[\s\S]*?```/g, '');
    text = text.replace(/^\* /gm, '');
    text = text.replace(/^\d+\. /gm, '');

    return text.trim();
  }

  extractLinks(markdown: string): Array<{ text: string; url: string }> {
    const linkRegex = /\[(.*?)\]\((.*?)\)/g;
    const links: Array<{ text: string; url: string }> = [];
    let match;

    while ((match = linkRegex.exec(markdown)) !== null) {
      links.push({ text: match[1], url: match[2] });
    }

    return links;
  }

  extractImages(markdown: string): Array<{ alt: string; url: string }> {
    const imageRegex = /!\[(.*?)\]\((.*?)\)/g;
    const images: Array<{ alt: string; url: string }> = [];
    let match;

    while ((match = imageRegex.exec(markdown)) !== null) {
      images.push({ alt: match[1], url: match[2] });
    }

    return images;
  }

  extractHeadings(markdown: string): Array<{ level: number; text: string }> {
    const headingRegex = /^(#{1,6})\s+(.*)$/gm;
    const headings: Array<{ level: number; text: string }> = [];
    let match;

    while ((match = headingRegex.exec(markdown)) !== null) {
      headings.push({ level: match[1].length, text: match[2] });
    }

    return headings;
  }
}

export const markdownService = new MarkdownService();
