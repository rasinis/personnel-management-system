# Personnel Management System

A full-stack web application for managing personnel skills and matching them to projects efficiently. Built with React.js, Node.js, Express.js, MySQL, and Docker.

## 🚀 Features

### Core Features
- **Personnel Management**: CRUD operations for personnel with skills and proficiency levels
- **Project Management**: Create projects with required skills and team capacity
- **Smart Matching**: AI-powered algorithm to match personnel to projects
- **Skill Catalog**: Centralized skill management with categories

### Advanced Features
- **Microservices Architecture**: Separate matching service for better scalability
- **Advanced Search**: Filter personnel by skills, experience, and proficiency
- **Data Visualization**: Utilization charts and growth analytics
- **RESTful APIs**: Robust backend with proper error handling

## 🛠️ Tech Stack

- **Frontend**: React.js, Vite, Recharts
- **Backend**: Node.js, Express.js
- **Database**: MySQL
- **Architecture**: Microservices
- **Containerization**: Docker
- **Deployment**: Vercel (Frontend), Render (Backend)

## 📦 Quick Start

### Prerequisites
- Node.js 18+
- MySQL 8.0+
- or Docker

### Option 1: Docker (Recommended)
```bash
# Clone the repository
git clone https://github.com/your-username/personnel-management-system.git
cd personnel-management-system

# Start all services
docker-compose up -d --build

# Access the application
# Frontend: http://localhost:3000
# Main API: http://localhost:5000
# Matching Service: http://localhost:5001
