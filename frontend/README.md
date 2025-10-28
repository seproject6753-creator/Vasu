# STONKS Frontend

This frontend is wired to the backend under `../backend` and supports:

- Full-screen Auth page (Sign In / Sign Up / OTP login)
- Sign Up with email OTP verification
- JWT-based secure routing (`/dashboard` is protected)

## Configure

Create `frontend/.env` (optional) to point to your API base URL. Defaults to `http://localhost:5000/api`.

```
VITE_API_URL=http://localhost:5000/api
```

Backend must expose these endpoints:

- POST `/api/send-otp` body: `{ email }` -> returns `{ otp }` (used for signup verification)
- POST `/api/register` body: `{ name, email, password, phone }` -> returns `{ token }`
- POST `/api/login` body: `{ email, password }` -> returns `{ token }`

## Run

1. Install deps:

```
npm install
```

2. Start dev server:

```
npm run dev
```

3. Open http://localhost:5173 and navigate to `/auth`.

## Notes

- JWT is stored in `localStorage` under `stonks_jwt` and checked for expiry.
- After successful login/register you are redirected to `/dashboard`.
- To log out, click the Logout button on the Dashboard.
