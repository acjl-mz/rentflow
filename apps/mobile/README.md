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

The Customer variant is an entry shell only. The secure web rental portal remains the supported customer experience; native customer contract/review workflows are not yet delivered.

## Validation

```sh
npm run typecheck
npx expo export --platform android
```

Build and store distribution profiles are configured in `eas.json`, but no installable build or store release is claimed until device testing and credentials are approved.
