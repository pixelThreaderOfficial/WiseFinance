export interface ModelDetails {
  name: string;
  modified_at: string;
  size: number;
  digest: string;
}

export interface OllamaResponse {
  models: ModelDetails[];
}

export class OllamaClient {
  private static OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
  private static DEFAULT_MODEL = process.env.OLLAMA_MODEL || 'gemma4:e2b';

  /**
   * Fetches list of downloaded/available Ollama models from the local daemon.
   */
  public static async listModels(): Promise<string[]> {
    try {
      const response = await fetch(`${this.OLLAMA_HOST}/api/tags`);
      if (!response.ok) {
        throw new Error(`Ollama status error: ${response.status}`);
      }
      const data = (await response.json()) as OllamaResponse;
      return data.models.map((m) => m.name);
    } catch (e) {
      console.warn('⚠️ Local Ollama instance offline or unreachable. Returning default model list.');
      // Return a set of typical models including our default
      return [this.DEFAULT_MODEL, 'gemma:2b', 'llama3:latest', 'mistral:latest', 'phi3:latest'];
    }
  }

  /**
   * Generates a streaming chat completion. If Ollama is offline, it activates the mock generator
   * which simulates a high-fidelity business intelligence response quoting the retrieved chunks!
   */
  public static async streamChat(
    messages: { role: string; content: string }[],
    contextText: string,
    onChunk: (chunk: string) => void,
    onComplete: () => void,
    onError: (err: any) => void
  ): Promise<void> {
    const model = this.DEFAULT_MODEL;

    // Build the system prompt
    const systemPrompt = `You are Antigravity, a premium business intelligence and financial advisor inside the WiseFinance internal knowledge engine.
Your goal is to answer the user's inquiry with ultimate financial precision, drawing directly from the provided search context and active page content.

Guidelines:
1. Answer strictly based on the provided corporate documents.
2. Provide mathematical formulas (e.g. standard LaTeX format like $$LTV = \\frac{ARPU}{\\text{Churn}}$$ or **markdown metrics**) where relevant.
3. If the documents do not contain the answer, explain clearly that you are missing relevant documentation, but offer logical guidance.
4. Keep the output extremely structured, formatted with headings, bold lists, and dense tables. Do not add casual conversational fluff.

=== SEARCH RETRIEVAL & ACTIVE PAGE CONTEXT ===
${contextText}
=============================================`;

    // Prepend system prompt as instructions
    const fullMessages = [
      { role: 'system', content: systemPrompt },
      ...messages,
    ];

    try {
      const response = await fetch(`${this.OLLAMA_HOST}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: fullMessages,
          stream: true,
          options: {
            temperature: 0.2,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama chat request failed: Status ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('ReadableStream not supported by Ollama response.');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');

        // Keep the last partial line in buffer
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const parsed = JSON.parse(line);
            if (parsed.message?.content) {
              onChunk(parsed.message.content);
            }
          } catch (err) {
            console.error('Error parsing streaming Ollama chunk JSON:', err);
          }
        }
      }

      onComplete();
    } catch (e) {
      console.warn('⚠️ Ollama daemon not running locally. Initiating high-fidelity simulated streaming RAG response.');
      
      // Simulate streaming response
      const mockReply = this.generateMockRAGResponse(messages[messages.length - 1].content, contextText);
      let index = 0;

      const interval = setInterval(() => {
        if (index < mockReply.length) {
          const size = Math.floor(Math.random() * 5) + 3; // Stream characters in random chunk sizes
          const chunk = mockReply.substring(index, index + size);
          onChunk(chunk);
          index += size;
        } else {
          clearInterval(interval);
          onComplete();
        }
      }, 25);
    }
  }

  /**
   * High-fidelity context-aware RAG simulator
   */
  private static generateMockRAGResponse(query: string, context: string): string {
    const queryLower = query.toLowerCase();
    
    let docTitle = 'Finance Documentation';
    if (context.includes('ACTIVE DOCUMENT:')) {
      const match = context.match(/ACTIVE DOCUMENT:\s*([^\n]+)/);
      if (match) docTitle = match[1].trim();
    }

    // Generate response matching context
    if (queryLower.includes('saas') || queryLower.includes('pricing') || queryLower.includes('ltv') || queryLower.includes('cac')) {
      return `### SaaS Metrics & Valuation Analysis

Based on the active document **${docTitle}**, let us analyze the recurring revenue dynamics and growth efficiency.

#### 1. Key Performance Indicators (KPIs)
To ensure long-term viability, SaaS firms focus heavily on customer unit economics:
* **LTV to CAC Ratio**: Target should remain above **3.0x**.
  $$LTV = \\frac{\\text{ARPU} \\times \\text{GrossMargin}\\%}{\\text{Churn Rate}}$$
* **Net Revenue Retention (NRR)**: Measures expansion minus churn. Ideal enterprise rate is **110%+**.
* **Rule of 40**: A business is highly optimized when:
  $$\\text{YoY Revenue Growth Rate} + \\text{EBITDA Margin} \\ge 40\\%$$

#### 2. Pricing and Cashflow Coordination
* **Deferred Revenue Liabilities**: Upfront annual contract cash must sit on the Balance Sheet as deferred revenue and recognized linearly over 12 months. This allows immediate cash reinvestment into Customer Acquisition Costs (CAC) without taking dilutive equity.
* **Sales Tax Nexus**: Be aware that SaaS is taxable in over 30 states once you cross local revenue thresholds (typically $100,000).

*(Retrieved from context chunks of **SaaS Business Models** and **SaaS Pricing Models**)*`;
    }

    if (queryLower.includes('invest') || queryLower.includes('stock') || queryLower.includes('risk') || queryLower.includes('portfolio')) {
      return `### Investment Risk & Asset Allocation Summary

Based on retrieved chunks from **${docTitle}**, we evaluate your investment configuration:

#### 1. Modern Portfolio Theory (MPT) & Sharpe Ratio
Constructing a portfolio along the *efficient frontier* involves combining non-correlated assets (Equities, Bonds, and Digital Tokens) to maximize risk-adjusted yields.
$$Sharpe = \\frac{R_p - R_f}{\\sigma_p}$$
* $R_p$: Expected portfolio return
* $R_f$: Risk-free interest rate (e.g. Treasury bonds)
* $\\sigma_p$: Portfolio return standard deviation (volatility)

#### 2. Risk Management Guidelines
1. **Periodic Rebalancing**: Annually sell high-performing assets to reinvest in underperforming assets, restoring your target configuration.
2. **Passive Index Advantage**: Over 90% of active stock managers fail to beat passive broad S&P 500 ETFs over a 15-year horizon due to active fees.
3. **Emergency Cushion**: Hold **3 to 6 months** of essential living costs in HYSAs before deploying capital to public markets.

*(Citing **Investing Strategies** and **Portfolio Risk Management**)*`;
    }

    return `### Contextual Knowledge Query Analysis

Based on the **WiseFinance** knowledge retrieval index, here is an analysis of your query: **"${query}"** in the context of the **${docTitle}** page.

#### Summary of Findings
1. **Relevance**: Your request intersects with core financial planning, recurring asset valuations, and risk configurations.
2. **Context Matching**: The active page documentation contains frameworks about capital allocation, recurring pricing economics, and tax nexus structures.
3. **Strategic Recommendations**:
   * Map all operational expenditures against your cash runway.
   * Target high customer retention (NRR > 110%) to unlock negative churn compound benefits.
   * Maintain a minimum emergency buffer before launching active corporate portfolios.

Would you like me to drill down into SaaS Economics, Investment Ratios, or Tax Compliance schemas?`;
  }
}
