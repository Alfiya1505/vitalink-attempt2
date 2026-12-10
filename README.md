# VITALINK — Healthcare Supply Intelligence Network

**The right medicine. The right place. Before it's needed.**

VITALINK is a healthcare supply intelligence prototype designed to help healthcare facilities identify potential essential medicine stockouts before they happen.

It monitors simulated medicine inventory across multiple facilities, detects supply risks, and supports better decisions through redistribution recommendations, procurement insights, expiry monitoring, and scenario simulations.

> **Disclaimer:** VITALINK is a hackathon prototype. All inventory and facility data are simulated. It is not connected to real hospitals and is not intended for clinical use.

## 1. The Problem

Medicine shortages can affect healthcare delivery when facilities cannot anticipate changing demand, supplier delays, or uneven inventory distribution.

A facility may face a shortage even when another nearby facility has available stock.

The challenge is not simply tracking inventory. It is identifying risks early and helping decision-makers take appropriate action.

## 2. Our Solution

VITALINK demonstrates how a coordinated healthcare supply intelligence system can:

- Monitor medicine inventory across multiple facilities.
- Identify potential stockout risks using consumption and safety-stock thresholds.
- Highlight opportunities to redistribute available medicines.
- Monitor medicine expiry using FEFO principles.
- Support procurement decisions.
- Simulate demand surges and supplier delays.
- Provide contextual explanations through a rule-based Decision Desk.

## 3. Key Features

### Command Centre
A consolidated overview of inventory levels, facilities, critical alerts, and supply activity.

### Prediction & Risk
Identifies medicines at risk using stock quantity, daily consumption, safety stock, and supplier lead time.

### Resource Exchange
Highlights possible transfers between facilities and supports transfer approval and completion.

### Expiry Management
Uses First Expiry, First Out (FEFO) principles to identify batches approaching expiry.

### Procurement
Provides procurement recommendations based on inventory requirements and supply risk.

### Resilience Simulator
Allows users to explore how demand increases and supplier delays can affect medicine availability.

### Decision Desk
Answers supported inventory and supply questions using rule-based logic. It reuses the application's existing analysis, redistribution, expiry, and procurement logic. It does not use an external LLM.

## 4. Technology Stack

- React
- Vite
- JavaScript
- CSS
- Three.js / React Three Fiber (where used in the application)
- Browser localStorage for persistence
- Node.js and npm for development and package management

## 5. How It Works

VITALINK uses a shared inventory data model and decision-making engine.

1. Inventory records contain medicine quantities, daily consumption, safety stock, reorder information, and expiry details.
2. The engine analyses inventory against predefined risk thresholds.
3. Potential stockout risks are identified.
4. Redistribution logic evaluates available stock across facilities.
5. Expiry and procurement logic generate relevant recommendations.
6. The interface presents these insights to the user.
7. Changes made during the demo are stored locally in the browser.

### Stock Risk Logic

The prototype uses rule-based thresholds:

- **Critical:** Stock reaches or falls below safety stock, or estimated coverage is very low.
- **Warning:** Stock approaches the reorder threshold or estimated days of coverage are low.
- **Normal:** Inventory remains above the warning thresholds.

The reorder threshold considers daily consumption, supplier lead time, and safety stock.

### FEFO Logic

First Expiry, First Out prioritises medicine batches with earlier expiry dates to help reduce avoidable wastage.

## 6. Demo Scenarios

Try these scenarios in the application:

1. **Stockout risk:** Inspect Insulin inventory at City General.
2. **Redistribution:** Open Resource Exchange and explore the suggested transfer.
3. **Demand increase:** Use the Resilience Simulator to increase Amoxicillin demand.
4. **Expiry monitoring:** Open Expiry to inspect batches approaching their expiry dates.
5. **Supplier delay:** Adjust the supplier delay in the simulator and observe the impact.

## 7. Getting Started

### Prerequisites

- Node.js
- npm
- Git (optional, for repository operations)

### Installation

Clone the repository:

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
```

Navigate into the project directory:

```bash
cd vitalink
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the localhost URL displayed in your terminal.

### Testing

Run the engine checks:

```bash
npm run test:engine
```

Create a production build:

```bash
npm run build
```

## 8. Data and Assumptions

- All healthcare facilities and inventory records are simulated.
- The application does not connect to hospital management systems or live suppliers.
- Inventory updates are stored in browser localStorage.
- Risk thresholds and recommendations are based on predefined rules.
- Decision Desk responses are generated locally using keyword and intent detection.
- Recommendations are illustrative and require human review in any real-world deployment.

## 9. Limitations and Future Scope

The current prototype demonstrates the decision-making workflow using simulated data.

Possible future improvements include:

- Integration with verified hospital inventory systems.
- Real-time supplier and procurement data.
- External AI-assisted conversational insights.
- More advanced demand forecasting.
- Authentication and role-based access.
- Secure centralised data storage and multi-facility coordination.

## 10. Project Objective

VITALINK explores how data-driven inventory intelligence can help healthcare facilities move from reactive stock management towards earlier risk detection and coordinated supply decisions.

**Built for the PromptWars × Technical Community University Hackathon.**