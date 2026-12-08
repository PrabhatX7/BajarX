# BajarX: E-commerce Website

**Stack:** Node.js, Express, React, TypeScript, MySQL with TypeORM, ES Modules
**Date:** 5 December 2026

---

***Realistic 5-day split***

Day 1: Setup, models, auth (Google + admin role), 2FA, product/category APIs
Day 2: Admin product/category CRUD, image upload, public listing/detail/search/filter
Day 3: Cart, wishlist, checkout flow, order creation
Day 4: Payment integration + verification, order history, admin order management
Day 5: Reviews, dashboard stats, responsive polish, bug fixing, deployment

---

## DAY 1

### 1. Installed packages

* **express:** the web server
* **typeorm + mysql2:** TypeORM is the ORM, mysql2 is the driver that actually talks to MySQL
* **reflect-metadata:** required by TypeORM's decorators (`@Entity`, `@Column`)
* **cors:** lets our React app call this API
* **cookie-parser / jsonwebtoken:** for login sessions
* **dotenv:** loads secrets from a `.env` file
* **tsc-watch:** recompiles and restarts the server when I save
* **bcryptjs:** hashes passwords so they are never stored as plain text
* **nodemailer:** sends the 2FA code by email (Mailtrap SMTP is used for testing)
* **express-rate-limit:** limits login and code attempts so codes cannot be brute-forced

**ES Modules setup:**
* `"type": "module"` in `package.json`, and `module: NodeNext` in `tsconfig.json`
* My own imports must end with `.js` (example: `./config/data-source.js`), even though the file is `.ts`. This is how Node resolves ES modules.
* `experimentalDecorators` and `emitDecoratorMetadata` are turned on because TypeORM uses decorators.

---

### 2. Created `src/config/data-source.ts`

* `DataSource` is TypeORM's connection object. Everything database-related goes through it.
* `synchronize: true` makes TypeORM create and update tables automatically from the entity classes. Great for development, but we turn it off in production.
* All 9 entities are registered in the `entities` array.
* Database name is `bajarx`. Connection details are read from `.env`.

---

### 3. Created `src/index.ts`

* `cors(...)` allows only our React app's address to call the API, and `credentials: true` lets cookies travel with requests.
* `express.json()` parses JSON request bodies.
* `cookieParser()` lets us read cookies (the login tokens live in cookies).
* `AppDataSource.initialize()` connects to MySQL. We only start the server after the connection succeeds, so we never serve requests with a dead database.
* `/api/health` is a simple route to check that the server is alive.
* Auth routes are mounted at `/api/auth`.

---

### 4. Database entities

An entity is a TypeScript class that TypeORM turns into a MySQL table. Each property becomes a column.

**The design**

| Entity | Purpose |
|---|---|
| User | Customers (Google login) and admins (email + password + 2FA) |
| Category | Product categories |
| Product | Items for sale, belongs to a Category |
| CartItem | One row = one product in one user's cart, with quantity |
| WishlistItem | One row = one product saved by one user |
| Order | A placed order (total, delivery status, payment status, address) |
| OrderItem | The products inside an order |
| Review | A user's rating and comment on a product |
| RefreshToken | One row = one logged-in session (used for refresh tokens) |

**Ideas I learned from the code**

* `@ManyToOne` is the side that holds the foreign key. Example: many Products belong to one Category, so `products` gets a `categoryId` column.
* `OrderItem` copies the product name and price at purchase time. If an admin later changes a price or deletes a product, old orders stay correct.
* `Relation<User>` wraps relation types. In ES modules, entities import each other in circles, and this wrapper prevents a runtime crash.
* Money uses `DECIMAL(10,2)`, never float. MySQL returns decimals as strings, so `transformers.ts` converts them to numbers.
* `@Unique(["user", "product"])` on cart, wishlist, and review stops duplicates (one product once per user).
* `onDelete: "CASCADE"` removes cart rows automatically when a user or product is deleted. `SET NULL` keeps order history even when a product is deleted.
* Order has two separate statuses: `status` (Pending, Processing, Shipped, Delivered, Cancelled) for delivery, and `paymentStatus` (unpaid, paid, failed) for money.

Created inside `src/entities/`:
`transformers.ts`, `User.ts`, `Category.ts`, `Product.ts`, `CartItem.ts`, `WishlistItem.ts`, `Order.ts`, `OrderItem.ts`, `Review.ts`, `RefreshToken.ts`

---

### 5. Authentication foundation

**Files created**
* `src/utils/jwt.ts`: creates tokens and sets cookies
* `src/middlewares/auth.ts`: `requireAuth` and `requireAdmin`
* `src/routes/auth.routes.ts`: login, me, logout, refresh
* `src/seed/createAdmin.ts`: creates the first admin account from `.env`

**How it works**

* A **JWT** is a signed token with the user's `id` and `role`. Only our server can make a valid one, because only it knows `JWT_SECRET`.
* Tokens are stored in **httpOnly cookies**, so JavaScript in the browser cannot read them (protects against token theft).
* **`requireAuth`** reads the cookie, verifies the token, loads the user from MySQL, and puts it on `req.user`. If anything fails, the request stops with `401` (not logged in).
* **`requireAdmin`** runs after it and stops non-admins with `403` (logged in but not allowed).
* Passwords are hashed with **bcrypt** before saving. The admin account is created once with `npm run seed:admin`.
* Wrong email and wrong password give the **same** error message, so an attacker cannot find out which emails exist.

**Routes**
* `POST /api/auth/admin/login`
* `GET /api/auth/me`
* `POST /api/auth/logout`
* `POST /api/auth/refresh`

---

### 6. Refresh tokens

Before, one token lasted 7 days. If it was stolen, the thief had 7 days of access. Now:

* **Access token:** short-lived (15 minutes), used on every request.
* **Refresh token:** long-lived (7 days), used only to get a new access token. It is a long random string (not a JWT) sent only to `/api/auth` routes.
* We store only the **SHA-256 hash** of the refresh token in MySQL (`refresh_tokens` table). If the database leaks, the stored values are useless as tokens.
* **Rotation:** every time `/refresh` is used, the old token is deleted and a new pair is issued. A refresh token can only be used once.
* **Logout** deletes the session from MySQL, so a stolen refresh token stops working immediately.

---

### 7. Two-factor authentication (2FA) with an email code

**Method:** email one-time code. After the password is correct, the server emails a 6-digit code to the admin, and the admin must enter it to finish logging in. For development I use **Mailtrap**, a fake inbox that catches the emails (no real emails are sent).

**Flow**
1. `/admin/login` checks email and password. If they are correct, the server creates a random 6-digit code, saves only its **hash** with a 5-minute expiry, emails the code, and sets a short 5-minute `twoFactorToken` cookie. It replies `twoFactorRequired: true`. No real login tokens are given yet.
2. `/admin/verify-2fa` checks the code. Only if it is correct and not expired are the real tokens issued.

**Security decisions**
* The code is stored as a hash, expires after 5 minutes, and is cleared after one successful use.
* After 5 wrong attempts the code is cancelled and the admin must log in again.
* A rate limiter allows only 10 attempts per 15 minutes.
* The temporary 2FA cookie is signed with a **different secret**, so it cannot be copied into the access token cookie to skip the code check.
* Every failure returns the same "Invalid code" message.
* Every admin login needs the code, so 2FA is mandatory.

**Files:** `src/utils/mailer.ts`, `src/utils/otp.ts`, `src/middlewares/rateLimit.ts`, new functions in `jwt.ts`, the `/admin/verify-2fa` route in `auth.routes.ts`, and 3 new columns on User (`otpHash`, `otpExpiresAt`, `otpAttempts`)

---

### 8. Google login for customers

**Idea:** I don't build a Google login screen myself. The React app shows a "Sign in with Google" button, Google logs the customer in and gives the app an **ID token** (a signed proof of who they are). React sends that token to my backend, and the backend checks it with Google's library before trusting it. I never see or store a Google password.

**Google Cloud setup (one time)**
* Created a project named `BajarX` in Google Cloud Console.
* Set up the **OAuth consent screen** (app name, support email, External audience) and added my Gmail as a **test user**. While the app is in Testing mode, only test users can log in.
* Created an **OAuth client ID** (type: Web application) with `http://localhost:5173` as an authorized JavaScript origin (the future React app).
* Saved the Client ID in `.env` as `GOOGLE_CLIENT_ID`. The backend only needs the Client ID, not the secret.

**Installed:** `google-auth-library` (Google's official library for checking ID tokens)

**Files**
* `src/utils/google.ts`: `verifyGoogleToken` checks the token with Google
* new route `POST /api/auth/google` in `auth.routes.ts`

**How it works**
1. `verifyIdToken` checks three things: the token's signature is really from Google, it has not expired, and its `audience` matches **my** Client ID (a token made for another app is rejected).
2. I only accept emails that Google has verified (`email_verified`).
3. `payload.sub` is Google's permanent unique ID for the person. I save it as `googleId`.
4. New customer: a user is created with role `customer`. Returning customer: the Google ID and profile picture are updated.
5. The same access and refresh cookies are issued as for admin login, so `/me`, `/refresh`, and `/logout` also work for customers.

**Security decisions**
* **Admin emails are blocked from Google login.** `issueTokens` gives full access, so if an admin's email could log in through Google, it would skip the password and email-code steps. Admins must use `/admin/login`.
* Google login always creates the role `customer`. A user can never become an admin through this route.
* The route has the rate limiter (`authLimiter`).
* A bad token returns `401 "Invalid Google token"`.

---

### 9. Category API

Created `src/utils/slugify.ts` and `src/routes/category.routes.ts`, and connected them in `index.ts` at `/api/categories`.

| Method | URL | Who can use it |
|---|---|---|
| GET | `/api/categories` | Everyone (public) |
| POST | `/api/categories` | Admin only |
| PUT | `/api/categories/:id` | Admin only |
| DELETE | `/api/categories/:id` | Admin only |

**What I learned**
* A **slug** is the URL-friendly version of a name (`Mobile Phones` becomes `mobile-phones`). `slugify` lowercases the text and replaces anything that is not a letter or number with `-`.
* Admin routes use two middleware in a row: `requireAuth` (are you logged in?) and then `requireAdmin` (are you an admin?). The order matters, because `requireAdmin` reads `req.user`, which `requireAuth` fills in.
* `/:id` is a route parameter. It arrives as text, so I convert it with `Number(...)` and check that it is a whole number.
* Duplicate names and slugs are blocked with `409`. When renaming, a category is allowed to keep its own name.
* Status codes used: `201` created, `400` bad input, `404` not found, `409` already exists.
* Deleting a category does not delete its products. In the `Product` entity I used `onDelete: "SET NULL"`, so the products just lose their category.

---

### 10. Product API

Created `src/routes/product.routes.ts`, connected in `index.ts` at `/api/products`.

| Method | URL | Who | What it does |
|---|---|---|---|
| GET | `/api/products` | Public | List with search, category filter, sorting, pagination |
| GET | `/api/products/:id` | Public | One product with its category |
| POST | `/api/products` | Admin | Create |
| PUT | `/api/products/:id` | Admin | Update |
| DELETE | `/api/products/:id` | Admin | Delete |

**Query options for the list:** `?search=`, `?category=<slug>`, `?sort=newest|price_asc|price_desc|name`, `?page=`, `?limit=`

**What I learned**
* **`parseProductBody`** checks everything the admin sends before it touches the database: name and description are required, price must be above 0 (rounded to 2 decimals), stock must be a whole number of 0 or more, and the category must exist.
* The list route uses a TypeORM **query builder**, so conditions are added only when needed: search matches name or description with `LIKE`, and the category filter uses the category slug.
* **Pagination:** `skip` jumps over earlier pages and `take` limits the results. `getManyAndCount()` also returns the total so the frontend can show page numbers. The response contains `products`, `page`, `limit`, `total`, and `totalPages`.
* `limit` is capped at 50, so nobody can request the whole table at once.
* A second sort on `product.id` is a tie-breaker, so products with the same price do not shuffle between pages.

**Security decisions**
* Search text is passed as a **parameter** (`:search`), not glued into the SQL, which protects against SQL injection.
* The `sort` value is looked up in a fixed list (`sortMap`). An unknown value falls back to `newest`, so a user cannot inject a column name.
* Reading products is public. Creating, updating, and deleting require `requireAuth` and `requireAdmin`.
* Deleting a product is safe: order history keeps its own copy of the name and price (the link becomes null), and cart, wishlist, and review rows are removed automatically.

**Note:** image upload (Cloudinary) is planned for Day 2. For now `imageUrl` is a text link.

---

### 11. Testing (Postman)

| Test | Result |
|---|---|
| Admin login sets `accessToken` and `refreshToken` cookies | Passed |
| `GET /me` with a valid cookie returns the user (no password) | Passed |
| `GET /me` after deleting the access token returns 401 | Passed |
| `POST /refresh` returns a new token pair, and the session row id changes (rotation) | Passed |
| Logout deletes the session row and `/me` returns 401 | Passed |
| Admin login returns `twoFactorRequired`, the code arrives in the Mailtrap inbox, and `/me` stays 401 | Passed |
| `/admin/verify-2fa` with the correct code logs in | Passed |
| A wrong code returns 401, and 5 wrong codes cancel the code | Passed |
| Google ID token (from OAuth Playground) to `POST /api/auth/google` creates a `customer` and sets cookies | Passed |
| A bad Google token returns 401 | Passed |
| Public `GET /api/categories` works without logging in | Passed |
| Creating a category as admin returns 201, a duplicate name returns 409 | Passed |
| Renaming and deleting a category works, and a customer gets 403 | Passed |
| Creating products as admin returns 201, and an invalid price or category returns 400 | Passed |
| Product list with search, category filter, sorting, and pagination returns the right products | Passed |
| Product detail returns 200, and a missing id returns 404 | Passed |
| Updating and deleting a product works, and a request without login returns 401 | Passed |

---

### 12. Problems I faced and how I fixed them

* **Wrong folder:** `npm run dev` said `package.json` not found because I ran it from the parent folder. Fix: run commands inside the `Server` folder.
* **`"init"` instead of `"int"`:** a typo in a column type caused red errors in `CartItem.ts`. Fix: correct the typo.
* **Table already exists error:** I wrote `@Entity("Order_items")` with a capital letter. MySQL on Windows stores table names in lowercase, but TypeORM compares names case-sensitively, so it kept trying to create the table again. Fix: all `@Entity` names are lowercase.
* **Typo in a column name (`cretedAt`):** TypeORM silently creates whatever name you write, so typos cause hidden bugs. Fix: checked all column names.
* **"Invalid credentials" with the correct password:** in a `.env` file, `#` starts a comment, so my password was saved as only the part before the `#`. Fix: remove `#` or put the value in quotes, delete the old admin, and run the seed again.

---

### Day 1 summary

**All API routes built on Day 1**

| Area | Routes |
|---|---|
| Auth | `POST /api/auth/admin/login`, `POST /api/auth/admin/verify-2fa`, `POST /api/auth/google`, `GET /api/auth/me`, `POST /api/auth/refresh`, `POST /api/auth/logout` |
| Categories | `GET`, `POST`, `PUT /:id`, `DELETE /:id` on `/api/categories` |
| Products | `GET`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id` on `/api/products` |

**Security built into Day 1:** passwords hashed with bcrypt, httpOnly cookies, short-lived access tokens, hashed and rotating refresh tokens, mandatory email-code 2FA for admins, rate limiting on login and code routes, role checks on every admin route, and input validation on products and categories.

**Next (Day 2):** Cloudinary image upload, then the React frontend (login pages, product listing, product detail).
