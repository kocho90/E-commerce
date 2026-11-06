# E-commerce API

The API uses Express and MongoDB/Mongoose. Start it from this directory with `npm run dev`; the existing dependencies are already declared in `package.json`.

## Routes

| Prefix | Purpose |
| --- | --- |
| `/api/auth` | Register, sign in, and verify the example dashboard token |
| `/api/products` | Browse products; administrators can create, edit, or archive them |
| `/api/categories` | Browse categories; administrators can create, edit, or archive them |
| `/api/cart` | View and update the signed-in user's cart |
| `/api/orders` | Checkout, view the signed-in user's orders, and (admin) update order status |
| `/api/payments` | Create or view a simulated payment intent for an order |
| `/api/customers` | View/edit the signed-in user's profile; administrators can manage customers |
| `/api/inventory` | View and update stock (administrator only) |
| `/api/reviews` | Browse product reviews; signed-in users can add and manage their own |

Protected routes require `Authorization: Bearer <token>`. For example, sign in with `POST /api/auth/login` using `{ "email": "...", "password": "..." }`.

New products start with zero available stock unless `quantity` is supplied when an administrator creates them. Checkout reserves stock and clears the cart after creating an order.

Payments are only recorded as **pending demo intents**. No card details are collected and no money is charged. Connect a payment provider and implement its verified webhook flow before using payments in production.

The public registration endpoint keeps the existing staff account behavior; it does not grant administrator access. Assign administrator roles only through a trusted administrative process.
