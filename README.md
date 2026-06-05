# SopoDolok POS — Premium Swiss Style Point of Sales

Welcome to **SopoDolok POS**, a high-performance, responsive Point of Sales application designed for SopoDolok Coffee Shop. Set against the serene, high-altitude highlands of Lake Toba, North Sumatra, SopoDolok channels high-quality coffee culture with custom Gen Z aesthetics.

Channelling **Swiss Style Design Principles** (bold grid structures, generous negative space, structured typography pairings, and a warm coffee-inspired color palette), the system is optimized for extreme cashier speed, robust warehouse audits, and real-time business performance summaries.

---

## 🎨 Visual Identity & Theme Hues

- **Espresso Dark Coffee**: `#3E2723` (Canvas contrasts, display typography backgrounds)
- **Sumatran Coffee Brown**: `#4E342E` (Margins, cards headers)
- **Highlands Cream**: `#F5F1EA` (Main screen canvas, soothing contrast)
- **Caramel Sweet Accent**: `#C28B52` (Success icons, action buttons highlights)

---

## 📈 System Operational Averages & Credentials

The system has role-based logins separating **Admin Owners** from **Operational Cashiers**:

| User Roster | Role | Username ID | Secret Code | Permissions Scope |
| :--- | :--- | :--- | :--- | :--- |
| **Albert Nainggolan** | Owner | `owner` | `sopowner123` | Full access (Inventory audits, pricing, staff provisioning, historical charts, CRM details) |
| **Zian Samosir** | Cashier | `cashier` | `sopcashier123` | Transaction sales terminals only (Checkout, carts, apply discounts, print thermal sales statements) |

*Note: Cashiers cannot self-register. Only Owners have credentials authorization to provision new cashiers or modify security access.*

---

## 🗄️ Relational Database Schemas

The following schemas represent our PostgreSQL data definitions in **Prisma ORM** format and **Raw DDL SQL** format to map perfectly with the application entities defined in `src/types.ts`:

### 1. Prisma ORM Schema (`schema.prisma`)
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  owner
  cashier
}

enum Category {
  coffee
  signature
  non_coffee
  bakery
}

enum Status {
  SUCCESS
  REFUNDED
}

enum PaymentType {
  CASH
  QRIS
  CARD
}

model User {
  id         String   @id @default(uuid())
  username   String   @unique
  password   String   
  name       String
  role       Role     @default(cashier)
  active     Boolean  @default(true)
  joinedDate DateTime @default(now())
}

model Product {
  id          String      @id @default(uuid())
  name        String
  description String
  category    Category
  basePrice   Int
  costPrice   Int
  image       String      @default("☕")
  active      Boolean     @default(true)
  inventory   Inventory?
}

model Inventory {
  productId    String   @id
  product      Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  stock        Int      @default(0)
  minThreshold Int      @default(15)
}

model InventoryLog {
  id          String   @id @default(uuid())
  productId   String
  productName String
  timestamp   DateTime @default(now())
  action      String   // RESTOCK, SALE, REFUND, ADJUSTMENT
  quantity    Int
  note        String
  cashierName String
}

model Voucher {
  code          String   @id
  discountType  String   // percentage, fixed
  discountValue Int
  minPurchase   Int      @default(0)
  expiryDate    DateTime
  active        Boolean  @default(true)
}

model Customer {
  id           String   @id @default(uuid())
  name         String
  phone        String   @unique
  email        String?
  registeredAt DateTime @default(now())
  visits       Int      @default(0)
  totalSpent   Int      @default(0)
}

model Transaction {
  id                    String            @id @default(uuid())
  invoiceNumber         String            @unique
  timestamp             DateTime          @default(now())
  cashierId             String
  cashierName           String
  customerId            String?
  customerName          String?
  items                 TransactionItem[]
  subtotal              Int
  voucherCode           String?
  discountAmount        Int               @default(0)
  taxAmount             Int
  total                 Int
  paymentMethod         PaymentType       @default(CASH)
  paymentAmountReceived Int
  changeAmount          Int               @default(0)
  status                Status            @default(SUCCESS)
  refundedAt            DateTime?
  refundedBy            String?
}

model TransactionItem {
  id            String      @id @default(uuid())
  transactionId String
  transaction   Transaction @relation(fields: [transactionId], references: [id], onDelete: Cascade)
  productId     String
  productName   String
  size          String      // S, M, L
  temperature   String      // Hot, Iced, None
  addOns        String[]    // Oat Milk, Extra Shot, etc.
  unitPrice     Int
  costPrice     Int
  quantity      Int
  totalPrice    Int
}
```

### 2. PostgreSQL DDL SQL (`schema.sql`)
```sql
CREATE TYPE user_role AS ENUM ('owner', 'cashier');
CREATE TYPE product_category AS ENUM ('coffee', 'signature', 'non-coffee', 'bakery');
CREATE TYPE tx_status AS ENUM ('SUCCESS', 'REFUNDED');
CREATE TYPE payment_gateway AS ENUM ('CASH', 'QRIS', 'CARD');

CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(150) NOT NULL,
    role user_role DEFAULT 'cashier',
    active BOOLEAN DEFAULT TRUE,
    joined_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE products (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    category product_category NOT NULL,
    base_price INTEGER NOT NULL,
    cost_price INTEGER NOT NULL,
    image VARCHAR(50) DEFAULT '☕',
    active BOOLEAN DEFAULT TRUE
);

CREATE TABLE inventory (
    product_id VARCHAR(36) PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
    stock INTEGER NOT NULL DEFAULT 0,
    min_threshold INTEGER NOT NULL DEFAULT 15
);

CREATE TABLE inventory_logs (
    id VARCHAR(36) PRIMARY KEY,
    product_id VARCHAR(36) NOT NULL,
    product_name VARCHAR(150) NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    action VARCHAR(50) NOT NULL, -- RESTOCK, SALE, REFUND, ADJUSTMENT
    quantity INTEGER NOT NULL,
    note TEXT,
    cashier_name VARCHAR(150) NOT NULL
);

CREATE TABLE vouchers (
    code VARCHAR(100) PRIMARY KEY,
    discount_type VARCHAR(50) NOT NULL, -- percentage, fixed
    discount_value INTEGER NOT NULL,
    min_purchase INTEGER DEFAULT 0,
    expiry_date DATE NOT NULL,
    active BOOLEAN DEFAULT TRUE
);

CREATE TABLE customers (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    phone VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(150),
    registered_at DATE DEFAULT CURRENT_DATE,
    visits INTEGER DEFAULT 0,
    total_spent INTEGER DEFAULT 0
);

CREATE TABLE transactions (
    id VARCHAR(36) PRIMARY KEY,
    invoice_number VARCHAR(100) UNIQUE NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    cashier_id VARCHAR(36) NOT NULL,
    cashier_name VARCHAR(150) NOT NULL,
    customer_id VARCHAR(36),
    customer_name VARCHAR(150),
    subtotal INTEGER NOT NULL,
    voucher_code VARCHAR(100),
    discount_amount INTEGER DEFAULT 0,
    tax_amount INTEGER NOT NULL,
    total INTEGER NOT NULL,
    payment_method payment_gateway DEFAULT 'CASH',
    payment_amount_received INTEGER NOT NULL,
    change_amount INTEGER DEFAULT 0,
    status tx_status DEFAULT 'SUCCESS',
    refunded_at TIMESTAMP,
    refunded_by VARCHAR(150)
);

CREATE TABLE transaction_items (
    id VARCHAR(36) PRIMARY KEY,
    transaction_id VARCHAR(36) NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    product_id VARCHAR(36) NOT NULL,
    product_name VARCHAR(150) NOT NULL,
    size VARCHAR(10) NOT NULL, -- S, M, L
    temperature VARCHAR(10) NOT NULL, -- Hot, Iced, None
    add_ons TEXT[], -- List of toppings
    unit_price INTEGER NOT NULL,
    cost_price INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    total_price INTEGER NOT NULL
);
```

---

## 📦 Local Installation & Startup

### Prerequisites
- Node.js (v18 or v20+)
- npm / yarn

### Get Started
1. Install initial workspace packages:
   ```bash
   npm install
   ```
2. Launch the developer local hot-reload environment:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000` in your web browser interface!

---

## 🐳 Docker Deployment Instructions

Serve the Point-of-Sale container securely on port 3000 with a clean Docker isolation flow:

1. **Build the container image**:
   ```bash
   docker build -t sopodolok-pos .
   ```
2. **Run the container background service**:
   ```bash
   docker run -d -p 3000:3000 --name sopodolok-terminal sopodolok-pos
   ```
3. Access the POS terminal on `http://localhost:3000`!

---

## ☁️ Cloud Deployment Guide

### Deployment on Google Cloud Run
Since the application uses an optimized, isolated Dockerfile, deploying to Google's managed serverless container environment Google Cloud Run takes minutes:

1. **Enable container services** in your GCP Console:
   ```bash
   gcloud services enable run.googleapis.com containerregistry.googleapis.com
   ```
2. **Submit container build to Google Artifact Registry**:
   ```bash
   gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/sopodolok-pos .
   ```
3. **Deploy the container to Cloud Run**:
   ```bash
   gcloud run deploy sopodolok-pos \
     --image gcr.io/YOUR_PROJECT_ID/sopodolok-pos \
     --platform managed \
     --region asia-southeast1 \
     --allow-unauthenticated \
     --port 3000
   ```
4. Secure HTTP URLs are generated instantly!
