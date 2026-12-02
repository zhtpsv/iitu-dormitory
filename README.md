<div align="center">

# 🏡 IITU Dormitory Management System

### TIRKEL.KZ · Full-stack academic project

**Student accommodation · AI document screening · ML roommate matching · Digital payments**

![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-24-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.10-3776AB?style=for-the-badge&logo=python&logoColor=white)

![Gemini](https://img.shields.io/badge/Google-Gemini-4285F4?style=flat-square&logo=googlegemini&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-ML_API-009688?style=flat-square&logo=fastapi&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-Test_Mode-635BFF?style=flat-square&logo=stripe&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-3D-222222?style=flat-square&logo=threedotjs)
![Status](https://img.shields.io/badge/Status-Academic_Prototype-246F51?style=flat-square)

![Dataset](https://img.shields.io/badge/Synthetic_pairs-10%2C000-246F51?style=flat-square)
![Features](https://img.shields.io/badge/ML_features-7-246F51?style=flat-square)
![Model](https://img.shields.io/badge/Model-Linear_Regression-3776AB?style=flat-square)
![R2](https://img.shields.io/badge/Synthetic_test_R%C2%B2-0.9624-246F51?style=flat-square)

[Features](#-features) · [Architecture](#-system-architecture) · [Machine Learning](#-machine-learning) · [3D Experience](#-interactive-3d-experience) · [Setup](#-getting-started) · [Testing](#-testing--development-status)

</div>

---

## 📖 Overview

TIRKEL.KZ is a full-stack educational web application designed to simplify student accommodation management at the International Information Technology University (IITU), Kazakhstan. It brings dormitory applications, room allocation, student communication, AI-assisted document screening, machine learning recommendations and online test payments into a unified platform.

> **Academic prototype:** This is not an official IITU accommodation, eligibility or payment system. AI and ML outputs support human decisions rather than replacing them.

## ✨ Features

| 🎓 Student | 🛠️ Administrator |
| :--- | :--- |
| Registration and secure login | Administrative dashboard |
| Dormitory application submission | Application review and status management |
| Room availability and accommodation details | Room creation and resident assignment |
| AI-assisted document screening | Review of preliminary AI findings |
| ML-powered roommate recommendations | Student and administrator management |
| Interactive 3D compatibility visualization | Complaint and request management |
| Stripe test checkout and PDF receipts | Payment record monitoring |
| Messages, notifications and complaints | Communication and notifications |

## 🧰 Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, JavaScript, CSS |
| 3D visualization | Three.js, React Three Fiber |
| Backend | Node.js, Express |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcryptjs |
| Generative AI | Google Gemini API |
| Machine learning | Python, pandas, NumPy, scikit-learn, joblib |
| ML service | FastAPI, Uvicorn |
| Payments | Stripe Checkout, signed webhooks, jsPDF |
| Development | npm, concurrently, Git, GitHub |

## 🏗️ System Architecture

```mermaid
flowchart TD
    U[Student / Administrator] --> UI[React + Vite]
    UI --> API[Express REST API]
    UI --> AI[Gemini Screening Service]
    UI --> VIS[Three.js Visualization]
    API --> DB[(MongoDB Atlas)]
    API --> ML[FastAPI ML Service]
    ML --> MODEL[Linear Regression Model]
    AI --> GEM[Google Gemini API]
    API --> STR[Stripe Checkout]
    STR -->|Signed webhook| API
    API -->|Ranked compatibility scores| UI
    UI -->|Actual prediction| VIS
```

| Service | Local address | Responsibility |
| --- | --- | --- |
| Frontend | `http://localhost:5173` | User interface and visualization |
| Express | `http://127.0.0.1:5001` | Authentication, data and business logic |
| Gemini service | `http://localhost:3001` | AI document screening |
| FastAPI | `http://127.0.0.1:8000` | Compatibility predictions |

## 🤖 AI Document Screening

The Gemini integration analyzes uploaded PDF, JPEG and PNG documents up to 8 MB. It compares the student's claimed priority category with the available document evidence and returns structured preliminary findings:

- Document type, student name, issuing organization and issue date.
- Potential priority category and supporting evidence.
- Missing information and potential inconsistencies.
- Explanation for administrative review.

Gemini cannot authenticate documents, approve applications or guarantee eligibility. Final decisions remain with authorized administrators. Screening categories are proposed for this prototype, not verified official IITU policy.

## 🧠 Machine Learning

The roommate matching module compares lifestyle preferences of consenting students. Express retrieves eligible candidates from MongoDB and sends pairs of preference profiles to FastAPI. The trained model predicts compatibility scores and candidates are ranked from highest to lowest. The module recommends potential roommates; it does not assign rooms or make accommodation decisions.

```mermaid
flowchart LR
    A[Seven preferences] --> B[(MongoDB)]
    B --> C[Eligible candidates]
    C --> D[FastAPI: feature engineering]
    D --> E[Linear Regression]
    E --> F[Ranked scores]
    F --> G[Best match and 3D visualization]
```

Only other active student accounts with matching enabled and all seven valid preferences are included. Older five-parameter profiles must be updated through the interface before they become eligible. Preferences and participation settings are stored in MongoDB; scores are calculated on request.

### Seven compatibility parameters

| Parameter | Input | Engineered feature |
| --- | --- | --- |
| Sleep schedule | Early bird / Night owl / Flexible | `sleep_mismatch` |
| Cleanliness | 1–5 | `clean_difference` |
| Noise tolerance | 1–5 | `noise_difference` |
| Guest frequency | 1–5 | `guests_difference` |
| Smoking | Yes / No | `smoking_mismatch` |
| Study schedule | Morning / Afternoon / Evening / Flexible | `study_mismatch` |
| Personal space | 1–5 | `personal_space_difference` |

Numerical features use absolute differences (0–4). Categorical mismatches are encoded as 0 or 1. Sleep and study mismatches treat Flexible as compatible with any schedule.

<details>
<summary>How the synthetic training targets are generated</summary>

The synthetic dataset uses the following assumed base penalties for a maximum difference in each parameter. Numerical differences are normalized by four; categorical differences are binary. Interaction penalties and random noise are added before clipping the target to 0–100.

| Parameter | Base penalty (points) |
| --- | ---: |
| Smoking | 25 |
| Sleep | 20 |
| Cleanliness | 15 |
| Noise | 15 |
| Guests | 10 |
| Personal space | 10 |
| Study | 5 |

These are design assumptions used to generate targets, not empirical measurements or the final learned regression coefficients. The model learns its coefficients during training.

</details>

### Dataset and model selection

| Dataset property | Value |
| --- | ---: |
| Synthetic student pairs | 10,000 |
| Engineered features | 7 |
| Training records | 8,015 |
| Testing records | 1,985 |
| Unique feature combinations | 3,042 |
| Train/test feature-group overlap | 0 |
| Grouped cross-validation folds | 5 |

| Model | Cross-validation RMSE |
| --- | ---: |
| **Linear Regression (selected)** | **3.4216** |
| Random Forest Regression | 3.7470 |

<div align="center">

| MAE ↓ | RMSE ↓ | R² ↑ |
| :---: | :---: | :---: |
| **2.6876** | **3.3898** | **0.9624** |

*Held-out synthetic test set results from the updated local model.*

</div>

Identical engineered feature vectors are grouped during splitting and cross-validation to prevent the same feature combinations appearing in both training and testing sets. Linear Regression was selected based on lower cross-validation RMSE.

### Compatibility levels

| Score | Level |
| --- | --- |
| 90–100 | 🟢 Excellent |
| 80–<90 | 🟢 High |
| 50–<80 | 🟡 Moderate |
| 0–<50 | 🔴 Low |

### Example: actual local application results

| Rank | Test candidate | Compatibility | Level |
| :---: | --- | ---: | --- |
| 1 | test 01 | **87.26 / 100** | 🟢 High |
| 2 | test 03 | **52.08 / 100** | 🟡 Moderate |

These scores were returned by the running ML service and displayed in the student interface. Both candidates were compared with the same requesting student's preferences. The highest-scoring candidate is shown first. The values depend on the selected profiles, not on the candidates' names.

A separate local FastAPI test returned **100/100** for identical preferences and **85.6/100** for otherwise identical profiles with different study schedules and a four-point difference in personal space.

> Scores are experimental estimates, not probabilities. Synthetic targets are based on assumed compatibility rules. High R² does not establish real-world roommate compatibility accuracy. The system does not automatically allocate rooms.

## 🌐 Interactive 3D Experience

Two Three.js scenes enrich the student interface without changing the underlying application or ML logic.

| Scene | Location | Behavior |
| --- | --- | --- |
| **Roommate Matching** | Matching interface | Rotating particle spheres, animated connection, score-dependent distance and colors, actual best-match name and score |
| **Student Residence** | Student Dashboard, between the welcome banner and service cards | Slowly rotating stylized four-floor residence with windows, entrance, landscaping and trees |

The roommate animation reacts to the actual search state and prediction returned by the backend. The residence scene is decorative and represents a fictional building, not an architectural model of the real IITU dormitory. Both scenes use React Three Fiber and respect the user's reduced-motion preference.

The frontend passed a production build after the first 3D integration. The second scene and the latest changes still require a final build and responsive browser checks.

## 💳 Stripe Payments

The backend payment integration supports monthly (30,000 KZT) and long-term (300,000 KZT) demonstration payments through Stripe Checkout in test mode.

```mermaid
sequenceDiagram
    participant S as Student
    participant B as Express
    participant P as Stripe
    participant D as MongoDB
    S->>B: Request checkout
    B->>D: Create pending payment
    B->>P: Create Checkout Session
    P-->>S: Hosted checkout via redirect
    P->>B: Signed webhook
    B->>D: Verify and update payment status
    S->>B: Verify returned session
    B-->>S: Confirmed payment status
```

Features include server-side session verification, signed webhook handling, payment history and PDF receipts for verified paid records. Checkout opening has been tested; successful payment, webhook delivery and receipt generation require full end-to-end verification. No real money is charged in test mode. PDF receipts are demonstration records, not fiscal receipts.

## 🚀 Getting Started

### Prerequisites

- Git, Node.js 24 and npm.
- Python 3.10 (used for model development).
- Authorized MongoDB Atlas credentials and Gemini API key.
- Stripe test credentials for payment functionality.

### 1. Clone and install

```bash
git clone https://github.com/zhtpsv/iitu-dormitory.git
cd iitu-dormitory
npm install
```

### 2. Python environment

**Windows PowerShell**

```powershell
py -3.10 -m venv ml/.venv
.\ml\.venv\Scripts\python.exe -m pip install -r ml/requirements.txt
```

**macOS / Linux**

```bash
python3.10 -m venv ml/.venv
./ml/.venv/bin/python -m pip install -r ml/requirements.txt
```

### 3. Environment configuration

Create `.env` in the project root and replace placeholders with authorized values.

```dotenv
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER/DATABASE
JWT_SECRET=REPLACE_WITH_A_LONG_RANDOM_SECRET
JWT_EXPIRES_IN=7d
BACKEND_PORT=5001
VITE_API_URL=http://127.0.0.1:5001/api
PORT=3001
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_MODEL=YOUR_SUPPORTED_GEMINI_MODEL
ML_API_URL=http://127.0.0.1:8000
STRIPE_SECRET_KEY=sk_test_REPLACE_ME
STRIPE_WEBHOOK_SECRET=whsec_REPLACE_ME
FRONTEND_URL=http://localhost:5173
```

Allow your IP in MongoDB Atlas Network Access, URL-encode special characters in credentials, and select a Gemini model available to your key. Never place secrets in `VITE_` variables or commit `.env`.

### 4. Prepare the ML model

If the model is missing or training must be reproduced, use the matching interpreter:

```powershell
.\ml\.venv\Scripts\python.exe ml/generate_dataset.py
.\ml\.venv\Scripts\python.exe ml/train.py
```

On macOS/Linux replace the executable with `./ml/.venv/bin/python`. Only load trusted joblib/pickle artifacts. Use the updated seven-feature training scripts together with the corresponding backend and frontend.

### 5. Start all services

The unified startup command uses the following Windows ML executable path in the current local configuration:

```json
"dev:ml": "ml\\.venv\\Scripts\\python.exe -m uvicorn main:app --app-dir ml --host 127.0.0.1 --port 8000"
```

On macOS/Linux, change the `dev:ml` script in `package.json` to:

```json
"dev:ml": "ml/.venv/bin/python -m uvicorn main:app --app-dir ml --host 127.0.0.1 --port 8000"
```

Then run from the project root:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). This starts Vite, the Gemini service, the Express backend and the FastAPI service. Stop with `Ctrl+C`.

### 6. Stripe webhook testing

With Stripe CLI installed and authenticated in test mode, run in a separate terminal:

```bash
stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired --forward-to http://127.0.0.1:5001/api/payments/webhook
```

Set `STRIPE_WEBHOOK_SECRET` to the signing secret printed by the CLI and restart the backend. Use only Stripe test cards.

### Individual services and build

```bash
npm run dev:client
npm run dev:server
npm run dev:backend
npm run dev:ml
npm run build
```

Run individual services in separate terminals when troubleshooting; do not start duplicate instances alongside unified startup.

## 📂 Project Structure

Selected files in the updated local project (not an exhaustive directory listing):

```text
iitu-dormitory/
├── src/
│   ├── components/
│   │   ├── DormitoryAnimation.jsx
│   │   ├── RoommateAnimation.jsx
│   │   └── RoommateAnimation.css
│   ├── pages/
│   │   ├── StudentDashboard.jsx
│   │   ├── RoommateMatching.jsx
│   │   ├── AIAgent.jsx
│   │   ├── Rooms.jsx
│   │   ├── Payments.jsx
│   │   ├── PaymentSuccess.jsx
│   │   └── PaymentCancel.jsx
│   ├── services/
│   │   ├── api.js
│   │   └── paymentReceipt.js
│   └── App.jsx
├── server/
│   ├── config/
│   ├── middleware/
│   ├── models/
│   │   ├── RoommatePreference.js
│   │   └── Payment.js
│   ├── routes/
│   │   ├── roommates.js
│   │   └── payments.js
│   ├── app.js
│   └── gemini.js
├── ml/
│   ├── generate_dataset.py
│   ├── train.py
│   ├── main.py
│   ├── dataset.csv
│   ├── model.pkl
│   ├── metrics.json
│   └── requirements.txt
├── .gitignore
├── package.json
└── README.md
```

## 🔌 API Reference

| Service | Method | Endpoint | Purpose |
| --- | --- | --- | --- |
| Express | GET | `/api/roommates/me` | Retrieve preferences |
| Express | PUT | `/api/roommates/me` | Save preferences and consent |
| Express | GET | `/api/roommates/matches` | Ranked candidates |
| Express | POST | `/api/payments/checkout` | Create checkout session |
| Express | GET | `/api/payments/verify/:sessionId` | Verify payment |
| Express | GET | `/api/payments` | Payment history |
| Express | POST | `/api/payments/:id/cancel` | Cancel pending checkout |
| Express | POST | `/api/payments/webhook` | Signed Stripe events |
| Gemini | POST | `/api/analyze-document` | Document screening |
| FastAPI | GET | `/` | Service status |
| FastAPI | POST | `/predict` | Predict compatibility |
| FastAPI | GET | `/metrics` | Model evaluation metrics |
| FastAPI | GET | `/docs` | Interactive API documentation |

Roommate endpoints require student authentication. Payment access is role- and ownership-restricted; webhooks use Stripe signature verification. Explore the ML API at [Swagger UI](http://127.0.0.1:8000/docs).

## 🧪 Testing & Development Status

Status reflects the latest reported local development results, not an independent production audit or a verified remote GitHub release.

| Check | Status |
| --- | --- |
| ML training and grouped evaluation | ✅ Passed locally |
| FastAPI seven-parameter predictions | ✅ Passed locally (HTTP 200) |
| Unified startup: frontend, backend, Gemini and ML services | ✅ Working locally |
| Authenticated roommate matching and ranked results | ✅ Passed locally |
| Exclusion of incomplete legacy profiles | ✅ Confirmed by backend diagnostics |
| Preference save and database integration | ✅ Confirmed locally |
| Simplified matching logs | ✅ Retested locally |
| Stripe hosted test checkout opens | ✅ Passed locally |
| Frontend build after first 3D integration | ✅ Passed locally |
| Student Dashboard residence scene | 🟡 Implemented; final visual checks pending |
| Consent withdrawal and restart persistence | 🟡 Final regression tests pending |
| Stripe payment completion, webhook and PDF receipt | 🟡 End-to-end verification pending |
| Final production build and mobile layout | 🟡 Pending latest-change verification |

### Final regression checklist

- [ ] Verify registration, login and student/admin route restrictions.
- [ ] Verify application submission, AI screening, administrative review and room assignment.
- [ ] Confirm roommate opt-out removes the student from other candidates' results.
- [ ] Restart services and confirm saved preferences and consent are preserved.
- [ ] Verify successful and cancelled test payments, signed webhooks, database status and PDF receipts.
- [ ] Verify messaging, complaints and notifications.
- [ ] Check both 3D scenes, responsive layouts and reduced-motion behavior.
- [ ] Review dependencies, rotate exposed credentials, run the final build and publish changes.

## 🛠️ Troubleshooting

| Issue | Suggested check |
| --- | --- |
| `JWT_SECRET is missing` | Configure the root `.env` and restart. |
| MongoDB connection fails | Check URI, credentials, Atlas IP access and DNS. |
| Gemini unavailable | Check API key, supported model, quota and port 3001. |
| ML fails to start | Check interpreter path, requirements and model feature version. |
| Fewer roommates than expected | Check participation, active student accounts and all seven preferences; update legacy profiles. |
| Checkout unavailable | Check Stripe test key and backend configuration. |
| Webhook verification fails | Check CLI signing secret and raw-body handling. |
| Port already in use | Stop duplicate service instances. |
| Large Vite chunks | Consider lazy-loading the 3D component and route-level code splitting. |
| npm audit warnings | Review `npm audit`; avoid blindly forcing breaking upgrades. |

## 🔐 Security & Limitations

- Keep `.env`, virtual environments, `node_modules` and local backups out of Git. Rotate exposed credentials.
- Use synthetic or authorized test documents and protect personal information.
- AI screening is preliminary and cannot verify authenticity.
- ML scores require validation against real-world outcomes before operational use.
- Stripe is restricted to test mode; demo receipts are not fiscal documents.
- Production deployment requires additional security, privacy, performance and operational testing.

## 👥 Contributors

| GitHub | Project |
| --- | --- |
| [@zhtpsv](https://github.com/zhtpsv) | IITU |
| [@lnzhiiboo](https://github.com/lnzhiiboo) | IITU |
| [@smwobt36](https://github.com/smwobt36) | IITU |

---

<div align="center">

**IITU Dormitory Management System** · Kazakhstan

Developed as an academic full-stack web development project.

[View on GitHub](https://github.com/zhtpsv/iitu-dormitory)

</div>
