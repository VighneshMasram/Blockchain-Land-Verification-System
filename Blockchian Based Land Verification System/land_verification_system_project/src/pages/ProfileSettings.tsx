import { FormEvent, useEffect, useState } from "react";
import { Loader2, Save, UserRound } from "lucide-react";
import NoticeBar from "../components/layout/NoticeBar";
import Header from "../components/layout/Header";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { apiGet, apiPatch } from "../services/api";

type Profile = {
  full_name: string;
  email: string;
  phone: string;
};

export default function ProfileSettings() {
  const [profile, setProfile] = useState<Profile>({ full_name: "", email: "", phone: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    apiGet("/profile/me")
      .then((data: Profile) => setProfile(data))
      .catch(() => setMessage("Unable to load your profile."))
      .finally(() => setLoading(false));
  }, []);

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const result = await apiPatch("/profile/me", {
        full_name: profile.full_name,
        phone: profile.phone,
      });
      setProfile((current) => ({ ...current, full_name: result.full_name, phone: result.phone }));
      setMessage("Profile settings saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save profile settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <NoticeBar />
      <Header />
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="border-b border-slate-200 pb-6">
          <p className="text-sm uppercase tracking-[0.18em] text-slate-500">Account</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Profile Settings</h1>
        </section>
        {loading ? (
          <div className="mt-6 flex items-center gap-2 text-sm text-slate-600"><Loader2 className="h-4 w-4 animate-spin" />Loading profile…</div>
        ) : (
          <form onSubmit={saveProfile} className="mt-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
            <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-5">
              <span className="rounded-lg bg-emerald-50 p-2 text-emerald-800"><UserRound className="h-5 w-5" /></span>
              <div><h2 className="font-semibold">Personal details</h2><p className="text-sm text-slate-500">Update the contact details on your account.</p></div>
            </div>
            <label className="mb-4 block text-sm font-medium text-slate-700">
              Full name
              <input required value={profile.full_name} onChange={(event) => setProfile({ ...profile, full_name: event.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-emerald-700" />
            </label>
            <label className="mb-4 block text-sm font-medium text-slate-700">
              Email
              <input readOnly value={profile.email} className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 font-normal text-slate-500" />
            </label>
            <label className="mb-6 block text-sm font-medium text-slate-700">
              Phone
              <input required inputMode="tel" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-emerald-700" />
            </label>
            {message ? <p role="status" className="mb-4 text-sm text-slate-700">{message}</p> : null}
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save changes
            </button>
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
}