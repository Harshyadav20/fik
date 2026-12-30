import { PDFDocument, StandardFonts, rgb, degrees, type PDFFont, type PDFPage } from "pdf-lib";
import { SITE_NAME, SITE_SUBTITLE, TAGLINE } from "./constants";
import { formatDate, formatLongDate } from "./time";

export type CertificateRecord = {
  number: string;
  recipientName: string;
  eventTitle: string;
  eventDate: Date;
  approvedAt: Date | null;
};

export type CertificateVariant = "event" | "ngo";
type CertificateOptions = { variant?: CertificateVariant; sample?: boolean };

const W = 842, H = 595; // A4 landscape, PDF points
const INK = rgb(23/255, 43/255, 54/255);
const TEAL = rgb(12/255, 101/255, 91/255);
const GOLD = rgb(188/255, 149/255, 78/255);
const PALE = rgb(248/255, 247/255, 242/255);
const LINE = rgb(220/255, 223/255, 213/255);
const MUTED = rgb(92/255, 110/255, 114/255);

function printable(text: string, font: PDFFont) {
  const supported = new Set(font.getCharacterSet());
  return [...text.normalize("NFC")].map(ch => supported.has(ch.codePointAt(0)!) ? ch : "?").join("");
}

/** One line scales to fit without clipping, even for long names or event titles. */
function drawFitted(page: PDFPage, text: string, font: PDFFont, size: number, maxWidth: number, y: number, color = INK, left?: number) {
  let value = printable(text, font);
  let fontSize = size;
  while (fontSize > 8 && font.widthOfTextAtSize(value, fontSize) > maxWidth) fontSize -= 0.5;
  if (font.widthOfTextAtSize(value, fontSize) > maxWidth) {
    while (value.length > 1 && font.widthOfTextAtSize(value + "...", fontSize) > maxWidth) value = value.slice(0,-1);
    value = value.trimEnd() + "...";
  }
  const width = font.widthOfTextAtSize(value,fontSize);
  page.drawText(value,{x:left ?? (W-width)/2,y,size:fontSize,font,color});
}

function seal(page: PDFPage, x: number, y: number) {
  page.drawCircle({x,y,size:23,color:TEAL});
  page.drawCircle({x,y,size:19,borderColor:GOLD,borderWidth:0.9});
  // Deliberately botanical geometry, not a fake institutional seal or signature.
  page.drawLine({start:{x,y:y-12},end:{x:x+1,y:y+9},thickness:1.35,color:PALE});
  page.drawEllipse({x:x-5,y:y+1,xScale:3.9,yScale:9,rotate:degrees(40),color:PALE});
  page.drawEllipse({x:x+6,y:y+4,xScale:4.2,yScale:8.2,rotate:degrees(-35),color:GOLD});
}

function corner(page: PDFPage,x:number,y:number,horizontal:number,vertical:number) {
  page.drawLine({start:{x,y},end:{x:x+45*horizontal,y},thickness:2.3,color:GOLD});
  page.drawLine({start:{x,y},end:{x,y:y+45*vertical},thickness:2.3,color:GOLD});
  page.drawLine({start:{x:x+7*horizontal,y:y+7*vertical},end:{x:x+26*horizontal,y:y+7*vertical},thickness:0.8,color:TEAL});
  page.drawLine({start:{x:x+7*horizontal,y:y+7*vertical},end:{x:x+7*horizontal,y:y+26*vertical},thickness:0.8,color:TEAL});
}

/** Reusable artwork. Production callers supply a stored, approved certificate record.
 * The sample flag is reserved for the authenticated administrator's non-valid proof.
 */
export async function renderParticipationCertificate(cert:CertificateRecord,{variant="event",sample=false}:CertificateOptions={}) {
  const doc=await PDFDocument.create();
  doc.setTitle(sample ? "EcoCare Mission certificate template proof - not valid" : `Certificate ${cert.number}`);
  doc.setAuthor(SITE_NAME);
  doc.setSubject(sample?"SAMPLE ONLY - not a participation credential":"EcoCare Mission approved participation record");
  const page=doc.addPage([W,H]);
  const serif=await doc.embedFont(StandardFonts.TimesRomanBold);
  const italics=await doc.embedFont(StandardFonts.TimesRomanItalic);
  const sans=await doc.embedFont(StandardFonts.Helvetica);
  const bold=await doc.embedFont(StandardFonts.HelveticaBold);

  page.drawRectangle({x:0,y:0,width:W,height:H,color:PALE});
  page.drawRectangle({x:20,y:20,width:W-40,height:H-40,borderWidth:2.1,borderColor:TEAL});
  page.drawRectangle({x:31,y:31,width:W-62,height:H-62,borderWidth:0.65,borderColor:GOLD});
  for(const [x,y,hs,vs] of [[31,31,1,1],[W-31,31,-1,1],[31,H-31,1,-1],[W-31,H-31,-1,-1]]) corner(page,x,y,hs,vs);

  seal(page,W/2,526);
  drawFitted(page,SITE_NAME,bold,17,500,482,INK);
  drawFitted(page,SITE_SUBTITLE,sans,10,620,466,MUTED);
  page.drawLine({start:{x:298,y:448},end:{x:544,y:448},thickness:0.8,color:GOLD});

  drawFitted(page,variant==="ngo"?"PARTNER NGO PROGRAMME":"COMMUNITY SERVICE & ENVIRONMENTAL ACTION",bold,9,750,429,TEAL);
  drawFitted(page,"Certificate of Participation",serif,37,720,386,INK);
  drawFitted(page,"Proudly presented to",sans,12.5,700,350,MUTED);
  drawFitted(page,cert.recipientName,serif,41,700,303,TEAL);
  page.drawLine({start:{x:222,y:288},end:{x:620,y:288},thickness:0.6,color:GOLD});
  drawFitted(page,"In recognition of participation in",sans,13,700,264,MUTED);
  drawFitted(page,cert.eventTitle,bold,23,708,230,INK);
  drawFitted(page,`Held on ${formatLongDate(cert.eventDate)}`,sans,12,720,207,MUTED);
  drawFitted(page,TAGLINE,italics,15,690,168,TEAL);

  if(sample) {
    // This preview cannot be confused with a credential, including when printed.
    const watermark="SAMPLE - NOT VALID";
    const width=bold.widthOfTextAtSize(watermark,36);
    page.drawText(watermark,{x:(W-width)/2,y:119,size:36,font:bold,color:rgb(.65,.28,.19),opacity:.22});
    drawFitted(page,"Template preview only - no certificate has been issued.",bold,11,720,83,rgb(.65,.28,.19));
  } else {
    drawFitted(page,"Approved participation record",bold,11,650,121,TEAL);
    drawFitted(page,"Control number and issue date identify this certificate in EcoCare Mission.",sans,9.5,690,104,MUTED);
  }

  page.drawLine({start:{x:61,y:72},end:{x:W-61,y:72},thickness:0.7,color:LINE});
  drawFitted(page,sample?"Certificate number: SAMPLE (not issued)":`Certificate number: ${cert.number}`,sans,9.5,475,54,MUTED,61);
  if(!sample && cert.approvedAt) {
    const issued=printable(`Issued ${formatDate(cert.approvedAt)}`,sans);
    const width=sans.widthOfTextAtSize(issued,9.5);
    page.drawText(issued,{x:W-61-width,y:54,size:9.5,font:sans,color:MUTED});
  } else if(sample) {
    const text="SAMPLE ONLY";
    page.drawText(text,{x:W-61-bold.widthOfTextAtSize(text,9.5),y:54,size:9.5,font:bold,color:TEAL});
  }

  return doc.save();
}
