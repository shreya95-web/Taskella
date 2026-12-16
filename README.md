# ✨ Taskella — My Little Planner

A full-stack **MERN** personal productivity and lifestyle planner designed with a warm, stationery-inspired interface. Taskella brings together task scheduling, a mood-tracked daily journal, a bucket list and interactive vision board, a multi-view calendar, and productivity analytics—with automatic per-browser workspace isolation.

🔗 **Live App:** [https://taskella-five.vercel.app](https://taskella-five.vercel.app)  
⚙️ **Backend API:** [https://taskella-api.onrender.com](https://taskella-api.onrender.com)

---

## 🌟 Key Features

### 📋 Schedule & Smart Task Management
- **Timeline Grouping:** Automatically organizes tasks into **Overdue**, **Today**, **Tomorrow**, **This Week**, **Upcoming**, and **Completed Earlier**.
- **Rich Task Details:** Add due dates, times, category tags (`Personal`, `Study`, `Self-Care`, `Shopping`), detailed notes, and interactive subtasks/checklists.
- **Reward System:** Real-time completion progress bar, daily streak counter, and confetti celebrations when all daily tasks are completed.

### 📔 Daily Journal
- **Mood Tracking:** Log daily moods (`Happy`, `Productive`, `Calm`, `Tired`, `Cozy`) alongside freeform diary entries.
- **One-Click Task Import:** Automatically pull completed tasks for any date into that day's journal reflection.
- **Interactive Archive:** Revisit past entries using a mini-calendar with heart indicators on days with saved reflections.

### ✨ Dreams (Bucket List & Vision Board)
- **Bucket List Tracker:** Organize life goals across categories (`Places to visit`, `Things to learn`, `Personal milestones`, `Experiences to try`), track completion progress, and promote any dream directly into **Today's Schedule**.
- **Interactive Vision Board:** Pin pastel quote sticky notes or upload/link images (including automatic Open Graph image extraction from webpage links) with a built-in **pan, zoom, and aspect-ratio cropper** (`4:3`, `1:1`, `3:4`, `Full`).

### 📅 Calendar & 🎀 Analytics
- **Multi-View Calendar:** Switch between **Month**, **Week**, and **Day** views with color-coded task pills and quick date selection.
- **Productivity Insights:** View Day/Week/Month productivity curves, current and best streaks, a 7-day habit tracker, completion ring metrics, and category-wise breakdown bars.

### 🔒 Zero-Login Workspace Isolation
- Generates a browser-specific Guest ID (`taskella_guest_id`) in `localStorage` on first visit and attaches it via the `x-user-id` request header so each visitor or device maintains a private workspace without requiring account signup.

---

## 🛠️ Tech Stack

- **Frontend:** React (Create React App), Custom CSS3, SVG Illustrations (hosted on **Vercel**)
- **Backend:** Node.js, Express.js (hosted on **Render**)
- **Database:** MongoDB Atlas with Mongoose ODM

---

## 📁 Project Structure

```text
Taskella/
├── frontend/               # React client application
│   ├── public/
│   └── src/
│       ├── App.js          # Core UI, state management, cropper, and API client
│       └── App.css         # Stationery theme styling and animations
├── models/
│   ├── Task.js             # Task & subtask Mongoose schema
│   ├── Journal.js          # Per-user compound-indexed daily journal schema
│   └── Dream.js            # BucketItem & VisionCard Mongoose schemas
├── routes/
│   └── taskRoutes.js       # CRUD endpoints for /api/tasks
├── server.js               # Express entry point, x-user-id middleware, journal/dream/image routes
└── package.json
