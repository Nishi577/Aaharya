# Aaharya
### Bringing Warmth to Every Night Shift.

**A sponsored meal-access network connecting night-shift workers, organisations and local kitchens through secure, community-powered meal benefits.**

<p align="center">
  <strong>Because the people who keep our nights running deserve a warm meal too.</strong>
</p>

---

## 🌙 Overview

Every night, thousands of people work while the rest of the world sleeps.

Security guards protect residential communities, housekeeping staff maintain hospitals and commercial spaces, maintenance workers keep essential facilities operational, and contract employees ensure that everyday services continue uninterrupted.

Yet, many of these workers do not receive the same meal benefits as regular office employees. Finding affordable, accessible food during late-night working hours can be difficult, especially when nearby restaurants and canteens have limited availability.

**EMBER** aims to bridge this gap.

EMBER is a sponsored meal-access platform that connects organisations willing to fund meals, verified night-shift workers who need them, and local restaurants and canteens that provide them.

Through its digital meal-credit system, workers can discover nearby eligible meals, reserve them and redeem them using secure, time-sensitive QR codes.

Unlike conventional food donation platforms that depend entirely on surplus food, EMBER creates a structured meal-benefit ecosystem based on sponsored demand, predictable meal inventory and transparent restaurant settlements.

### Our Vision

To make affordable and accessible meals available to the people who keep our cities, hospitals, workplaces and communities running through the night.

---

## 🎯 The Problem

Night-shift workers frequently face challenges that are often overlooked:

- **Limited food availability:** Many restaurants and food outlets close before overnight workers finish their shifts.
- **Unequal meal benefits:** Contract workers and support staff may not receive the food allowances available to other employees.
- **Affordability:** Purchasing meals regularly during overnight shifts can become an additional financial burden.
- **Fragmented support:** Organisations, local restaurants and community donors lack a unified mechanism to coordinate meal access.
- **Food wastage:** Suitable unsold food may remain unused while workers nearby struggle to find affordable meals.

Existing food donation models primarily focus on redistributing surplus food.

EMBER approaches the problem differently by introducing a structured, sponsor-funded meal-access network, with surplus-food redistribution as an additional component.

---

## 💡 Our Solution

EMBER brings three primary stakeholders together:

| Stakeholder | Role |
|---|---|
| Sponsors | Fund meal credits for eligible night-shift workers. |
| Workers | Discover, reserve and redeem sponsored or subsidised meals. |
| Partner Kitchens | Provide reserved meals and receive payment for successful redemptions. |

Additionally, EMBER supports community contributions to help workers whose employers have not joined the platform.

### How EMBER Works

```text
        ORGANISATIONS
        COMMUNITY DONORS
        LOCAL BUSINESSES
               |
               |
               v
       +---------------+
       |  EMBER FUNDING |
       |   & SHIFTPASS  |
       +---------------+
               |
               v
       SPONSORED MEAL
           CREDITS
               |
               v
       +---------------+
       | VERIFIED      |
       | NIGHT-SHIFT   |
       | WORKERS       |
       +---------------+
               |
        Discover Meals
               |
        Reserve a Meal
               |
        Generate QR
               |
               v
       +---------------+
       | PARTNER       |
       | KITCHENS      |
       +---------------+
               |
        QR Verification
               |
        Successful Pickup
               |
               v
       +---------------+
       | TRANSACTION   |
       | & SETTLEMENT  |
       +---------------+
```

---

# ✨ Core Features

## 1. ShiftPass – Sponsored Meal Credits

ShiftPass is EMBER's central meal-benefit system.

Organisations can purchase and allocate meal credits to their eligible night-shift employees.

### Key capabilities

- Create sponsored meal programmes.
- Define programme budgets.
- Allocate meal credits.
- Specify eligible worker groups.
- Configure shift timings and redemption windows.
- Track credit utilisation.
- Monitor reservations and successful redemptions.
- Maintain transaction histories.

### Example

An apartment association sponsors 30 meals for its security guards.

- Organisation: Green Heights Society
- Programme: Night Shift Meal Programme
- Meal allocation: 30 credits
- Eligible workers: Verified security guards
- Shift: 10 PM – 6 AM
- Redemption window: 11 PM – 3 AM

Verified workers can access their eligible meal benefits through their ShiftPass wallet.

---

## 2. Sponsor-Verified Worker Authentication

EMBER is designed to ensure that sponsored meals reach genuine eligible workers rather than ordinary customers pretending to be employees.

Workers cannot independently grant themselves verified status.

### Verification workflow

1. Worker creates an account.
2. Worker provides their name, mobile number and organisation details.
3. Mobile number is verified through OTP.
4. The organisation administrator receives a verification request.
5. The administrator confirms employment.
6. The worker receives verified status.
7. The worker can access eligible meal programmes.

### Supported worker categories

- Security guards.
- Housekeeping staff.
- Hospital support staff.
- Maintenance personnel.
- Contract employees.
- Other eligible overnight workers.

### Worker account statuses

| Status | Description |
|---|---|
| PENDING | Waiting for organisation verification. |
| VERIFIED | Employment verified and account active. |
| SUSPENDED | Temporarily restricted. |
| INACTIVE | No longer associated with the organisation. |

Workers employed through third-party agencies can also be verified through authorised contractors or supervisors.

**Security principle:** OTP verifies phone ownership, not employment. Employment verification must be performed by an authorised organisation representative.

---

## 3. Partner Kitchens – Reliable Meal Availability

EMBER allows restaurants, local eateries and canteens to participate in the sponsored meal network.

Partner kitchens can list meals specifically for eligible workers.

### Restaurant capabilities

- Register a kitchen.
- Add available meals.
- Define meal prices.
- Configure meal quantities.
- Set pickup windows.
- Manage sponsored meal capacity.
- Track reservations.
- Scan worker redemption QR codes.
- View earnings and settlement records.

### Example

ABC Kitchen lists:

| Meal | Price | Pickup Window |
|---|---:|---|
| Veg Thali | ₹60 | 11 PM – 1 AM |
| Dal Rice | ₹45 | 12 AM – 2 AM |
| Poha | ₹30 | 1 AM – 3 AM |

The restaurant can reserve a fixed number of meals for sponsored workers.

Unlike unpredictable surplus-only donation models, EMBER creates an opportunity for restaurants to receive funded, predictable demand.

---

## 4. Secure QR-Based Meal Redemption

EMBER uses temporary, one-time redemption tokens to ensure that a sponsored meal is collected only once.

### Redemption workflow

1. Worker selects an eligible meal.
2. Backend validates the worker and available credits.
3. A reservation is created.
4. A unique, temporary QR token is generated.
5. Restaurant scans the QR code.
6. Backend validates the token and reservation.
7. Successful redemption is recorded.
8. Credit and inventory records are updated.

### Security measures

- Cryptographically random tokens.
- Short token validity windows.
- Restaurant-specific token binding.
- Reservation-specific validation.
- Server-side verification.
- Duplicate redemption prevention.
- Idempotent transaction processing.
- DynamoDB conditional transactions.

A copied or previously redeemed token must not be accepted again.

---

## 5. Multi-Source Meal Funding

EMBER does not want meal access to depend entirely on organisational sponsorship.

It introduces three funding channels.

### A. Organisation Sponsorship

Hospitals, residential societies, malls, contractors and businesses purchase meal credits for their workers.

This remains the primary funding model.

### B. Community Meal Pool

Individuals, businesses and community organisations can contribute towards meals for verified workers.

Example:

| Contributor | Contribution |
|---|---:|
| Individual donors | ₹1,000 |
| Local business | ₹2,000 |
| Community organisation | ₹500 |
| **Total** | **₹3,500** |

Assuming ₹50 per meal, the contribution can fund 70 meals.

Workers whose employers have not joined EMBER may access eligible community-funded meals.

### C. Restaurant-Supported Meals

Restaurants can voluntarily provide subsidised meals.

Example:

- Normal meal price: ₹80.
- Night-shift worker price: ₹50.
- Community subsidy: ₹30.

The worker pays the discounted amount, while the community fund covers the remaining cost.

### Funding transparency

EMBER distinguishes between:

- Organisation-sponsored meals.
- Community-sponsored meals.
- Restaurant-subsidised meals.
- Worker-paid discounted meals.

Free, subsidised and discounted meals are clearly differentiated.

If no funding is available, EMBER can still display affordable nearby food options without promising free meals.

---

## 6. Real-Time Inventory and Reservation Management

Meal availability must remain accurate when multiple workers attempt reservations simultaneously.

EMBER maintains three primary inventory states:

| State | Description |
|---|---|
| AVAILABLE | Meal can be reserved. |
| RESERVED | Temporarily held for a worker. |
| REDEEMED | Successfully collected. |

### Example

ABC Kitchen lists 10 sponsored meals.

| Event | Available | Reserved | Redeemed |
|---|---:|---:|---:|
| Initial | 10 | 0 | 0 |
| Rahul reserves | 9 | 1 | 0 |
| Amit reserves | 8 | 2 | 0 |
| Rahul redeems | 8 | 1 | 1 |

If a restaurant cannot fulfil a reservation:

1. Restaurant reports unavailability.
2. Reservation is cancelled.
3. Worker's reserved credit is restored.
4. Inventory is reconciled.
5. Worker receives a notification.
6. Nearby alternatives are suggested.

Workers retain control over choosing an alternative restaurant.

---

## 7. Closing-Time Rescue

EMBER also aims to reduce suitable food wastage.

Participating kitchens can identify unclaimed inventory that is still safe and suitable for consumption.

Such inventory may be:

- Offered through discounted meal channels.
- Redirected to verified community food partners.
- Made available through an eligible redistribution workflow.

Food-safety requirements, storage conditions and applicable time limits must be respected.

This feature complements EMBER's sponsored meal network rather than replacing it.

---

## 8. Transparent Restaurant Settlements

Restaurants should receive payment for successfully fulfilled sponsored meals.

EMBER maintains a settlement ledger recording:

- Successful redemptions.
- Meal prices.
- Restaurant earnings.
- Pending settlements.
- Completed settlements.
- Transaction history.

### Example

ABC Kitchen fulfils seven sponsored meals at ₹60 each.

Total payable:

**7 × ₹60 = ₹420**

The restaurant dashboard records ₹420 as pending settlement.

Only successfully redeemed meals generate restaurant payable entries.

---

# 👥 User Roles

EMBER supports four primary user roles.

| Role | Responsibilities |
|---|---|
| WORKER | Discover meals, manage ShiftPass credits and redeem meals. |
| SPONSOR | Fund meal programmes, verify workers and monitor utilisation. |
| RESTAURANT | Manage meals, inventory, QR redemption and earnings. |
| ADMIN | Manage platform operations, users, organisations and transactions. |

All users access a common authentication interface.

After successful authentication, users are redirected to their appropriate dashboards based on their verified backend role.

Role-based permissions must be enforced server-side.

---

# ☁️ AWS Architecture

EMBER is designed around an AWS serverless architecture.

The objective is to create a scalable, event-driven backend with reliable transaction processing and minimal infrastructure management.

## AWS Services

| AWS Service | Purpose |
|---|---|
| AWS Amplify | Frontend hosting and deployment. |
| Amazon Cognito | User authentication and identity management. |
| Amazon API Gateway | Backend API endpoints. |
| AWS Lambda | Application business logic. |
| Amazon DynamoDB | NoSQL database and transaction storage. |
| Amazon EventBridge | Scheduled reservation expiry and programme lifecycle events. |
| Amazon SNS | Notifications. |
| Amazon Location Service | Nearby kitchen discovery and location-based services. |
| Amazon S3 (optional) | Document and image storage. |

## High-Level Architecture

```text
                  USERS
                    |
                    v
             REACT FRONTEND
                    |
                    v
              AWS AMPLIFY
                    |
                    v
             AMAZON COGNITO
                    |
                    v
              API GATEWAY
                    |
                    v
              AWS LAMBDA
                    |
        +-----------+-----------+
        |           |           |
        v           v           v
    DYNAMODB    EVENTBRIDGE    SNS
        |
        |
        v
 TRANSACTION ENGINE
        |
   +----+------+
   |           |
   v           v
SHIFT PASS   INVENTORY
   |           |
   +-----+-----+
         |
         v
   REDEMPTION
         |
         v
   SETTLEMENT
```

## Why Serverless?

- Automatic scaling based on incoming requests.
- Reduced infrastructure management.
- Event-driven processing.
- Pay-per-use execution model.
- Integration with managed AWS security services.
- Suitable for a hackathon MVP and future expansion.

---

# 🔐 Security and Transaction Integrity

Security is fundamental to EMBER because the platform handles sponsored financial benefits and meal redemptions.

### 1. Identity and Access Control

- Cognito-based authentication.
- Role-based access control.
- Backend-authorised user permissions.
- Sponsor-controlled employment verification.

### 2. QR Security

- Temporary redemption tokens.
- Unique reservation associations.
- Restaurant-specific validation.
- Token expiry.
- Duplicate redemption prevention.

### 3. Transaction Integrity

EMBER uses DynamoDB transactional writes and conditional expressions to prevent:

- Double spending.
- Duplicate meal reservations.
- Negative inventory.
- Repeated QR redemption.
- Incorrect settlement generation.

### 4. Auditability

Important operations should generate auditable records, including:

- Credit allocation.
- Reservation creation.
- Reservation cancellation.
- Successful redemption.
- Credit restoration.
- Restaurant settlement.
- Worker verification changes.

---

# ⚙️ Core Transaction Engine

The ShiftPass transaction engine is one of EMBER's primary technical components.

It coordinates meal reservations, credit consumption, inventory changes and restaurant settlement.

### Example: Concurrent Reservation Protection

ABC Kitchen has one sponsored meal remaining.

Two workers attempt to reserve it simultaneously.

Without proper concurrency control, both requests might incorrectly read the same available inventory.

EMBER uses DynamoDB conditional transactions.

**Rahul's request:**
- Inventory available = 1.
- Condition succeeds.
- Inventory becomes 0.
- Reservation is created.

**Amit's request:**
- Inventory available = 0.
- Condition fails.
- Reservation is rejected.

Only one worker receives the meal.

This ensures atomic reservation processing and prevents overselling.

### Important data separation

EMBER logically separates:

1. Meal credits.
2. Meal reservations.
3. Redemption transactions.
4. Settlement records.
5. Funding records.

A reservation is not considered a successful redemption until the restaurant verifies collection.

---

# 📊 Scalability Considerations

EMBER is designed with the following considerations:

| Challenge | Proposed Approach |
|---|---|
| Concurrent meal reservations | DynamoDB transactions and conditional writes. |
| Duplicate API requests | Idempotency keys. |
| Repeated QR scans | One-time token validation. |
| Expired reservations | EventBridge scheduled processing. |
| Traffic spikes | Lambda concurrency management. |
| Duplicate events | Event deduplication. |
| Database bottlenecks | Appropriate DynamoDB partition-key design. |
| Transaction inconsistencies | Atomic database operations and reconciliation. |

---

# 🛠️ Technology Stack

The intended technology stack includes:

### Frontend
- React.js
- TypeScript
- Tailwind CSS

### Backend
- Python
- AWS Lambda
- API Gateway

### Database
- Amazon DynamoDB

### Cloud Infrastructure
- AWS Amplify
- Amazon Cognito
- Amazon EventBridge
- Amazon SNS
- Amazon Location Service

### Authentication
- Amazon Cognito
- OTP-based mobile verification, where configured

*The final implementation may vary depending on the existing project structure and AWS configuration.*

---

# 🚀 Getting Started

The following instructions describe the intended local development setup. Update the commands and environment variables to match the actual repository before publishing the project.

## Prerequisites

- Node.js (LTS version).
- npm.
- Python 3.11+ (or the runtime configured for the Lambda functions).
- AWS account.
- AWS CLI.
- Git.
- Configured AWS credentials.

## 1. Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd EMBER
```

## 2. Install Frontend Dependencies

```bash
cd frontend
npm install
```

## 3. Configure Environment Variables

Create a `.env` file using the project's environment variable template.

Example:

```env
VITE_API_BASE_URL=
VITE_AWS_REGION=
VITE_COGNITO_USER_POOL_ID=
VITE_COGNITO_CLIENT_ID=
```

Do not commit actual credentials, secrets or private keys.

## 4. Start the Frontend

```bash
npm run dev
```

## 5. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a Python virtual environment:

```bash
python3 -m venv venv
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the required AWS resources and environment variables before running or deploying backend functions.

*Note: These are reference setup steps. Adapt paths and commands to the actual repository structure.*

---

# 🗺️ Development Roadmap

### Phase 1 – Foundation
- Project setup.
- Authentication.
- User roles.
- Worker verification.
- Sponsor registration.
- Restaurant registration.

### Phase 2 – ShiftPass
- Sponsor funding.
- Meal credit allocation.
- Worker wallets.
- Programme configuration.
- Credit lifecycle management.

### Phase 3 – Meal Discovery and Reservation
- Restaurant meal listings.
- Inventory management.
- Nearby kitchen discovery.
- Reservation workflow.
- Reservation expiry.

### Phase 4 – Secure Redemption
- Dynamic QR generation.
- Restaurant QR scanning.
- Token validation.
- Atomic redemption transactions.
- Duplicate redemption prevention.

### Phase 5 – Funding and Settlement
- Community meal pool.
- Restaurant subsidies.
- Settlement ledger.
- Sponsor analytics.
- Transaction history.

### Phase 6 – Enhancements
- Notifications.
- Closing-time rescue.
- Advanced location services.
- Real payment integration.
- Expanded organisation partnerships.

---

# 🌱 Social Impact

EMBER is built around a simple belief:

**The people who protect, maintain and support our communities through the night should not have to struggle to find an affordable meal.**

By connecting sponsors, local kitchens and verified workers, EMBER aims to:

- Improve access to affordable overnight meals.
- Support contract and essential-service workers.
- Create additional demand for local restaurants.
- Encourage community participation.
- Reduce suitable food wastage.
- Build a transparent and accountable meal-benefit ecosystem.

---

# 🔮 Future Scope

Potential future enhancements include:

- Integration with organisation HR systems.
- Automated sponsor payment processing.
- Automated restaurant settlements.
- Advanced kitchen recommendations.
- Worker shift scheduling integrations.
- NGO and community organisation partnerships.
- Multi-city expansion.
- Advanced analytics for sponsors.
- Restaurant POS integrations.
- Intelligent demand forecasting.

---

# 🏆 Built For

**AWS Winter Hacks**

EMBER explores how AWS serverless technologies, event-driven architecture and transactional database capabilities can be applied to a meaningful real-world social challenge.

---

## ❤️ Our Philosophy

A meal might seem like a small thing.

But for someone working through a long winter night, it can mean comfort, energy and a little reassurance that someone cares.

**EMBER – Bringing warmth to every night shift.**

---

<p align="center">
  Made with purpose, for the people who keep our nights running. 🔥
</p>
