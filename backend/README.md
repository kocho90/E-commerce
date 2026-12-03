# E-commerce API

The API uses Express and MongoDB/Mongoose. Start it from this directory with `npm run dev`; the existing dependencies are already declared in `package.json`.

## Routes

| Prefix | Purpose |
| --- | --- |
| `/api/auth` | Register customers/sellers, sign in, change passwords, and bootstrap the first super admin |
| `/api/products` | Browse products; sellers manage their own listings and administrators manage all listings |
| `/api/categories` | Browse categories; administrators can create, edit, or archive them |
| `/api/cart` | View and update the signed-in user's cart |
| `/api/orders` | Checkout, view order history, and track fulfillment status |
| `/api/payments` | Initiate M-Pesa STK Push, view per-order payment history, and receive Daraja callbacks |
| `/api/customers` | View/edit the signed-in user's profile; administrators can manage customers |
| `/api/inventory` | Sellers view/update their own stock; administrators manage all stock |
| `/api/reviews` | Browse product reviews; signed-in users can add and manage their own |

Protected routes require `Authorization: Bearer <token>`. Public registration accepts `role: "customer"` or `role: "seller"`; administrator roles cannot be self-selected. Sellers can only update/archive products and inventory they own.

Set `INITIAL_ADMIN_SETUP_KEY` to a long, temporary secret before first startup. Create the first super admin once with `POST /api/auth/bootstrap-admin`, header `x-admin-setup-key: <secret>`, and a JSON body containing `name`, `email`, and a password of at least 12 characters. Remove the setup key from the environment after bootstrap; further calls are rejected once an admin exists.

Products support `physical` goods and `service` listings. Physical items reserve stock and require a delivery address; service-only orders do not require stock or delivery charges. For M-Pesa, configure `MPESA_ENVIRONMENT=sandbox` (or `production`), `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY`, and a publicly reachable HTTPS `MPESA_CALLBACK_URL` pointing to `/api/payments/mpesa/callback`. Store these credentials only in the backend environment; `.env` is git-ignored. Checkout amounts and catalog prices are KES. Daraja payment initiation is disabled until all required settings exist, and orders are only confirmed after the callback result is verified through Daraja's STK query API and callback amount, phone, and receipt match the payment. `GET /api/payments/order/:orderId/history` returns the signed-in customer's attempts for that order. Use sandbox credentials and end-to-end testing before production.

Keep `JWT_SECRET` unique and private in production. Checkout reserves inventory; a confirmed payment releases the reservation into fulfilled stock, while cancellation restores it.
