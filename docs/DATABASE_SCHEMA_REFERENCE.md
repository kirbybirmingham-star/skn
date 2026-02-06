# Database Schema Complete Reference

## Overview

This document provides a comprehensive reference of all database tables, relationships, and fields in the SKN Bridge Trade application.

**Database**: PostgreSQL (Supabase)  
**Last Updated**: January 1, 2026

---

## Table of Contents

1. [Authentication & User Tables](#authentication--user-tables)
2. [Product Tables](#product-tables)
3. [Order Tables](#order-tables)
4. [Inventory Tables](#inventory-tables)
5. [Communication Tables](#communication-tables)
6. [Review Tables](#review-tables)
7. [KYC Tables](#kyc-tables)
8. [Other Tables](#other-tables)
9. [Indexes](#indexes)
10. [Relationships](#relationships)
11. [RLS Policies](#rls-policies)

---

## Authentication & User Tables

### `auth.users` (Supabase Native)

**Purpose**: Authentication and user credentials  
**Owner**: Supabase Auth system

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `email` | VARCHAR | No | Yes | | User email |
| `password` | TEXT | No | No | | Hashed password |
| `email_confirmed_at` | TIMESTAMP | Yes | No | | Email verification |
| `last_sign_in_at` | TIMESTAMP | Yes | No | | Last login time |
| `created_at` | TIMESTAMP | No | No | now() | Account creation |
| `updated_at` | TIMESTAMP | No | No | now() | Last update |
| `raw_user_meta_data` | JSONB | Yes | No | | Custom metadata |

**Key Constraints**:
- PRIMARY KEY (id)
- UNIQUE (email)

---

### `profiles`

**Purpose**: Extended user profile information  
**Relationships**: References auth.users(id)

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | | PK, references auth.users(id) |
| `full_name` | VARCHAR(255) | Yes | No | | User's full name |
| `avatar_url` | VARCHAR | Yes | No | | Profile picture URL |
| `bio` | TEXT | Yes | No | | User biography |
| `phone` | VARCHAR(20) | Yes | No | | Contact phone |
| `location` | VARCHAR(255) | Yes | No | | User location |
| `user_type` | VARCHAR(50) | No | No | 'customer' | customer, vendor, admin |
| `account_status` | VARCHAR(50) | No | No | 'active' | active, suspended, banned |
| `created_at` | TIMESTAMP | No | No | now() | Profile creation |
| `updated_at` | TIMESTAMP | No | No | now() | Last update |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE

**Indexes**:
- idx_profiles_user_type
- idx_profiles_account_status

---

### `profile_addresses`

**Purpose**: Store multiple addresses per user (shipping, billing, etc.)  
**Relationships**: References profiles(id)

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `user_id` | UUID | No | No | | References profiles(id) |
| `address_type` | VARCHAR(50) | No | No | | 'shipping', 'billing', etc. |
| `street_address` | VARCHAR(255) | No | No | | Street address |
| `city` | VARCHAR(100) | No | No | | City name |
| `state` | VARCHAR(100) | No | No | | State/province |
| `postal_code` | VARCHAR(20) | No | No | | ZIP/postal code |
| `country` | VARCHAR(100) | No | No | | Country name |
| `is_default` | BOOLEAN | No | No | false | Default address flag |
| `created_at` | TIMESTAMP | No | No | now() | Creation timestamp |
| `updated_at` | TIMESTAMP | No | No | now() | Last update |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE

**Indexes**:
- idx_profile_addresses_user_id
- idx_profile_addresses_type

---

### `user_roles`

**Purpose**: Role-based access control  
**Relationships**: References profiles(id)

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `user_id` | UUID | No | No | | References profiles(id) |
| `role` | VARCHAR(50) | No | No | | admin, vendor, customer, moderator |
| `assigned_at` | TIMESTAMP | No | No | now() | When role assigned |
| `assigned_by` | UUID | Yes | No | | Admin who assigned |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
- FOREIGN KEY (assigned_by) REFERENCES profiles(id) ON DELETE SET NULL

**Indexes**:
- idx_user_roles_user_id
- idx_user_roles_role

---

## Product Tables

### `products`

**Purpose**: Main product information  
**Relationships**: References profiles(id) for vendor_id

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `vendor_id` | UUID | No | No | | References profiles(id) |
| `title` | VARCHAR(255) | No | No | | Product name (3-255 chars) |
| `description` | TEXT | Yes | No | | Product description |
| `category` | VARCHAR(100) | Yes | No | | Product category |
| `base_price_cents` | INTEGER | No | No | | Price in cents (> 0) |
| `currency` | VARCHAR(3) | No | No | 'USD' | Currency code |
| `published` | BOOLEAN | No | No | false | Visibility flag |
| `slug` | VARCHAR(255) | No | Yes | | URL-friendly name |
| `image_count` | INTEGER | No | No | 0 | Number of images |
| `rating_average` | DECIMAL(3,2) | Yes | No | | Average rating (1-5) |
| `rating_count` | INTEGER | No | No | 0 | Number of ratings |
| `created_at` | TIMESTAMP | No | No | now() | Creation timestamp |
| `updated_at` | TIMESTAMP | No | No | now() | Last update |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (vendor_id) REFERENCES profiles(id) ON DELETE CASCADE
- UNIQUE (slug)
- CHECK (base_price_cents > 0)

**Indexes**:
- idx_products_vendor_id
- idx_products_category
- idx_products_published
- idx_products_created_at

---

### `product_variants`

**Purpose**: Product variations (size, color, etc.)  
**Relationships**: References products(id)

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `product_id` | UUID | No | No | | References products(id) |
| `size` | VARCHAR(50) | Yes | No | | Size variant |
| `color` | VARCHAR(50) | Yes | No | | Color variant |
| `sku` | VARCHAR(100) | No | Yes | | Stock keeping unit |
| `price_cents` | INTEGER | No | No | | Variant price in cents |
| `currency` | VARCHAR(3) | No | No | 'USD' | Currency code |
| `created_at` | TIMESTAMP | No | No | now() | Creation timestamp |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
- UNIQUE (sku)
- CHECK (price_cents > 0)

**Indexes**:
- idx_product_variants_product_id
- idx_product_variants_sku

---

### `product_images`

**Purpose**: Product images and gallery  
**Relationships**: References products(id), product_variants(id)

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `product_id` | UUID | No | No | | References products(id) |
| `variant_id` | UUID | Yes | No | | References product_variants(id) |
| `image_url` | VARCHAR | No | No | | Full image URL |
| `storage_path` | VARCHAR | Yes | No | | Supabase storage path |
| `position` | INTEGER | No | No | 0 | Display order |
| `uploaded_at` | TIMESTAMP | No | No | now() | Upload timestamp |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
- FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE

**Indexes**:
- idx_product_images_product_id
- idx_product_images_variant_id
- idx_product_images_position

---

## Order Tables

### `orders`

**Purpose**: Order headers and main order information  
**Relationships**: References profiles(id) for user_id, vendor_id

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `user_id` | UUID | No | No | | Buyer, references profiles(id) |
| `vendor_id` | UUID | No | No | | Seller, references profiles(id) |
| `status` | VARCHAR(50) | No | No | 'pending' | pending, confirmed, processing, shipped, delivered, cancelled, refunded |
| `total_amount_cents` | INTEGER | No | No | | Order total in cents |
| `currency` | VARCHAR(3) | No | No | 'USD' | Currency code |
| `shipping_address` | JSONB | No | No | | Shipping address details |
| `billing_address` | JSONB | Yes | No | | Billing address (nullable) |
| `notes` | TEXT | Yes | No | | Order notes |
| `payment_method` | VARCHAR(50) | No | No | | paypal, credit_card, etc. |
| `payment_id` | VARCHAR(255) | Yes | No | | Payment processor ID |
| `tracking_number` | VARCHAR(255) | Yes | No | | Shipping tracking |
| `created_at` | TIMESTAMP | No | No | now() | Creation timestamp |
| `updated_at` | TIMESTAMP | No | No | now() | Last update |
| `delivered_at` | TIMESTAMP | Yes | No | | Delivery confirmation |
| `cancelled_at` | TIMESTAMP | Yes | No | | Cancellation time |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
- FOREIGN KEY (vendor_id) REFERENCES profiles(id) ON DELETE RESTRICT
- CHECK (total_amount_cents > 0)
- CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'))

**Indexes**:
- idx_orders_user_id
- idx_orders_vendor_id
- idx_orders_status
- idx_orders_created_at
- idx_orders_payment_id

---

### `order_items`

**Purpose**: Individual items within an order  
**Relationships**: References orders(id), product_variants(id), products(id)

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `order_id` | UUID | No | No | | References orders(id) |
| `variant_id` | UUID | No | No | | References product_variants(id) |
| `product_id` | UUID | No | No | | References products(id) |
| `quantity` | INTEGER | No | No | | Item quantity (> 0) |
| `price_at_purchase_cents` | INTEGER | No | No | | Price at purchase time |
| `subtotal_cents` | INTEGER | No | No | | Item subtotal (qty × price) |
| `created_at` | TIMESTAMP | No | No | now() | Creation timestamp |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
- FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE RESTRICT
- FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
- CHECK (quantity > 0)
- CHECK (price_at_purchase_cents > 0)

**Indexes**:
- idx_order_items_order_id
- idx_order_items_variant_id
- idx_order_items_product_id

---

### `order_status_history`

**Purpose**: Audit trail of order status changes  
**Relationships**: References orders(id), profiles(id)

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `order_id` | UUID | No | No | | References orders(id) |
| `previous_status` | VARCHAR(50) | No | No | | Previous status |
| `new_status` | VARCHAR(50) | No | No | | New status |
| `changed_by` | UUID | Yes | No | | References profiles(id) |
| `reason` | TEXT | Yes | No | | Status change reason |
| `changed_at` | TIMESTAMP | No | No | now() | Change timestamp |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
- FOREIGN KEY (changed_by) REFERENCES profiles(id) ON DELETE SET NULL

**Indexes**:
- idx_order_status_history_order_id
- idx_order_status_history_changed_at

---

## Inventory Tables

### `inventory`

**Purpose**: Current stock levels for product variants  
**Relationships**: References product_variants(id), products(id), profiles(id)

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `variant_id` | UUID | No | No | | References product_variants(id) |
| `product_id` | UUID | No | No | | References products(id) |
| `vendor_id` | UUID | No | No | | References profiles(id) |
| `available_quantity` | INTEGER | No | No | 0 | Available stock (>= 0) |
| `reserved_quantity` | INTEGER | No | No | 0 | Reserved stock (>= 0) |
| `low_stock_threshold` | INTEGER | Yes | No | 10 | Threshold for alerts |
| `manage_inventory` | BOOLEAN | No | No | true | Whether to track stock |
| `created_at` | TIMESTAMP | No | No | now() | Creation timestamp |
| `updated_at` | TIMESTAMP | No | No | now() | Last update |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE
- FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
- FOREIGN KEY (vendor_id) REFERENCES profiles(id) ON DELETE CASCADE
- UNIQUE (variant_id, vendor_id)
- CHECK (available_quantity >= 0)
- CHECK (reserved_quantity >= 0)

**Indexes**:
- idx_inventory_vendor_id
- idx_inventory_product_id
- idx_inventory_low_stock (WHERE available_quantity <= low_stock_threshold)
- idx_inventory_variant_vendor (variant_id, vendor_id)

---

### `inventory_logs`

**Purpose**: Audit trail for inventory changes  
**Relationships**: References inventory(id), profiles(id)

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `inventory_id` | UUID | No | No | | References inventory(id) |
| `action` | VARCHAR(50) | No | No | | added, removed, sold, returned, adjusted |
| `quantity_change` | INTEGER | No | No | | Change amount (can be negative) |
| `reason` | TEXT | Yes | No | | Reason for change |
| `created_by` | UUID | Yes | No | | References profiles(id) |
| `created_at` | TIMESTAMP | No | No | now() | Change timestamp |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (inventory_id) REFERENCES inventory(id) ON DELETE CASCADE
- FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL
- CHECK (action IN ('added', 'removed', 'sold', 'returned', 'adjusted'))

**Indexes**:
- idx_inventory_logs_inventory_id
- idx_inventory_logs_created_at
- idx_inventory_logs_action

---

## Communication Tables

### `conversations`

**Purpose**: Message thread management  
**Relationships**: References profiles(id) for user_a, user_b

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `user_a` | UUID | No | No | | First user, references profiles(id) |
| `user_b` | UUID | No | No | | Second user, references profiles(id) |
| `created_at` | TIMESTAMP | No | No | now() | Creation timestamp |
| `updated_at` | TIMESTAMP | No | No | now() | Last activity |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (user_a) REFERENCES profiles(id) ON DELETE CASCADE
- FOREIGN KEY (user_b) REFERENCES profiles(id) ON DELETE CASCADE

**Indexes**:
- idx_conversations_user_a
- idx_conversations_user_b
- idx_conversations_pair (user_a, user_b)
- idx_conversations_updated_at

---

### `messages`

**Purpose**: Individual messages in conversations  
**Relationships**: References conversations(id), profiles(id) for sender_id

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `conversation_id` | UUID | No | No | | References conversations(id) |
| `sender_id` | UUID | No | No | | References profiles(id) |
| `content` | TEXT | No | No | | Message content |
| `read` | BOOLEAN | No | No | false | Read status |
| `read_at` | TIMESTAMP | Yes | No | | When message was read |
| `created_at` | TIMESTAMP | No | No | now() | Message timestamp |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
- FOREIGN KEY (sender_id) REFERENCES profiles(id) ON DELETE CASCADE

**Indexes**:
- idx_messages_conversation_id
- idx_messages_sender_id
- idx_messages_read
- idx_messages_created_at

---

## Review Tables

### `reviews`

**Purpose**: Product reviews and ratings  
**Relationships**: References products(id), profiles(id) for user_id

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `product_id` | UUID | No | No | | References products(id) |
| `user_id` | UUID | No | No | | Reviewer, references profiles(id) |
| `rating` | INTEGER | No | No | | Rating 1-5 |
| `title` | VARCHAR(255) | Yes | No | | Review title |
| `content` | TEXT | Yes | No | | Review content |
| `verified_purchase` | BOOLEAN | No | No | false | Purchased product flag |
| `helpful_count` | INTEGER | No | No | 0 | Helpful vote count |
| `unhelpful_count` | INTEGER | No | No | 0 | Unhelpful vote count |
| `created_at` | TIMESTAMP | No | No | now() | Creation timestamp |
| `updated_at` | TIMESTAMP | No | No | now() | Last update |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
- FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
- CHECK (rating >= 1 AND rating <= 5)
- UNIQUE (product_id, user_id) -- One review per user per product

**Indexes**:
- idx_reviews_product_id
- idx_reviews_user_id
- idx_reviews_created_at
- idx_reviews_rating

---

### `review_ratings`

**Purpose**: Helpful/unhelpful votes on reviews  
**Relationships**: References reviews(id), profiles(id)

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `review_id` | UUID | No | No | | References reviews(id) |
| `user_id` | UUID | No | No | | Voter, references profiles(id) |
| `is_helpful` | BOOLEAN | No | No | | Helpful (true) or unhelpful (false) |
| `created_at` | TIMESTAMP | No | No | now() | Vote timestamp |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE
- FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
- UNIQUE (review_id, user_id) -- One vote per user per review

**Indexes**:
- idx_review_ratings_review_id
- idx_review_ratings_user_id
- idx_review_ratings_helpful

---

## KYC Tables

### `kyc_submissions`

**Purpose**: KYC document submissions  
**Relationships**: References profiles(id)

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `user_id` | UUID | No | No | | References profiles(id) |
| `document_type` | VARCHAR(100) | No | No | | id_proof, business_license, etc. |
| `document_url` | VARCHAR | Yes | No | | Supabase storage URL |
| `storage_path` | VARCHAR | Yes | No | | Storage bucket path |
| `submitted_at` | TIMESTAMP | No | No | now() | Submission timestamp |
| `reviewed_at` | TIMESTAMP | Yes | No | | Review completion |
| `reviewed_by` | UUID | Yes | No | | Reviewer, references profiles(id) |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
- FOREIGN KEY (reviewed_by) REFERENCES profiles(id) ON DELETE SET NULL

**Indexes**:
- idx_kyc_submissions_user_id
- idx_kyc_submissions_submitted_at
- idx_kyc_submissions_reviewed_at

---

### `kyc_status`

**Purpose**: Current KYC verification status  
**Relationships**: References profiles(id)

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `user_id` | UUID | No | Yes | | References profiles(id), unique |
| `status` | VARCHAR(50) | No | No | 'pending' | pending, approved, rejected, under_review |
| `rejection_reason` | TEXT | Yes | No | | Reason if rejected |
| `last_updated_at` | TIMESTAMP | No | No | now() | Last status change |
| `verified_at` | TIMESTAMP | Yes | No | | Verification completion |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
- UNIQUE (user_id)
- CHECK (status IN ('pending', 'approved', 'rejected', 'under_review'))

**Indexes**:
- idx_kyc_status_user_id
- idx_kyc_status_status

---

## Other Tables

### `wishlist`

**Purpose**: User wishlists  
**Relationships**: References profiles(id) for user_id, product_variants(id)

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `user_id` | UUID | No | No | | References profiles(id) |
| `variant_id` | UUID | No | No | | References product_variants(id) |
| `added_at` | TIMESTAMP | No | No | now() | Addition timestamp |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
- FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE
- UNIQUE (user_id, variant_id)

**Indexes**:
- idx_wishlist_user_id
- idx_wishlist_variant_id

---

### `notifications`

**Purpose**: In-app notifications  
**Relationships**: References profiles(id)

| Column | Type | Nullable | Unique | Default | Notes |
|--------|------|----------|--------|---------|-------|
| `id` | UUID | No | Yes | gen_random_uuid() | Primary key |
| `user_id` | UUID | No | No | | References profiles(id) |
| `type` | VARCHAR(100) | No | No | | order_placed, payment_received, etc. |
| `title` | VARCHAR(255) | No | No | | Notification title |
| `message` | TEXT | No | No | | Notification message |
| `read` | BOOLEAN | No | No | false | Read status |
| `data` | JSONB | Yes | No | | Additional data/metadata |
| `created_at` | TIMESTAMP | No | No | now() | Creation timestamp |

**Key Constraints**:
- PRIMARY KEY (id)
- FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE

**Indexes**:
- idx_notifications_user_id
- idx_notifications_read
- idx_notifications_created_at

---

## Indexes

### Performance Indexes

```sql
-- User tables
CREATE INDEX idx_profiles_user_type ON profiles(user_type);
CREATE INDEX idx_profiles_account_status ON profiles(account_status);
CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX idx_user_roles_role ON user_roles(role);

-- Product tables
CREATE INDEX idx_products_vendor_id ON products(vendor_id);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_published ON products(published);
CREATE INDEX idx_products_created_at ON products(created_at);
CREATE INDEX idx_product_variants_product_id ON product_variants(product_id);
CREATE INDEX idx_product_images_product_id ON product_images(product_id);

-- Order tables
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_vendor_id ON orders(vendor_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);

-- Inventory tables
CREATE INDEX idx_inventory_vendor_id ON inventory(vendor_id);
CREATE INDEX idx_inventory_product_id ON inventory(product_id);
CREATE INDEX idx_inventory_logs_inventory_id ON inventory_logs(inventory_id);
CREATE INDEX idx_inventory_logs_created_at ON inventory_logs(created_at);

-- Message tables
CREATE INDEX idx_conversations_user_a ON conversations(user_a);
CREATE INDEX idx_conversations_user_b ON conversations(user_b);
CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_read ON messages(read);
CREATE INDEX idx_messages_created_at ON messages(created_at);

-- Review tables
CREATE INDEX idx_reviews_product_id ON reviews(product_id);
CREATE INDEX idx_reviews_user_id ON reviews(user_id);
CREATE INDEX idx_reviews_created_at ON reviews(created_at);

-- KYC tables
CREATE INDEX idx_kyc_submissions_user_id ON kyc_submissions(user_id);
CREATE INDEX idx_kyc_status_user_id ON kyc_status(user_id);

-- Other tables
CREATE INDEX idx_wishlist_user_id ON wishlist(user_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(read);
```

---

## Relationships

### User-Related
```
auth.users (1) ─── (1) profiles
                ├─── (M) user_roles
                ├─── (M) profile_addresses
                ├─── (M) products (as vendor)
                ├─── (M) orders (as buyer/seller)
                ├─── (M) messages (as sender)
                ├─── (M) reviews (as reviewer)
                ├─── (M) wishlist (as user)
                ├─── (M) kyc_submissions
                ├─── (1) kyc_status
                └─── (M) notifications
```

### Product-Related
```
products (1) ─── (M) product_variants
          ├─── (M) product_images
          ├─── (M) orders
          ├─── (M) inventory
          ├─── (M) reviews
          └─── (M) wishlist (via product_variants)

product_variants (1) ─── (M) product_images
                   ├─── (M) order_items
                   ├─── (M) inventory
                   └─── (M) wishlist
```

### Order-Related
```
orders (1) ─── (M) order_items
       ├─── (M) order_status_history
       └─── (1) vendor (profiles)

order_items (1) ─── (1) order
            ├─── (1) product_variants
            └─── (1) products
```

### Communication-Related
```
conversations (M) ─── (M) messages
            └─── (2) users (user_a, user_b)

messages (M) ─── (1) conversations
        └─── (1) sender (profiles)
```

---

## RLS Policies

### Sample RLS Policies (Implementation Reference)

```sql
-- Profiles: Users can view any profile, edit only their own
CREATE POLICY "Profiles are viewable by everyone"
  ON profiles FOR SELECT USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE USING (auth.uid() = id);

-- Products: Viewable by all, editable only by vendor
CREATE POLICY "Products are viewable by everyone"
  ON products FOR SELECT USING (published = true OR vendor_id = auth.uid());

CREATE POLICY "Vendors can create products"
  ON products FOR INSERT WITH CHECK (vendor_id = auth.uid());

CREATE POLICY "Vendors can update their own products"
  ON products FOR UPDATE USING (vendor_id = auth.uid());

-- Orders: Users can view their own orders
CREATE POLICY "Users can view own orders"
  ON orders FOR SELECT
  USING (user_id = auth.uid() OR vendor_id = auth.uid());

CREATE POLICY "Users can create orders"
  ON orders FOR INSERT WITH CHECK (user_id = auth.uid());

-- Messages: Users can only see conversations they're in
CREATE POLICY "Users can view their conversations"
  ON conversations FOR SELECT
  USING (user_a = auth.uid() OR user_b = auth.uid());

CREATE POLICY "Users can view messages in their conversations"
  ON messages FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE id = messages.conversation_id
      AND (user_a = auth.uid() OR user_b = auth.uid())
    )
  );
```

---

## Data Validation

### Field Constraints

| Table | Field | Constraint | Example |
|-------|-------|-----------|---------|
| products | base_price_cents | > 0 | 9999 (USD 99.99) |
| orders | total_amount_cents | > 0 | 19998 (USD 199.98) |
| order_items | quantity | > 0 | 1, 2, 5... |
| inventory | available_quantity | >= 0 | 0, 10, 100... |
| reviews | rating | 1-5 | 1, 2, 3, 4, 5 |
| user_roles | role | ENUM | admin, vendor, customer |
| orders | status | ENUM | pending, shipped, etc. |

---

**Last Updated**: January 1, 2026  
**Version**: 1.0  
**Database**: PostgreSQL (Supabase)
