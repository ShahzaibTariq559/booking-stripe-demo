import { ContactForm } from "@/components/ContactForm";

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Contact us</h1>
        <p className="mt-2 text-slate-600">
          Send a message and we’ll follow up. Your details are stored securely and synced to
          our CRM.
        </p>
      </div>
      <ContactForm />
    </div>
  );
}
