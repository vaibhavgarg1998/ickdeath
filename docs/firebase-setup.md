# Firebase + Admin setup (ICK DEATH)

## 1. Create a Firebase project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a project (e.g. `ickdeath`)
3. Enable **Authentication → Email/Password**
4. Create **one** admin user under Authentication → Users (do not enable public registration)
5. Create a **Firestore** database (production mode)
6. Paste the rules from `firestore.rules` into Firestore → Rules → Publish

## 2. Web app config

Project settings → Your apps → Web app → copy config into `.env.local`:

```bash
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

Optional:

```bash
NEXT_PUBLIC_WHATSAPP_NUMBER=9198XXXXXXXX
NEXT_PUBLIC_ORDERS_WEBHOOK_URL=
```

## 3. Use it

- Customers: **Buy Now** → `/checkout/` → order is written to Firestore `orders/{orderId}`
- Customers: **Track order** → `/track/` → lookup by order ID or mobile number
- Admin: open `/admin/` → sign in → **Orders** (fulfillment), **Shipped** (homepage package count), **FAQ** (homepage questions), or **Analytics** (edition popularity + button clicks)
- Status changes send WhatsApp when Cloud API is configured — `docs/whatsapp-setup.md`

After changing `firestore.rules`, paste them into Firestore → Rules → Publish. Guest tracking needs:

- `allow get` on `orders/{orderId}` (track by order ID)
- `allow list` when `contact.phone` is at least 10 characters (track by mobile number)
- `analytics/{docId}` create/update for guests (button click counters); read for signed-in admins
- `restaurantSubscriptions/{id}` create for guests (monthly restaurant signup); read and status update for signed-in admins
- `siteStats/packagesShipped` public read; signed-in admins set `count` (homepage packages shipped)
- `siteContent/faq` public read; signed-in admins replace `items` (homepage FAQ). Until that document exists, the site shows the starter questions in code
- Republish after this change or mobile lookup / analytics / restaurant signups will keep failing

## 4. Notes

- Firebase client SDK works with static GitHub Pages **and** Vercel.
- HDFC payment APIs need a Node server — see `docs/hdfc-setup.md` (use Vercel for production payments).
- HDFC checkout is enabled (`HDFC_CHECKOUT_ENABLED` in `src/lib/payments.ts`). Cash on delivery orders are written by the server (`/api/orders/cod`). Guest client creates still require `paymentMethod == 'hdfc'`.
- Anyone with a Firebase Auth account that can sign in can manage orders — only create trusted admin users.
