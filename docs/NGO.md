# Partner NGOs and campaigns

Managers log in at `/organisation/login` with an ordinary EcoCare account. What they can manage comes only from a membership a super admin gives them. It covers one organisation, never changes their EcoCare role, and can be removed at any time.

## Walkthrough

1. **Add the organisation** under **Admin → NGOs and members → Add NGO**. Approve it now, or save it as waiting for approval. A waiting organisation is private, but you can already invite its managers.
2. **Add a manager** by exact email address, in the same form or later on the organisation's page.
   - If the address already has an account, access starts at once and the password stays the same.
   - If not, you get a private setup link. Nothing is emailed: pass it on yourself. It works once, for that address only, for 72 hours. The manager chooses their own password.
   - Only a hash of the link is stored, so it cannot be shown again. **New link** replaces a lost one and cancels the old one. **Cancel** stops it.
3. **Publish a campaign** in the NGO workspace. There are 12 categories: blood donation, beach and community clean-up, plastic and recycling, clothing and food aid, plantation and tree distribution, water harvesting, education and training, health and wellness, awareness, competition, donation drive, and other. The guidance question changes with the category. Drafts stay private.
4. **Visitors** find campaigns at `/campaigns`, by category, city, words or date. `/competitions`, `/donation-drives` and their older links still work. The page of an open campaign checks for new updates every 30 seconds.
5. Managers can post live text and optional JPG/PNG/WebP photos (maximum 4 MB) and attest they have permission to publish the image. The same configured Supabase Storage/Cloudinary integration used by the existing gallery handles photos. The local upload driver is only for development; hosted photo uploads require configured storage.
6. When the programme is over, a manager marks it complete and requests a participation certificate for an already registered account using its email, confirming the user actually took part. The administrator reviews requests at **Admin → NGO certificates**, approves or revokes them. The participant downloads the approved PDF from **My NGO certificates**. Managers cannot approve their own requests. Attendance attestation is manual; no unsupported impact or financial figures are added automatically.
7. Deactivating an NGO hides its programmes and suspends manager access. Revoking a membership immediately blocks that user from modifying the NGO's records. Cancelled public programmes show a clear cancellation notice.

## Before you give access

EcoCare does not verify email addresses at sign-up. If the address you type already has an account, check that it belongs to the right person before you give it access.

## Security and verification

All NGO tables, including `invitations`, have RLS enabled with no public policies. The application's server-side session enforces membership for every NGO mutation, and public queries filter out drafts and inactive NGOs. User-supplied NGO IDs do not authorize access. Certificates are only downloadable by the approved recipient or a super administrator. A posted image is intentionally public (the API asks for consent), so never include private medical, contact, or identity information.

Use a disposable database and a local server with `UPLOAD_DRIVER=local`:

```bash
npm run setup
npm run dev
# In another terminal with the same DATABASE_URL:
npm run test:ngo
npm run test:campaigns
```

The tests create fictional records only; do not run against production.
