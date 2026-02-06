# API Endpoints - Detailed Reference

## Overview

This document provides detailed API endpoint documentation including request/response examples, error codes, and usage patterns.

**Base URLs**:
- Development: `http://localhost:3001`
- Production: `https://api.skn.onrender.com`

**Authentication**: All protected endpoints require JWT token in Authorization header:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

---

## Response Format

### Success Response (2xx)
```json
{
  "success": true,
  "data": {
    // endpoint-specific data
  },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

### Error Response (4xx, 5xx)
```json
{
  "success": false,
  "data": null,
  "error": {
    "message": "Human-readable error message",
    "code": "ERROR_CODE",
    "details": {
      // additional error details if available
    }
  },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

### HTTP Status Codes
- `200 OK` - Request succeeded
- `201 Created` - Resource created successfully
- `204 No Content` - Request succeeded, no response body
- `400 Bad Request` - Invalid request parameters
- `401 Unauthorized` - Missing or invalid authentication
- `403 Forbidden` - Authenticated but lacks permission
- `404 Not Found` - Resource not found
- `409 Conflict` - Resource conflict (e.g., duplicate)
- `422 Unprocessable Entity` - Validation failed
- `500 Internal Server Error` - Server error
- `503 Service Unavailable` - Service temporarily unavailable

---

## Product Endpoints

### List Products

**Request**:
```http
GET /api/products?category=electronics&sort=newest&limit=20&offset=0
```

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `category` | string | No | Product category filter |
| `vendor_id` | uuid | No | Filter by vendor |
| `search` | string | No | Search in title/description |
| `sort` | string | No | Sort order: `newest`, `price_low`, `price_high`, `rating` |
| `min_price` | integer | No | Minimum price in cents |
| `max_price` | integer | No | Maximum price in cents |
| `limit` | integer | No | Results per page (default: 20, max: 100) |
| `offset` | integer | No | Results offset for pagination (default: 0) |

**Response** (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "vendor_id": "550e8400-e29b-41d4-a716-446655440001",
      "title": "Product Name",
      "description": "Product description",
      "category": "Electronics",
      "base_price_cents": 9999,
      "created_at": "2025-01-01T12:00:00Z",
      "updated_at": "2025-01-01T12:00:00Z",
      "published": true,
      "slug": "product-name",
      "image_count": 3,
      "variants": [
        {
          "id": "550e8400-e29b-41d4-a716-446655440002",
          "size": "M",
          "color": "Red",
          "sku": "PROD-001-M-RED",
          "price_cents": 9999
        }
      ],
      "images": [
        {
          "id": "550e8400-e29b-41d4-a716-446655440003",
          "image_url": "https://bucket.supabase.co/...",
          "position": 1
        }
      ]
    }
  ],
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z",
    "pagination": {
      "total": 150,
      "limit": 20,
      "offset": 0,
      "hasMore": true
    }
  }
}
```

**Example Usage**:
```javascript
// Frontend
const response = await fetch(
  'http://localhost:3001/api/products?category=electronics&sort=price_low&limit=20',
  {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json'
    }
  }
);

const result = await response.json();
if (result.success) {
  console.log(result.data); // Array of products
}
```

---

### Get Product Details

**Request**:
```http
GET /api/products/:productId
```

**URL Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `productId` | uuid | Yes | Product ID |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "vendor_id": "550e8400-e29b-41d4-a716-446655440001",
    "vendor": {
      "id": "550e8400-e29b-41d4-a716-446655440001",
      "full_name": "Vendor Name",
      "avatar_url": "https://...",
      "bio": "Vendor bio"
    },
    "title": "Product Name",
    "description": "Detailed product description",
    "category": "Electronics",
    "base_price_cents": 9999,
    "created_at": "2025-01-01T12:00:00Z",
    "updated_at": "2025-01-01T12:00:00Z",
    "published": true,
    "slug": "product-name",
    "variants": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440002",
        "product_id": "550e8400-e29b-41d4-a716-446655440000",
        "size": "M",
        "color": "Red",
        "sku": "PROD-001-M-RED",
        "price_cents": 9999
      }
    ],
    "images": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440003",
        "product_id": "550e8400-e29b-41d4-a716-446655440000",
        "image_url": "https://bucket.supabase.co/...",
        "position": 1
      }
    ],
    "reviews": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440004",
        "user_id": "550e8400-e29b-41d4-a716-446655440005",
        "rating": 5,
        "title": "Great product!",
        "content": "Exceeded expectations",
        "verified_purchase": true,
        "created_at": "2025-01-01T12:00:00Z",
        "user": {
          "full_name": "Reviewer Name"
        }
      }
    ],
    "inventory": {
      "available_quantity": 45,
      "reserved_quantity": 5,
      "low_stock_threshold": 10
    }
  },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

**Error Responses**:
- `404 Not Found` - Product doesn't exist
- `400 Bad Request` - Invalid product ID format

---

### Create Product (Vendor Only)

**Request**:
```http
POST /api/products
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "New Product",
  "description": "Product description",
  "category": "Electronics",
  "base_price_cents": 9999,
  "variants": [
    {
      "size": "M",
      "color": "Red",
      "sku": "PROD-001-M-RED",
      "price_cents": 9999
    }
  ]
}
```

**Request Body**:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `title` | string | Yes | Product name (3-255 chars) |
| `description` | string | No | Product description (max 5000 chars) |
| `category` | string | Yes | Product category |
| `base_price_cents` | integer | Yes | Base price in cents (> 0) |
| `variants` | array | No | Product variants |
| `images` | array | No | Product images (file upload) |

**Response** (201 Created):
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "vendor_id": "550e8400-e29b-41d4-a716-446655440001",
    "title": "New Product",
    "description": "Product description",
    "category": "Electronics",
    "base_price_cents": 9999,
    "created_at": "2025-01-01T12:00:00Z",
    "updated_at": "2025-01-01T12:00:00Z",
    "published": false,
    "slug": "new-product"
  },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

**Error Responses**:
- `401 Unauthorized` - No authentication token
- `403 Forbidden` - User is not a vendor
- `422 Unprocessable Entity` - Validation failed (missing required fields)

---

### Update Product (Vendor Only)

**Request**:
```http
PUT /api/products/:productId
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Updated Product Name",
  "description": "Updated description",
  "base_price_cents": 12999
}
```

**Request Body**: Same as Create Product (only provide fields to update)

**Response** (200 OK): Updated product object

**Error Responses**:
- `401 Unauthorized` - No authentication token
- `403 Forbidden` - User is not the product vendor
- `404 Not Found` - Product doesn't exist
- `422 Unprocessable Entity` - Validation failed

---

### Delete Product (Vendor Only)

**Request**:
```http
DELETE /api/products/:productId
Authorization: Bearer <token>
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "deleted": true
  },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

**Error Responses**:
- `401 Unauthorized` - No authentication token
- `403 Forbidden` - User is not the product vendor
- `404 Not Found` - Product doesn't exist

---

## Order Endpoints

### Create Order (Customer Only)

**Request**:
```http
POST /api/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "items": [
    {
      "variant_id": "550e8400-e29b-41d4-a716-446655440002",
      "quantity": 2
    }
  ],
  "shipping_address": {
    "street": "123 Main St",
    "city": "Springfield",
    "state": "IL",
    "zip": "62701",
    "country": "US"
  },
  "billing_address": {
    "street": "123 Main St",
    "city": "Springfield",
    "state": "IL",
    "zip": "62701",
    "country": "US"
  }
}
```

**Request Body**:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `items` | array | Yes | Order items with variant_id and quantity |
| `shipping_address` | object | Yes | Shipping address details |
| `billing_address` | object | No | Billing address (defaults to shipping) |
| `notes` | string | No | Special order notes |

**Response** (201 Created):
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440010",
    "user_id": "550e8400-e29b-41d4-a716-446655440011",
    "vendor_id": "550e8400-e29b-41d4-a716-446655440012",
    "status": "pending",
    "total_amount_cents": 19998,
    "currency": "USD",
    "shipping_address": { /* ... */ },
    "payment_method": "pending",
    "items": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440013",
        "variant_id": "550e8400-e29b-41d4-a716-446655440002",
        "quantity": 2,
        "price_at_purchase_cents": 9999,
        "subtotal_cents": 19998
      }
    ],
    "created_at": "2025-01-01T12:00:00Z"
  },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

---

### Get Order Details

**Request**:
```http
GET /api/orders/:orderId
Authorization: Bearer <token>
```

**Response** (200 OK): Order object with all details and items

**Error Responses**:
- `401 Unauthorized` - No authentication token
- `403 Forbidden` - User doesn't have access to this order
- `404 Not Found` - Order doesn't exist

---

### Get User Orders

**Request**:
```http
GET /api/orders?role=customer&status=pending&limit=20&offset=0
Authorization: Bearer <token>
```

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `role` | string | No | `customer` or `vendor` (defaults to customer for users) |
| `status` | string | No | Filter by status: pending, confirmed, shipped, delivered, cancelled, refunded |
| `limit` | integer | No | Results per page (default: 20) |
| `offset` | integer | No | Results offset (default: 0) |
| `sort` | string | No | Sort order: `newest`, `oldest` |

**Response** (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440010",
      "status": "pending",
      "total_amount_cents": 19998,
      "created_at": "2025-01-01T12:00:00Z",
      // ... order fields ...
    }
  ],
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z",
    "pagination": {
      "total": 15,
      "limit": 20,
      "offset": 0,
      "hasMore": false
    }
  }
}
```

---

### Update Order Status (Admin/Vendor)

**Request**:
```http
PUT /api/orders/:orderId/status
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "shipped",
  "tracking_number": "1Z999AA10123456784"
}
```

**Request Body**:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `status` | string | Yes | New status (pending, confirmed, shipped, delivered, cancelled, refunded) |
| `tracking_number` | string | No | Shipping tracking number |

**Response** (200 OK): Updated order object

**Error Responses**:
- `401 Unauthorized` - No authentication token
- `403 Forbidden` - User cannot update this order
- `404 Not Found` - Order doesn't exist
- `422 Unprocessable Entity` - Invalid status

---

## Inventory Endpoints

### Get Inventory

**Request**:
```http
GET /api/inventory/:productId
Authorization: Bearer <token>
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440020",
      "variant_id": "550e8400-e29b-41d4-a716-446655440002",
      "product_id": "550e8400-e29b-41d4-a716-446655440000",
      "vendor_id": "550e8400-e29b-41d4-a716-446655440001",
      "available_quantity": 45,
      "reserved_quantity": 5,
      "low_stock_threshold": 10,
      "manage_inventory": true,
      "created_at": "2025-01-01T12:00:00Z",
      "updated_at": "2025-01-01T12:00:00Z",
      "variant": {
        "size": "M",
        "color": "Red",
        "sku": "PROD-001-M-RED"
      }
    }
  ],
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

---

### Update Inventory

**Request**:
```http
PUT /api/inventory/:variantId
Authorization: Bearer <token>
Content-Type: application/json

{
  "action": "added",
  "quantity_change": 10,
  "reason": "Restocking"
}
```

**Request Body**:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `action` | string | Yes | `added`, `removed`, `sold`, `returned`, or `adjusted` |
| `quantity_change` | integer | Yes | Quantity change amount (positive or negative) |
| `reason` | string | No | Reason for inventory change |

**Response** (200 OK): Updated inventory object

**Error Responses**:
- `401 Unauthorized` - No authentication token
- `403 Forbidden` - User is not the vendor
- `404 Not Found` - Inventory doesn't exist
- `422 Unprocessable Entity` - Invalid quantity or action

---

## Payment Endpoints

### Create PayPal Order

**Request**:
```http
POST /api/paypal/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "items": [
    {
      "variant_id": "550e8400-e29b-41d4-a716-446655440002",
      "quantity": 2,
      "price_cents": 9999
    }
  ],
  "shipping_address": {
    "name": "John Doe",
    "street": "123 Main St",
    "city": "Springfield",
    "state": "IL",
    "zip": "62701",
    "country": "US"
  }
}
```

**Response** (201 Created):
```json
{
  "success": true,
  "data": {
    "orderId": "8P0427165B816862B",
    "status": "CREATED",
    "links": [
      {
        "rel": "approve",
        "href": "https://www.sandbox.paypal.com/checkoutnow?token=8P0427165B816862B"
      }
    ]
  },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

---

### Capture Payment

**Request**:
```http
POST /api/paypal/capture/:paypalOrderId
Authorization: Bearer <token>
```

**URL Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `paypalOrderId` | string | Yes | PayPal order ID |

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440010",
    "status": "confirmed",
    "payment_id": "8P0427165B816862B",
    "total_amount_cents": 19998,
    "payment_method": "paypal",
    "created_at": "2025-01-01T12:00:00Z"
  },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

**Error Responses**:
- `401 Unauthorized` - No authentication token
- `404 Not Found` - Order not found
- `422 Unprocessable Entity` - Payment capture failed

---

## Review Endpoints

### Create Review

**Request**:
```http
POST /api/reviews
Authorization: Bearer <token>
Content-Type: application/json

{
  "product_id": "550e8400-e29b-41d4-a716-446655440000",
  "rating": 5,
  "title": "Excellent product!",
  "content": "Great quality and fast shipping"
}
```

**Request Body**:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `product_id` | uuid | Yes | Product ID to review |
| `rating` | integer | Yes | Rating 1-5 |
| `title` | string | Yes | Review title |
| `content` | string | No | Detailed review content |

**Response** (201 Created):
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440030",
    "product_id": "550e8400-e29b-41d4-a716-446655440000",
    "user_id": "550e8400-e29b-41d4-a716-446655440031",
    "rating": 5,
    "title": "Excellent product!",
    "content": "Great quality and fast shipping",
    "verified_purchase": true,
    "created_at": "2025-01-01T12:00:00Z",
    "user": {
      "full_name": "John Doe"
    }
  },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

---

### Get Product Reviews

**Request**:
```http
GET /api/reviews/:productId?limit=10&offset=0&sort=recent
```

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `limit` | integer | No | Results per page (default: 20) |
| `offset` | integer | No | Results offset (default: 0) |
| `sort` | string | No | Sort by: `recent`, `helpful`, `rating_high`, `rating_low` |

**Response** (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440030",
      "product_id": "550e8400-e29b-41d4-a716-446655440000",
      "rating": 5,
      "title": "Excellent product!",
      "content": "Great quality and fast shipping",
      "verified_purchase": true,
      "helpful_count": 23,
      "created_at": "2025-01-01T12:00:00Z",
      "user": {
        "full_name": "John Doe",
        "avatar_url": "https://..."
      }
    }
  ],
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z",
    "pagination": {
      "total": 45,
      "limit": 10,
      "offset": 0,
      "hasMore": true
    }
  }
}
```

---

## Message Endpoints

### Send Message

**Request**:
```http
POST /api/messages
Authorization: Bearer <token>
Content-Type: application/json

{
  "recipient_id": "550e8400-e29b-41d4-a716-446655440032",
  "content": "Hello! I'm interested in your product."
}
```

**Request Body**:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `recipient_id` | uuid | Yes | Recipient user ID |
| `content` | string | Yes | Message content (1-5000 chars) |

**Response** (201 Created):
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440040",
    "conversation_id": "550e8400-e29b-41d4-a716-446655440041",
    "sender_id": "550e8400-e29b-41d4-a716-446655440031",
    "recipient_id": "550e8400-e29b-41d4-a716-446655440032",
    "content": "Hello! I'm interested in your product.",
    "read": false,
    "created_at": "2025-01-01T12:00:00Z"
  },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

---

### Get Conversation

**Request**:
```http
GET /api/messages/conversation/:recipientId?limit=50&offset=0
Authorization: Bearer <token>
```

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `limit` | integer | No | Messages per page (default: 50) |
| `offset` | integer | No | Messages offset (default: 0) |

**Response** (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440040",
      "conversation_id": "550e8400-e29b-41d4-a716-446655440041",
      "sender_id": "550e8400-e29b-41d4-a716-446655440031",
      "content": "Hello! I'm interested in your product.",
      "read": true,
      "created_at": "2025-01-01T12:00:00Z",
      "sender": {
        "full_name": "John Doe",
        "avatar_url": "https://..."
      }
    }
  ],
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z",
    "pagination": {
      "total": 15,
      "limit": 50,
      "offset": 0,
      "hasMore": false
    }
  }
}
```

---

## KYC Endpoints

### Submit KYC Documents

**Request**:
```http
POST /api/kyc/submit
Authorization: Bearer <token>
Content-Type: multipart/form-data

[FormData with document files]
```

**Request Body** (multipart/form-data):
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `document_type` | string | Yes | Document type (id_proof, business_license, etc.) |
| `file` | file | Yes | Document file (PDF, JPG, PNG) |
| `document_type` | string | No | Additional document fields |

**Response** (201 Created):
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440050",
    "user_id": "550e8400-e29b-41d4-a716-446655440031",
    "document_type": "id_proof",
    "document_url": "gs://bucket/kyc/...",
    "status": "pending",
    "submitted_at": "2025-01-01T12:00:00Z",
    "reviewed_at": null
  },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

---

### Get KYC Status

**Request**:
```http
GET /api/kyc/status
Authorization: Bearer <token>
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "user_id": "550e8400-e29b-41d4-a716-446655440031",
    "status": "pending",
    "documents": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440050",
        "document_type": "id_proof",
        "status": "pending",
        "submitted_at": "2025-01-01T12:00:00Z"
      }
    ],
    "submitted_at": "2025-01-01T12:00:00Z",
    "reviewed_at": null
  },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

---

## Wishlist Endpoints

### Add to Wishlist

**Request**:
```http
POST /api/wishlist
Authorization: Bearer <token>
Content-Type: application/json

{
  "variant_id": "550e8400-e29b-41d4-a716-446655440002"
}
```

**Response** (201 Created):
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440060",
    "user_id": "550e8400-e29b-41d4-a716-446655440031",
    "variant_id": "550e8400-e29b-41d4-a716-446655440002",
    "added_at": "2025-01-01T12:00:00Z"
  },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

---

### Get Wishlist

**Request**:
```http
GET /api/wishlist
Authorization: Bearer <token>
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440060",
      "user_id": "550e8400-e29b-41d4-a716-446655440031",
      "variant_id": "550e8400-e29b-41d4-a716-446655440002",
      "added_at": "2025-01-01T12:00:00Z",
      "variant": {
        "id": "550e8400-e29b-41d4-a716-446655440002",
        "product_id": "550e8400-e29b-41d4-a716-446655440000",
        "size": "M",
        "color": "Red",
        "price_cents": 9999
      },
      "product": {
        "title": "Product Name",
        "slug": "product-name"
      }
    }
  ],
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

---

### Remove from Wishlist

**Request**:
```http
DELETE /api/wishlist/:wishlistItemId
Authorization: Bearer <token>
```

**Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440060",
    "deleted": true
  },
  "metadata": {
    "timestamp": "2025-01-01T12:00:00Z"
  }
}
```

---

## Error Codes

### Client Errors (4xx)

| Code | HTTP Status | Description | Solution |
|------|---|---|---|
| `INVALID_REQUEST` | 400 | Malformed request | Check request format |
| `VALIDATION_ERROR` | 422 | Validation failed | Check required fields |
| `UNAUTHORIZED` | 401 | Missing/invalid token | Log in again |
| `FORBIDDEN` | 403 | Insufficient permissions | Check user role |
| `NOT_FOUND` | 404 | Resource not found | Verify ID |
| `CONFLICT` | 409 | Duplicate resource | Check for duplicates |
| `RATE_LIMITED` | 429 | Too many requests | Wait before retrying |

### Server Errors (5xx)

| Code | HTTP Status | Description | Solution |
|------|---|---|---|
| `INTERNAL_ERROR` | 500 | Server error | Check server logs |
| `DATABASE_ERROR` | 500 | Database error | Check database status |
| `SERVICE_UNAVAILABLE` | 503 | Service temporarily down | Retry later |

---

## Rate Limiting

API endpoints are rate-limited to prevent abuse:
- **Anonymous requests**: 10 requests per minute
- **Authenticated requests**: 100 requests per minute
- **Admin requests**: 1000 requests per minute

Rate limit headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1672617600
```

---

## Pagination

Endpoints that return lists support pagination:

**Query Parameters**:
- `limit`: Items per page (default: 20, max: 100)
- `offset`: Number of items to skip (default: 0)

**Response Metadata**:
```json
{
  "pagination": {
    "total": 150,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

---

**Last Updated**: January 1, 2026  
**Version**: 1.0
