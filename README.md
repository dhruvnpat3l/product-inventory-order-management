# Product Inventory & Order Management System

A full-stack **Product Inventory & Order Management System** built with **Django + Django REST Framework + PostgreSQL** on the backend and **React + TypeScript + TanStack Query + Tailwind CSS** on the frontend.

Admins manage products, categories, stock levels, users, and orders; Customers browse, search, filter, place orders with real-time stock validation, and track/cancel their order history.

---

## Features

### Authentication & Authorization
- **JWT Authentication** (`djangorestframework-simplejwt`) using **email + password** login with rotated refresh tokens and automatic client-side token refresh.
- **Role-Based Access Control (`ADMIN` / `CUSTOMER`)** enforced via custom DRF permissions (`IsAdminRole`, `IsCustomerRole`, `IsAdminOrReadOnly`, `IsOrderOwnerOrAdmin`) and React `ProtectedRoute` guards.
- Public signup always assigns the `CUSTOMER` role; Admins can promote/demote users via the Admin Users UI (with self-demotion and superuser protection).

### Admin Module
- **Admin Dashboard:** Total Products, Low Stock & Out-of-Stock Alerts (with inline Quick Restock modal), Total Orders, and Total Revenue (excluding cancelled orders).
- **Products CRUD:** Add, edit, delete products with **image upload**, quick stock/threshold updates, debounced search, category/stock filters, pagination, and **CSV Export**.
- **Categories CRUD:** Create, edit, delete categories with annotated `product_count` (N+1-free) and `ProtectedError` handling when products are assigned.
- **Orders Management:** View all customer orders with expandable item breakdowns, forward-only status progression (`PENDING → CONFIRMED → SHIPPED → DELIVERED`), and atomic cancellation.
- **Users Management:** List users and switch `ADMIN` / `CUSTOMER` roles.

### Customer Module
- **Customer Dashboard:** Total Orders, Cart summary, and 5 most recent orders.
- **Product Catalog:** Responsive grid with debounced search, category/in-stock filters, sorting, and pagination.
- **Cart & Checkout:** Stock-capped quantities, disabled ordering when `stock == 0`, automatic live **Total Price** calculation, and instant stock sync after checkout.
- **Order History:** View past orders, expand item subtotals, and cancel `PENDING` / `CONFIRMED` orders (automatically restoring stock).

### Core Business Logic & Backend Reliability
- **Atomic Transactions (`transaction.atomic` + `select_for_update`):** Prevents race conditions and overselling on concurrent orders; rolls back cleanly if any item fails validation.
- **Server-Side Pricing & Snapshots:** `total_price` is always calculated server-side; `OrderItem` stores `product_name` and `unit_price` snapshots so historical orders stay intact if a product changes or is deleted.
- **Bonus Features Included:** CSV Export, Product Image Upload, Swagger UI (`/api/docs/`) + OpenAPI 3 YAML (`openapi-schema.yaml`), Docker & `docker-compose.yml`, and Automated Django Unit Tests.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Python 3.13, Django 6, Django REST Framework, SimpleJWT, `django-filter`, `drf-spectacular`, Pillow, `psycopg` |
| **Database** | PostgreSQL 16 (`schema.sql` included) |
| **Frontend** | React 19, TypeScript, Vite, TanStack Query v5, Axios, React Router v7, React Hook Form, React Hot Toast, Tailwind CSS v4, Lucide Icons |
| **DevOps** | Docker, Docker Compose, Nginx |

---

## Database Schema

```mermaid
erDiagram
    USER ||--o{ ORDER : places
    CATEGORY ||--o{ PRODUCT : contains
    ORDER ||--|{ ORDER_ITEM : includes
    PRODUCT ||--o{ ORDER_ITEM : referenced_by

    USER {
        bigint id PK
        string username UK
        string email UK
        string role
    }
    CATEGORY {
        bigint id PK
        string name UK
        text description
    }
    PRODUCT {
        bigint id PK
        bigint category_id FK
        string name UK
        decimal price
        int stock
        int low_stock_threshold
        string image
        boolean is_active
    }
    ORDER {
        bigint id PK
        bigint customer_id FK
        string status
        decimal total_price
    }
    ORDER_ITEM {
        bigint id PK
        bigint order_id FK
        bigint product_id FK
        string product_name
        int quantity
        decimal unit_price
    }
```
---

## Local Setup Instructions

### Prerequisites
- Python 3.11+
- Node.js 20+
- PostgreSQL 15+

### 1. Create PostgreSQL Database
```sql
CREATE DATABASE inventory_db;
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit backend/.env with your PostgreSQL credentials

python manage.py migrate
python manage.py createsuperuser   # Automatically assigned role='ADMIN'
python manage.py runserver
```
Backend API runs at `http://127.0.0.1:8000` and Swagger UI at **`http://127.0.0.1:8000/api/docs/`**.

### 3. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Frontend runs at **`http://localhost:5173`**.

---

## Docker Setup

Run PostgreSQL, Django backend, and Nginx-served React frontend with one command:

```bash
cp .env.example .env
docker compose up --build
```

Create an Admin user inside the running backend container:
```bash
docker compose exec backend python manage.py createsuperuser
```

- **Frontend:** `http://localhost:3000`
- **Backend API:** `http://localhost:8000/api/`
- **Swagger UI:** `http://localhost:8000/api/docs/`

---

## Running Unit Tests

The backend includes automated `APITestCase` suites covering JWT auth, role permissions, inventory search/filtering/CSV export, atomic stock deduction, overselling rollback, cancellation stock restoration, and dashboard KPIs:

```bash
cd backend
python manage.py test accounts inventory orders -v 2
```

---

## API Documentation

- **Interactive Swagger UI:** `http://127.0.0.1:8000/api/docs/`
- **Raw OpenAPI Schema:** `http://127.0.0.1:8000/api/schema/`
  
## Screenshots

### Admin Console

#### Admin Dashboard (KPIs & Low/Out-of-Stock Alerts)
![Admin Dashboard](./docs/screenshots/admin-dashboard.png)

#### Admin Orders Management
![Admin Orders](./docs/screenshots/admin-orders.png)

#### Admin Users & Role Management
![Admin Users & Roles](./docs/screenshots/admin-users.png)

### Customer Portal

#### Customer Dashboard & Recent Orders
![Customer Dashboard](./docs/screenshots/customer-dashboard.png)

#### Product Catalog (Search, Category Filter & Stock Status)
![Customer Product Catalog](./docs/screenshots/customer-products.png)

#### Order History
![Customer Order History](./docs/screenshots/customer-orders.png)

