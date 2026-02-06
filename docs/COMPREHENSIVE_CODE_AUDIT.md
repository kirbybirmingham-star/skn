# SKN Bridge Trade - Comprehensive Code Audit & Developer Documentation

**Version**: 1.0  
**Date**: January 1, 2026  
**Purpose**: Complete codebase documentation for audit, onboarding, and co-developer alignment

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Project Overview](#project-overview)
3. [Technology Stack](#technology-stack)
4. [Architecture Overview](#architecture-overview)
5. [Directory Structure](#directory-structure)
6. [Core Systems](#core-systems)
7. [Database Schema](#database-schema)
8. [API Documentation](#api-documentation)
9. [Frontend Architecture](#frontend-architecture)
10. [Backend Architecture](#backend-architecture)
11. [Configuration & Environment](#configuration--environment)
12. [Security & Authentication](#security--authentication)
13. [Data Flow Diagrams](#data-flow-diagrams)
14. [Development Workflow](#development-workflow)
15. [Testing & Quality Assurance](#testing--quality-assurance)
16. [Deployment](#deployment)
17. [Troubleshooting Guide](#troubleshooting-guide)
18. [Key Integrations](#key-integrations)

---

## Executive Summary

**SKN Bridge Trade** is a full-stack e-commerce marketplace platform designed to connect verified local buyers and sellers. The application is built with modern web technologies including React for the frontend, Node.js/Express for the backend, and Supabase for database and authentication.

### Key Features
- Multi-role user system (buyers, sellers, admins)
- KYC/KYB verification for sellers
- Secure PayPal payment integration
- Real-time inventory management
- Order management and tracking
- Messaging system
- Reviews and ratings
- Notification system (email + in-app)
- Image management and storage
- Seller onboarding workflow

### Technical Highlights
- **Modern Frontend**: React 18 with Vite for fast builds
- **Responsive UI**: Tailwind CSS + Radix UI components
- **Backend**: Express.js with Node.js
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth with custom role system
- **Payments**: PayPal integration for secure transactions
- **Storage**: Supabase Storage for images and files

---

## Project Overview

### What is SKN Bridge Trade?

SKN Bridge Trade is a community marketplace platform that:
1. **Verifies users** through KYC/KYB processes
2. **Enables transactions** between trusted buyers and sellers
3. **Provides escrow protection** through PayPal
4. **Manages inventory** with real-time stock tracking
5. **Facilitates communication** between parties
6. **Builds reputation** through reviews and ratings

### Project Goals

- **Trust**: Rigorous verification and user authentication
- **Accessibility**: Easy-to-use interface for all users
- **Security**: PCI-compliant payment processing, encrypted data
- **Scalability**: Handle growing user base and transaction volume
- **Community**: Support local commerce and reduce fees

### Business Model

- **Commission-based**: Sellers pay a percentage of transaction value
- **Buyer Protection**: PayPal integration provides chargeback protection
- **Admin Control**: Comprehensive dashboards for platform management

---

## Technology Stack

### Frontend
| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| **Framework** | React | 18.2.0 | UI component framework |
| **Build Tool** | Vite | 7.1.12 | Fast module bundler |
| **Styling** | Tailwind CSS | 3.x | Utility-first CSS |
| **Components** | Radix UI | Latest | Unstyled, accessible components |
| **Icons** | Lucide React | 0.292.0 | Icon library |
| **Animation** | Framer Motion | 10.16.4 | Animation library |
| **Form Handling** | React Hook Form | Custom | Form state management |
| **HTTP Client** | Fetch API | Native | Browser API for requests |

### Backend
| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| **Runtime** | Node.js | 18+ | JavaScript runtime |
| **Framework** | Express | 5.1.0 | Web framework |
| **Database** | Supabase | 2.47.10 | PostgreSQL hosting + Auth |
| **File Storage** | Supabase Storage | 2.47.10 | Cloud file storage |
| **Task Scheduling** | node-cron | 3.0.0 | Cron job execution |
| **File Upload** | Multer | 1.4.4 | Multipart form handling |
| **Security** | Helmet | 8.1.0 | HTTP headers security |
| **CORS** | CORS | 2.8.5 | Cross-origin requests |

### External Services
| Service | Purpose | Integration |
|---------|---------|-------------|
| **Supabase** | Database, Auth, Storage | Direct SDK |
| **PayPal** | Payment processing | REST API |
| **Email Service** | Transactional emails | Node-based mailer |
| **Cloud Hosting** | Deployment | Render/Netlify |

### Development Tools
- **Version Control**: Git + GitHub
- **Package Manager**: npm
- **Environment Management**: dotenv
- **Code Quality**: ESLint (configured)
- **Testing**: Testing framework (configured in project)

---

## Architecture Overview

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER (Browser)                     │
│  React App (Vite) → Components, Pages, Hooks, Context        │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP/REST + WebSockets
┌────────────────────▼────────────────────────────────────────┐
│                    API GATEWAY LAYER                          │
│  Express.js Server → Route Handler, Middleware, Auth         │
└────────────────────┬────────────────────────────────────────┘
                     │ 
        ┌────────────┼────────────┬──────────────┐
        │            │            │              │
┌───────▼──┐  ┌──────▼───┐  ┌────▼─────┐  ┌────▼──────┐
│ Supabase │  │  PayPal  │  │  Email   │  │  Storage  │
│   (DB)   │  │   API    │  │ Service  │  │ (Images)  │
└──────────┘  └──────────┘  └──────────┘  └───────────┘
```

### Layered Architecture

```
PRESENTATION LAYER (src/pages, src/components)
  ↓
STATE MANAGEMENT LAYER (contexts/, hooks/)
  ↓
API/DATA LAYER (src/api/, DataLayer.js)
  ↓
BACKEND LAYER (server/)
  ↓
DATA PERSISTENCE (Supabase Database + Storage)
```

---

## Directory Structure

### Root Level
```
skn-main-standalone/
├── src/                          # Frontend source code
├── server/                        # Backend source code
├── public/                        # Static assets
├── docs/                          # Documentation
├── supabase_migrations/           # Database migrations
├── scripts/                       # Utility scripts
├── .env                           # Environment variables (local)
├── .env.example                   # Environment template
├── vite.config.js                 # Vite configuration
├── tailwind.config.js             # Tailwind CSS config
├── package.json                   # Project dependencies
└── README.md                      # Main project README
```

### Frontend Structure (`src/`)
```
src/
├── pages/                         # Page components (route-based)
│   ├── HomePage.jsx               # Landing page
│   ├── MarketplacePage.jsx        # Product listing
│   ├── ProductDetailsPage.jsx     # Single product view
│   ├── Dashboard.jsx              # User dashboard
│   ├── AdminPanel.jsx             # Admin interface
│   ├── SellerOnboarding.jsx       # Seller KYC workflow
│   ├── InventoryPage.jsx          # Inventory management
│   ├── OrderHistoryPage.jsx       # Order tracking
│   └── [others]                   # Additional pages
├── components/                    # Reusable components
│   ├── auth/                      # Auth-related components
│   ├── products/                  # Product display components
│   ├── dashboard/                 # Dashboard components
│   ├── admin/                     # Admin panel components
│   ├── orders/                    # Order components
│   ├── inventory/                 # Inventory components
│   ├── kyc/                       # KYC form components
│   ├── reviews/                   # Review components
│   ├── ui/                        # Basic UI primitives
│   ├── Header.jsx                 # Navigation header
│   ├── Footer.jsx                 # Page footer
│   ├── ProductCard.jsx            # Product card component
│   └── [others]                   # Additional components
├── api/                           # API clients and handlers
│   ├── ApiClient.js               # Base HTTP client
│   ├── DataLayer.js               # Unified data operations
│   ├── EcommerceApi.jsx           # E-commerce specific API
│   ├── productsHandler.js         # Product operations
│   ├── ordersApi.js               # Order operations
│   ├── inventoryApi.js            # Inventory operations
│   ├── messagesApi.js             # Messaging API
│   ├── imageApi.js                # Image upload/management
│   └── [others]                   # Additional API modules
├── contexts/                      # React Context providers
│   ├── AuthContext.jsx            # Authentication state
│   ├── CartContext.jsx            # Shopping cart
│   └── [others]                   # Additional contexts
├── hooks/                         # Custom React hooks
│   ├── useAuth.js                 # Authentication hook
│   ├── useCart.js                 # Cart management
│   └── [others]                   # Additional hooks
├── lib/                           # Utility libraries
│   ├── customSupabaseClient.js   # Supabase client setup
│   └── [others]                   # Utility functions
├── config/                        # Frontend configuration
│   ├── environment.js             # Environment variables
│   └── [others]                   # Config files
├── App.jsx                        # Root component
├── main.jsx                       # Entry point
└── index.css                      # Global styles
```

### Backend Structure (`server/`)
```
server/
├── config.js                      # Configuration management
├── supabaseClient.js              # Supabase client
├── middleware/                    # Express middleware
│   ├── authMiddleware.js          # Authentication
│   ├── roleMiddleware.js          # Role-based access
│   └── [others]
├── index.js                       # Server entry point
├── products.js                    # Product routes
├── orders.js                      # Order routes
├── vendor.js                      # Vendor routes
├── inventory.js                   # Inventory routes
├── profile.js                     # Profile routes
├── kyc.js                         # KYC verification routes
├── messages.js                    # Messaging routes
├── reviews.js                     # Review routes
├── paypal-*.js                    # PayPal integration
├── emailService.js                # Email notifications
├── notificationService.js         # Notification handling
├── cron.js                        # Scheduled tasks
├── analytics.js                   # Analytics tracking
└── [other modules]                # Additional features
```

### Database Migrations (`supabase_migrations/`)
```
supabase_migrations/
├── 20250101_complete_schema.sql   # Main schema with orders, inventory, etc.
├── init_schema.sql                # Initial database setup
├── add_product_images.sql         # Product image tables
├── add_profile_address_columns.sql # Profile extensions
├── storage_setup.sql              # Storage bucket configuration
└── [others]                       # Additional migrations
```

---

## Core Systems

### 1. User & Authentication System

**Components**: 
- Supabase Auth (handles login, signup, password reset)
- Custom role system (customer, vendor, admin)
- Profile management

**Flow**:
```
User Signup → Supabase Auth → Create Profile → Assign Role
     ↓
Login → Auth Check → Get User Data → Load Dashboard
```

**Key Tables**:
- `auth.users` (Supabase native)
- `profiles` (custom - extends auth.users)
- `user_roles` (role management)

### 2. Product Management System

**Components**:
- Product creation/editing
- Variant management (size, color, etc.)
- Product images and gallery
- Inventory tracking
- Search and filtering

**Key Tables**:
- `products` - Main product info
- `product_variants` - Product variations
- `product_images` - Product photos
- `inventory` - Stock levels

**Key Files**:
- [server/products.js](../server/products.js) - Product API routes
- [src/api/productsHandler.js](../src/api/productsHandler.js) - Frontend API client

### 3. Order Management System

**Components**:
- Shopping cart
- Order creation
- Order tracking
- Order status updates
- Delivery management

**Key Tables**:
- `orders` - Order header info
- `order_items` - Individual items in order
- `order_status_history` - Status change tracking

**Key Files**:
- [server/orders.js](../server/orders.js) - Order API routes
- [src/api/ordersApi.js](../src/api/ordersApi.js) - Frontend client

### 4. Payment System

**Integration**: PayPal REST API

**Components**:
- Cart to PayPal integration
- Payment authorization
- Payment capture
- Refund processing
- Webhook handling

**Key Files**:
- [server/paypal-orders.js](../server/paypal-orders.js) - Order creation
- [server/paypal-capture.js](../server/paypal-capture.js) - Payment capture
- [server/paypal-webhooks.js](../server/paypal-webhooks.js) - Webhook handling

### 5. Inventory Management System

**Components**:
- Stock level tracking
- Low stock alerts
- Inventory adjustments
- Audit trail logging

**Key Tables**:
- `inventory` - Current stock levels
- `inventory_logs` - Historical changes

**Key Features**:
- Real-time stock updates
- Automatic low-stock notifications
- Vendor inventory management

### 6. KYC/KYB Verification System

**Components**:
- Document upload
- Verification workflow
- Status tracking
- Approval/rejection management

**Key Tables**:
- `kyc_submissions` - KYC document storage
- `kyc_status` - Verification status tracking

**Key Files**:
- [server/kyc.js](../server/kyc.js) - KYC API routes
- [src/components/kyc/](../src/components/kyc/) - KYC forms

### 7. Messaging System

**Components**:
- User-to-user messaging
- Message history
- Read status
- Notification on new messages

**Key Tables**:
- `messages` - Message content
- `conversations` - Thread management

**Key Files**:
- [server/messages.js](../server/messages.js) - Messaging API

### 8. Review & Rating System

**Components**:
- Product reviews
- Vendor ratings
- Review moderation
- Helpful/unhelpful voting

**Key Tables**:
- `reviews` - Review content
- `review_ratings` - Helpful votes

### 9. Notification System

**Components**:
- Email notifications
- In-app notifications
- Notification preferences
- Notification history

**Key Files**:
- [server/emailService.js](../server/emailService.js) - Email delivery
- [server/notificationService.js](../server/notificationService.js) - Notification logic

### 10. Admin Dashboard & Analytics

**Components**:
- User management
- Vendor approval/management
- Transaction monitoring
- Platform analytics
- Commission tracking

**Key Pages**:
- [AdminPanel.jsx](../src/pages/AdminPanel.jsx)
- [AdminDashboard.jsx](../src/pages/AdminDashboard.jsx)

---

## Database Schema

### Core Tables Overview

#### Authentication & Users
```sql
-- auth.users (Supabase native)
- id: UUID (primary key)
- email: VARCHAR
- password: Hashed by Supabase
- created_at: TIMESTAMP
- updated_at: TIMESTAMP

-- profiles (custom extension)
- id: UUID (references auth.users)
- full_name: VARCHAR
- avatar_url: VARCHAR
- bio: TEXT
- user_type: ENUM (customer, vendor, admin)
- created_at: TIMESTAMP
- updated_at: TIMESTAMP

-- user_roles (role-based access)
- id: UUID
- user_id: UUID (references auth.users)
- role: ENUM (admin, vendor, customer, moderator)
- assigned_at: TIMESTAMP
```

#### Products
```sql
-- products
- id: UUID (primary key)
- vendor_id: UUID (references auth.users)
- title: VARCHAR (required)
- description: TEXT
- category: VARCHAR
- base_price_cents: INTEGER (in cents)
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
- published: BOOLEAN
- slug: VARCHAR (unique)
- image_count: INTEGER

-- product_variants
- id: UUID (primary key)
- product_id: UUID (references products)
- size: VARCHAR
- color: VARCHAR
- sku: VARCHAR (unique)
- price_cents: INTEGER
- created_at: TIMESTAMP

-- product_images
- id: UUID (primary key)
- product_id: UUID (references products)
- variant_id: UUID (references product_variants, nullable)
- image_url: VARCHAR
- storage_path: VARCHAR
- position: INTEGER
- uploaded_at: TIMESTAMP
```

#### Orders & Order Items
```sql
-- orders
- id: UUID (primary key)
- user_id: UUID (references auth.users)
- vendor_id: UUID (references auth.users)
- status: ENUM (pending, confirmed, processing, shipped, delivered, cancelled, refunded)
- total_amount_cents: INTEGER (required)
- currency: VARCHAR (default: USD)
- shipping_address: JSONB
- billing_address: JSONB
- payment_method: VARCHAR (paypal, etc.)
- payment_id: VARCHAR
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
- delivered_at: TIMESTAMP (nullable)
- cancelled_at: TIMESTAMP (nullable)
- notes: TEXT

-- order_items
- id: UUID (primary key)
- order_id: UUID (references orders)
- variant_id: UUID (references product_variants)
- product_id: UUID (references products)
- quantity: INTEGER (required, > 0)
- price_at_purchase_cents: INTEGER (required, > 0)
- subtotal_cents: INTEGER (required, > 0)
- created_at: TIMESTAMP
```

#### Inventory
```sql
-- inventory
- id: UUID (primary key)
- variant_id: UUID (references product_variants, unique per vendor)
- product_id: UUID (references products)
- vendor_id: UUID (references auth.users)
- available_quantity: INTEGER (>= 0)
- reserved_quantity: INTEGER (>= 0)
- low_stock_threshold: INTEGER (default: 10)
- manage_inventory: BOOLEAN (default: true)
- created_at: TIMESTAMP
- updated_at: TIMESTAMP

-- inventory_logs (audit trail)
- id: UUID (primary key)
- inventory_id: UUID (references inventory)
- action: ENUM (added, removed, sold, returned, adjusted)
- quantity_change: INTEGER
- reason: TEXT
- created_by: UUID (references auth.users)
- created_at: TIMESTAMP
```

#### Messaging
```sql
-- conversations
- id: UUID (primary key)
- user_a: UUID (references auth.users)
- user_b: UUID (references auth.users)
- created_at: TIMESTAMP
- updated_at: TIMESTAMP

-- messages
- id: UUID (primary key)
- conversation_id: UUID (references conversations)
- sender_id: UUID (references auth.users)
- content: TEXT
- read: BOOLEAN (default: false)
- created_at: TIMESTAMP
```

#### Reviews
```sql
-- reviews
- id: UUID (primary key)
- product_id: UUID (references products)
- user_id: UUID (references auth.users)
- rating: INTEGER (1-5)
- title: VARCHAR
- content: TEXT
- verified_purchase: BOOLEAN
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

#### KYC/KYB
```sql
-- kyc_submissions
- id: UUID (primary key)
- user_id: UUID (references auth.users)
- document_type: VARCHAR
- document_url: VARCHAR (Supabase Storage path)
- status: ENUM (pending, approved, rejected)
- submitted_at: TIMESTAMP
- reviewed_at: TIMESTAMP (nullable)
```

#### Wishlist
```sql
-- wishlist
- id: UUID (primary key)
- user_id: UUID (references auth.users)
- variant_id: UUID (references product_variants)
- added_at: TIMESTAMP
- UNIQUE(user_id, variant_id)
```

---

## API Documentation

### Base URL
- **Development**: `http://localhost:3001`
- **Production**: `https://api.skn.onrender.com`

### Authentication
All protected endpoints require:
```
Authorization: Bearer <JWT_TOKEN>
```

Token obtained from Supabase Auth and passed in headers.

### Response Format

**Success Response**:
```json
{
  "success": true,
  "data": { /* response data */ },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

**Error Response**:
```json
{
  "success": false,
  "data": null,
  "error": {
    "message": "Error description",
    "code": "ERROR_CODE",
    "details": { /* additional info */ }
  },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

### Product Endpoints

#### List Products
```
GET /api/products
Query Parameters:
  - category: string (optional)
  - vendor_id: uuid (optional)
  - search: string (optional)
  - sort: string (newest, price_low, price_high)
  - limit: number (default: 20)
  - offset: number (default: 0)

Response: { success: true, data: [products...] }
```

#### Get Product Details
```
GET /api/products/:id
Response: { success: true, data: product }
```

#### Create Product (Vendor Only)
```
POST /api/products
Headers: Authorization required
Body: {
  "title": "Product Name",
  "description": "Description",
  "category": "Electronics",
  "base_price_cents": 9999
}

Response: { success: true, data: createdProduct }
```

#### Update Product (Vendor Only)
```
PUT /api/products/:id
Headers: Authorization required
Body: { /* updated fields */ }

Response: { success: true, data: updatedProduct }
```

#### Delete Product (Vendor Only)
```
DELETE /api/products/:id
Headers: Authorization required

Response: { success: true, data: { id, deleted: true } }
```

### Order Endpoints

#### Create Order (Customer)
```
POST /api/orders
Headers: Authorization required
Body: {
  "items": [
    { "variant_id": "uuid", "quantity": 2 },
    { "variant_id": "uuid", "quantity": 1 }
  ],
  "shipping_address": { /* address object */ },
  "billing_address": { /* address object */ }
}

Response: { success: true, data: order }
```

#### Get Order Details
```
GET /api/orders/:id
Headers: Authorization required

Response: { success: true, data: order }
```

#### Get User's Orders
```
GET /api/orders
Headers: Authorization required
Query Parameters:
  - role: "customer" or "vendor"
  - status: order status filter
  - limit: number (default: 20)
  - offset: number (default: 0)

Response: { success: true, data: [orders...] }
```

#### Update Order Status (Admin/Vendor)
```
PUT /api/orders/:id/status
Headers: Authorization required
Body: {
  "status": "shipped",
  "tracking_number": "12345" (optional)
}

Response: { success: true, data: updatedOrder }
```

### Inventory Endpoints

#### Get Inventory Status
```
GET /api/inventory/:product_id
Headers: Authorization required (vendor)

Response: { success: true, data: [inventory...] }
```

#### Update Inventory
```
PUT /api/inventory/:variant_id
Headers: Authorization required (vendor)
Body: {
  "action": "added" | "removed" | "adjusted",
  "quantity_change": 10,
  "reason": "Reason for change"
}

Response: { success: true, data: updatedInventory }
```

### Payment Endpoints

#### Create PayPal Order
```
POST /api/paypal/orders
Headers: Authorization required
Body: {
  "items": [{ variant_id, quantity, price }],
  "shipping_address": { /* address */ }
}

Response: { success: true, data: { orderid: "PayPal-Order-ID" } }
```

#### Capture Payment
```
POST /api/paypal/capture/:orderid
Headers: Authorization required

Response: { success: true, data: captureDetails }
```

### Review Endpoints

#### Create Review
```
POST /api/reviews
Headers: Authorization required
Body: {
  "product_id": "uuid",
  "rating": 4,
  "title": "Great product",
  "content": "Detailed review content"
}

Response: { success: true, data: review }
```

#### Get Product Reviews
```
GET /api/reviews/:product_id
Query Parameters:
  - limit: number
  - offset: number
  - sort: "helpful" | "recent"

Response: { success: true, data: [reviews...] }
```

### Message Endpoints

#### Send Message
```
POST /api/messages
Headers: Authorization required
Body: {
  "recipient_id": "uuid",
  "content": "Message content"
}

Response: { success: true, data: message }
```

#### Get Conversation
```
GET /api/messages/conversation/:recipient_id
Headers: Authorization required
Query Parameters:
  - limit: number (default: 50)
  - offset: number (default: 0)

Response: { success: true, data: [messages...] }
```

### KYC Endpoints

#### Submit KYC Documents
```
POST /api/kyc/submit
Headers: Authorization required, Content-Type: multipart/form-data
Body: FormData with document files

Response: { success: true, data: submission }
```

#### Get KYC Status
```
GET /api/kyc/status
Headers: Authorization required

Response: { success: true, data: { status: "pending" | "approved" | "rejected" } }
```

---

## Frontend Architecture

### Component Hierarchy

```
App.jsx
├── Router (React Router)
├── Auth Context Provider
├── Cart Context Provider
└── Routes
    ├── HomePage
    ├── MarketplacePage
    ├── ProductDetailsPage
    ├── Dashboard
    │   ├── CustomerDashboard
    │   ├── VendorDashboard
    │   └── AdminPanel
    ├── SellerOnboarding
    ├── OrderHistoryPage
    ├── InventoryPage
    └── [other routes]
```

### State Management

#### Context API Usage
1. **AuthContext** - User authentication state, role, permissions
2. **CartContext** - Shopping cart items, totals
3. Additional contexts as needed for features

#### Component State Patterns
- Local state for UI (modals, dropdowns, form input)
- Context/API for shared data (user, cart, products)
- URL state for filtering/sorting (via URL parameters)

### Data Fetching Pattern

```javascript
// In component or custom hook
const [data, setData] = useState(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState(null);

useEffect(() => {
  DataLayer.operation()
    .then(response => {
      if (response.success) {
        setData(response.data);
      } else {
        setError(response.error);
      }
    })
    .finally(() => setLoading(false));
}, [dependencies]);
```

### Component Categories

#### Page Components
- Located in `src/pages/`
- Top-level route components
- Manage page-level state and data fetching
- Examples: `HomePage.jsx`, `Dashboard.jsx`, `MarketplacePage.jsx`

#### Feature Components
- Located in `src/components/[feature]/`
- Specific feature functionality (products, orders, etc.)
- May contain sub-components
- Examples: `ProductCard.jsx`, `OrderForm.jsx`, `KYCForm.jsx`

#### Reusable UI Components
- Located in `src/components/ui/`
- Generic, feature-agnostic UI elements
- Styled with Tailwind CSS
- Examples: `Button.jsx`, `Modal.jsx`, `Input.jsx`

#### Layout Components
- `Header.jsx` - Navigation and top bar
- `Footer.jsx` - Footer
- `Sidebar.jsx` - Side navigation (optional)

---

## Backend Architecture

### Express Server Structure

**Entry Point**: `server/index.js`

**Request Flow**:
```
HTTP Request
    ↓
CORS Middleware
    ↓
Body Parser Middleware
    ↓
Authentication Middleware
    ↓
Route Handler
    ↓
Supabase/PayPal API Call
    ↓
Response
```

### Middleware Stack

1. **CORS** - Cross-origin resource sharing
2. **Body Parser** - Parse JSON request bodies
3. **Helmet** - Security headers
4. **Authentication** - Verify JWT tokens
5. **Role-based Access** - Check user permissions

### Route Organization

Each major feature has its own module:

| Module | Purpose | Key Functions |
|--------|---------|---|
| `products.js` | Product CRUD | Create, read, update, delete products |
| `orders.js` | Order management | Create orders, track status |
| `inventory.js` | Stock management | Update stock, low-stock alerts |
| `vendor.js` | Vendor profiles | Vendor info, settings |
| `profile.js` | User profiles | Profile data, settings |
| `kyc.js` | KYC verification | Document upload, status tracking |
| `messages.js` | Messaging | Send/receive messages |
| `reviews.js` | Product reviews | Create/read reviews |
| `paypal-*.js` | PayPal integration | Orders, capture, refunds, webhooks |

### Database Operations Pattern

```javascript
// Standard data operation pattern
async function getProductById(productId) {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .single();
    
    if (error) throw error;
    
    return {
      success: true,
      data,
      metadata: { timestamp: new Date().toISOString() }
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
      metadata: { timestamp: new Date().toISOString() }
    };
  }
}
```

### Error Handling

- Consistent error response format
- Proper HTTP status codes
- Detailed error messages (safe for frontend)
- Error logging for debugging

### Scheduled Tasks (Cron Jobs)

Implemented in `server/cron.js`:
- Inventory alerts
- Order status updates
- Commission calculations
- Notification processing
- Cleanup tasks

---

## Configuration & Environment

### Environment Variables

**Frontend (`.env.local`)**:
```env
VITE_SUPABASE_URL=https://[project].supabase.co
VITE_SUPABASE_ANON_KEY=[anon-key]
VITE_API_URL=http://localhost:3001
VITE_PAYPAL_CLIENT_ID=[paypal-client-id]
VITE_PAYPAL_ENVIRONMENT=sandbox|production
```

**Backend (`.env`)**:
```env
PORT=3001
NODE_ENV=development
SUPABASE_URL=https://[project].supabase.co
SUPABASE_ANON_KEY=[anon-key]
SUPABASE_SERVICE_ROLE_KEY=[service-key]
PAYPAL_CLIENT_ID=[client-id]
PAYPAL_SECRET=[secret]
PAYPAL_WEBHOOK_ID=[webhook-id]
EMAIL_SERVICE_URL=[email-api-endpoint]
EMAIL_API_KEY=[api-key]
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:3001
```

### Configuration Files

- `server/config.js` - Centralized server configuration
- `src/config/environment.js` - Frontend configuration
- `vite.config.js` - Vite build configuration
- `tailwind.config.js` - Tailwind CSS configuration
- `.firebaserc` - Firebase configuration (if applicable)

---

## Security & Authentication

### Authentication Flow

```
1. User Signs Up
   ↓
2. Supabase Auth creates user + password hash
   ↓
3. Create profile record
   ↓
4. Assign role (customer/vendor/admin)
   ↓
5. Return JWT token

---

1. User Logs In
   ↓
2. Supabase Auth validates credentials
   ↓
3. Returns JWT token
   ↓
4. Token stored in localStorage/sessionStorage
   ↓
5. Included in Authorization header for requests
```

### JWT Token Usage

```javascript
// Frontend - Include token in requests
const response = await fetch(`${API_URL}/api/orders`, {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${authToken}`,
    'Content-Type': 'application/json'
  }
});

// Backend - Verify token
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'No token' });
  }
  
  try {
    const decoded = jwt.verify(token, jwtSecret);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}
```

### Role-Based Access Control

Three main roles:
1. **Customer** - Browse products, place orders, leave reviews
2. **Vendor** - Create products, manage inventory, view orders
3. **Admin** - Full platform access, user management, analytics

```javascript
// Backend - Role check middleware
function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

// Usage
app.post('/api/products', authMiddleware, requireRole(['vendor']), createProduct);
```

### Data Security

- **Supabase RLS (Row Level Security)** - Database-level access control
- **Password Hashing** - Handled by Supabase Auth
- **HTTPS** - Enforced in production
- **CORS** - Restricted to known origins
- **Input Validation** - All inputs validated before processing
- **SQL Injection Prevention** - Using parameterized queries

### Sensitive Data

- **Passwords** - Never stored in logs, hashed by Supabase
- **PayPal Secrets** - Stored in environment variables, never exposed
- **API Keys** - Environment variables, never committed to repo
- **Personal Information** - Encrypted at rest (Supabase), encrypted in transit (HTTPS)

---

## Data Flow Diagrams

### Product Search & Display Flow

```
User enters search query
    ↓
Frontend sends GET /api/products?search=query
    ↓
Backend searches products table (title, description)
    ↓
Backend fetches product images and variants
    ↓
Backend returns paginated results
    ↓
Frontend displays ProductCard components
    ↓
User clicks product
    ↓
Frontend loads ProductDetailsPage
    ↓
Fetches full product details + reviews
    ↓
Display product, variants, images, reviews
```

### Order Creation & Payment Flow

```
Customer adds items to cart
    ↓
User proceeds to checkout
    ↓
Frontend creates PayPal order (POST /api/paypal/orders)
    ↓
PayPal returns order ID and approval URL
    ↓
User redirected to PayPal login
    ↓
User approves payment
    ↓
Frontend captures payment (POST /api/paypal/capture)
    ↓
Backend processes capture, creates order record
    ↓
Backend deducts from inventory
    ↓
Backend sends confirmation email
    ↓
Frontend shows success message
    ↓
User can track order in dashboard
```

### Inventory Update Flow

```
Vendor views inventory page
    ↓
Frontend fetches inventory (GET /api/inventory/:product_id)
    ↓
Backend returns current stock levels
    ↓
Display inventory table
    ↓
Vendor adjusts quantity or adds stock
    ↓
Frontend sends update (PUT /api/inventory/:variant_id)
    ↓
Backend validates change
    ↓
Backend updates inventory table
    ↓
Backend logs change in inventory_logs
    ↓
If stock < threshold, send alert notification
    ↓
Frontend confirms update
```

### KYC Verification Flow

```
New seller starts onboarding
    ↓
Frontend shows KYC form (SellerOnboarding.jsx)
    ↓
Seller uploads documents
    ↓
Frontend sends files (POST /api/kyc/submit)
    ↓
Backend stores files in Supabase Storage
    ↓
Backend creates kyc_submission record
    ↓
Admin notified of new submission
    ↓
Admin reviews documents in admin panel
    ↓
Admin approves or rejects
    ↓
Backend updates kyc_status
    ↓
Seller receives email notification
    ↓
Seller's account activated (if approved)
```

### Message Exchange Flow

```
Customer has question about product
    ↓
Customer initiates conversation with vendor
    ↓
Frontend creates message (POST /api/messages)
    ↓
Backend creates/updates conversation
    ↓
Backend stores message
    ↓
Send notification to vendor
    ↓
Vendor receives email alert
    ↓
Vendor logs in and views messages
    ↓
Frontend fetches messages (GET /api/messages/conversation/:id)
    ↓
Vendor types reply
    ↓
Frontend sends message
    ↓
Customer receives notification
    ↓
Conversation updated in both dashboards
```

---

## Development Workflow

### Local Setup

1. **Clone Repository**
```bash
git clone https://github.com/[org]/skn.git
cd skn
```

2. **Install Dependencies**
```bash
npm install
```

3. **Configure Environment**
```bash
cp .env.example .env.local
# Edit .env.local with your Supabase and PayPal credentials
```

4. **Start Development Server**
```bash
npm run dev:all  # Runs both backend and frontend
# OR separately:
npm run dev      # Frontend on http://localhost:3000
node server/index.js  # Backend on http://localhost:3001
```

5. **Verify Setup**
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- Check browser console and terminal for errors

### Development Commands

```bash
npm run dev           # Start frontend dev server
npm run build         # Build for production
npm run preview       # Preview production build
npm start             # Start backend server
npm run dev:all       # Run frontend + backend together
npm run db:migrate    # Apply database migrations
npm run list:products # List products from database
```

### Workflow for Adding a Feature

1. **Create Database Tables** (if needed)
   - Write SQL migration in `supabase_migrations/`
   - Apply migration: `npm run db:migrate`
   - Verify in Supabase dashboard

2. **Create Backend API**
   - Add routes in `server/[feature].js`
   - Implement handlers with proper error handling
   - Add authentication/authorization checks
   - Test with curl or Postman

3. **Create Frontend Components**
   - Create page component in `src/pages/`
   - Create feature components in `src/components/[feature]/`
   - Add API client in `src/api/`

4. **Connect Frontend to Backend**
   - Use DataLayer for consistent data operations
   - Handle loading/error states
   - Add proper error messages for users

5. **Test Thoroughly**
   - Test in different browsers
   - Test error scenarios
   - Test with different user roles
   - Test responsive design

6. **Commit & Push**
   - Write descriptive commit messages
   - Keep commits logical and focused
   - Push to feature branch
   - Create pull request

### Common Tasks

#### Adding a New API Endpoint

1. Create handler in `server/[module].js`:
```javascript
async function handleNewFeature(req, res) {
  try {
    const { data, error } = await supabase
      .from('table_name')
      .select('*');
    
    if (error) throw error;
    
    res.json({
      success: true,
      data,
      metadata: { timestamp: new Date().toISOString() }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      metadata: { timestamp: new Date().toISOString() }
    });
  }
}
```

2. Register route in `server/index.js`:
```javascript
app.get('/api/new-feature', authMiddleware, handleNewFeature);
```

3. Create API client in `src/api/newFeatureApi.js`:
```javascript
export async function getNewFeature() {
  const response = await fetch(`${API_URL}/api/new-feature`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  
  return response.json();
}
```

4. Use in component:
```javascript
import { getNewFeature } from '../api/newFeatureApi.js';

export function MyComponent() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    getNewFeature()
      .then(response => {
        if (response.success) {
          setData(response.data);
        }
      })
      .finally(() => setLoading(false));
  }, []);
  
  if (loading) return <div>Loading...</div>;
  
  return <div>{/* render data */}</div>;
}
```

#### Adding a Database Table

1. Create SQL migration file:
```sql
-- supabase_migrations/[timestamp]_feature_name.sql

CREATE TABLE new_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  field1 VARCHAR NOT NULL,
  field2 INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX idx_new_table_user_id ON new_table(user_id);
```

2. Apply migration:
```bash
npm run db:migrate
```

3. Update RLS policies (if needed) in Supabase dashboard

#### Adding a New Frontend Component

1. Create component file:
```jsx
// src/components/feature/ComponentName.jsx

export function ComponentName({ prop1, prop2 }) {
  return (
    <div className="container">
      {/* component content */}
    </div>
  );
}

export default ComponentName;
```

2. Use in page:
```jsx
import ComponentName from '../components/feature/ComponentName.jsx';

export function FeaturePage() {
  return (
    <div>
      <ComponentName prop1="value" prop2="value" />
    </div>
  );
}
```

---

## Testing & Quality Assurance

### Testing Strategy

#### Unit Tests
- Test individual functions and utilities
- Test component rendering with different props
- Location: `src/__tests__/`

#### Integration Tests
- Test API endpoints with database
- Test complete feature workflows
- Test authentication and authorization

#### E2E Tests
- Test entire user flows (signup, purchase, etc.)
- Test across different user roles
- Test error scenarios

### Manual Testing Checklist

- [ ] Sign up as new customer
- [ ] Sign up as new vendor
- [ ] Login as different roles
- [ ] Browse products
- [ ] Search and filter products
- [ ] Add products to cart
- [ ] Proceed to checkout
- [ ] Complete PayPal payment
- [ ] Track order
- [ ] Leave product review
- [ ] Vendor: Create product with images
- [ ] Vendor: Update inventory
- [ ] Vendor: View orders
- [ ] Admin: Approve vendors
- [ ] Admin: View analytics
- [ ] Test on mobile device

### Code Quality

- **ESLint** - Code linting (configured in project)
- **Prettier** - Code formatting (recommended)
- **Comments** - Document complex logic
- **Constants** - Use constants instead of magic numbers
- **Error Messages** - Clear, user-friendly messages

---

## Deployment

### Deployment Options

#### Frontend
1. **Netlify** (Recommended for static builds)
   - Connect GitHub repository
   - Set build command: `npm run build`
   - Set publish directory: `dist`
   - Deploy automatically on push

2. **Vercel**
   - Similar to Netlify
   - Zero-config deployment

3. **Render**
   - Supports Node.js backends
   - Can host full-stack app

#### Backend
1. **Render** (Recommended)
   - Deploy Node.js server
   - Automatic deployments on push
   - Supports environment variables
   - PostgreSQL database support

2. **Railway** or **Fly.io**
   - Alternative platforms
   - Similar setup to Render

### Pre-Deployment Checklist

- [ ] All tests passing
- [ ] No console errors or warnings
- [ ] Environment variables configured
- [ ] Database migrations applied
- [ ] Supabase RLS policies configured
- [ ] PayPal credentials updated for production
- [ ] Email service configured
- [ ] CORS origins updated
- [ ] Frontend URL updated in backend config
- [ ] Backend URL updated in frontend config

### Environment-Specific Configuration

**Development**
```env
NODE_ENV=development
PAYPAL_ENVIRONMENT=sandbox
VITE_API_URL=http://localhost:3001
```

**Production**
```env
NODE_ENV=production
PAYPAL_ENVIRONMENT=production
VITE_API_URL=https://api.skn.onrender.com
FRONTEND_URL=https://skn.onrender.com
```

### Database Migrations in Production

1. Backup database
2. Apply migrations using Supabase CLI or direct SQL
3. Verify migrations completed successfully
4. Test critical features

---

## Troubleshooting Guide

### Common Issues

#### CORS Errors
**Problem**: Frontend can't reach backend API
**Solution**:
- Verify CORS middleware in `server/index.js`
- Check `FRONTEND_URL` environment variable
- Ensure backend is running
- Check browser console for specific error

#### Authentication Errors
**Problem**: "Unauthorized" or "Invalid token" errors
**Solution**:
- Verify user is logged in
- Check token in localStorage
- Clear browser cache and cookies
- Verify JWT secret matches
- Check token expiration

#### Database Connection Errors
**Problem**: Can't connect to Supabase
**Solution**:
- Verify `SUPABASE_URL` and `SUPABASE_ANON_KEY`
- Check Supabase project is running
- Verify network connectivity
- Check RLS policies allow operation

#### Payment Integration Issues
**Problem**: PayPal orders fail
**Solution**:
- Verify PayPal credentials
- Check sandbox vs production mode
- Verify return/cancel URLs
- Check PayPal webhook configuration
- Review PayPal API logs

#### Image Upload Fails
**Problem**: Can't upload images to Supabase Storage
**Solution**:
- Verify bucket exists and is public
- Check file size limits
- Verify MIME types allowed
- Check RLS policies on bucket
- Verify authentication token

#### Build Errors
**Problem**: Build fails during deployment
**Solution**:
- Check for TypeScript/import errors
- Verify all dependencies installed
- Check for console.log or debugging code
- Review recent code changes
- Check build logs from deployment service

### Debugging Techniques

1. **Browser DevTools**
   - Network tab: Check API requests/responses
   - Console: Look for JavaScript errors
   - Storage: Verify tokens and localStorage data

2. **Backend Logging**
   - Add console.log statements
   - Use server error logs
   - Check Supabase logs

3. **Supabase Monitoring**
   - Database logs
   - Authentication logs
   - Storage logs

4. **PayPal Sandbox Testing**
   - Use test credentials
   - Review transaction logs
   - Test different scenarios

### Performance Optimization

- **Frontend**:
  - Code splitting with dynamic imports
  - Image optimization and lazy loading
  - Caching strategies
  - Component memoization

- **Backend**:
  - Database query optimization
  - Caching frequently accessed data
  - Pagination for large datasets
  - Connection pooling

---

## Key Integrations

### Supabase Integration

**Purpose**: Database, authentication, real-time updates, storage

**Key Components**:
- `src/lib/customSupabaseClient.js` - Supabase client setup
- `server/supabaseClient.js` - Backend Supabase client
- `server/config.js` - Configuration

**Usage**:
```javascript
// Frontend
import { supabase } from '../lib/customSupabaseClient.js';

const { data, error } = await supabase
  .from('products')
  .select('*');

// Backend
const { data, error } = await supabase
  .from('products')
  .select('*')
  .eq('vendor_id', vendorId);
```

### PayPal Integration

**Purpose**: Payment processing and transactions

**Key Files**:
- `server/paypal-orders.js` - Create PayPal orders
- `server/paypal-capture.js` - Capture payments
- `server/paypal-refunds.js` - Process refunds
- `server/paypal-webhooks.js` - Handle PayPal webhooks
- `src/components/PayPalCheckout.jsx` - Frontend checkout

**Flow**:
1. Create order on backend
2. Get order ID from PayPal
3. Redirect to PayPal for approval
4. Return to app
5. Capture payment
6. Update order status

### Email Service Integration

**Purpose**: Transactional emails (order confirmations, notifications, etc.)

**Key Files**:
- `server/emailService.js` - Email sending
- `server/notificationService.js` - Notification logic
- `server/emailQueue.js` - Email queue management

**Typical Emails**:
- Order confirmation
- Shipping notification
- KYC approval/rejection
- Low stock alerts
- New message notifications

### Cron Jobs & Scheduled Tasks

**Purpose**: Automated background tasks

**Key File**: `server/cron.js`

**Example Tasks**:
- Check for pending orders (every 30 min)
- Send low stock alerts (daily)
- Update commission payouts (daily)
- Cleanup old temporary files (weekly)
- Generate analytics (weekly)

---

## Summary

This comprehensive documentation covers the complete SKN Bridge Trade application architecture, from database schema to API endpoints to frontend components. It serves as a reference for:

- **New Developers**: Understand the system architecture and get started
- **Code Audits**: Review compliance with best practices
- **Maintenance**: Troubleshoot issues and make changes
- **Scaling**: Understand what needs to be optimized
- **Documentation**: Keep documentation in sync with code

### Quick Links

- **Setup**: See [Development Workflow](#development-workflow)
- **Database**: See [Database Schema](#database-schema)
- **API**: See [API Documentation](#api-documentation)
- **Components**: See [Frontend Architecture](#frontend-architecture)
- **Troubleshooting**: See [Troubleshooting Guide](#troubleshooting-guide)

### Getting Help

If you encounter issues:
1. Check the [Troubleshooting Guide](#troubleshooting-guide)
2. Review relevant section (Database, API, Frontend, etc.)
3. Check browser DevTools and server logs
4. Search GitHub issues
5. Reach out to the team

---

**Document Version**: 1.0  
**Last Updated**: January 1, 2026  
**Maintainers**: Development Team
