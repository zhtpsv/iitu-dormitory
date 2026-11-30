IITU Dormitory Management System
A full-stack educational web application designed to simplify student accommodation management at the International Information Technology University (IITU), Kazakhstan. The system combines dormitory applications, room management, AI-assisted document screening, machine learning-based roommate recommendations and test-mode online payments.
Academic prototype. This project is not an official university eligibility or payment system.

Features
Student	Administrator
Registration and authentication	Administrative dashboard
Dormitory application submission	Application review and status management
Room availability and accommodation details	Room creation and resident assignment
AI-assisted document screening	Student and administrator management
ML-based roommate recommendations	Review of student requests and complaints
Stripe test-mode checkout	Communication and notifications
Messages, notifications and complaints	Dormitory management


Technology Stack
Layer	Technology
Frontend	React, Vite, JavaScript, CSS
Backend	Node.js, Express
Database	MongoDB Atlas, Mongoose
Authentication	JWT, bcryptjs
AI	Google Gemini API
Machine learning	Python, pandas, NumPy, scikit-learn, joblib
ML API	FastAPI, Uvicorn
Payments	Stripe Payment Links (test mode)
Development workflow	npm, concurrently, Git, GitHub


System Architecture
```mermaid
flowchart TD
    A[React / Vite :5173] --> B[Express backend :5001]
    A --> C[Gemini service :3001]
    A --> D[Stripe test checkout]
    B --> E[(MongoDB Atlas)]
    B --> F[FastAPI ML service :8000]
    F --> G[Linear Regression model.pkl]
    C --> H[Google Gemini API]
```
Service	Local address	Responsibility
Frontend	http://localhost:5173	User interface
Express backend	http://127.0.0.1:5001	Authentication, application and room management, roommate preferences
Gemini service	http://localhost:3001	Document screening
FastAPI	http://127.0.0.1:8000	Compatibility predictions


AI Document Screening
The Gemini integration analyzes uploaded PDF, JPEG and PNG documents (up to 8 MB) and provides preliminary findings about potential accommodation priority categories, supporting evidence, missing information and inconsistencies. It assists human reviewers rather than approving applications or authenticating documents. Final decisions remain with authorized administrators. Screening categories in this prototype are not verified official IITU policy.
ML Roommate Matching
The AI Agent page (/ai-agent) includes a roommate matching module. Students voluntarily provide their lifestyle preferences and consent to sharing their name and preferences with other participating students.

The model uses five engineered features:
- Sleep schedule mismatch (Flexible is treated as compatible with either schedule).
- Absolute difference in cleanliness ratings (1–5).
- Absolute difference in noise tolerance ratings (1–5).
- Absolute difference in guest frequency ratings (1–5).
- Smoking preference mismatch.
Preferences are stored in MongoDB. Express retrieves participating candidates and sends lifestyle features to the FastAPI service for prediction. Candidates are ranked by compatibility score; the system does not automatically assign rooms.
Model Training and Evaluation
The training dataset contains 2,000 synthetic student pairs. Linear Regression and Random Forest Regression were compared using five-fold grouped cross-validation. Identical engineered feature combinations were grouped to reduce overlap between training and test sets. Linear Regression was selected based on lower cross-validation RMSE.
Model	Cross-validation RMSE
Linear Regression	3.3445
Random Forest Regression	6.4121


Selected model test metric	Value
MAE	2.6333
RMSE	3.3878
R²	0.9749


Score	Compatibility level
90–100	Excellent
80–89.99	High
50–79.99	Moderate
0–49.99	Low


Example: Early bird / cleanliness 5 / noise 2 / guests 1 / non-smoking compared with Flexible / cleanliness 4 / noise 3 / guests 1 / non-smoking produced 84.77/100 (High compatibility).

The scores are experimental estimates, not probabilities. The high R² measures performance on synthetic labels generated from assumed compatibility rules; it does not establish accuracy on real student cohabitation outcomes.
Installation and Setup
Prerequisites
- Git
- Node.js and npm (Node.js 24 was used during development)
- Python 3.10 (used during model development)
- Access to a MongoDB Atlas database and a Gemini API key
- Stripe test-mode Payment Links if checkout is required
The following commands are intended for Windows PowerShell.
1. Clone the repository
git clone https://github.com/zhtpsv/iitu-dormitory.git
cd iitu-dormitory
2. Install Node.js dependencies
npm install
3. Set up the Python environment
py -3.10 -m venv ml/.venv
.\ml\.venv\Scripts\python.exe -m pip install -r ml/requirements.txt
4. Configure environment variables
Create a .env file in the repository root. Replace placeholders with authorized configuration values. Do not commit this file.
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER/DATABASE
JWT_SECRET=REPLACE_WITH_A_LONG_RANDOM_SECRET
JWT_EXPIRES_IN=7d
BACKEND_PORT=5001
VITE_API_URL=http://127.0.0.1:5001/api
PORT=3001
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_MODEL=YOUR_SUPPORTED_GEMINI_MODEL
ML_API_URL=http://127.0.0.1:8000
VITE_STRIPE_LINK_MONTH=https://buy.stripe.com/test_REPLACE_ME
VITE_STRIPE_LINK_TERM=https://buy.stripe.com/test_REPLACE_ME
Use the correct MongoDB database credentials and allow your current IP address in Atlas Network Access. URL-encode special characters in database credentials when required. Choose a Gemini model available to your API key. Stripe URLs must be raw URLs on single lines, without Markdown formatting. Only public checkout links and non-secret configuration belong in VITE_ variables.
5. Prepare the ML model (if necessary)
If ml/model.pkl is missing, or if you want to reproduce training, run:
.\ml\.venv\Scripts\python.exe ml/generate_dataset.py
.\ml\.venv\Scripts\python.exe ml/train.py
Use only trusted model artifacts; pickle/joblib files can execute code when loaded.
6. Start the application
npm run dev
This command starts Vite, the Gemini service, Express and FastAPI through concurrently. Open http://localhost:5173. Stop the services with Ctrl+C.

For individual troubleshooting:
npm run dev:client
npm run dev:server
npm run dev:backend
npm run dev:ml
Run individual services in separate terminals only when needed. The unified ML startup script uses a Windows Python executable path; macOS/Linux users must adapt it to ml/.venv/bin/python.
Project Structure
Selected files and directories:
iitu-dormitory/
├── src/
│   ├── components/
│   │   └── RoommateMatching.jsx
│   ├── pages/
│   │   ├── AIAgent.jsx
│   │   ├── Rooms.jsx
│   │   └── Payments.jsx
│   ├── services/
│   │   └── api.js
│   └── App.jsx
├── server/
│   ├── config/db.js
│   ├── models/
│   ├── routes/roommates.js
│   ├── app.js
│   └── gemini.js
├── ml/
│   ├── generate_dataset.py
│   ├── train.py
│   ├── main.py
│   ├── model.pkl
│   ├── metrics.json
│   └── requirements.txt
├── .gitignore
├── package.json
└── README.md
API Overview
Method	Endpoint	Purpose
GET	Express /api/roommates/me	Retrieve current student preferences
PUT	Express /api/roommates/me	Save preferences and participation status
GET	Express /api/roommates/matches	Retrieve ranked roommate candidates
POST	Gemini /api/analyze-document	Screen an uploaded document
GET	FastAPI /	ML service status
POST	FastAPI /predict	Predict compatibility between two preference profiles
GET	FastAPI /docs	Interactive API documentation


Roommate routes require student authentication. The local ML API documentation is available at http://127.0.0.1:8000/docs.
Payments
The Payments page opens configured Stripe Payment Links for monthly and term payment options. This integration uses test mode and does not charge real money. Backend payment verification and Stripe webhooks are not implemented; opening checkout does not establish verified payment status in the dormitory system.
Testing Checklist
- [ ] Student registration and login
- [ ] Administrator login and role restrictions
- [ ] Application submission and administrative review
- [ ] Room creation and resident assignment
- [ ] Valid and invalid document uploads
- [ ] Roommate preference persistence and consent withdrawal
- [ ] Matching with two or more participating student accounts
- [ ] ML service unavailable error handling
- [ ] Stripe test checkout
- [ ] Unified startup using npm run dev
- [ ] Frontend production build using npm run build
This checklist is for repeatable verification, not a claim that every scenario has passed.
Troubleshooting
Problem	Suggested check
concurrently not recognized	Run npm install in the project root.
MongoDB connection fails	Check URI, credentials, Atlas IP access and DNS resolution.
Gemini analysis unavailable	Check API key, supported model, quota and service on port 3001.
ML service fails to start	Check Python environment, requirements and model.pkl.
Payment temporarily unavailable	Check Stripe URLs in .env, then restart Vite.
Port already in use	Stop previously running service instances before unified startup.


Security and Limitations
- Keep .env, Python virtual environments and node_modules out of Git. Rotate exposed credentials.
- Use synthetic or authorized test documents; do not upload sensitive student documents without appropriate permission.
- AI screening requires human review and does not verify document authenticity.
- ML recommendations require validation using real-world outcomes before operational use.
- Stripe checkout is a test integration without server-side payment confirmation.
- Production deployment requires additional security, privacy, access-control and operational testing.
Project Information
Developed as an academic full-stack web development project for IITU.

Repository: https://github.com/zhtpsv/iitu-dormitory