import {
  Phone,
  Mail,
  MapPin,
  MessageSquare,
  HelpCircle,
  ShieldCheck,
  Clock3,
  FileText,
} from "lucide-react";
import NoticeBar from "../components/layout/NoticeBar";
import Header from "../components/layout/Header";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";

const faqs = [
  {
    q: "How do I upload land documents?",
    a: "Go to the Upload Land page, fill in the form, and attach your documents in PDF or image format.",
  },
  {
    q: "How can I check verification status?",
    a: "Open User Dashboard or Land Details page to see whether the record is pending, approved, or rejected.",
  },
  {
    q: "What happens after admin approval?",
    a: "The record is marked approved and a blockchain transaction hash is generated for proof.",
  },
  {
    q: "Where are documents stored?",
    a: "Documents are stored in cloud storage and linked to the verification request.",
  },
];

export default function HelpContact() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <NoticeBar />
      <Header />
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm uppercase tracking-[0.2em] text-slate-500">
            Help and Contact
          </p>
          <h2 className="mt-1 text-3xl font-bold tracking-tight">
            Support for TrueLand Portal
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Use this page to contact the office, find answers, and get help with verification-related issues.
          </p>
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold">Contact Information</h3>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <Phone className="h-4 w-4" />
                    Helpline
                  </div>
                  <p className="mt-2 text-sm text-slate-600">1800-000-000</p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <Mail className="h-4 w-4" />
                    Email
                  </div>
                  <p className="mt-2 text-sm text-slate-600">support@landportal.gov</p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <MapPin className="h-4 w-4" />
                    Office Address
                  </div>
                  <p className="mt-2 text-sm text-slate-600">
                    Land Records Department, District Collector Office
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <Clock3 className="h-4 w-4" />
                    Office Hours
                  </div>
                  <p className="mt-2 text-sm text-slate-600">Mon–Fri, 10:00 AM – 5:00 PM</p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold">Frequently Asked Questions</h3>

              <div className="mt-5 space-y-4">
                {faqs.map((item) => (
                  <div key={item.q} className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex items-start gap-2">
                      <HelpCircle className="mt-0.5 h-4 w-4 text-slate-500" />
                      <div>
                        <p className="text-sm font-medium text-slate-900">{item.q}</p>
                        <p className="mt-2 text-sm leading-6 text-slate-600">{item.a}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold">Submit a Support Request</h3>

              <form className="mt-5 space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="Enter your name"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Email
                  </label>
                  <input
                    type="email"
                    placeholder="Enter email"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Issue Type
                  </label>
                  <select className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none">
                    <option>Document Upload</option>
                    <option>Verification Status</option>
                    <option>Login Problem</option>
                    <option>Blockchain Record</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Describe your issue"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-2xl bg-slate-900 px-5 py-3 text-sm font-medium text-white"
                >
                  Submit Request
                </button>
              </form>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-white/10 p-3">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-slate-300">Official Support</p>
                  <h3 className="text-lg font-semibold">Secure Assistance</h3>
                </div>
              </div>

              <p className="mt-4 text-sm leading-6 text-slate-300">
                All requests are handled through official portal support channels and record tracking.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold">Important Notes</h3>
              <div className="mt-4 space-y-3 text-sm text-slate-600">
                <p className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-slate-500" />
                  Keep scanned documents clear and readable.
                </p>
                <p className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-slate-500" />
                  Mention your record ID when contacting support.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}