# 🪙 WiseFinance Corporate Documentation & AI Research Engine

Welcome to **WiseFinance**, a state-of-the-art, high-fidelity corporate wiki documentation engine and financial AI research workspace. 

This platform serves as an interactive financial ledger and corporate knowledge graph, allowing corporate agents to research, document, and publish comprehensive corporate reports using an advanced markdown engine, while consulting a context-aware RAG-based AI assistant.

---

## 🚀 Key Features

### 1. Premium Streamdown Ingestion Engine
Both the main client viewer and the CMS panel utilize the official `<Streamdown>` compiler component coupled with rich AST-level markdown customizations to deliver a state-of-the-art reading experience:
*   **📐 Comprehensive LaTeX Math Math Support**: Direct rendering of block and inline equations via `@streamdown/math` styling.
*   **💻 GitHub Code Highlighting**: Automatic light/dark switching syntax block parser powered by `@streamdown/code`.
*   **🌸 CJK Language Processor**: Full parsing capabilities for Chinese, Japanese, and Korean character sequences via `@streamdown/cjk`.
*   **📊 Live Mermaid Diagrams**: Instantly renders visual flowchart schemas, charts, and sequence diagrams inline using `@streamdown/mermaid`.
*   **🔗 Auto-Anchor Slugs**: Automatically converts headers dynamically into smooth-scroll anchor tags with custom `scroll-mt-16` spacing.

### 2. Multi-Modal AI Prompt Composer
The AI assistant panel boasts an advanced, interactive multi-modal chat composer designed to mirror premium consumer AI platforms:
*   **📂 Background Upload Pipeline**: Upload any media format (images, videos, spreadsheets, code files, archives) instantly upon selection.
*   **📸 Dynamic Screen Capture**: Integrates browser-native screen-sharing loops directly inside the workspace toolbar, letting you capture a screenshot, upload it instantly, and attach it to your prompt.
*   **📋 Clipboard Paste Ingestion**: Paste files or screenshot images directly into the composer to attach them instantly.
*   **📦 Drag & Drop Zones**: Highlighted drop regions that automatically absorb and trigger background file uploads on drop.
*   **📈 Auto-Growing Canvas**: Dense textarea input that grows dynamically from `24px` up to `128px` tall and submits on `Enter` (and creates new lines on `Shift + Enter`).
*   **💬 Background-Free Responses**: Minimal, borderless AI answers taking the full sidebar width, styled in-line with the primary website grid.

### 3. High-Performance Panel Resizer
*   **↕️ Custom Mouse Event Tracking Handle**: Implemented standard drag-and-resize logic allowing agents to slide the AI Sidebar column dynamically between **240px and 600px** with fluid, sub-millisecond redraw latency.

### 4. Enterprise File Upload & Disk Routing
*   **📁 Unlimited MIME-Type Uploads**: Excludes filtering to allow spreadsheet assets, media bundles, and financial models.
*   **📦 50MB Payload Allowance**: Accommodates rich media datasets.
*   **📂 Multi-Category Dynamic Paths**: Automatically sorts uploaded payloads into standard directories:
    *   `images/` for web graphics.
    *   `videos/` for corporate logs.
    *   `documents/` for sheets, ledgers, and PDFs.
    *   `assets/` for general archives and custom binary files.

---

## 🏗️ Monorepo Structure

WiseFinance is organized as a multi-workspace monorepo managed under Bun workspaces:

```
├── backend/                  # SQLite, Express, Drizzle ORM, SSE Chat Pipeline
├── main-website/             # Financial client reader viewer and AI chat panel
├── cms-panel/                # Corporate Documentation Editor with Split live preview
├── package.json              # Monorepo workspaces coordinator
└── README.md                 # Project dossier documentation
```

### 🔹 `/backend`
*   **Database**: SQLite managed seamlessly with **Drizzle ORM** for low-latency queries.
*   **Server**: Express-powered Node environment serving REST endpoints and high-frequency SSE pipelines for streaming AI chats.
*   **Storage Router**: Dynamic multer middleware sorting files into dynamic catalog directories recursively.

### 🔹 `/main-website`
*   **Vite + React**: Responsive corporate reading client.
*   **TailwindCSS V4**: Integrated theme mapping the HSL developer aesthetic.
*   **Zustand**: High-speed unified AI session store.

### 🔹 `/cms-panel`
*   **Administrative Workspace**: Editor panel supporting parent-nested document mapping, drafts, published logs, and tag taxonomies.
*   **Split Pane Live Preview**: Instantly processes raw markdown inputs into beautiful streamdown templates side-by-side.

---

## 🛠️ Quickstart Installation

Ensure you have **Bun** installed globally on your machine.

### 1. Install Workspace Dependencies
Execute at the root of the monorepo to resolve package dependencies across all workspaces:
```bash
bun install
```

### 2. Configure Local Database
Navigate to the backend workspace, set up your local environment file, and run database migrations:
```bash
cd backend
cp .env.example .env     # Configure database pathing
bun run db:push          # Push SQLite schema definitions via Drizzle
cd ..
```

### 3. Spin up Development Servers
Run the unified developer server script at the monorepo root:
```bash
bun run dev
```
This spins up three concurrent servers:
*   **Backend Server**: [http://localhost:5000](http://localhost:5000)
*   **Main Website**: [http://localhost:5173](http://localhost:5173)
*   **CMS Panel**: [http://localhost:5174](http://localhost:5174)

---

## 📦 Production Builds

To compile production-ready, highly optimized Static Assets and TypeScript packages for deployment:
```bash
bun run build
```
This executes workspace-level build filters:
1.  **Backend Workspace**: Bundles schema controllers.
2.  **Client Workspace**: Minifies static bundles.
3.  **CMS Workspace**: Packs administrative code blocks.
