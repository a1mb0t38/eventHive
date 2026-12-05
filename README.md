# EventHive

A RESTful backend for an event management and ticket booking platform. Organizers create and manage events, and attendees book tickets for them. Built with Node.js, Express, TypeScript and PostgreSQL, with JWT authentication and role-based access control.

**Live URL:** https://eventhive-s6to.onrender.com/
**API Base URL:** https://eventhive-s6to.onrender.com/api/v1
**Interview Video:** [Add your video link here](https://your-video-link)

> The app is hosted on Render's free plan, so it sleeps after inactivity. The first request may take up to about 50 seconds.

---

## Features

- User registration and login with JWT authentication
- Role-based access control (`attendee` and `organizer`)
- Organizers can create, update and delete their own events
- Attendees (and organizers) can book tickets for other organizers' events
- Automatic seat tracking and price calculation
- Booking cancellation with seats restored to the event
- Transactions and row locking (`SELECT ... FOR UPDATE`) to prevent overbooking
- Database-level constraints (`CHECK`, `UNIQUE`, `NOT NULL`, foreign keys) in addition to application validation

## Tech Stack

| Area | Technology |
| --- | --- |
| Runtime | Node.js |
| Framework | Express 5 |
| Language | TypeScript |
| Database | PostgreSQL (`pg`) |
| Auth | JSON Web Tokens, bcrypt |
| Dev tooling | tsx |
| Hosting | Render |

## Project Structure

```
eventHive/
├── src/
│   ├── config/          # environment configuration
│   ├── db/              # PostgreSQL pool and table initialization
│   ├── middleware/      # auth middleware (JWT + role check)
│   ├── modules/
│   │   ├── auth/        # signup and login
│   │   ├── event/       # event CRUD
│   │   └── booking/     # booking, user bookings, cancellation
│   ├── types/           # Express type declarations (req.user)
│   ├── app.ts
│   └── server.ts
├── .env.example
├── package.json
└── tsconfig.json
```

Each module follows the same layout: `*.route.ts`, `*.controller.ts`, `*.service.ts`, `*.interface.ts`.

## Database Schema

**users**

| Field | Rules |
| --- | --- |
| id | Primary key |
| name | Required |
| email | Required, unique |
| password | Required (hashed with bcrypt) |
| role | `attendee` (default) or `organizer` |
| created_at, updated_at | Auto timestamps |

**events**

| Field | Rules |
| --- | --- |
| id | Primary key |
| title, description, category, location | Required |
| date | Required, timestamp with time zone |
| total_seats | Required, greater than 0 |
| available_seats | Required, between 0 and `total_seats` |
| price | Required, decimal(10,2), greater than or equal to 0 |
| organizer_id | Foreign key to `users.id` |
| created_at, updated_at | Auto timestamps |

**bookings**

| Field | Rules |
| --- | --- |
| id | Primary key |
| event_id | Foreign key to `events.id`, cascade delete |
| attendee_id | Foreign key to `users.id` |
| tickets_booked | Required, greater than 0 |
| total_price | Required, `tickets_booked * event.price` |
| status | `confirmed` (default) or `cancelled` |
| created_at, updated_at | Auto timestamps |

A database trigger also blocks deleting an event that has confirmed bookings.

---

## Setup Instructions

### Prerequisites

- Node.js 20 or later
- A PostgreSQL database (local, or hosted such as Render, Neon or Supabase)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/a1mb0t38/eventHive.git
cd eventHive

# 2. Install dependencies
npm install

# 3. Create your environment file
cp .env.example .env
# then edit .env with your own values

# 4. Start the development server
npm run dev
```

The server runs on `http://localhost:5000` by default. Tables are created automatically on startup.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server with auto-reload |
| `npm start` | Start the server (used in production) |

### Environment Variables

Create a `.env` file in the project root. Use `.env.example` as a template:

```env
PORT=5000
CONNECTION_STRING=postgresql://username:password@localhost:5432/eventhive
JWT_SECRET=replace_with_a_long_random_secret
```

| Variable | Description |
| --- | --- |
| `PORT` | Port the server listens on (Render sets this automatically) |
| `CONNECTION_STRING` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign and verify JWTs |

> Hosted databases usually require SSL. If you see connection errors in production, enable `ssl: { rejectUnauthorized: false }` in the `Pool` options.

### Deployment (Render)

- **Language:** Node
- **Root Directory:** leave empty
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- Add the environment variables from `.env.example` in the Render dashboard.

---

## API Documentation

### Conventions

**Base URL:** `/api/v1`

**Authentication:** protected endpoints need a JWT in the `Authorization` header:

```
Authorization: <JWT_TOKEN>
```

(The raw token without `Bearer` is also accepted.)

**Success response**

```json
{
  "success": true,
  "message": "Description of the result",
  "data": {}
}
```

**Error response**

```json
{
  "success": false,
  "message": "Description of the error"
}
```

**Status codes used**

| Code | Meaning |
| --- | --- |
| 200 | OK |
| 201 | Created |
| 400 | Validation failure or business rule violation |
| 401 | Missing or invalid token |
| 403 | Authenticated but not allowed |
| 404 | Resource not found |
| 409 | Conflict (for example, booking already cancelled) |
| 500 | Internal server error |

### Endpoint Summary

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/auth/signup` | Public | Register a new user |
| POST | `/auth/login` | Public | Log in and receive a JWT |
| POST | `/events` | Organizer | Create an event |
| GET | `/events` | Public | List all events |
| GET | `/events/:id` | Public | Get one event with organizer details |
| PATCH | `/events/:id` | Organizer (owner) | Update an event |
| DELETE | `/events/:id` | Organizer (owner) | Delete an event |
| POST | `/bookings` | Attendee or organizer | Book tickets |
| GET | `/bookings` | Authenticated | List your bookings |
| PATCH | `/bookings/:id/cancel` | Booking owner | Cancel a booking |

---

### Auth

#### Register: `POST /auth/signup`

**Request body**

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "attendee"
}
```

`role` is `attendee` (default) or `organizer`.

**Response: 201 Created**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "attendee"
  }
}
```

**Errors:** `400` validation failure or email already registered.

#### Login: `POST /auth/login`

**Request body**

```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response: 200 OK**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<JWT_TOKEN>",
    "user": {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "attendee"
    }
  }
}
```

**Errors:** `400` missing fields, `401` invalid credentials.

---

### Events

#### Create Event: `POST /events`

**Access:** Protected (`organizer`)

**Request body**

```json
{
  "title": "TypeScript Masterclass",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500
}
```

**Response: 201 Created**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` validation failure, `401`, `403` not an organizer.

#### Get All Events: `GET /events`

**Response: 200 OK**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Masterclass",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1
    }
  ]
}
```

#### Get Event by ID: `GET /events/:id`

**Response: 200 OK**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Jane Organizer",
      "email": "jane@example.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `404` event not found.

#### Update Event: `PATCH /events/:id`

**Access:** Protected (`organizer` who created the event)

Only the fields sent are changed. At least one is required. Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.

**Request body**

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Seat adjustment:** when `total_seats` is updated, `available_seats = new_total_seats - confirmed_tickets_sold`. If that would be negative, the request is rejected with `400`. Changing `price` only affects future bookings.

**Response: 200 OK**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure, empty body, or `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found.

#### Delete Event: `DELETE /events/:id`

**Access:** Protected (`organizer` who created the event)

An event with any `confirmed` bookings cannot be deleted. Remaining `cancelled` bookings are removed with the event (cascade delete).

**Response: 200 OK**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Errors:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found.

---

### Bookings

#### Book Event Tickets: `POST /bookings`

**Access:** Protected (`attendee` or `organizer`)

**Request body**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Business rules**

1. The event must exist (`404`).
2. An organizer cannot book their own event (`403`).
3. The event date must not have passed (`400`).
4. Enough seats must be available (`400`).
5. `total_price = event.price * tickets_booked`.
6. The booking is created as `confirmed` and `available_seats` is decremented, in one transaction.

**Response: 201 Created**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Errors:** `400` validation failure, insufficient seats, or event already passed · `401` · `403` organizer booking own event · `404` event not found.

#### Get User Bookings: `GET /bookings`

**Access:** Protected (any authenticated user). Returns only your own bookings, newest first.

**Response: 200 OK**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

An empty list returns `200` with `"data": []`.

**Errors:** `401` missing or invalid token.

#### Cancel Booking: `PATCH /bookings/:id/cancel`

**Access:** Protected (the user who owns the booking)

**Business rules**

1. The booking must exist (`404`) and belong to you (`403`).
2. An already cancelled booking returns `409`.
3. A booking cannot be cancelled after the event date has passed (`400`).
4. The booking status becomes `cancelled` and `tickets_booked` is added back to the event's `available_seats`, in one transaction.

**Response: 200 OK**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Errors:** `400` invalid id or event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled.

---

## Author

**a1mb0t38**: [GitHub](https://github.com/a1mb0t38)