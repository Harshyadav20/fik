# Certificate template and issue workflow

Both ordinary EcoCare events and partner NGO campaigns now use the same print-ready A4 landscape design, with a distinct programme label. The layout fills the recipient's registered name, stored event/campaign title and date, certificate number, and approval date. No signature or institutional accreditations are fabricated. A PDF is not proof that any external organisation accredited the participant.

## Preview the template

In **Admin → Certificates**, choose **Preview certificate template**. In **Admin → NGO certificates**, choose the same action for the partner-programme variant. These preview routes require a super administrator and produce a clearly marked **SAMPLE - NOT VALID** PDF using fictional information; viewing or saving a preview does not create a participant certificate.

## Issue real certificates

- **EcoCare event:** Sign in as admin, go to **Admin → Events → Create event** (`/admin/events/new`). Create and publish an event. Open the event from the list (`/admin/events/[id]`), review participant registrations and record attendance. Request/issue certificates only for attendees, then use **Admin → Certificates** (`/admin/certificates`) to approve or revoke requests.
- **Partner NGO campaign:** Open **Admin → NGOs** (`/admin/ngos`), create/approve the organisation and assign its manager. The manager signs in, opens **NGO workspace** (`/ngo/[id]`) and chooses **Create campaign**, filling in dates and location. Publish a draft when ready; open the campaign's management page (`/ngo/programme/[id]`) to post updates. After the activity ends, mark it completed and request participation certificates for registered people who actually took part.
- A super administrator reviews these NGO requests in **Admin → NGO certificates** (`/admin/ngo-certificates`).
- The recipient can download an approved certificate in **My certificates** or **My NGO certificates**. Only that recipient or a super administrator can access the individual approved PDF. Revocation prevents future downloads. Copies downloaded earlier cannot be recalled.

Templates currently use embedded PDF standard fonts; the existing printable-name guard remains in place for unsupported scripts.

## Test

```bash
node --import tsx --test tests/certificate-template.test.ts
```

The API suite includes a check that the template endpoints reject anonymous and non-admin requests and do not create certificate records.
