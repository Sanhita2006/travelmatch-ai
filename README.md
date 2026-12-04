 <div align="center">

# ✈️ TRAVELMATCH AI

### YOUR JOURNEY. YOUR BUDGET. YOUR PERFECT MATCH.

**The Intelligent Travel Planning & Multi-Supplier Optimization Platform**

Discover smarter routes. Compare travel possibilities. Optimize every decision.

A unified travel intelligence platform that transforms complex trip planning into a personalized, preference-aware experience.

<br/>

[![React](https://img.shields.io/badge/React-Frontend-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-Build_Tool-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Database-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Amadeus](https://img.shields.io/badge/Amadeus-Flight_API-003B71?style=for-the-badge)](https://developers.amadeus.com/)

<br/>

[Explore Project](https://github.com/Sanhita2006/travelmatch-ai) · [Report a Bug](https://github.com/Sanhita2006/travelmatch-ai/issues) · [Request a Feature](https://github.com/Sanhita2006/travelmatch-ai/issues)

</div>

---

# 🌎 01 — THE VISION

**What if planning an entire trip could be as simple as describing your dream journey?**

Travel planning is fragmented.

One platform for flights. Another for hotels. Multiple websites for transport, activities, prices, and comparisons.

Travelers often spend hours trying to find the right combination of affordability, convenience, comfort, and personal preferences.

### Introducing TravelMatch AI

TravelMatch AI is a full-stack travel planning and optimization application designed to bring these decisions together.

It combines a multi-strategy optimization engine, personalized preference weighting, travel comparison workflows, and trip management features to help users discover travel options that better match their needs.

<blockquote>
  <b>Our Mission</b>

  Turn complicated travel decisions into intelligent, understandable, and personalized travel recommendations.
</blockquote>

---

# 💡 02 — THE PROBLEM & OUR SOLUTION

<table>
<tr>
<th>Traditional Travel Planning</th>
<th>TravelMatch AI Approach</th>
</tr>
<tr>
<td>Manual comparison across platforms</td>
<td>Unified travel comparison workflow</td>
</tr>
<tr>
<td>Different budget requirements</td>
<td>Budget-aware option evaluation</td>
</tr>
<tr>
<td>One-size-fits-all recommendations</td>
<td>Travel DNA preference weighting</td>
</tr>
<tr>
<td>Complex group coordination</td>
<td>Group optimization workflow</td>
</tr>
<tr>
<td>Repeated manual price checking</td>
<td>Price Watch workflow</td>
</tr>
<tr>
<td>Difficulty evaluating alternatives</td>
<td>Smart Alternatives calculations</td>
</tr>
</table>

---

# ⚡ 03 — HOW TRAVELMATCH AI WORKS

### From a simple travel idea to an optimized travel decision.

The entire process follows a structured workflow. Each stage contributes information to the next stage until the user receives the final travel results.

```mermaid
flowchart TD
    A(["👤 START<br/>Traveler enters trip details"])
    
    B["📍 DESTINATION<br/>Where do you want to go?"]
    
    C["💰 BUDGET<br/>Set your spending limit"]
    
    D["🧬 TRAVEL DNA<br/>Understand personal preferences"]
    
    E["🔎 TRAVEL DISCOVERY<br/>Explore flights, stays and activities"]
    
    F["⚙️ OPTIMIZATION ENGINE<br/>Evaluate available travel options"]
    
    G["📊 SIX STRATEGIES<br/>Compare cost, comfort and preferences"]
    
    H["🎯 SMART MATCHING<br/>Generate scored recommendations"]
    
    I["🔄 ALTERNATIVES<br/>Explore other suitable combinations"]
    
    J["📋 FINAL RESULTS<br/>Review your optimized trip"]
    
    K(["💾 SAVE YOUR TRIP<br/>Manage your travel plans"])

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
    H --> I
    I --> J
    J --> K

    style A fill:#172554,color:#fff,stroke:#60A5FA
    style D fill:#312E81,color:#fff,stroke:#A78BFA
    style F fill:#064E3B,color:#fff,stroke:#34D399
    style G fill:#164E63,color:#fff,stroke:#22D3EE
    style H fill:#713F12,color:#fff,stroke:#FBBF24
    style K fill:#14532D,color:#fff,stroke:#4ADE80
```

### Understanding the journey

| Stage | What happens |
|---|---|
| 01 — Input | User enters destination and trip requirements |
| 02 — Budget | Defines the available travel budget |
| 03 — Travel DNA | Applies personal travel preferences |
| 04 — Discovery | Explores available or demo travel options |
| 05 — Evaluation | Optimization engine evaluates choices |
| 06 — Matching | Six strategies help score alternatives |
| 07 — Results | Displays recommendations and comparisons |
| 08 — Management | User saves and manages trip information |

---

# 🧠 04 — THE INTELLIGENCE BEHIND THE PLATFORM

### One travel problem. Multiple optimization strategies.

The core of TravelMatch AI is its optimization engine, located inside `src/engine/`.

Instead of relying on a single selection criterion, the engine uses six optimization strategies and preference-based weights to evaluate travel choices.

### Core Optimization Capabilities

<details>
<summary><b>01. Multi-Strategy Optimization</b></summary>

Evaluates travel choices using six optimization strategies rather than relying on only one fixed selection criterion.

</details>

<details>
<summary><b>02. Travel DNA Weighting</b></summary>

Uses preference weights to represent what matters to an individual traveler and incorporates them into recommendation calculations.

</details>

<details>
<summary><b>03. Explainable Recommendations</b></summary>

Provides explanations alongside optimization results so users can better understand the evaluation.

</details>

<details>
<summary><b>04. Smart Alternatives</b></summary>

Evaluates alternative travel choices using the optimization logic.

</details>

<details>
<summary><b>05. Group Optimization</b></summary>

Provides calculations for group travel scenarios where different travelers may have different preferences and budgets.

</details>

<details>
<summary><b>06. Price Watch Calculations</b></summary>

Supports price-watch workflows and on-demand price checking.

</details>

---

# ✨ 05 — EXPLORE THE PLATFORM

### Everything your travel planning workflow needs.

<table>
<tr>
<td width="50%">

### ✈️ Flight Intelligence

Compare flight options through the Amadeus flight-search integration.

- Flight search endpoint
- Flight comparison
- Optimization scoring
- Test API environment

</td>
<td width="50%">

### 🏨 Stay & Travel Planning

Explore accommodation and other travel planning options.

- Stay selection workflow
- Transportation options
- Activities
- Combined planning

</td>
</tr>
<tr>
<td width="50%">

### 🧬 Travel DNA

Build a preference-aware travel experience.

- Personal preferences
- Preference weights
- Personalized scoring
- Explainable results

</td>
<td width="50%">

### 👥 Group Optimizer

Make group travel decisions easier.

- Group planning workflow
- Different preferences
- Budget considerations
- Optimization calculations

</td>
</tr>
<tr>
<td width="50%">

### 💸 Price Watch

Manage and review selected travel prices.

- Save price-watch items
- Track price information
- Check prices on demand

</td>
<td width="50%">

### 🔄 Smart Alternatives

Explore alternative travel choices.

- Alternative evaluation
- Recommendation scoring
- Preference-based comparison

</td>
</tr>
<tr>
<td width="50%">

### 🗺️ Destination Explorer

Explore destinations and organize travel planning.

</td>
<td width="50%">

### 📋 My Trips & Account

Manage trip information, bookings, search history, and demo profiles.

</td>
</tr>
</table>

---

# 🏗️ 06 — SYSTEM ARCHITECTURE

### How the components connect

The application combines a React frontend, optimization logic, optional external integrations, and a database access layer.

```mermaid
flowchart TB

    U(["👤 USER"])

    subgraph FRONTEND["PRESENTATION LAYER"]
        A["React Application"]
        B["Trip Planner"]
        C["Travel DNA"]
        D["Results & Dashboard"]
    end

    subgraph CORE["CORE LOGIC LAYER"]
        E["Optimization Engine"]
        F["Six Strategies"]
        G["Group & Price Watch Logic"]
    end

    subgraph SERVICES["INTEGRATION LAYER"]
        H["Flight API Endpoint"]
        I["Database Access Layer"]
        J["Search & Cache"]
    end

    subgraph EXTERNAL["EXTERNAL SERVICES"]
        K[("Supabase / PostgreSQL")]
        L["Amadeus Flight API"]
        M["Browser LocalStorage"]
    end

    U --> A
    A --> B
    A --> C
    A --> D

    B --> E
    C --> E
    E --> F
    E --> G

    E --> H
    E --> I
    I --> J

    H --> L
    I --> K
    A --> M

    style U fill:#172554,color:#fff,stroke:#60A5FA
    style E fill:#064E3B,color:#fff,stroke:#34D399
    style K fill:#164E63,color:#fff,stroke:#22D3EE
    style L fill:#164E63,color:#fff,stroke:#22D3EE
    style M fill:#713F12,color:#fff,stroke:#FBBF24
```

### Architecture Components

| Layer | Responsibility |
|---|---|
| Presentation | User interface and trip-planning screens |
| Core Logic | Optimization and scoring calculations |
| Integration | API requests, database access, and search utilities |
| Data | Supabase and local browser storage |

---


## 🛠️ 07 — TECHNOLOGY STACK

<div align="center">

### Built with Modern Technologies

*Powering the TravelMatch AI experience with a modern technology ecosystem.*

<br/>

<img src="https://skillicons.dev/icons?i=react,vite,js,supabase,postgres,nodejs,vercel,html,css,git,github&theme=dark&perline=11" alt="TravelMatch AI Technology Stack"/>

</div>

<br/>

### 💻 Technology & Purpose

<table>
<thead>
<tr>
<th align="center">Technology</th>
<th align="center">Purpose</th>
</tr>
</thead>
<tbody>
<tr>
<td>⚛️ **React 19**</td>
<td>Component-based frontend application and UI development.</td>
</tr>
<tr>
<td>⚡ **Vite 5**</td>
<td>Fast development server and production build tooling.</td>
</tr>
<tr>
<td>🟨 **JavaScript ES Modules**</td>
<td>Application logic, travel workflows and optimization calculations.</td>
</tr>
<tr>
<td>🟢 **Supabase**</td>
<td>Database client integration and backend services.</td>
</tr>
<tr>
<td>🐘 **PostgreSQL**</td>
<td>Relational database and structured data management.</td>
</tr>
<tr>
<td>🟩 **Node.js**</td>
<td>JavaScript runtime and optimization engine testing.</td>
</tr>
<tr>
<td>▲ **Vercel**</td>
<td>Deployment configuration and hosting workflow.</td>
</tr>
<tr>
<td>🌐 **HTML5**</td>
<td>Web page structure and semantic content.</td>
</tr>
<tr>
<td>🎨 **CSS3**</td>
<td>Responsive layouts and interface styling.</td>
</tr>
<tr>
<td>🔀 **Git & GitHub**</td>
<td>Version control, source code management and repository hosting.</td>
</tr>
</tbody>
</table>

<br/>

### ✈️ External API Integration

<div align="center">

<a href="https://developers.amadeus.com/">
<img src="https://img.shields.io/badge/AMADEUS-Flight_Search_API-003B71?style=for-the-badge" alt="Amadeus Flight API"/>
</a>

**Amadeus API**

<sub>Flight search integration through a server-side API endpoint.</sub>

</div>

<br/>

### 🧩 Additional Technologies & Concepts

- Multi-strategy optimization algorithms.
- Travel DNA preference weighting.
- Supabase database integration.
- PostgreSQL Row Level Security.
- REST API integration.
- Browser LocalStorage.
- Responsive web design.

---


# 📂 08 — PROJECT STRUCTURE

```text
travelmatch-ai/
│
├── api/
│   └── flights.js
│
├── legacy-demo/
│   └── index.html
│
├── scripts/
│
├── src/
│   ├── engine/
│   │   └── Optimization Strategies
│   │
│   └── lib/
│       ├── db.js
│       └── search.js
│
├── supabase/
│   ├── schema.sql
│   └── rls_test.sql
│
├── tests/
│   └── engine.test.mjs
│
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── vercel.json
├── vite.config.js
│
└── README.md
```

---

# 🚀 09 — GETTING STARTED

### Run TravelMatch AI on your local machine.

**Prerequisites**

- Node.js 20+
- npm
- Git

### Step 1 — Clone the repository

```bash
git clone https://github.com/Sanhita2006/travelmatch-ai.git
```

### Step 2 — Open the project

```bash
cd travelmatch-ai
```

### Step 3 — Install dependencies

```bash
npm install
```

### Step 4 — Start development server

```bash
npm run dev
```

### Step 5 — Open in browser

Open the local URL displayed in your terminal.

<blockquote>
  <b>Quick Demo Mode</b>

  No external API credentials are required to explore the local demo experience. Trip information is saved in the browser's localStorage.
</blockquote>

### Step 6 — Run tests

```bash
npm test
```

### Step 7 — Production build

```bash
npm run build
```

---

# 🔐 10 — DATABASE & API CONFIGURATION

TravelMatch AI includes optional Supabase and Amadeus integration scaffolding.

### Supabase Configuration

1. Create a project at [Supabase](https://supabase.com/).
2. Open SQL Editor.
3. Execute `supabase/schema.sql`.
4. Execute `supabase/rls_test.sql`.
5. Add your project URL and anon key to `.env`.

### Amadeus Flight API

1. Register at [Amadeus for Developers](https://developers.amadeus.com/).
2. Create an application.
3. Obtain your test credentials.
4. Configure the credentials in your environment.
5. Test the server-side endpoint with valid credentials.

### Environment Variables

Copy `.env.example` to `.env` and configure:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

AMADEUS_CLIENT_ID=your_client_id
AMADEUS_CLIENT_SECRET=your_client_secret
AMADEUS_ENV=test
```

**Security:** Never commit `.env` or expose private API secrets in frontend code. Keep Amadeus credentials server-side.

---

# 📊 11 — IMPLEMENTATION STATUS

Transparency matters. Here is the current state of the project.

| Component | Implementation |
|---|---|
| React application | Complete |
| Optimization engine | Implemented |
| Six optimization strategies | Implemented |
| Travel DNA weighting | Implemented |
| Recommendation explanations | Implemented |
| Smart Alternatives | Implemented |
| Group Optimizer calculations | Implemented |
| Price Watch calculations | Implemented |
| Main application screens | Built |
| Local demo mode | Working |
| Supabase schema | Included |
| RLS test script | Included |
| Amadeus server endpoint | Implemented |
| Live Amadeus API | Requires credentials and verification |
| Live hotel suppliers | Not integrated |
| Live transport suppliers | Not integrated |
| Automatic background price alerts | Not implemented |

### Testing Information

- 15 optimization engine unit tests reported in project notes.
- 45 browser demo checks reported in project notes.
- 8 database security checks included in the RLS test script.

**Important:** The project was not verified with a production build or real external API credentials in its original development environment. Run the commands above and verify external integrations before deployment.

---

# 🔒 12 — DATA & SECURITY

- Demo data is stored in browser localStorage.
- Demo data is not synchronized between different devices.
- Supabase provides the optional account-based persistence layer.
- Database security policies should be verified in your own Supabase project.
- API secrets must remain server-side.
- Never upload private credentials to GitHub.

---

# 🛣️ 13 — FUTURE ROADMAP

We want to evolve TravelMatch AI into a more comprehensive travel intelligence platform.

| Upcoming Enhancement | Goal |
|---|---|
| Live Hotel Integration | Real accommodation availability |
| Transport APIs | More accurate transport options |
| Advanced Personalization | Better preference-based recommendations |
| Automated Price Alerts | Scheduled price monitoring |
| Collaborative Planning | Real-time group coordination |
| AI Recommendation Layer | More advanced conversational travel assistance |
| Mobile Experience | Improved mobile-first planning |

---

# 🤝 14 — CONTRIBUTING

Contributions, suggestions, and feature requests are welcome!

1. Fork the repository.
2. Create a new branch.

```bash
git checkout -b feature/your-feature
```

3. Make your changes.
4. Test your implementation.
5. Commit your changes.

```bash
git commit -m "Add: your feature"
```

6. Push your branch.

```bash
git push origin feature/your-feature
```

7. Open a Pull Request.

---

# 👩‍💻 15 — AUTHOR

<div align="center">

### Sanhita Bhattacharjee

**Creator & Developer of TravelMatch AI**

Building intelligent solutions to simplify complex real-world decisions.

[![GitHub](https://img.shields.io/badge/GitHub-Sanhita2006-181717?style=for-the-badge&logo=github)](https://github.com/Sanhita2006)

</div>

---

<div align="center">

# ✈️ TRAVELMATCH AI

### Don't just plan a trip. Optimize the journey.

**Your Journey. Your Budget. Your Perfect Match.**

If you like this project, don't forget to ⭐ the repository!

Made with ❤️ by Sanhita Bhattacharjee.

</div>
