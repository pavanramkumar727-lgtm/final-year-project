# 🌿 LeaveFlow — Leave Management System

A vibrant, colorful, full-featured Employee Leave Management System with Two-Factor Authentication (2FA) and detailed activity logging.

---

## 🚀 How to Run

### Option 1 — Open Directly (Simplest)
1. Extract the ZIP file
2. Open the `leave-mgmt/` folder
3. Double-click `index.html` to open in your browser

> ⚠️ Some browsers block localStorage on `file://` URLs.  
> Use **Option 2** for full functionality.

---

### Option 2 — Python HTTP Server (Recommended)
Requires Python 3 (pre-installed on most systems).

```bash
# Extract the ZIP, then:
cd leave-mgmt
python3 -m http.server 8080
```

Then open: **http://localhost:8080**

---

### Option 3 — Node.js (npx serve)
```bash
cd leave-mgmt
npx serve .
```
Then open the URL shown in the terminal.

---

### Option 4 — VS Code Live Server
1. Install the **Live Server** extension in VS Code
2. Open the `leave-mgmt/` folder in VS Code
3. Right-click `index.html` → **Open with Live Server**

---

## 🔑 Login Credentials

| Role      | Email                   | Password  |
|-----------|-------------------------|-----------|
| Admin     | admin@company.com       | admin123  |
| Employee  | emp@company.com         | emp123    |

After entering credentials, a **6-digit OTP** will appear on screen (simulating email delivery). Enter it to complete 2FA login.

---

## ✨ Features

### Authentication
- Email + Password login
- **Two-Factor Authentication (2FA)** with OTP
- 60-second OTP expiry with live countdown
- Resend OTP support
- Session management (auto-redirect if not logged in)

### Employee Features
- 📊 Dashboard with leave balances
- 📝 Apply for leave (Annual, Sick, Personal, Maternity, Emergency)
- 📋 View & filter leave history
- 📅 Team calendar view
- ❌ Cancel pending requests
- 👤 Profile management

### Admin Features
- All employee features +
- ⏳ Approve / Reject pending requests
- 👥 Employee overview with leave balances
- Pending count badge on sidebar

### Activity Logs
- Color-coded log levels: INFO, SUCCESS, WARN, ERROR, AUTH
- Real-time log entries for every action
- Search and filter by level
- Clear logs with confirmation

---

## 📁 Project Structure

```
leave-mgmt/
├── index.html          # Login & 2FA page
├── dashboard.html      # Main application
├── css/
│   └── main.css        # All styles (colorful design system)
├── js/
│   ├── auth.js         # Login & 2FA logic
│   └── app.js          # Main app logic
└── README.md           # This file
```

---

## 💾 Data Storage
All data is stored in **browser localStorage** — no backend required.  
Data persists across page refreshes.

---

## 🎨 Design System
- Dark theme with vibrant gradient accents
- Fonts: **Syne** (headers) + **DM Sans** (body)
- Animated background orbs
- Toast notifications
- Confirmation modals
- Responsive layout
