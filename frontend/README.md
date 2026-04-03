# 🎓 Edu Gate Pass | Smart Campus Terminal

Efficiently managing student entries and exits has never been easier. **Edu Gate Pass** is a digital solution designed to streamline the gate pass process for students, staff, and security personnel.

---

## 👋 What is this?

This software replaces traditional paper-based gate passes with a fast, secure, and digital system. 
- **Students** can request passes from their phones/laptops.
- **Staff** can approve or reject requests with one click.
- **Security** can verify passes at the gate in real-time.

---

## 🛠 What do I need to install? (Prerequisites)

Before you can run this software on your computer, you need to have the following installed:

1.  **Node.js**: This is the engine that runs the code. 
    - [Download Node.js here](https://nodejs.org/) (Download the "LTS" version).
2.  **A Web Browser**: Any modern browser like Chrome, Firefox, or Safari.

---

## 🚀 How to Run the Software

Follow these simple steps to get the app running on your local machine:

1.  **Open your Terminal** (or Command Prompt).
2.  **Go to the project folder**:
    ```bash
    cd edu_gate_pass/frontend
    ```
3.  **Install the software's tools**:
    ```bash
    npm install
    ```
4.  **Start the application**:
    ```bash
    npm run dev
    ```
5.  **Open the app**: Once the command finishes, open your browser and go to:
    `http://localhost:5173` (or the link shown in your terminal).

---

## 🔑 Default Login Details

You can use these accounts to test the different roles:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@school.edu` | `admin` |
| **Staff** | `staff@school.edu` | `staff` |
| **Security** | `security@school.edu` | `security` |
| **Student** | `student@school.edu` | `student` |

---

## ✨ Key Features

- **Real-time Status**: Instantly see if a pass is Pending, Approved, or Rejected.
- **Digital Logs**: No more lost paperwork; all entries and exits are recorded.
- **Role-based Access**: Users only see what they need (Security sees at-the-gate info, Students see their own requests).
- **Responsive Design**: Works perfectly on mobile phones and desktops.
