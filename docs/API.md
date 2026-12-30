# API reference

All endpoints take and return JSON, except downloads and `POST /api/uploads` (multipart form data). The session cookie set at login identifies the caller. Each handler checks the role itself; hiding a button is never the only protection.

**Own events** means events where the coordinator is the assigned coordinator.

## Accounts

| Endpoint | Who | Purpose |
|---|---|---|
| `POST /api/auth/register` | Anyone | Create a volunteer account. A role in the body is ignored |
| `POST /api/auth/login`, `/logout` | Anyone | Start or end a session |
| `POST /api/auth/forgot-password` | Anyone | Same answer whether or not the account exists |
| `POST /api/auth/reset-password` | Link holder | Set a password and end all sessions |
| `GET, PATCH /api/users/me` | Signed in | Read or update your profile |
| `POST /api/users/me/password` | Signed in | Change your password |
| `GET, POST /api/users` | Admin | List users, or create an account with a one-time link |
| `PATCH /api/users/[id]` | Admin | Change role or status |
| `POST /api/users/[id]/reset-link` | Admin | Create a one-time password link |
| `POST /api/volunteer-applications` | Signed in | Apply to volunteer |
| `GET /api/volunteer-applications`, `PATCH .../[id]` | Admin | Review applications |
| `GET, PATCH /api/notifications` | Signed in | Read notifications and mark them read |

## Activities and events

| Endpoint | Who | Purpose |
|---|---|---|
| `GET /api/activities` | Anyone | List activities |
| `POST /api/activities`, `PATCH, DELETE .../[id]` | Admin | Manage activities |
| `GET /api/events` | Anyone | List published events |
| `POST /api/events` | Coordinator, admin | Create an event |
| `PATCH, DELETE /api/events/[id]` | Own events, admin | Edit, publish, cancel or delete |
| `GET /api/registrations` | Signed in | Your own registrations. Coordinators and admins can also see those for events they manage |
| `POST /api/registrations` | Signed in | Register for an event |
| `PATCH /api/registrations/[id]` | Signed in | Cancel your own. Managers approve or reject |
| `PUT /api/registrations/[id]/attendance` | Own events, admin | Mark attendance once the event has started |
| `GET /api/impact` | Anyone | Public totals |
| `POST /api/impact`, `DELETE .../[id]` | Own events, admin | Record or remove campaign results |

## Donations, gallery and certificates

| Endpoint | Who | Purpose |
|---|---|---|
| `POST /api/donations` | Anyone | Register clothes or plastic to donate |
| `GET /api/donations` | Signed in | Your own. Admins see all |
| `PATCH /api/donations/[id]` | Admin | Update or mark received |
| `GET /api/centres` | Anyone | List collection centres |
| `POST /api/centres`, `PATCH .../[id]` | Admin | Manage centres |
| `GET /api/gallery` | Anyone | List photos and videos |
| `POST /api/uploads` | Coordinator, admin | Store an image and return its address |
| `POST /api/gallery`, `PATCH, DELETE .../[id]` | Own events, admin | Manage gallery items |
| `GET /api/certificates` | Signed in | Your certificates |
| `POST /api/certificates` | Own events, admin | Issue, or request when sent by a coordinator |
| `PATCH /api/certificates/[id]` | Admin | Approve or revoke |
| `GET /api/certificates/[id]/download` | Recipient, admin | Certificate PDF |

## Partner NGOs and campaigns

**Members** means people with active access to that organisation, while it is approved. The super admin can do everything members can.

| Endpoint | Who | Purpose |
|---|---|---|
| `GET /api/ngos` | Anyone | List approved organisations |
| `POST /api/ngos`, `PATCH .../[id]` | Admin | Add, approve, edit or deactivate. `managerEmail` also gives access or returns a one-time link |
| `POST /api/ngos/[id]/members` | Admin | Give or remove access by exact email |
| `DELETE /api/ngos/[id]/invitations/[invitationId]` | Admin | Cancel an unused invitation |
| `POST /api/invitations/accept` | Link holder | Use a one-time link. Never changes an existing password |
| `GET /api/ngo-programmes` | Anyone | List published campaigns |
| `POST /api/ngo-programmes`, `PATCH .../[id]` | Members | Create, edit, publish, complete or cancel a campaign |
| `POST /api/ngo-programmes/[id]/updates`, `DELETE .../[updateId]` | Members | Post or remove a public update |
| `POST /api/ngo-programmes/[id]/certificates` | Members | Request a certificate for a registered participant |
| `PATCH /api/ngo-certificates/[id]` | Admin | Approve or revoke |
| `GET /api/ngo-certificates/[id]/download` | Recipient, admin | Certificate PDF |

## Administration

| Endpoint | Who | Purpose |
|---|---|---|
| `GET /api/reports?from=2026-01&to=2026-12` | Admin | Monthly figures and event participation |
| `GET /api/reports/export?from=&to=&format=csv` | Admin | The same report as `csv` or `pdf` |
| `GET, PATCH /api/settings` | Admin | Website content and contact details |
| `POST /api/contact` | Anyone | Send a message |
| `PATCH /api/contact/[id]` | Admin | Mark a message handled |

## Errors

Errors return `{ "error": "message" }`, with a `fields` object when particular inputs are wrong.

| Status | Meaning |
|---|---|
| 400 | The request cannot be read, or a link has expired |
| 401 | Not signed in |
| 403 | Signed in, but not allowed, or sent from another website |
| 404 | Not found, or not visible to you |
| 409 | Conflicts with current data, such as a full event or a duplicate registration |
| 422 | Invalid input |
| 429 | Too many attempts |
| 503 | An optional service is not configured |
