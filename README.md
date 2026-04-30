# Resume Builder

This project is a simple resume builder web application built with React on the frontend and a Node/Express backend with MongoDB as the database. The UI is designed to be minimal, interactive, and easy to use.

## Features
- Fill out personal information, education, experience, skills, and projects
- Add or remove multiple entries for each section dynamically
- Live preview of the resume while editing
- Submit resume data to backend for storage

## Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- npm
- MongoDB running locally or available via URI

### Setup

1. **Backend**
   ```bash
   cd backend
   npm install
   ```
   Create a `.env` file in `backend` with:
   ```text
   MONGO_URI=mongodb://localhost:27017/resume_builder
   ```
   Start the server:
   ```bash
   npm run dev
   ```
   The backend listens on port 5000 by default.

2. **Frontend**
   ```bash
   cd frontend
   npm install
   npm start
   ```
   The frontend development server will open at http://localhost:3000 and proxies API calls to the backend.

## Usage
Fill in the resume form in the browser and click "Save Resume". Data will be stored in MongoDB.

## Directory Structure
```
/frontend     # React app
/backend      # Express server and models
```

Feel free to extend the application with authentication, PDF export, and more styling!
