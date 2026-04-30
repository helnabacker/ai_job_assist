# JobIQ: Smart Job Application Assistant 🚀

JobIQ is an AI-powered platform designed to optimize your job application process. It helps you analyze your resume against job descriptions, calculate ATS (Applicant Tracking System) match scores, generate personalized cover letters, and track your job applications—all in one place.

![JobIQ Preview](https://via.placeholder.com/1200x600?text=JobIQ+Smart+Job+Assistant+Dashboard) <!-- Replace with a real screenshot if available -->

## ✨ Features

- **AI Resume Analysis**: Upload your resume (PDF) and get detailed feedback on how well it matches a specific job description.
- **ATS Scoring**: See an instant match score to understand your chances with automated screening systems.
- **AI Cover Letter Generator**: Automatically generate a professional, tailored cover letter based on your resume and the job role.
- **Job Tracker**: A centralized dashboard to manage and monitor the status of all your active job applications.
- **Secure Authentication**: User accounts with encrypted passwords and JWT-based session management.

## 🛠️ Tech Stack

### Frontend
- **React (Vite)**
- **Vanilla CSS** (Custom Design System)
- **React Hooks** for state management

### Backend
- **Node.js** & **Express**
- **OpenAI API** (GPT-4 / GPT-3.5) for AI analysis
- **PostgreSQL** for persistent data storage
- **Multer** for file uploads
- **JSON Web Tokens (JWT)** for secure authentication

## 🚀 Getting Started

### Prerequisites
- Node.js (v20 or higher)
- PostgreSQL (running locally or via a service like Supabase)
- OpenAI API Key

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/helnabacker/ai_job_assist.git
   cd ai_job_assist
   ```

2. **Install Backend Dependencies:**
   ```bash
   npm install
   ```

3. **Install Frontend Dependencies:**
   ```bash
   cd client
   npm install
   cd ..
   ```

4. **Environment Variables:**
   Create a `.env` file in the root directory and add the following:
   ```env
   PORT=3001
   DATABASE_URL=postgresql://user:password@localhost:5432/job_assistant
   OPENAI_API_KEY=your_openai_api_key_here
   JWT_SECRET=your_jwt_secret_here
   ```

5. **Run the Application:**
   Open two terminals:

   **Terminal 1: Backend**
   ```bash
   npm run dev
   ```

   **Terminal 2: Frontend**
   ```bash
   cd client
   npm run dev
   ```

6. **Access the app:**
   Open [http://localhost:5173](http://localhost:5173) in your browser.

## 📁 Project Structure

```text
├── client/                # React frontend (Vite)
│   ├── src/
│   │   ├── api/           # API integration services
│   │   ├── assets/        # Images and icons
│   │   └── AuthForms.jsx  # Authentication components
├── src/                   # Node.js backend
│   ├── controllers/       # Route handlers
│   ├── db/                # Database configuration
│   ├── middleware/        # Auth & validation middleware
│   ├── routes/            # API endpoints
│   └── services/          # AI and processing logic
├── uploads/               # Temporary storage for resume uploads
└── app.js                 # Backend entry point
```

## 📝 License

Distributed under the MIT License. See `LICENSE` for more information.

---
Built with ❤️ by Helna
