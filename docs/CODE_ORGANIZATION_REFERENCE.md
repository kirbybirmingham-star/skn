# Code Organization & File Reference Guide

## Purpose
Quick reference for finding code related to specific features, understanding file relationships, and navigating the codebase.

---

## Feature-to-File Mapping

### 1. Authentication & User Management

| Feature | Frontend Files | Backend Files | Database Tables |
|---------|---|---|---|
| **Sign Up** | `src/pages/` (auth component) | `server/profile.js` | `auth.users`, `profiles` |
| **Login** | Auth context, Login page | Supabase Auth | `auth.users` |
| **User Profile** | `src/pages/AccountSettings.jsx` | `server/profile.js` | `profiles`, `profile_addresses` |
| **Role Management** | Dashboard routing | `server/middleware/roleMiddleware.js` | `user_roles` |
| **KYC/KYB** | `src/components/kyc/`, `src/pages/SellerOnboarding.jsx` | `server/kyc.js` | `kyc_submissions`, `kyc_status` |

### 2. Product Management

| Feature | Frontend Files | Backend Files | Database Tables |
|---------|---|---|---|
| **Browse Products** | `src/pages/MarketplacePage.jsx` | `server/products.js` (GET) | `products`, `product_images` |
| **Search & Filter** | `src/components/products/` | `server/products.js` (with filters) | `products` |
| **Product Details** | `src/pages/ProductDetailsPage.jsx` | `server/products.js` (GET :id) | `products`, `product_variants`, `product_images` |
| **Create Product** | `src/components/products/ProductForm.jsx` | `server/products.js` (POST) | `products`, `product_variants`, `product_images` |
| **Edit Product** | `src/components/products/ProductForm.jsx` | `server/products.js` (PUT) | `products`, `product_variants` |
| **Product Images** | `src/components/image/`, `src/api/imageApi.js` | `server/images.js` | `product_images` |
| **Product Variants** | Embedded in product form | Handled in `server/products.js` | `product_variants` |
| **Product Reviews** | `src/components/reviews/` | `server/reviews.js` | `reviews`, `review_ratings` |

### 3. Shopping & Cart

| Feature | Frontend Files | Backend Files | Database Tables |
|---------|---|---|---|
| **Shopping Cart** | `src/components/ShoppingCart.jsx`, Cart Context | Client-side only | N/A |
| **Add to Cart** | Cart Context | Client-side | N/A |
| **View Cart** | `src/components/ShoppingCart.jsx` | Client-side | N/A |
| **Wishlist** | `src/components/` | `server/wishlist.js` | `wishlist` |

### 4. Orders & Payments

| Feature | Frontend Files | Backend Files | Database Tables |
|---------|---|---|---|
| **Create Order** | `src/pages/PaymentPage.jsx` | `server/orders.js` (POST) | `orders`, `order_items` |
| **Order Details** | `src/pages/OrderDetailsPage.jsx` | `server/orders.js` (GET :id) | `orders`, `order_items` |
| **Order History** | `src/pages/OrderHistoryPage.jsx` | `server/orders.js` (GET) | `orders` |
| **Update Order Status** | Admin dashboard | `server/orders.js` (PUT) | `orders`, `order_status_history` |
| **PayPal Checkout** | `src/components/PayPalCheckout.jsx` | `server/paypal-orders.js` | `orders` |
| **Payment Capture** | Checkout flow | `server/paypal-capture.js` | `orders` |
| **Refunds** | Admin/Vendor panel | `server/paypal-refunds.js` | `orders` |
| **Webhooks** | N/A | `server/paypal-webhooks.js` | `orders` |

### 5. Inventory Management

| Feature | Frontend Files | Backend Files | Database Tables |
|---------|---|---|---|
| **View Inventory** | `src/pages/InventoryPage.jsx` | `server/inventory.js` (GET) | `inventory`, `product_variants` |
| **Update Stock** | `src/pages/InventoryPage.jsx` | `server/inventory.js` (PUT) | `inventory`, `inventory_logs` |
| **Low Stock Alerts** | Dashboard notifications | `server/cron.js`, `server/notificationService.js` | `inventory` |
| **Inventory Logs** | Analytics view | `server/inventory.js` | `inventory_logs` |

### 6. Messaging

| Feature | Frontend Files | Backend Files | Database Tables |
|---------|---|---|---|
| **Send Message** | Dashboard messaging component | `server/messages.js` (POST) | `messages`, `conversations` |
| **View Messages** | Dashboard messaging | `server/messages.js` (GET) | `messages`, `conversations` |
| **Mark as Read** | UI update | `server/messages.js` (PUT) | `messages` |
| **Notifications** | Toast notifications | `server/notificationService.js` | `notifications` |

### 7. Admin Features

| Feature | Frontend Files | Backend Files | Database Tables |
|---------|---|---|---|
| **Admin Dashboard** | `src/pages/AdminPanel.jsx`, `src/pages/AdminDashboard.jsx` | Multiple `server/*.js` | Various |
| **User Management** | Admin panel | `server/profile.js` | `profiles`, `user_roles` |
| **Vendor Approval** | Admin panel | `server/kyc.js` | `kyc_submissions`, `kyc_status` |
| **Analytics** | `src/components/analytics/` | `server/analytics.js` | Various tables |
| **Commission Tracking** | Dashboard | `server/commission-payouts.js` | `commissions`, `payouts` |

---

## API Client Organization

**Location**: `src/api/`

### File Purpose Reference

| File | Purpose | Key Functions |
|------|---------|---|
| `ApiClient.js` | Base HTTP client with retry logic | `get()`, `post()`, `put()`, `delete()` |
| `DataLayer.js` | Unified data operations with validation | `fetch()`, `update()`, `delete()`, `validate()` |
| `EcommerceApi.jsx` | High-level commerce operations | Various feature operations |
| `productsHandler.js` | Product-specific operations | `getProducts()`, `createProduct()`, `updateProduct()` |
| `ordersApi.js` | Order operations | `createOrder()`, `getOrder()`, `updateOrderStatus()` |
| `inventoryApi.js` | Inventory operations | `getInventory()`, `updateStock()` |
| `messagesApi.js` | Messaging operations | `sendMessage()`, `getConversation()` |
| `imageApi.js` | Image operations | `uploadImage()`, `deleteImage()` |
| `productImageApi.js` | Product image specific operations | Product image management |
| `avatarImageApi.js` | Avatar/profile image operations | Avatar upload/management |
| `wishlistApi.js` | Wishlist operations | `addToWishlist()`, `removeFromWishlist()` |

---

## Component Organization

**Location**: `src/components/`

### Directory Structure

```
src/components/
├── auth/                    # Authentication components
├── products/                # Product-related components
│   ├── ProductCard.jsx      # Product display card
│   ├── ProductForm.jsx      # Create/edit product form
│   ├── ProductDetails.jsx   # Detailed product view
│   └── ProductList.jsx      # Product listing
├── orders/                  # Order-related components
│   ├── OrderForm.jsx        # Order creation
│   ├── OrderDetails.jsx     # Order view
│   └── OrderList.jsx        # Orders listing
├── dashboard/               # Dashboard components
├── admin/                   # Admin panel components
├── inventory/               # Inventory management components
├── kyc/                     # KYC/KYB form components
├── reviews/                 # Review/rating components
├── analytics/               # Analytics visualization
├── image/                   # Image management
├── ui/                      # Basic UI components
├── Header.jsx               # Navigation header
├── Footer.jsx               # Page footer
├── ShoppingCart.jsx         # Shopping cart display
├── WelcomeMessage.jsx       # Welcome messages
└── [others]                 # Additional components
```

---

## Context Providers

**Location**: `src/contexts/`

### Available Contexts

| Context | Purpose | Provides | Usage |
|---------|---------|----------|-------|
| `AuthContext` | User authentication state | User data, login/logout, role, permissions | `useAuth()` hook |
| `CartContext` | Shopping cart state | Items, totals, add/remove operations | `useCart()` hook |

**Usage Pattern**:
```javascript
import { useAuth } from '../hooks/useAuth.js';

function MyComponent() {
  const { user, isAuthenticated, login, logout } = useAuth();
  
  return (
    <div>
      {isAuthenticated && <span>{user.email}</span>}
    </div>
  );
}
```

---

## Backend Route Organization

**Location**: `server/`

### Route Modules

| Module | Base Path | Purpose | Auth Required |
|--------|-----------|---------|---|
| `products.js` | `/api/products` | Product CRUD | Some endpoints |
| `orders.js` | `/api/orders` | Order management | Yes |
| `inventory.js` | `/api/inventory` | Stock management | Yes |
| `vendor.js` | `/api/vendors` | Vendor profiles | Some endpoints |
| `profile.js` | `/api/profile` | User profiles | Yes |
| `kyc.js` | `/api/kyc` | KYC verification | Yes |
| `messages.js` | `/api/messages` | Messaging | Yes |
| `reviews.js` | `/api/reviews` | Product reviews | Some endpoints |
| `paypal-orders.js` | `/api/paypal/orders` | PayPal order creation | Yes |
| `paypal-capture.js` | `/api/paypal/capture` | Payment capture | Yes |
| `paypal-refunds.js` | `/api/paypal/refunds` | Refund processing | Yes |
| `paypal-webhooks.js` | `/api/paypal/webhooks` | Webhook handling | No (signature validation) |
| `wishlist.js` | `/api/wishlist` | Wishlist operations | Yes |
| `analytics.js` | `/api/analytics` | Analytics data | Admin only |
| `commission-payouts.js` | `/api/payouts` | Commission calculation | Admin only |

---

## Database Tables Quick Reference

### Core Tables

**Users & Roles**
- `auth.users` - Supabase auth users
- `profiles` - User profile information
- `user_roles` - User role assignments

**Products**
- `products` - Main product information
- `product_variants` - Product variations (size, color, etc.)
- `product_images` - Product images

**Orders**
- `orders` - Order headers
- `order_items` - Items in orders
- `order_status_history` - Status change tracking

**Inventory**
- `inventory` - Current stock levels
- `inventory_logs` - Stock change history

**Other Tables**
- `messages` & `conversations` - Messaging
- `reviews` & `review_ratings` - Product reviews
- `wishlist` - User wishlists
- `kyc_submissions` - KYC document uploads
- `kyc_status` - KYC verification status
- `notifications` - User notifications

---

## Common Development Tasks & File References

### Adding a New Feature

1. **Create Database Table**
   - File: `supabase_migrations/[timestamp]_feature.sql`

2. **Create Backend API**
   - File: `server/[feature].js` (new or add to existing)
   - File: `server/index.js` (register routes)

3. **Create API Client**
   - File: `src/api/[feature]Api.js`

4. **Create Frontend Components**
   - Files: `src/components/[feature]/*.jsx`
   - File: `src/pages/[Feature]Page.jsx` (if page-level)

5. **Add Context (if needed)**
   - File: `src/contexts/[Feature]Context.jsx`

6. **Add Tests**
   - File: `src/__tests__/[feature].test.js`

### Updating an API Endpoint

1. **Backend**: `server/[module].js` - Update handler function
2. **Frontend**: `src/api/[feature]Api.js` - Update API client
3. **Component**: Update component that uses the API
4. **Tests**: Update test cases

### Adding a Database Field

1. Create migration: `supabase_migrations/[timestamp]_add_field.sql`
2. Update backend types/validation in `server/config.js` or module
3. Update frontend form components: `src/components/`
4. Update API clients: `src/api/`

### Styling a Component

1. Main styles: `src/index.css` (global)
2. Tailwind config: `tailwind.config.js`
3. Component styles: Inline Tailwind classes
4. UI component library: `src/components/ui/`

### Adding Authentication to an Endpoint

1. Import middleware: `import { authMiddleware } from './middleware.js'`
2. Add to route: `app.get('/api/protected', authMiddleware, handler)`
3. Access user: `req.user.id`, `req.user.email`, `req.user.role`

---

## Debugging Guide by Feature

### Frontend Debugging

**Location**: Browser DevTools → Console & Network tabs

**Common Issues**:
- API call fails → Check Network tab for request/response
- Component doesn't render → Check Console for JavaScript errors
- Style issues → Check Elements tab and Computed styles
- State not updating → Check React DevTools (if installed)

### Backend Debugging

**Location**: Terminal logs, Supabase dashboard

**Common Issues**:
- API endpoint not found → Check route registration in `server/index.js`
- Database query fails → Check Supabase logs, verify RLS policies
- Authentication fails → Verify token in request headers
- PayPal integration fails → Check PayPal webhook logs

### Database Debugging

**Location**: Supabase dashboard

**Steps**:
1. Open Supabase project
2. Check SQL Editor
3. Query problematic tables
4. Check RLS policies
5. Check authentication log

---

## Performance Optimization Checklist

- [ ] Frontend: Implement code splitting
- [ ] Frontend: Add image lazy loading
- [ ] Frontend: Memoize expensive components
- [ ] Backend: Add database indexes (see schema)
- [ ] Backend: Implement caching
- [ ] Backend: Optimize queries (avoid N+1)
- [ ] Database: Check query performance
- [ ] Storage: Optimize image sizes
- [ ] API: Implement pagination for large datasets

---

## Security Checklist

- [ ] All sensitive data in environment variables
- [ ] Supabase RLS policies configured
- [ ] API endpoints authenticated (except public ones)
- [ ] Role-based access control implemented
- [ ] PayPal secrets secure
- [ ] CORS properly configured
- [ ] HTTPS enforced in production
- [ ] Input validation on backend
- [ ] SQL injection prevention (use parameterized queries)
- [ ] XSS prevention (sanitize user input)

---

## Testing Locations

**Location**: `src/__tests__/`

### Test File Organization

```
src/__tests__/
├── components/           # Component tests
├── api/                  # API client tests
├── hooks/                # Custom hook tests
└── utils/                # Utility function tests
```

### Running Tests

```bash
npm test              # Run all tests
npm test -- --watch   # Watch mode
npm test -- --coverage # Coverage report
```

---

## Documentation Files

**Location**: `docs/`

| File | Purpose |
|------|---------|
| `COMPREHENSIVE_CODE_AUDIT.md` | This main documentation (architecture overview) |
| `CODE_ORGANIZATION_REFERENCE.md` | File locations and purposes |
| `API_ENDPOINTS_DETAILED.md` | API endpoint documentation |
| `COMPONENT_REFERENCE.md` | Component documentation |
| `DATABASE_SCHEMA.md` | Database table definitions |

---

**Last Updated**: January 1, 2026  
**Version**: 1.0
