import { notFound } from "next/navigation";
import Link from "next/link";

const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
const PAGES: Record<string, { title: string; body: (string | string[])[] }> = {
  about: { title: "About UNI LOOP", body: [
    "UNI LOOP is a marketplace built around campus life. Students and neighbours buy and sell textbooks, laptops, hostel essentials, bicycles and more — close to where they live and study.",
    "Anyone can browse. Students can verify their university identity to earn a Verified Student badge, which helps buyers and sellers trust each other.",
    "Our tagline says it best: Buy. Sell. Connect. Around your campus."] },
  "how-it-works": { title: "How it works", body: [
    ["1. Browse or search — filter by category, price, condition, university and distance-friendly location text.", "2. Chat with the seller or make an offer. Sellers can accept, reject or counter.", "3. Meet on campus in a public place, inspect the item, and pay in person.", "4. The seller confirms the sale in the app; both sides can then leave a review."],
    "Selling: create a listing with photos, a fair price and an honest description. Free listings are always available; optional paid boosts and featured placement are coming soon."] },
  safety: { title: "Safety & trust", body: [
    ["Meet in busy public campus areas — libraries, canteens, main gates.", "Inspect the item before paying. Never pay in advance or share OTPs, card numbers or UPI PINs.", "Look for the Verified Student badge — it means the seller submitted a university email and ID that our team reviewed.", "Report suspicious listings or users with the Report button; block anyone who makes you uncomfortable.", "Reviews are only possible after a completed transaction, so ratings reflect real deals."],
    "Prohibited items include weapons, drugs, counterfeit goods, stolen property and anything illegal under Indian law. Listings that break the rules are removed and accounts may be suspended."] },
  terms: { title: "Terms of use", body: [
    "These are placeholder terms for the UNI LOOP demo. Replace this page with terms drafted or reviewed by a qualified lawyer before launching publicly.",
    "Typical sections to cover: eligibility, account responsibilities, listing rules and prohibited items, fees (boosts / featured / Seller Pro), payments and refunds, user conduct, moderation and suspension, limitation of liability, governing law and dispute resolution."] },
  privacy: { title: "Privacy policy", body: [
    "This is a placeholder privacy policy. Replace it with a policy reviewed by a qualified professional before launch, reflecting India's Digital Personal Data Protection Act, 2023.",
    "What the app stores: account details, listings, messages, offers, reviews, and — for verification — a university email, student ID number and an optional ID document. Verification documents are stored privately and are visible only to you and UNI LOOP administrators."] },
  help: { title: "Help & FAQ", body: [
    ["Is UNI LOOP free? Browsing and listing are free.", "How do I get the Verified Student badge? Open your profile and submit your university email and student ID. Our team reviews requests.", "How do payments work? Item payments happen in person between buyer and seller. The app does not process item payments.", "I forgot my password. Use 'Forgot password' on the login page.", "How do offers work? Make an offer below the listed price; the seller can accept, reject or counter. Offers expire after 48 hours."]] },
  contact: { title: "Contact us", body: [CONTACT ? `Email us at ${CONTACT}.` : "Contact details haven't been configured yet. Set NEXT_PUBLIC_CONTACT_EMAIL in your environment to show your support email here.", "To report a listing or a user, please use the Report button on the listing or in the chat — it goes straight to our moderators."] },
};

export function generateStaticParams() { return Object.keys(PAGES).map(page => ({ page })); }
export const dynamicParams = false;

export default function InfoPage({ params }: { params: { page: string } }) {
  const p = PAGES[params.page];
  if (!p) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-6">
      <h1 className="font-display text-3xl font-semibold text-ink">{p.title}</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-ink/70">
        {p.body.map((b, i) => Array.isArray(b) ? <ul key={i} className="list-disc space-y-2 pl-5">{b.map(x => <li key={x}>{x}</li>)}</ul> : <p key={i}>{b}</p>)}
      </div>
      <p className="mt-10 text-sm"><Link href="/" className="font-medium text-navy">← Back to home</Link></p>
    </div>
  );
}
