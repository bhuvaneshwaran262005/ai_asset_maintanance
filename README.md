<<<<<<< HEAD
# Asset Management — Electronics Service-Booking Platform

A full-stack MERN (MongoDB, Express, React, Node.js) + Socket.io application for booking, dispatching, tracking, and managing electronics repair services.

The **frontend** and **backend** are two completely independent projects with separate `package.json`, `node_modules`, `.env`, and `.gitignore` files. They communicate strictly over REST API and Socket.io.

---

## Project Structure

```text
asset-management/
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── socket.js
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── itemController.js
│   │   ├── orderController.js
│   │   ├── technicianController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorHandler.js
│   │   ├── roleMiddleware.js
│   │   └── validate.js
│   ├── models/
│   │   ├── Notification.js
│   │   ├── Order.js
│   │   ├── ServiceItem.js
│   │   └── User.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── itemRoutes.js
│   │   ├── orderRoutes.js
│   │   ├── technicianRoutes.js
│   │   └── userRoutes.js
│   ├── utils/
│   │   ├── distance.js
│   │   ├── generateToken.js
│   │   ├── orderMatcher.js
│   │   └── seed.js
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/axios.js
│   │   ├── components/
│   │   │   ├── DashboardLayout.jsx
│   │   │   ├── ItemCard.jsx
│   │   │   ├── MapView.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── NotificationBell.jsx
│   │   │   ├── OrderCard.jsx
│   │   │   ├── OrderForm.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── StatCard.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── SocketContext.jsx
│   │   ├── pages/
│   │   │   ├── admin/ (Dashboard, Users, Technicians, Orders, ServiceItems, Reports)
│   │   │   ├── auth/ (Login, Register, ForgotPassword)
│   │   │   ├── technician/ (Dashboard, Requests, ActiveOrder, History, Earnings, Profile)
│   │   │   └── user/ (Dashboard, ItemForm, MyOrders, OrderDetail, Profile)
│   │   ├── utils/helpers.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ and **npm**
- **MongoDB** (local MongoDB Community Server or MongoDB Atlas URI)

---

## Setup & Running Locally

### 1. Backend Setup (`backend/`)

```bash
cd backend
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
```

Edit `backend/.env` and set `MONGO_URI` and `JWT_SECRET` (defaults are ready for local MongoDB at `mongodb://127.0.0.1:27017/asset-management`).

Seed the default electronics service items (`Laptop`, `TV`, `Fridge`, `Fan`, `AC`, `Washing Machine`, `Microwave`):

```bash
npm run seed
```

Start the backend development server on port `5000`:

```bash
npm run dev
```

### 2. Frontend Setup (`frontend/`)

Open a new terminal:

```bash
cd frontend
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

The frontend runs on `http://localhost:5173` (and automatically exposes your LAN IP via Vite `host: true`).

### 3. Testing on Mobile & Tablet (Same Wi-Fi / LAN)

1. Start both `backend` (`npm run dev`, bound to `0.0.0.0:5000`) and `frontend` (`npm run dev`, bound with `host: true`).
2. Check your computer's local Wi-Fi IP (e.g. `ipconfig` on Windows -> `192.168.1.x`).
3. On your phone or tablet browser, open `http://<YOUR_LAN_IP>:5173`.
   - The frontend automatically resolves API and Socket.io requests to `http://<YOUR_LAN_IP>:5000`, and the backend accepts private LAN origins in development mode.
   - You can also tap **Add to Home Screen** on Android/iOS (via `manifest.json`) to run it like a standalone mobile app.

---

## Environment Variables

### `backend/.env`
| Variable | Default | Description |
|---|---|---|
| `MONGO_URI` | `mongodb://127.0.0.1:27017/asset-management` | MongoDB connection string |
| `JWT_SECRET` | — | Secret key for signing JWT access tokens |
| `JWT_EXPIRE` | `7d` | Token expiration |
| `PORT` | `5000` | Express & Socket.io server port |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin |
| `RADIUS_START_KM` | `5` | Initial geospatial technician search radius |
| `RADIUS_MAX_KM` | `10` | Widened search radius after timeout |
| `RADIUS_WIDEN_SECONDS` | `60` | Delay before widening search radius |
| `ORDER_EXPIRY_MINUTES` | `10` | Minutes before unaccepted pending order expires |
| `RAZORPAY_KEY_ID` | — | Optional Razorpay Key ID (`rzp_test_...`); leaves sandbox mode active if empty |
| `RAZORPAY_KEY_SECRET` | — | Optional Razorpay Key Secret for HMAC signature verification |

### `frontend/.env`
| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | Backend REST API base URL |
| `VITE_SOCKET_URL` | `http://localhost:5000` | Backend Socket.io server URL |

---

## REST API Reference (`/api`)

### Auth (`/api/auth`)
- `POST /api/auth/register` — Register user/technician (first user in DB automatically becomes `admin`)
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Fetch logged-in user profile
- `POST /api/auth/forgot-password` — Generate reset token
- `POST /api/auth/reset-password/:token` — Reset password with token

### Service Items (`/api/items`)
- `GET /api/items` — List active service items (`?all=true` returns all for admin)
- `POST /api/items` — Create item (Admin)
- `PUT /api/items/:id` — Update / enable / disable item (Admin)
- `DELETE /api/items/:id` — Delete item (Admin)

### Orders (`/api/orders`)
- `POST /api/orders` — Create service order & trigger geospatial matching (User)
- `GET /api/orders/my` — List logged-in user's orders (User)
- `GET /api/orders/:id` — Get order detail (Owner / Assigned Technician / Admin)
- `PUT /api/orders/:id/cancel` — Cancel pending order (User)
- `POST /api/orders/:id/review` — Rate & review completed order (User)
- `PUT /api/orders/:id/accept` — Atomically accept pending order (Technician)
- `PUT /api/orders/:id/reject` — Dismiss pending order notification (Technician)
- `PUT /api/orders/:id/reached` — Mark technician as reached (Technician)
- `PUT /api/orders/:id/start` — Start repair service (Technician)
- `PUT /api/orders/:id/complete` — Complete service, set amount & payment method (Technician)

### Technician (`/api/technician`)
- `GET /api/technician/requests` — Pending matched requests (hides customer phone & exact address)
- `GET /api/technician/orders` — Assigned orders (`?status=...`)
- `GET /api/technician/earnings` — Today / week / month / total earnings
- `PUT /api/technician/availability` — Toggle online/offline status
- `PUT /api/technician/location` — Update GeoJSON coordinates
- `PUT /api/technician/profile` — Update skills, experience, bio & location

### Payments (`/api/payments`)
- `POST /api/payments/razorpay/create-order` — Create Razorpay UPI order (live API or test sandbox)
- `POST /api/payments/razorpay/verify` — Verify Razorpay signature and mark order paid

### Users & Notifications (`/api/users`)
- `PUT /api/users/profile` — Update customer profile & location
- `GET /api/users/notifications` — Fetch notifications & unread count
- `PUT /api/users/notifications/:id/read` — Mark notification read
- `PUT /api/users/notifications/read-all` — Mark all notifications read

### Admin (`/api/admin`)
- `GET /api/admin/stats` — KPIs + Recharts datasets
- `GET /api/admin/users` — Paginated, searchable, filterable user table
- `GET /api/admin/technicians` — Paginated technicians with rating, jobs & earnings
- `GET /api/admin/technicians/:id/orders` — Technician job history
- `GET /api/admin/orders` — Filterable orders list
- `PUT /api/admin/users/:id/block` — Block / unblock user or technician
- `DELETE /api/admin/users/:id` — Delete user or technician

---

## Testing Checklist

1. **Seed & Health**: Run `npm run seed` in `backend/`, start backend (`npm run dev`), visit `http://localhost:5000/api/health`.
2. **First-User Admin**: Register the very first account via `/register`; verify it receives `role: "admin"` and redirects to `/admin`.
3. **Role Registration**: Register a `technician` (selecting e.g. `Laptop`, `AC`, and picking a map location) and a `user` within 5 km of the technician.
4. **Geospatial Matching & Privacy**: As the user, book a `Laptop` repair. Verify the technician immediately receives a toast/chime + card in `/technician/requests` showing distance & area (without customer phone/street address).
5. **Atomic Accept & Workflow**: Have the technician click **Accept Job**. Verify customer details & Google Maps navigation unlock, then step through **Mark as Reached** -> **Start Service** -> **Complete Service** with amount & payment method.
6. **Review & Print Invoice**: On the user's `/orders/:id`, verify timeline timestamps, live map updates, printable invoice, and 5-star review updating the technician's average rating.
7. **Admin Charts & CSV Export**: Log in as Admin, inspect `/admin` Recharts dashboards, test user blocking, service item CRUD, and CSV download on `/admin/reports`.
=======
# ai_asset_maintanance
>>>>>>> e3058a075bb2b49ce27ae2c3ac38cb5fb624f66e
