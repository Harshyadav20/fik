import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal";

export const metadata: Metadata = { title: "Terms and conditions" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms and conditions"
      intro="The rules for using this website and taking part in our events."
      sections={[
        ["Your account", ["Give accurate details, keep your password private and use only your own account. We may deactivate accounts that are misused."]],
        ["Events", [
          "Registering is a request. Your place is confirmed when a coordinator approves it. Please cancel early if you cannot come, so that someone else can.",
          "Dates and venues can change, and events can be cancelled because of weather, safety or low numbers. We will notify you in your dashboard.",
        ]],
        ["Taking part safely", [
          "Follow the coordinator's instructions, tell them about any condition that affects your safety, and take part within your own limits.",
          "Anyone under 18 needs the permission of a parent or guardian.",
        ]],
        ["Blood donation", ["Medical partners decide who can donate and are responsible for screening, collection and storage. Information on this website is general and is not medical advice."]],
        ["Donations of goods", ["Clothes and plastic given to us become ours to reuse, distribute or recycle. We may decline items that are unsafe or unusable."]],
        ["Certificates", ["Certificates confirm attendance at one event. They are not professional qualifications, and we may revoke one that was issued in error."]],
        ["Content", ["Text and images on this website belong to EcoCare Mission or are used with permission. Please ask before reusing them."]],
        ["Changes", ["We may update these terms. The version on this page is the one that applies."]],
      ]}
    />
  );
}
