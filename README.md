# Booking + Stripe Demo

Generic booking demo (not client-branded) with:

- Offer selection + booking form
- Stripe Checkout (test mode)
- Success / cancel confirmation
- Webhook handler for paid / failed / expired sessions
- Admin refund
- Contact form → CRM webhook (Bitrix24 / HubSpot) or local `data/leads.json`

Built by [Shahzaib Tariq](https://www.linkedin.com/in/shahzaibtariq559/).

## Setup

1. Copy keys into `.env.local` (already created if you followed the Cursor setup):

```env
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_APP_URL=http://localhost:3000
STRIPE_WEBHOOK_SECRET=
CRM_WEBHOOK_URL=
CRM_PROVIDER=bitrix24

AUTH_USERNAME=shahzaib
AUTH_PASSWORD=demo
AUTH_DISPLAY_NAME=Shahzaib Tariq
AUTH_SECRET=replace_with_long_random_string
```

Login at `/login`. Stripe webhook (`/api/webhook`) stays public.

2. Install & run:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Test cards

- Success: `4242 4242 4242 4242`
- Decline: `4000 0000 0000 0002`

Any future expiry, any CVC, any ZIP.

## Optional: Stripe CLI webhooks

```bash
stripe listen --forward-to localhost:3000/api/webhook
```

Paste the webhook signing secret into `STRIPE_WEBHOOK_SECRET`. Without CLI, the success page still syncs paid bookings by retrieving the Checkout Session.
