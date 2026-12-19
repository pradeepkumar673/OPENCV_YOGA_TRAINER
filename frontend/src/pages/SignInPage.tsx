import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Languages, LogOut, Trash2 } from 'lucide-react';
import { z } from 'zod';
import { getSupabaseBrowserClient } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { type UiLanguage } from '../theme/yogaCopy';
import { Alert, Button, Dialog, Input, PasswordInput, Tabs } from '../components/ui';

const SignInSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

const SignUpSchema = SignInSchema.extend({
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters.').max(100),
});

const ResetSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
});

type SignInValues = z.infer<typeof SignInSchema>;
type SignUpValues = z.infer<typeof SignUpSchema>;
type ResetValues = z.infer<typeof ResetSchema>;

export function SignInPage({
  language,
  onToggleLanguage,
}: {
  language: UiLanguage;
  onToggleLanguage: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { fromPath?: string } | null)?.fromPath || '/onboarding';

  const {
    status,
    user,
    error,
    notice,
    supabaseConfigured,
    signIn,
    signUp,
    signOut,
    deleteAccount,
  } = useAuthStore();

  const [submitting, setSubmitting] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const signInForm = useForm<SignInValues>({
    resolver: zodResolver(SignInSchema),
    defaultValues: { email: '', password: '' },
  });

  const signUpForm = useForm<SignUpValues>({
    resolver: zodResolver(SignUpSchema),
    defaultValues: { displayName: '', email: '', password: '' },
  });

  const resetForm = useForm<ResetValues>({
    resolver: zodResolver(ResetSchema),
    defaultValues: { email: '' },
  });

  async function onSignInSubmit(values: SignInValues) {
    setSubmitting(true);
    const ok = await signIn(values.email, values.password);
    setSubmitting(false);
    if (ok) {
      navigate(fromPath, { replace: true });
    }
  }

  async function onSignUpSubmit(values: SignUpValues) {
    setSubmitting(true);
    const ok = await signUp(values.email, values.password, values.displayName);
    setSubmitting(false);
    if (ok && useAuthStore.getState().status === 'authenticated') {
      navigate('/onboarding', { replace: true });
    }
  }

  async function onResetSubmit(values: ResetValues) {
    setResetMessage(null);
    setResetError(null);
    const client = getSupabaseBrowserClient();
    if (!client) {
      setResetMessage(
        'If an account exists for that email, reset instructions will be dispatched once Supabase Auth is connected.'
      );
      return;
    }
    setSubmitting(true);
    const { error: resetErr } = await client.auth.resetPasswordForEmail(values.email, {
      redirectTo: `${window.location.origin}/sign-in`,
    });
    setSubmitting(false);
    if (resetErr) {
      setResetError(resetErr.message);
      return;
    }
    setResetMessage(`Password reset instructions have been sent to ${values.email}.`);
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#F7F8F5] text-[#202824] lg:grid-cols-12">
      {/* Left Studio Image Column */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#151D19] p-10 text-[#F7F8F5] lg:col-span-5 lg:flex xl:col-span-6">
        <img
          src="/images/auth_calm_yoga.jpg"
          alt="Calm sunlit yoga studio space"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#151D19] via-[#151D19]/40 to-transparent"
        />

        <Link to="/" className="relative z-10 inline-flex w-fit items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#315C47] text-white">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              accessibility_new
            </span>
          </span>
          <span className="font-title text-base font-semibold">SanaMotion AI</span>
        </Link>

        <div className="relative z-10 max-w-md space-y-2.5">
          <h2 className="font-headline text-2xl leading-snug font-semibold">
            Evidence-informed yoga therapy, guided privately in your space.
          </h2>
          <p className="text-sm leading-relaxed text-[#F7F8F5]/80">
            All computer-vision skeletal tracking executes locally in your browser. Zero video
            frames leave your device.
          </p>
        </div>
      </aside>

      {/* Right Authentication Form Column */}
      <main
        id="main-content"
        className="flex items-center justify-center p-6 sm:p-10 lg:col-span-7 xl:col-span-6"
      >
        <div className="flex w-full max-w-md flex-col gap-6">
          <div className="flex items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-2 lg:hidden">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#315C47] text-white">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  accessibility_new
                </span>
              </span>
              <span className="font-title text-base font-semibold text-[#202824]">
                SanaMotion AI
              </span>
            </Link>

            <button
              type="button"
              onClick={onToggleLanguage}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DE] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#202824] transition hover:bg-[#EFEFEB]"
            >
              <Languages className="h-3.5 w-3.5 text-[#315C47]" aria-hidden="true" />
              <span>{language === 'en' ? 'EN / தமிழ்' : 'தமிழ் / EN'}</span>
            </button>
          </div>

          {!supabaseConfigured && (
            <Alert variant="warning" title="Supabase Auth Credentials Not Configured">
              Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to{' '}
              <code>.env</code> to enable live authentication.
            </Alert>
          )}

          {status === 'expired' && (
            <Alert variant="error" title="Session Expired">
              Your authentication session expired. Please sign in again to resume safely.
            </Alert>
          )}

          {error && status !== 'expired' && (
            <Alert variant="error" title="Authentication Notice">
              {error}
            </Alert>
          )}

          {notice && (
            <Alert variant="success" title="Status Update">
              {notice}
            </Alert>
          )}

          {status === 'authenticated' && user ? (
            <div className="space-y-5 rounded-xl border border-[#DCE5DE] bg-[#FFFFFF] p-6 sm:p-8">
              <div>
                <h1 className="font-headline text-2xl font-semibold text-[#202824]">
                  Signed in to SanaMotion AI
                </h1>
                <p className="mt-1 text-sm text-[#58605B]">
                  Active account:{' '}
                  <strong className="text-[#202824]">{user.email ?? user.id}</strong>
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  to="/dashboard"
                  className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[#315C47] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1B382A]"
                >
                  Open Dashboard
                </Link>
                <Link
                  to="/onboarding"
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#DCE5DE] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#202824] transition hover:bg-[#EFEFEB]"
                >
                  Review Assessment
                </Link>
                <Button variant="outline" leftIcon={LogOut} onClick={() => void signOut()}>
                  Sign Out
                </Button>
              </div>

              <div className="border-t border-[#DCE5DE] pt-4">
                <Button
                  variant="destructive"
                  size="sm"
                  leftIcon={Trash2}
                  onClick={() => setDeleteDialogOpen(true)}
                >
                  Delete Account Data
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#DCE5DE] bg-[#FFFFFF] p-6 sm:p-8">
              <div className="mb-5">
                <h1 className="font-headline text-2xl font-semibold text-[#202824]">
                  Welcome to SanaMotion AI
                </h1>
                <p className="mt-1 text-sm text-[#58605B]">
                  Sign in or create an account to save health assessments and session trends
                  securely.
                </p>
              </div>

              <Tabs
                tabs={[
                  {
                    id: 'signin',
                    label: 'Sign In',
                    content: (
                      <form
                        onSubmit={signInForm.handleSubmit(onSignInSubmit)}
                        noValidate
                        className="space-y-4"
                      >
                        <Input
                          label="Email Address"
                          type="email"
                          autoComplete="email"
                          placeholder="maya.lin@example.org"
                          error={signInForm.formState.errors.email?.message}
                          {...signInForm.register('email')}
                        />
                        <PasswordInput
                          label="Password"
                          autoComplete="current-password"
                          error={signInForm.formState.errors.password?.message}
                          {...signInForm.register('password')}
                        />
                        <Button type="submit" loading={submitting} className="w-full">
                          Sign In
                        </Button>
                      </form>
                    ),
                  },
                  {
                    id: 'signup',
                    label: 'Create Account',
                    content: (
                      <form
                        onSubmit={signUpForm.handleSubmit(onSignUpSubmit)}
                        noValidate
                        className="space-y-4"
                      >
                        <Input
                          label="Full Name"
                          placeholder="Maya Lin"
                          error={signUpForm.formState.errors.displayName?.message}
                          {...signUpForm.register('displayName')}
                        />
                        <Input
                          label="Email Address"
                          type="email"
                          autoComplete="email"
                          placeholder="maya.lin@example.org"
                          error={signUpForm.formState.errors.email?.message}
                          {...signUpForm.register('email')}
                        />
                        <PasswordInput
                          label="Create Password"
                          autoComplete="new-password"
                          error={signUpForm.formState.errors.password?.message}
                          {...signUpForm.register('password')}
                        />
                        <Button type="submit" loading={submitting} className="w-full">
                          Create Account
                        </Button>
                      </form>
                    ),
                  },
                  {
                    id: 'reset',
                    label: 'Reset',
                    content: (
                      <form
                        onSubmit={resetForm.handleSubmit(onResetSubmit)}
                        noValidate
                        className="space-y-4"
                      >
                        <p className="text-sm text-[#58605B]">
                          Enter your registered email address and we will send password reset
                          instructions.
                        </p>
                        {resetMessage && (
                          <Alert variant="success" title="Reset Link Dispatched">
                            {resetMessage}
                          </Alert>
                        )}
                        {resetError && (
                          <Alert variant="error" title="Reset Error">
                            {resetError}
                          </Alert>
                        )}
                        <Input
                          label="Email Address"
                          type="email"
                          autoComplete="email"
                          placeholder="maya.lin@example.org"
                          error={resetForm.formState.errors.email?.message}
                          {...resetForm.register('email')}
                        />
                        <Button type="submit" loading={submitting} className="w-full">
                          Send Reset Link
                        </Button>
                      </form>
                    ),
                  },
                ]}
              />
            </div>
          )}

          <p className="text-center text-xs text-[#58605B]">
            Your health intake details are private and encrypted per authenticated account.
          </p>
        </div>
      </main>

      <Dialog
        open={deleteDialogOpen}
        heading="Confirm Account Deletion"
        description="This permanently removes your profile, health screening, plans, and session history from SanaMotion AI."
        confirmVariant="destructive"
        confirmLabel="Delete My Account"
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={() => {
          void deleteAccount();
        }}
      />
    </div>
  );
}
