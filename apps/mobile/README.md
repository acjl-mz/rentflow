# RentFlow Mobile

Expo project with separate Business and Customer variants.

## Configure

Copy `.env.example` to `.env` and set only the public Supabase URL, publishable key and approved web origin. Never put a Supabase service-role key in a mobile build.

## Run

```sh
npm install
npm run start:business
npm run start:customer
```

The Business variant currently provides Supabase Auth sign-in, active business membership selection and an RLS-protected operational summary (vehicle, reservation and contract counts).

The Customer variant accepts an opaque rental token, a secure HTTPS rental link from the configured RentFlow origin, or a `rentflow-customer://rental/<token>` deep link. It reads the contract, inspection records, review history and private evidence through the existing RentFlow Core API; inspection review requests and supplemental inspection photographs are submitted through the same API. The app compresses photographs locally, and the server validates file signatures, size, tenant token and inspection ownership before storing them in the private bucket. The web portal remains available as a fallback. The token stays in memory and is not persisted as a permanent session. Customer uploads are JPEG/PNG photographs up to 4 MB after local compression; PDFs remain view-only in this app.

## Validation

```sh
npm run typecheck
npx expo export --platform android
```

The repository M3 workflow validates both Business and Customer variants with Expo Android exports and mobile TypeScript checks. Unit tests cover token parsing, allowed origins and API endpoint construction. These checks do not replace installable builds or physical-device testing.

Build and store distribution profiles are configured in `eas.json`, but no installable build or store release is claimed until device testing and credentials are approved.
