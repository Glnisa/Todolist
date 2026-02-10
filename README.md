# Nihilist Penguin Todo List

A full-stack todo list application with a Nihilist Penguin theme. Features an interactive penguin character that responds to mouse movements, built with Java Spring Boot backend and MongoDB database.

## Features

- 🐧 **Interactive Nihilist Penguin** - Mouse-tracking animation that flips the penguin based on cursor position
- ✅ **Full CRUD Operations** - Create, read, update, and delete todos
- 🎨 **Dark Nihilist Theme** - Glassmorphism effects and smooth animations
- 💾 **MongoDB Persistence** - All todos are saved to MongoDB
- 🚀 **RESTful API** - Spring Boot backend with clean API design

## Tech Stack

**Backend:**
- Java 17+ (Compatible with 21, 22)
- Spring Boot 3.2.1
- Spring Data MongoDB
- Maven

**Frontend:**
- HTML5
- CSS3 (Vanilla CSS with modern features)
- JavaScript (ES6+)

**Database:**
- MongoDB

## Prerequisites

- **Java 17, 21, or 22** (Java 25 is currently too new and may cause build issues)
- **Maven** (optional, but recommended if `./mvnw` fails)
- **MongoDB** (running on `localhost:27017`)
- **Python 3** (for serving the frontend)

## Quick Start (Recommended)

The easiest way to run the project is using the provided `run.sh` script in the root directory:

```bash
chmod +x run.sh
./run.sh
```

This script will start both the backend and frontend automatically.

## Manual Installation & Setup

### 1. Start MongoDB

Ensure MongoDB is running locally:

```bash
# macOS (using Homebrew)
brew services start mongodb-community
```

### 2. Start Backend

Navigate to the `backend` folder and run the Spring Boot application. If you have multiple Java versions installed, ensure `JAVA_HOME` points to Java 17, 21, or 22:

```bash
cd backend
# If you have Java 17-22 installed as default:
./mvnw spring-boot:run

# Or explicitly specifying a Java version on macOS:
export JAVA_HOME=$(/usr/libexec/java_home -v 22)
mvn spring-boot:run
```

The backend will start on `http://localhost:8080`.

### 3. Start Frontend

Open another terminal, navigate to the `frontend` folder, and start a simple web server:

```bash
cd frontend
python3 -m http.server 3000
```

Then visit `http://localhost:3000` in your browser.

## API Endpoints

- `GET /api/todos` - Get all todos
- `POST /api/todos` - Create a new todo
- `PUT /api/todos/{id}` - Update a todo
- `DELETE /api/todos/{id}` - Delete a todo

## Project Structure

```
Todolist/
├── backend/
│   ├── src/
│   │   └── main/
│   │       ├── java/com/todolist/
│   │       │   ├── TodolistApplication.java
│   │       │   ├── controller/
│   │       │   │   └── TodoController.java
│   │       │   ├── model/
│   │       │   │   └── Todo.java
│   │       │   └── repository/
│   │       │       └── TodoRepository.java
│   │       └── resources/
│   │           └── application.properties
│   └── pom.xml
├── frontend/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   └── assets/
│       ├── penguin-front.png
│       └── penguin-back.png
└── run.sh
```

## Usage

1. **Add a Todo**: Type your task in the input field and click the + button or press Enter
2. **Complete a Todo**: Click the checkbox next to a todo to mark it as complete
3. **Delete a Todo**: Hover over a todo and click the trash icon
4. **Interact with Penguin**: Move your mouse across the screen to see the penguin flip between front and back views

## Nihilist Penguin Easter Eggs

- The penguin flips based on which half of the screen your mouse is on
- Hover directly over the penguin for a subtle 3D tilt effect
- The penguin subtly reacts when you add a new todo

---

*"Hiçlik içinde yapılacaklar..." - Nothing matters, but at least your todos are organized.*
