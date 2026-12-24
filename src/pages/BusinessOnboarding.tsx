import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, LoaderCircle, UserPlus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export default function BusinessOnboarding() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('Other');
  const [plan, setPlan] = useState('starter');
  const [amountPaid, setAmountPaid] = useState('25');
  const [paidAt, setPaidAt] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState('cash');

  useEffect(() => {
    let active = true;
    const check = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate('/login', { replace: true }); return; }
      const { data, error: checkError } = await supabase.rpc('is_platform_admin');
      if (!active) return;
      setAllowed(!checkError && Boolean(data));
      setReady(true);
    };
    void check();
    return () => { active = false; };
  }, [navigate]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    const { data, error: invokeError } = await supabase.functions.invoke('admin-onboard-business', {
      body: {
        name: name.trim(), slug: slug.trim(), email: email.trim(), category,
        phone: new FormData(event.currentTarget).get('phone'),
        address: new FormData(event.currentTarget).get('address'),
        plan, amountPaid: Number(amountPaid), paidAt: new Date(`${paidAt}T12:00:00`).toISOString(), paymentMethod,
      },
    });
    setBusy(false);
    if (invokeError || data?.error) {
      setError(data?.error || invokeError?.message || 'Could not finish onboarding.');
      return;
    }
    setSuccess(`Workspace created and an invitation sent to ${data.invitedEmail}.`);
    setName(''); setSlug(''); setSlugEdited(false); setEmail('');
  };

  if (!ready) return <div className="loading-screen"><LoaderCircle className="spin"/><span>Checking administrator access…</span></div>;
  if (!allowed) return <main className="platform-denied"><span><Building2 size={23}/></span><h1>Platform owner access only</h1><p>This account is not authorized to onboard businesses.</p><Link className="button-outline" to="/dashboard">Go to my dashboard <ArrowRight size={15}/></Link></main>;

  return <main className="platform-admin min-h-screen">
    <header className="platform-top"><Link to="/platform-admin" className="brand"><span className="brand-icon"><Building2 size={18}/></span><span>bookly<span className="brand-dot">.</span></span></Link><Link to="/platform-admin" className="button-outline"><ArrowLeft size={15}/> Admin overview</Link></header>
    <div className="platform-content max-w-3xl">
      <div className="platform-heading"><div><div className="section-kicker">IN-PERSON SETUP</div><h1>Welcome a new business</h1><p>Create their workspace together and record the payment you collected.</p></div><span className="platform-live"><UserPlus size={15}/> Owner invitation</span></div>
      <form onSubmit={submit} className="dash-card business-settings grid gap-5 rounded-3xl p-6 md:p-8">
        <div className="card-heading"><div><h2>Business and owner</h2><p>The owner receives an email to set their own password.</p></div></div>
        <label>Business name<input required maxLength={120} value={name} onChange={event => { const value = event.target.value; setName(value); if (!slugEdited) setSlug(value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')); }} placeholder="Studio Amine"/></label>
        <label>Booking page address<div className="slug-input"><span>bookly.tn/business/</span><input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={event => { setSlugEdited(true); setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')); }} placeholder="studio-amine"/></div></label>
        <label>Owner email<input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="owner@example.com"/></label>
        <div className="form-two"><label>Business type<select value={category} onChange={event => setCategory(event.target.value)}><option>Other</option><option>Barbershop</option><option>Hair salon</option><option>Beauty salon</option><option>Gym & fitness</option><option>Wellness</option></select></label><label>Phone<input name="phone" type="tel" placeholder="+216 …"/></label></div>
        <label>Address<input name="address" placeholder="Tunis, Tunisia"/></label>
        <div className="border-t border-slate-200 pt-5"><div className="card-heading"><div><h2>Payment collected</h2><p>Bookly records this as an in-person payment, not a card charge.</p></div></div></div>
        <div className="form-two"><label>Plan<select value={plan} onChange={event => { setPlan(event.target.value); if (event.target.value === 'pro' && amountPaid === '25') setAmountPaid('40'); if (event.target.value === 'starter' && amountPaid === '40') setAmountPaid('25'); }}><option value="starter">Starter — 25 TND / month</option><option value="pro">Pro — 40 TND / month</option></select></label><label>Amount received (TND)<input required type="number" min="0" step="0.01" value={amountPaid} onChange={event => setAmountPaid(event.target.value)}/></label></div>
        <div className="form-two"><label>Payment method<select value={paymentMethod} onChange={event => setPaymentMethod(event.target.value)}><option value="cash">Cash</option><option value="bank transfer">Bank transfer</option><option value="other">Other</option></select></label><label>Date received<input required type="date" value={paidAt} onChange={event => setPaidAt(event.target.value)}/></label></div>
        {error && <div role="alert" className="form-error">{error}</div>}
        {success && <div role="status" className="form-success flex items-center gap-2"><CheckCircle2 size={17}/>{success}</div>}
        <button disabled={busy} className="button-primary auth-submit">{busy ? <><LoaderCircle size={16} className="spin"/> Creating workspace…</> : <>Create workspace &amp; invite owner <ArrowRight size={16}/></>}</button>
      </form>
      <p className="platform-footnote">No card is charged here. Keep the payment receipt separately; Bookly records the amount, date, and method you enter.</p>
    </div>
  </main>;
}
