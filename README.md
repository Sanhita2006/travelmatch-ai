 
<div align="center">

# ✈️ TravelMatch AI

### Your Journey. Your Budget. Your Perfect Match.

**An Intelligent Travel Planning & Multi-Supplier Optimization Platform**

Plan smarter, compare better, and discover the most optimized travel experience — all in one place.

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Database-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

[**Explore Repository**](https://github.com/Sanhita2006/travelmatch-ai) · [**Report Bug**](https://github.com/Sanhita2006/travelmatch-ai/issues)

</div>

---

## 🌍 Overview

**TravelMatch AI** is an intelligent, full-stack travel planning and optimization platform designed to simplify the way people plan their journeys.

Traditional travel platforms often require users to compare multiple websites, suppliers, prices, and travel options manually. This process is time-consuming and makes it difficult to find the best combination of affordability, convenience, and personal preferences.

TravelMatch AI addresses this challenge through a centralized travel optimization system.

Instead of simply displaying travel options, it evaluates different combinations of travel components and helps users discover a more suitable travel plan based on their budget, preferences, and priorities.

From flight comparisons to accommodation planning, group travel optimization, and price monitoring workflows, TravelMatch AI aims to make travel planning smarter and more personalized.

> **Our Vision:** Transform complicated travel decisions into a smarter, simpler, and more personalized planning experience.

---

## 🎯 The Problem We're Solving

Planning a trip involves multiple challenges:

- ✈️ Comparing flights from different options.
- 🏨 Finding suitable accommodation within a budget.
- 🚆 Coordinating transportation and activities.
- 💰 Balancing cost, comfort, and convenience.
- 👥 Managing group travel preferences.
- 📉 Keeping track of changing travel prices.
- ⏳ Spending too much time switching between platforms.

### 💡 Our Solution

TravelMatch AI brings these workflows together into one unified platform.

It uses a multi-strategy optimization engine to evaluate travel options, assign preference-based weights, and generate explainable recommendations.

---

## ✨ Key Features

### 1. 🧠 Intelligent Trip Optimization

A multi-strategy optimization engine evaluates travel options according to user preferences and budget.

- Six optimization strategies.
- Travel DNA-based preference weighting.
- Cost and convenience evaluation.
- Personalized recommendation scoring.
- Explanation of optimization results.

### 2. ✈️ Flight Search & Comparison

Explore available flight options and compare them to make better travel decisions.

- Amadeus flight API integration.
- Server-side flight search endpoint.
- Flight comparison and scoring.
- Support for Amadeus test environment.

*Live flight search requires valid Amadeus API credentials.*

### 3. 🏨 Multi-Supplier Travel Planning

Plan different parts of a journey from one place.

- Flight planning.
- Accommodation selection.
- Transportation planning.
- Activity planning.
- Combined travel experience evaluation.

*Accommodation, transport, and activity options currently use demonstration data.*

### 4. 🎯 Travel DNA

Travel DNA represents a user's travel preferences and helps personalize optimization results.

It allows the optimization engine to consider different priorities rather than treating every traveler equally.

### 5. 🔄 Smart Alternatives

Explore alternative travel choices when the initial option does not match your expectations.

The system helps evaluate alternative combinations based on optimization criteria.

### 6. 👥 Group Travel Optimizer

Group travel introduces different budgets and preferences.

The Group Optimizer provides a workflow for evaluating travel choices for multiple travelers and balancing their requirements.

### 7. 💰 Price Watch

Keep track of selected travel prices through the Price Watch workflow.

- Create price alerts.
- Save tracked options.
- Review price information.
- Check prices on demand.

*Background monitoring and automatic notifications are not currently enabled.*

### 8. 🗺️ Destination Explorer

Explore destinations and organize your travel planning experience through the destination workflow.

### 9. 📋 My Trips & Booking Management

Keep your travel planning information organized.

- Saved trips.
- Booking records.
- Search history.
- Travel preferences.
- Account management.

### 10. 👤 Demo Profiles & Local Mode

Explore the application without configuring external API credentials.

- Local demo mode.
- Switchable demo profiles.
- Browser-based data persistence.
- Sample travel information.

---

## ⚙️ How It Works

TravelMatch AI follows a structured optimization workflow.

```mermaid
flowchart TD
    A["👤 User Input"] --> B["💰 Budget & Preferences"]
    B --> C["🧬 Travel DNA"]
    C --> D["🔍 Travel Options"]
    D --> E["🧠 Optimization Engine"]
    E --> F["📊 Multi-Strategy Evaluation"]
    F --> G["🎯 Optimized Recommendations"]
    G --> H["📋 Trip Results"]
    H --> I["💾 Save & Manage Trips"]
```

### Optimization Workflow

| Stage | Description |
|---|---|
| User Input | Collect travel requirements |
| Preference Analysis | Understand budget and priorities |
| Travel DNA | Apply personalized preference weights |
| Option Evaluation | Evaluate available travel choices |
| Optimization | Apply six optimization strategies |
| Recommendation | Generate scored alternatives |
| Results | Present travel planning outcomes |

---

## 🧠 Optimization Engine

One of the core components of TravelMatch AI is its dedicated optimization engine.

Rather than relying on a single selection criterion, the engine uses multiple strategies and preference weights to evaluate travel choices.

**Core capabilities:**

- Six optimization strategies.
- Travel DNA preference weights.
- Smart alternative generation.
- Group optimization calculations.
- Price Watch calculations.
- Explainable recommendation results.

The objective is to help users understand not only which option is recommended, but also why that option may better match their requirements.

---

## 🏗️ Project Architecture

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
│   │   └── Optimization Logic
│   │
│   ├── lib/
│   │   ├── db.js
│   │   └── search.js
│   │
│   └── Application Components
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
└── README.md
```

*The architecture above highlights the main project directories and configuration files.*

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React 19 | Frontend application |
| Vite 5 | Development and build tooling |
| JavaScript ES6+ | Application logic |
| Supabase | Database and authentication integration |
| PostgreSQL | Relational database |
| Amadeus API | Flight search integration |
| Node.js | JavaScript runtime |
| Vercel | Deployment configuration |
| HTML5 & CSS3 | User interface |

---

## 🔐 Database & Security

TravelMatch AI includes a Supabase-based database architecture.

Key components:

- PostgreSQL database schema.
- Row Level Security (RLS).
- User-specific data access.
- Database access layer.
- Search and caching utilities.

The repository includes:

- `supabase/schema.sql`
- `supabase/rls_test.sql`

The included RLS test script contains eight security checks. Run it against your own Supabase project to validate the deployed database policies.

---

## 🚀 Getting Started

Follow these steps to run TravelMatch AI locally.

### Prerequisites

Make sure you have installed:

- [Node.js 20+](https://nodejs.org/)
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Sanhita2006/travelmatch-ai.git
```

### 2. Navigate to the Project

```bash
cd travelmatch-ai
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npm run dev
```

### 5. Open in Browser

Open the local URL displayed in your terminal.

The application can run in local demo mode without configuring external API credentials.

---

## 🔑 Environment Configuration

For full integration, create a `.env` file in the project root.

Start by copying the example configuration:

```bash
cp .env.example .env
```

Configure the following variables:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

AMADEUS_CLIENT_ID=your_amadeus_client_id
AMADEUS_CLIENT_SECRET=your_amadeus_client_secret

AMADEUS_ENV=test
```

### Supabase Setup

1. Create a project on [Supabase](https://supabase.com/).
2. Open the SQL Editor.
3. Execute `supabase/schema.sql`.
4. Execute `supabase/rls_test.sql`.
5. Add your Supabase credentials to `.env`.

### Amadeus Setup

1. Create an account at [Amadeus for Developers](https://developers.amadeus.com/).
2. Create an application.
3. Obtain your API credentials.
4. Add your credentials to `.env`.
5. Keep `AMADEUS_ENV=test` for the test environment.

**Security Note:** Never commit your `.env` file or expose your Amadeus client secret in frontend code.

---

## 🧪 Testing

Run the optimization engine tests:

```bash
npm test
```

Create a production build:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

---

## 📊 Current Implementation Status

We believe in transparent development. Here is the current implementation status of TravelMatch AI.

| Component | Status |
|---|---|
| React + Vite application | ✅ Implemented |
| Six-strategy optimization engine | ✅ Implemented |
| Travel DNA weighting | ✅ Implemented |
| Smart Alternatives | ✅ Implemented |
| Group Optimizer calculations | ✅ Implemented |
| Price Watch calculations | ✅ Implemented |
| Supabase schema | ✅ Prepared |
| RLS test suite | ✅ Included |
| Amadeus flight API endpoint | ✅ Implemented |
| Local demo mode | ✅ Implemented |
| Frontend planning screens | ✅ Implemented |
| Live Supabase integration | ⚙️ Requires configuration and verification |
| Live Amadeus flight search | ⚙️ Requires API credentials and verification |
| Live hotel and transport suppliers | 🔜 Future enhancement |
| Automated background price alerts | 🔜 Future enhancement |

**Important:** The project is a functional prototype. Live third-party integrations require external credentials and environment configuration. Hotel, transportation, and activity listings currently use demo data.

---

## 🔮 Future Roadmap

We aim to evolve TravelMatch AI into a more comprehensive travel intelligence platform.

Planned enhancements include:

- 🤖 Advanced AI-powered travel recommendations.
- 🌐 More real-time travel supplier integrations.
- 🏨 Live hotel and accommodation search.
- 🚆 Real-time transportation availability.
- 📈 Automated price tracking and notifications.
- 👥 More advanced collaborative group planning.
- 🧠 Improved preference learning and personalization.
- 📱 Mobile-friendly travel planning experience.
- ☁️ Improved cloud-based trip synchronization.

---

## 💡 Why TravelMatch AI?

| Traditional Travel Planning | TravelMatch AI |
|---|---|
| Manual comparison | Centralized comparison workflow |
| Separate planning tools | Unified travel planning |
| Fixed selection criteria | Preference-based optimization |
| Difficult group coordination | Group optimization workflow |
| Manual price checking | Price Watch workflow |
| Limited explanation | Explainable recommendations |

---

## 🤝 Contributing

Contributions, suggestions, and feature requests are welcome!

1. Fork the repository.
2. Create a new branch.

```bash
git checkout -b feature/your-feature-name
```

3. Make your changes.
4. Commit your changes.

```bash
git commit -m "Add: your feature description"
```

5. Push your branch.

```bash
git push origin feature/your-feature-name
```

6. Open a Pull Request.

---

## 👩‍💻 Author

<div align="center">

### Sanhita Bhattacharjee

**Developer & Creator of TravelMatch AI**

Building technology that makes complex decisions simpler.

[![GitHub](https://img.shields.io/badge/GitHub-Sanhita2006-181717?style=for-the-badge&logo=github)](https://github.com/Sanhita2006)

</div>

---

## ⭐ Support the Project

If you find TravelMatch AI interesting or useful:

- ⭐ Star this repository.
- 🍴 Fork the project.
- 💬 Share your feedback.
- 🤝 Contribute ideas and improvements.

Your support motivates further development!

---

<div align="center">

### ✈️ Travel Smarter. Explore Further. Optimize Everything.

**TravelMatch AI — Your Journey, Intelligently Planned.**

Made with ❤️ and ☕

</div>

