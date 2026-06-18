# Marketstand 🛒

A full-stack e-commerce style web application built with **Python Flask, SQLite, JavaScript, HTML, and CSS**.

Marketstand is a lightweight Amazon-style storefront that demonstrates a complete web application workflow:
- Frontend interface
- Backend API
- Database storage
- User authentication
- Product management
- Dynamic UI updates

Built as a portfolio project to practice real-world full-stack development patterns.

---

## Demo

![Marketstand Storefront](./images/storefront.png)

![Marketstand Login](./images/login.png)

---

## Features

### 🖥️ Frontend

- Dynamic product rendering
- Search products by name
- Category filtering
- Sorting system:
  - Featured
  - Price low → high
  - Price high → low
  - Rating
  - Newest arrivals
- Product detail modal
- Shopping cart
- Quantity controls
- Responsive design
- Empty-state handling

---

### 🔐 Authentication System

Built with Flask + SQLite.

Features:

- User registration
- User login
- Password verification
- Token-based authentication
- Session management
- Protected API routes
- Logout system

Authentication flow:

```
User
 |
 v
Frontend Login
 |
 v
Flask REST API
 |
 v
SQLite Database
 |
 v
Session Token
 |
 v
Authenticated User
```

---

## 🏗️ Tech Stack

### Frontend

- HTML5
- CSS3
- JavaScript

### Backend

- Python
- Flask

### Database

- SQLite

### Other

- REST APIs
- JSON
- Git
- Python automation scripts

---

## 📂 Project Structure

```
marketstand/

├── app.py                 # Flask backend server
├── marketPlace.db         # SQLite database

├── templates/
│   └── index.html         # Frontend page

├── static/
│   ├── app.js             # Frontend logic
│   └── style.css          # Styling

├── products.json          # Product data storage
├── products.py            # Product management tools

└── README.md
```

---

# 🚀 Running Locally

## 1. Clone repository

```bash
git clone https://github.com/adam77461/marketstand.git

cd marketstand
```

---

## 2. Install dependencies

```bash
pip install flask
```

---

## 3. Start server

```bash
python app.py
```

---

## 4. Open website

```
http://localhost:2000
```

---

# 🔌 API Endpoints

## Authentication

### Register

```
POST /api/auth/register
```

Example:

```json
{
 "username": "adam",
 "password": "password123"
}
```

---

### Login

```
POST /api/auth/login
```

Returns:

```json
{
 "ok": true,
 "token": "session-token"
}
```

---

### Logout

```
POST /api/auth/logout
```

---

### Current User

```
GET /api/auth/me
```

Requires authentication.

---

# 📦 Product System

Products are stored as JSON objects.

Example:

```json
{
"id":"sku-001",
"title":"Wireless Mouse",
"price":19.99,
"category":"Electronics",
"rating":4.5,
"stock":25
}
```

---

## Product Automation

Products can be managed with Python:

```python
from products import add_product

add_product(
    title="Wireless Mouse",
    price=19.99,
    category="Electronics",
    stock=25
)
```

The frontend automatically updates from the product data.

---

# 🔒 Security

Implemented:

- Input validation
- Authentication checks
- Protected routes
- Token sessions
- Database-backed users

Future improvements:

- Production password hashing
- Token expiration
- Rate limiting
- CSRF protection

---

# 🧠 What I Learned

Building Marketstand helped me practice:

- Designing REST APIs
- Connecting frontend and backend systems
- Database design
- Authentication workflows
- Debugging full-stack applications
- Building reusable backend logic
- Handling dynamic frontend state

---

# 🔮 Future Improvements

Planned:

- Admin dashboard
- Product CRUD management
- Persistent shopping carts
- Order system
- Payment integration
- Docker deployment
- Automated testing

---

# 👨‍💻 Author

**Adam Laffoon**

GitHub:
https://github.com/adam77461
