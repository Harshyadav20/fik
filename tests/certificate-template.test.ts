import test from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { renderParticipationCertificate, type CertificateRecord } from "../src/lib/certificate-template";

const record: CertificateRecord = {
  number: "ECM-2026-EXAMPLE",
  recipientName: "Aditi Sharma",
  eventTitle: "Community coastal restoration and volunteering programme",
  eventDate: new Date("2026-12-29T05:00:00Z"),
  approvedAt: new Date("2026-12-30T05:00:00Z"),
};

test("event and NGO certificates render a reusable single-page landscape PDF", async () => {
  for (const variant of ["event", "ngo"] as const) {
    const bytes = await renderParticipationCertificate(record, { variant });
    assert.equal(Buffer.from(bytes.subarray(0, 4)).toString(), "%PDF");
    const pdf = await PDFDocument.load(bytes);
    assert.equal(pdf.getPageCount(), 1);
    assert.deepEqual(pdf.getPage(0).getSize(), { width: 842, height: 595 });
    assert.equal(pdf.getTitle(), `Certificate ${record.number}`);
  }
});

test("sample proof is explicitly non-valid and does not need an approved certificate", async () => {
  const bytes = await renderParticipationCertificate({ ...record, approvedAt: null }, { sample: true });
  const pdf = await PDFDocument.load(bytes);
  assert.match(pdf.getSubject() ?? "", /SAMPLE ONLY/);
  assert.match(pdf.getTitle() ?? "", /not valid/);
});

test("long recipient and programme names fit safely without generator errors", async () => {
  const bytes = await renderParticipationCertificate({
    ...record,
    recipientName: "A very long example recipient name with testing text ".repeat(7),
    eventTitle: "A very long programme title for testing overflow ".repeat(10),
  });
  assert.equal((await PDFDocument.load(bytes)).getPageCount(), 1);
});
