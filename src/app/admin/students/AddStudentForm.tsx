'use client';

import { useState } from 'react';
import { Check, Copy, ImageIcon, LoaderCircle, RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Field, inputClass } from '@/components/admin/ui';
import SubmitButton from '@/components/admin/submit-button';
import AccessPicker, { type AccessGroup } from './AccessPicker';
import { createStudent, getPaymentProofUploadUrl } from './actions';
import type { Batch } from '@/lib/student-management';
import { ENROLLMENT_PLANS, type EnrollmentPlanId } from '@/lib/enrollment-plans';

function randomPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

export default function AddStudentForm({
  organizations,
  accessGroups,
  batches,
}: {
  organizations: { id: string; name: string }[];
  accessGroups: AccessGroup[];
  batches: Batch[];
}) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [paymentProofKey, setPaymentProofKey] = useState('');
  const [paymentProofName, setPaymentProofName] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [enrollmentPlan, setEnrollmentPlan] = useState<EnrollmentPlanId>('workbook');
  const [initialPayment, setInitialPayment] = useState('0');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const plan = ENROLLMENT_PLANS[enrollmentPlan];

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handlePaymentProofChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setUploadError('Upload a PNG, JPG or WEBP screenshot.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('The screenshot must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }

    setUploadingProof(true);
    setUploadError('');
    setPaymentProofKey('');
    setPaymentProofName(file.name);
    try {
      const { uploadUrl, key } = await getPaymentProofUploadUrl(file.name, file.type);
      const response = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });
      if (!response.ok) throw new Error(`Upload failed (${response.status}).`);
      setPaymentProofKey(key);
    } catch (cause) {
      setUploadError(cause instanceof Error ? cause.message : 'Could not upload the screenshot.');
    } finally {
      setUploadingProof(false);
    }
  }

  async function handleAction(formData: FormData) {
    setError('');
    try {
      const { uid } = await createStudent(formData);
      router.push(`/admin/students/${encodeURIComponent(uid)}/invoice?autoprint=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create student');
    }
  }

  async function copyPassword() {
    if (!password) return;
    await navigator.clipboard.writeText(password);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <form action={handleAction} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" htmlFor="firstName">
          <input id="firstName" name="firstName" required autoComplete="given-name" className={inputClass} />
        </Field>
        <Field label="Last name" htmlFor="lastName">
          <input id="lastName" name="lastName" required autoComplete="family-name" className={inputClass} />
        </Field>
        <Field label="Username" htmlFor="username" hint="What the student types to log in.">
          <input id="username" name="username" required autoComplete="off" placeholder="e.g. arjun.k" className={inputClass} />
        </Field>

        <Field label="Email" htmlFor="email" hint="Used to send the one-time login code.">
          <input id="email" name="email" type="email" required autoComplete="off" placeholder="e.g. arjun@example.com" className={inputClass} />
        </Field>
        <Field label="Phone" htmlFor="phone">
          <input id="phone" name="phone" type="tel" autoComplete="tel" className={inputClass} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Course" htmlFor="course">
          <input id="course" name="course" required placeholder="e.g. IELTS Academic" className={inputClass} />
        </Field>
        <Field label="Batch" htmlFor="batchId">
          <select id="batchId" name="batchId" defaultValue="" className={inputClass}>
            <option value="">No batch</option>
            {batches.filter((batch) => batch.status === 'active').map((batch) => (
              <option key={batch.id} value={batch.id}>{batch.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Enrollment date" htmlFor="enrollmentDate">
          <input id="enrollmentDate" name="enrollmentDate" type="date" className={inputClass} />
        </Field>
        <Field label="Enrollment plan" htmlFor="enrollmentPlan">
          <select
            id="enrollmentPlan"
            name="enrollmentPlan"
            value={enrollmentPlan}
            onChange={(e) => {
              const nextPlan = e.target.value as EnrollmentPlanId;
              setEnrollmentPlan(nextPlan);
              setInitialPayment((current) =>
                String(Math.min(Number(current) || 0, ENROLLMENT_PLANS[nextPlan].price)),
              );
            }}
            className={inputClass}
          >
            {Object.entries(ENROLLMENT_PLANS).map(([id, option]) => (
              <option key={id} value={id}>
                {option.label} — ₹{option.price.toLocaleString('en-IN')} / {option.accessDuration}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Total fees" htmlFor="totalFees">
          <input
            id="totalFees"
            type="text"
            readOnly
            value={`₹${plan.price.toLocaleString('en-IN')}`}
            className={`${inputClass} bg-muted`}
          />
        </Field>
        <input type="hidden" name="totalFees" value={plan.price} />
        <Field label="Fees paid" htmlFor="initialPayment" hint="Enter the amount received so far.">
          <input
            id="initialPayment"
            name="initialPayment"
            type="number"
            min="0"
            max={plan.price}
            step="0.01"
            value={initialPayment}
            onChange={(e) => setInitialPayment(e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      <input type="hidden" name="paymentProofKey" value={paymentProofKey} />
      <div>
        <Field label="Payment screenshot" htmlFor="payment-proof" hint="PNG, JPG or WEBP · maximum 5 MB">
          <label
            htmlFor="payment-proof"
            className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed p-4 transition-colors hover:bg-muted/50 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/40"
          >
            {uploadingProof ? (
              <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden />
            ) : (
              <ImageIcon className="size-5" aria-hidden />
            )}
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">
                {uploadingProof ? 'Uploading screenshot…' : paymentProofKey ? paymentProofName : 'Choose payment screenshot'}
              </span>
              <span className="block text-xs text-muted-foreground">
                {paymentProofKey ? 'Uploaded successfully' : 'A screenshot is required when fees paid is greater than 0.'}
              </span>
            </span>
            <input
              id="payment-proof"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handlePaymentProofChange}
              disabled={uploadingProof}
              className="sr-only"
            />
          </label>
        </Field>
        {uploadError && <p role="alert" className="mt-2 text-sm text-destructive">{uploadError}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Payment method" htmlFor="initialPaymentMethod">
          <select id="initialPaymentMethod" name="initialPaymentMethod" defaultValue="Online" className={inputClass}>
            {['Cash', 'Bank transfer', 'Card', 'Online', 'Other'].map((method) => (
              <option key={method} value={method}>{method}</option>
            ))}
          </select>
        </Field>
        <Field label="Payment date" htmlFor="initialPaymentDate">
          <input
            id="initialPaymentDate"
            name="initialPaymentDate"
            type="date"
            defaultValue={new Date().toISOString().slice(0, 10)}
            className={inputClass}
          />
        </Field>
      </div>

      <Field label="Institute" htmlFor="organizationId" hint="Optional. Shows that institute's logo on the student's dashboard.">
        <select id="organizationId" name="organizationId" defaultValue="" className={inputClass}>
          <option value="">No institute</option>
          {organizations.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Password" htmlFor="password" hint="At least 8 characters. Share this with the student.">
        <div className="flex gap-2">
          <input
            id="password"
            name="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="off"
            placeholder="Set or generate a password"
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => setPassword(randomPassword())}
            aria-label="Generate password"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-background text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            <RefreshCw className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={copyPassword}
            disabled={!password}
            aria-label="Copy password"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-background text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-40"
          >
            {copied ? <Check className="size-4 text-emerald-500" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          </button>
        </div>
      </Field>

      <div>
        <p className="mb-1.5 text-sm font-medium">Course access</p>
        <p className="mb-2.5 text-xs text-muted-foreground">
          Optional. The student only sees what is ticked here. You can change this later from the Students table.
        </p>
        <div className="max-h-64 overflow-y-auto rounded-lg border p-3.5">
          <AccessPicker groups={accessGroups} selected={selected} onToggle={toggle} />
        </div>
        {[...selected].map((id) => (
          <input key={id} type="hidden" name="courseIds" value={id} />
        ))}
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex justify-end border-t pt-5">
        <SubmitButton pendingLabel="Creating…" disabled={uploadingProof || (Number(initialPayment) > 0 && !paymentProofKey)}>
          Create student
        </SubmitButton>
      </div>
    </form>
  );
}