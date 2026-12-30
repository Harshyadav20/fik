import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="What we collect when you use this website, why we need it and who can see it."
      sections={[
        ["What we collect", [
          "Your account: name, email address, phone number and, if you add them, your city, address, emergency contact, skills and blood group.",
          "Your participation: volunteer applications, event registrations, attendance, hours and certificates.",
          "Donations and messages: the name, contact details and notes you enter in our forms.",
          "Technical data: your IP address is stored briefly to limit repeated sign-in and form attempts.",
          "NGO managers: the email address an admin invites, and which organisation it can manage. We store only a scrambled copy of each invitation link.",
        ]],
        ["Why we use it", [
          "We use this information to run events, confirm your place, contact you about an event or donation, issue certificates and count our results.",
          "We do not sell personal information, and we do not use advertising or analytics trackers.",
        ]],
        ["Health information", [
          "Blood group is optional. If you give it when registering for a blood donation camp, only that event's coordinator and our admins can see it. Medical screening is done by the medical partner, under its own privacy rules.",
        ]],
        ["Who can see it", [
          "Coordinators see the contact details of people registered for events they manage. Admins can see all records. Public pages show totals and event details, never your personal information. An event's page does show its coordinator's name.",
          "Partner NGO managers publish their own campaigns, updates and photos. They see the names on certificates they request, not your profile or event registrations.",
          "We use service providers to host the website, database, images and password emails. They process data only to provide those services.",
        ]],
        ["Photos", [
          "We may photograph or film events for the gallery. Tell the coordinator if you would rather not appear, or contact us to have a photo removed.",
        ]],
        ["Cookies", [
          "We set one cookie, and only when you sign in. It keeps you signed in for up to seven days and cannot be read by scripts.",
        ]],
        ["Your choices", [
          "You can edit your profile at any time. To get a copy of your data, correct it or have your account deleted, use the contact page.",
        ]],
      ]}
    />
  );
}
