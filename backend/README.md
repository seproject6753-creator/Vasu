# STONKS Backend

Express + Mongoose API used by the frontend in `../frontend`.

## Endpoints

- POST `/api/send-otp` body: `{ email }` -> sends OTP email and returns `{ otp }` (for demo/testing)
- POST `/api/register` body: `{ name, email, password, phone }` -> creates user, returns `{ token }`
- POST `/api/login` body: `{ email, password }` -> authenticates and returns `{ token }`

## Configure

Create `.env` in `backend/`:

```
PORT=5000
MONGO_URL=mongodb+srv://<user>:<pass>@<cluster>/<db>?retryWrites=true&w=majority
# Required for SMTP auth
SMTP_USER=you@example.com
SMTP_PASS=app_password_or_smtp_password

# Optional SMTP tuning (defaults target Gmail over 465 TLS)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_FROM="STONKS <you@example.com>"
```

> Tip: Use an app-specific password for Gmail or configure another SMTP provider.

### Gmail specific

Gmail requires 2FA + an App Password. Steps:

1. Enable 2-Step Verification on the Google account.
2. Create an App Password (select "Mail" and your device).
3. Use that 16-character password as `SMTP_PASS`.
4. Keep `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_SECURE=true`.

If you still see `EAUTH 535` errors, double-check:

- `SMTP_USER` equals the email you created the app password for.
- You restarted the server after changing `.env`.
- Your network or account isn’t blocked by additional verification.

### Alternatives for development

- Mailtrap: Set `SMTP_HOST=smtp.mailtrap.io`, `SMTP_PORT=2525` (or provider says), with its credentials.
- Ethereal (https://ethereal.email/): Free fake SMTP that accepts mail and gives a preview URL.
- Our code also supports dev mode without SMTP (it will skip sending and still allow OTP verification using the new `/verify-otp` endpoint).

## Run

```
npm install
+npm start
```

The API will listen on http://localhost:5000.
