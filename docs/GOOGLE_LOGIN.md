# Google sign-in with Firebase Authentication

EcoCare uses Firebase Authentication **only** for Google sign-in. Supabase PostgreSQL remains the application's database and Supabase Storage remains the photo store. User roles, sessions, NGO memberships, events, certificates and reports are handled by EcoCare, not by Firebase.

## Setup once in your Firebase account

1. Open your [Firebase Console](https://console.firebase.google.com/) project. In Project settings > General > Your apps, add a Web app if one is not already registered, then copy its configuration.
2. In Authentication > Sign-in method, enable **Google** and set the support email if prompted. Leave other Firebase providers disabled; EcoCare already supplies password accounts through PostgreSQL.
3. In Authentication > Settings > Authorized domains, add the exact deployed hostname (e.g. `ecocare-mission.netlify.app`). For local testing add `localhost` if it is not already authorised.
4. In Netlify, set the following public Web App identifiers in Project configuration > Environment variables (Builds and Functions scopes, if available), then redeploy. Also set `NEXT_PUBLIC_SITE_URL` to the exact canonical HTTPS site URL.

| Variable | Firebase Web App value |
| --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | apiKey |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | authDomain (normally project-id.firebaseapp.com) |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | projectId |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | appId |
| `FIREBASE_PROJECT_ID` | optional server-only confirmation, exactly the same projectId |

For local development these values belong in your ignored `.env.local`. The API key in Web App config is a public identifier, not an admin password. Never put a service account key or private credential in a public variable. EcoCare's Firebase Admin SDK verifies signed ID tokens using Google's public certificates, so a service-account key is not needed for this implementation. The site does not depend on a separate direct Google OAuth client.

All sign-in pages display the Google button, disabled with a clear explanation until Firebase Web App configuration exists. Password login remains available. Open a real top-level browser tab for Firebase's Google pop-up and allow pop-ups if prompted.

## Account handling and private portals

Run all checked-in database migrations first. The existing identity table (migration `0003_google_oauth_identity`) retains its unique stable Google subject and EcoCare user association; upgrading Firebase integration does not delete existing accounts or associations.

- Public volunteers sign in at `/login`. A new verified Firebase Google identity creates a **volunteer** account only if no existing EcoCare account owns its email. An existing password account is never implicitly linked by matching email.
- Private administrator sign-in: `/admin/login`. The server requires a designated super-admin role. Public sign-in refuses administrator credentials and does not expose private entry links in its menus.
- Private NGO sign-in: `/organisation/login`. Only super-admins or accounts with a valid NGO membership can sign in there. A partner awaiting approval sees its waiting status and gains management permissions only once approved.
- Existing users sign in with their current password through their correct portal, then open `/google-link` to explicitly connect the same verified Google email. The stable Firebase-verified Google provider ID matches existing associations, even if the Firebase UID differs. Roles and membership never come from Google/Firebase claims.
- Private Google sign-in cannot create a new user or assign privileged access. Use EcoCare's private one-time invitation for initial administrator/NGO manager setup. New privileged invitations require at least 12 characters for the password, with a letter and number.

## Security

The Firebase Web SDK uses a popup to obtain the ID token and sends it to the same-origin `POST /api/auth/firebase`. The official Firebase Admin SDK cryptographically verifies the ID token signature, project audience, issuer, expiry and subject. EcoCare separately requires verified email, Google sign-in provider, a single Google provider ID and a fresh authentication event; custom, password, other-project and tenant tokens are rejected. No Firebase emulator tokens are accepted. Rate limits and server-side role checks precede local session creation; the Firebase client uses in-memory persistence and signs out when exchange completes. No Firebase ID/refresh token is saved to the EcoCare database. EcoCare account deactivation and permission revocation take effect on its local session checks.

Firebase-side token revocation beyond signature and short freshness is not queried because no service-account credential is needed or provisioned. Local account deactivation is the administrator control for EcoCare access.

## Test

- `node --import tsx --test tests/firebase-google.test.ts tests/login-portals.test.ts` verifies provider/project/time claims, signed-token rejection, stable identity, safe redirects and portal selection.
- `GOOGLE_TEST_DATABASE_URL=postgresql://<test-user>:<test-password>@127.0.0.1:5432/ecocare_google_test node --import tsx --test tests/google-accounts.test.ts` uses a disposable local database, testing new account creation, explicit role-preserving linking, deactivation, duplicate signups, and no privileged sign-up. Never point it at production.
- For the final hosted check, sign in with a previously unregistered authorised Google account in a new browser window (volunteer dashboard only), sign out and verify repeat sign-in returns the same account. Existing admin or partner accounts must first link while signed in, then verify Google login through their corresponding private portal. Live verification requires actual Firebase configuration and account consent.

Official Firebase guides: [Google authentication for Web](https://firebase.google.com/docs/auth/web/google-signin), [Verify ID tokens](https://firebase.google.com/docs/auth/admin/verify-id-tokens), [Provider identity claims](https://firebase.google.com/docs/rules/rules-and-auth).
