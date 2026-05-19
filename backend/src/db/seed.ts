import { db } from './index.js';
import { documents, documentTags, documentTagRelations, documentChunks } from './schema.js';

// Helper function to create clean slugs
function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Simple paragraph-based text chunker for RAG seeding
function chunkText(text: string, documentId: number): Array<{
  documentId: number;
  chunkIndex: number;
  chunkContent: string;
  tokenCount: number;
}> {
  // Split content by double newlines (paragraphs)
  const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 10);
  const chunks: any[] = [];
  
  let currentChunk = '';
  let chunkIndex = 0;
  
  for (const para of paragraphs) {
    // If paragraph itself is huge, split by sentences or just take it as is
    if ((currentChunk + '\n\n' + para).length > 600 && currentChunk.length > 0) {
      chunks.push({
        documentId,
        chunkIndex,
        chunkContent: currentChunk.trim(),
        // Simple token estimator: ~4 characters per token
        tokenCount: Math.ceil(currentChunk.length / 4)
      });
      chunkIndex++;
      currentChunk = para;
    } else {
      currentChunk = currentChunk ? currentChunk + '\n\n' + para : para;
    }
  }
  
  if (currentChunk.trim().length > 0) {
    chunks.push({
      documentId,
      chunkIndex,
      chunkContent: currentChunk.trim(),
      tokenCount: Math.ceil(currentChunk.length / 4)
    });
  }
  
  return chunks;
}

async function seed() {
  console.log('🌱 Seeding WiseFinance production dataset...');

  try {
    // 1. Clear old data (cascade references handle dependencies in sqlite if fks active, or clear manually in reverse order)
    await db.delete(documentChunks);
    await db.delete(documentTagRelations);
    await db.delete(documentTags);
    await db.delete(documents);
    console.log('🧹 Cleared all existing finance document records.');

    // 2. Insert Tags
    console.log('🏷️ Seeding tags...');
    const tagsToInsert = [
      { name: 'Finance', slug: 'finance' },
      { name: 'SaaS', slug: 'saas' },
      { name: 'Investing', slug: 'investing' },
      { name: 'Risk', slug: 'risk' },
      { name: 'Taxes', slug: 'taxes' },
      { name: 'Operations', slug: 'operations' },
    ];
    
    const seededTags: any[] = [];
    for (const tag of tagsToInsert) {
      const res = await db.insert(documentTags).values(tag).returning();
      seededTags.push(res[0]);
    }
    
    const tagMap = new Map(seededTags.map(t => [t.slug, t.id]));

    // Helper to insert a document and returns its ID
    async function addDoc(title: string, content: string, summary: string, parentId: number | null, tags: string[], isPublished = 1) {
      const slug = slugify(title);
      const docInsert = await db.insert(documents).values({
        title,
        slug,
        content,
        summary,
        parentId,
        isPublished,
        metadataJson: JSON.stringify({
          seo: { title, description: summary },
          pinned: false
        })
      }).returning();
      
      const doc = docInsert[0];
      
      // Associate Tags
      for (const tSlug of tags) {
        const tagId = tagMap.get(tSlug);
        if (tagId) {
          await db.insert(documentTagRelations).values({
            documentId: doc.id,
            tagId
          });
        }
      }

      // Generate and Insert Chunks
      const chunks = chunkText(content, doc.id);
      if (chunks.length > 0) {
        await db.insert(documentChunks).values(chunks);
      }
      
      return doc;
    }

    // 3. Seed Hierarchy
    // Root level: Finance Overview
    const rootDoc = await addDoc(
      'Finance Overview',
      `# Corporate and Personal Finance Ecosystem

Welcome to the **WiseFinance Knowledge System**. This wiki serves as the single source of truth for corporate structures, investment protocols, tax configurations, and operational business metrics.

## Structured Financial Pillars

Our system is categorized into three distinct operational domains:

1. **SaaS Finance & Metrics**: Software-as-a-Service financial models, subscription unit economics, recurring cashflow pipelines, and specific SaaS tax guidelines.
2. **Investment Philosophy**: Capital allocation frameworks, stock valuation methodologies, diversification limits, and complex risk management protocols.
3. **Personal Finance**: Individual wealth-building strategies, budgeting frameworks, tax optimization, and long-term liquidity management.

## Navigating the Wiki

Use the sidebar tree explorer to drill down into nested topics. Each page automatically links to relevant subpages and includes contextual AI assistant references. Use **Ctrl+K** or **Cmd+K** anywhere in the system to summon the Command Palette for instant index-level searches.
`,
      'The master entrypoint for WiseFinance corporate structured wiki and asset management system.',
      null,
      ['finance']
    );

    // Level 1 Node: SaaS Finance
    const saasRoot = await addDoc(
      'SaaS Business Models',
      `# SaaS Financial Operations and Unit Economics

Software-as-a-Service (SaaS) business models rely heavily on predictable, recurring revenue streams. Unlike traditional transaction-based models, SaaS finances require tracking complex customer lifecycles, deferred revenue, and subscription renewal indicators.

## Core Financial Metrics

To run a highly-efficient SaaS corporate entity, finance controllers must master three golden ratios:

1. **LTV to CAC Ratio (Customer Lifetime Value to Customer Acquisition Cost)**:
   This measures the efficiency of sales and marketing. A healthy business maintains a ratio greater than **3.0x**.
   $$LTV = \\frac{ARPU \\times GrossMargin\\%}{ChurnRate}$$
   $$CAC = \\frac{TotalSalesMarketingCosts}{NewCustomersAcquired}$$

2. **The Rule of 40**:
   A rule of thumb that a SaaS company's growth rate plus its profit margin should exceed **40%**. For example, a firm growing at 30% YoY with a 15% EBITDA margin satisfies this rule at 45%.

3. **Net Revenue Retention (NRR)**:
   Reflects the change in recurring revenue from existing customers over a period, incorporating expansion revenue, cross-sells, downgrades, and churn. Ideal NRR exceeds **110%** for mid-market and enterprise businesses.
`,
      'Deep dive into recurring subscription financials, key unit economics ratios, and the Rule of 40 framework.',
      rootDoc.id,
      ['saas', 'finance']
    );

    // Level 2 Node under SaaS: SaaS Pricing
    await addDoc(
      'SaaS Pricing Models',
      `# Strategic SaaS Pricing Frameworks

SaaS pricing is the single most powerful lever for optimizing lifetime value (LTV). Pricing models dictate how revenue is earned, deferred, and recognized.

## Standard Pricing Architectures

* **Flat-Rate Pricing**: A single product, one set of features, and one monthly fee. While easy to sell, it leaves significant money on the table.
* **Tiered Pricing**: Offering multiple packages with distinct feature-sets or volume limits. Typically structured as Starter, Professional, and Enterprise tiers.
* **Usage-Based / Pay-As-You-Go**: Charging directly for metered metrics (e.g. database gigabytes, API calls, server runtime minutes). Align cost closely with value.
* **Per-User (Seat-Based) Pricing**: Charging for the number of active users. Popularized by productivity software like Slack or Notion.

## Optimization & Expansion

Expansion revenue through pricing tier upgrades is critical to achieving net negative churn. Align your pricing axis with your customer's growth metric to ensure expansion is natural and low-friction.
`,
      'Evaluating tiered, seat-based, and usage-based pricing models for maximum recurring yield.',
      saasRoot.id,
      ['saas', 'operations']
    );

    // Level 2 Node under SaaS: SaaS Cashflow
    await addDoc(
      'SaaS Cashflow Management',
      `# Subscription Cashflow and Working Capital

Cashflow management in SaaS is unique due to the timing difference between **Billings**, **Bookings**, and **Recognized Revenue**.

## Billings vs. Revenue Recognition

When an enterprise customer signs a $120,000 annual contract paid upfront:
* **Booking** is $120,000 (contract value committed).
* **Billing** is $120,000 (invoice sent and cash received in bank).
* **Recognized Revenue** is $10,000 per month for 12 months.

The remaining cash sits on the balance sheet as **Deferred Revenue** (a liability). Because SaaS entities get paid upfront, they can utilize this working capital to fund customer acquisition without taking on heavy external debt or equity dilution.

## Burning Rates & Runway

Keep a strict eye on the net burn rate:
$$NetBurn = TotalCashOutflows - TotalCashInflows$$
Ensure your **months of runway** (Cash Balance / Net Burn) is consistently above 18-24 months during expansion phases to shield against macro market cool-downs.
`,
      'Navigating recognized revenue, deferred revenue, upfront billings, and cash burn rate optimization.',
      saasRoot.id,
      ['saas', 'finance']
    );

    // Level 2 Node under SaaS: SaaS Taxes
    await addDoc(
      'SaaS Taxes and Compliance',
      `# Subscription Tax Regulations and Compliance

SaaS taxes involve complex multi-jurisdictional rules. Since software is delivered digitally, tax authorities globally have updated laws to tax software sales based on customer location rather than company headquarters.

## Sales Tax & VAT (Nexus)

In the United States, SaaS is taxable in over 30 states. Crossing a **Sales Nexus** (typically $100,000 in sales or 200 transactions within a state) triggers the legal obligation to register, collect, and remit local sales tax. In Europe and the UK, digital services are subject to **VAT (Value Added Tax)** from the very first euro of sales.

## R&D Tax Credits

SaaS companies investing in software engineering can offset payroll taxes through **Research & Development (R&D) Tax Credits** (e.g. Section 41 in the US). Eligible activities include:
* Developing proprietary AI matching algorithms.
* Architecting custom distributed database pipelines.
* Designing high-throughput search retrieval pipelines.

Document all engineering hours meticulously to claim these substantial corporate cash credits.
`,
      'Mastering SaaS sales tax nexus, VAT compliance, and engineering R&D tax credit optimization.',
      saasRoot.id,
      ['saas', 'taxes']
    );

    // Level 1 Node: Investing Strategies
    const investingRoot = await addDoc(
      'Investing Strategies',
      `# Corporate and Retail Capital Allocation

Investing is the art and science of deploying capital to achieve returns that exceed inflation, thereby compounding real purchasing power.

## Primary Asset Classes

1. **Equities (Stocks)**: Owning a fractional share of a business enterprise. High risk, high historical return.
2. **Fixed Income (Bonds)**: Lending money to governments or corporations. Low-to-moderate risk, consistent yield.
3. **Alternative Assets**: Real estate, commodities, private equity, and digital tokens. Offers low correlation to equity markets.

## Compounding Framework

The math of long-term compounding is exponential:
$$FV = PV \\times (1 + r)^n$$
A capital pool of $10,000 compounding at a reasonable **8% annual return** grows to over **$46,600 in 20 years** and **$100,600 in 30 years**. Start early, keep costs low, and reinvest dividends automatically.
`,
      'Introduction to asset allocation, long-term compounding formulas, and capital deployment strategies.',
      rootDoc.id,
      ['investing', 'finance']
    );

    // Level 2 Node under Investing: Stocks
    await addDoc(
      'Stocks and Equity Valuation',
      `# Analytical Equity Valuation and Stock Markets

Investing in public equities requires a structured analytical approach to separate market price from underlying business value.

## Fundamental Metrics

* **Price-to-Earnings (P/E) Ratio**: Price per share divided by Earnings Per Share (EPS). Represents how much investors pay for $1 of corporate earnings.
* **Debt-to-Equity (D/E) Ratio**: Total liabilities divided by shareholder equity. High D/E suggests aggressive leverage.
* **Return on Equity (ROE)**: Net income divided by shareholder equity. Measures how efficiently management generates profits from shareholder capital.

## Index Funds vs. Active Picking

Academic finance research shows that over a 15-year period, more than **90% of active fund managers** fail to beat a simple low-cost broad index fund (like an S&P 500 ETF). Passive index investing minimizes fees, guarantees market-average returns, and automates diversification.
`,
      'Applying basic metrics like P/E and ROE to analyze public companies, and index investing strategies.',
      investingRoot.id,
      ['investing']
    );

    // Level 2 Node under Investing: Risk
    await addDoc(
      'Portfolio Risk Management',
      `# Risk Mitigation and Portfolio Allocation

Risk is not simply the probability of losing money; it is the volatility of returns and the potential for permanent capital loss.

## Diversification & Asset Allocation

Diversification is the only "free lunch" in finance. By holding non-correlated assets, you can reduce portfolio volatility without sacrificing long-term returns.

* **Sectored Correlation**: Do not hold stocks exclusively in one sector (e.g., technology). If tech takes a downturn, your entire portfolio suffers.
* **Rebalancing**: Periodically selling winning assets and buying underperforming ones to restore your target asset allocation (e.g. 70% equities, 30% bonds).

## Modern Portfolio Theory (MPT)

MPT utilizes mathematical models to maximize portfolio expected return for a given level of risk. The **Sharpe Ratio** measures risk-adjusted return:
$$Sharpe = \\frac{R_p - R_f}{\\sigma_p}$$
Where $R_p$ is portfolio return, $R_f$ is risk-free interest rate, and $\\sigma_p$ is the portfolio standard deviation. Aim to construct a portfolio along the "efficient frontier" for maximum risk-adjusted compound growth.
`,
      'Evaluating Sharpe ratio, sectored correlations, portfolio rebalancing, and Modern Portfolio Theory.',
      investingRoot.id,
      ['investing', 'risk']
    );

    // Level 1 Node: Personal Finance
    await addDoc(
      'Personal Finance and Budgeting',
      `# Individual Wealth Architecture and Budgeting

Personal finance is 80% behavior and 20% head knowledge. Creating a sustainable personal balance sheet is the foundation of corporate investment.

## The 50/30/20 Budgeting Rule

A clean, easy-to-follow cash allocation framework:
* **50% Needs**: Essential housing, groceries, utilities, and debt minimums.
* **30% Wants**: Dining out, entertainment, travel, and hobbies.
* **20% Savings**: Wealth accumulation, high-yield savings accounts, and investment accounts.

## Emergency Reserves

Before investing a single dollar in volatile stock markets, construct an emergency cash fund containing **3 to 6 months of living expenses**. Keep this cash in a liquid, high-yield savings account (HYSA) to act as a financial buffer against sudden layoffs or medical emergencies.
`,
      'Structured personal wealth rules, the 50/30/20 budgeting framework, and emergency fund reserves.',
      rootDoc.id,
      ['finance']
    );

    console.log('✅ WiseFinance database seeded successfully!');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

seed();
