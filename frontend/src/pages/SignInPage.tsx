import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, ShieldAlert, Trash2, UserPlus } from 'lucide-react';
import { z } from 'zod';
import { useAuthStore } from '../store/useAuthStore';
import { type UiLanguage } from '../theme/yogaCopy';
import { PageShell } from '../components/layout/PageShell';
import { Alert, Badge, Button, Dialog, Input, PasswordInput, Tabs } from '../components/ui';

const SignInSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

const SignUpSchema = SignInSchema.extend({
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters.').max(100),
});

type SignInValues = z.infer<typeof SignInSchema>;
type SignUpValues = z.infer<typeof SignUpSchema>;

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
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const signInForm = useForm<SignInValues>({
    resolver: zodResolver(SignInSchema),
    defaultValues: { email: '', password: '' },
  });

  const signUpForm = useForm<SignUpValues>({
    resolver: zodResolver(SignUpSchema),
    defaultValues: { displayName: '', email: '', password: '' },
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

  return (
    <PageShell language={language} onToggleLanguage={onToggleLanguage}>
      <section className="forest-surface border-b border-[#AA8950]/25 py-10">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <Badge variant="gold">Supabase Auth • Sanctuary Entry</Badge>
          <h1 className="font-display mt-3 text-3xl font-bold text-[#FAF6EC] sm:text-4xl">
            Account &amp; Session Access
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#C9D2C4]">
            Sign in or create an account to save onboarding preferences, versioned consents, and
            condition-aware safety intake securely per user.
          </p>
        </div>
      </section>

      <section className="parchment-surface py-12">
        <div className="mx-auto max-w-2xl space-y-6 px-4 sm:px-6">
          {!supabaseConfigured && (
            <Alert variant="warning" title="Supabase Auth Credentials Not Yet Configured">
              Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to{' '}
              <code>.env</code> to enable live sign-up and sign-in.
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
            <div className="parchment-card space-y-5 rounded-xl p-6">
              <div>
                <h2 className="font-display text-xl font-bold text-[#14231B]">
                  Signed In to Sanctuary
                </h2>
                <p className="mt-1 text-sm text-[#5A5244]">
                  Signed in as{' '}
                  <span className="font-semibold text-[#14231B]">{user.email ?? user.id}</span>
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  to="/onboarding"
                  className="inline-flex items-center rounded-md border-2 border-[#211F1B] bg-[#203B2B] px-4 py-2 text-xs font-bold text-[#FAF6EC]"
                >
                  Review Onboarding &amp; Consent
                </Link>
                <Link
                  to="/assessment"
                  className="inline-flex items-center rounded-md border-2 border-[#211F1B] bg-[#F1E8D2] px-4 py-2 text-xs font-bold text-[#211F1B]"
                >
                  Open Health Intake
                </Link>
                <Button
                  variant="outline"
                  surface="light"
                  leftIcon={LogOut}
                  onClick={() => void signOut()}
                >
                  Sign Out
                </Button>
              </div>

              <div className="border-t border-[#AA8950]/35 pt-4">
                <Button
                  variant="destructive"
                  size="sm"
                  leftIcon={Trash2}
                  onClick={() => setDeleteDialogOpen(true)}
                >
                  Request Account Deletion
                </Button>
              </div>
            </div>
          ) : (
            <div className="parchment-card rounded-xl p-6">
              <Tabs
                surface="light"
                tabs={[
                  {
                    id: 'signin',
                    label: 'Sign In',
                    tamilLabel: 'உள்நுழைக',
                    content: (
                      <form
                        onSubmit={signInForm.handleSubmit(onSignInSubmit)}
                        noValidate
                        className="space-y-4"
                      >
                        <Input
                          label="Email Address"
                          type="email"
                          surface="light"
                          autoComplete="email"
                          error={signInForm.formState.errors.email?.message}
                          {...signInForm.register('email')}
                        />
                        <PasswordInput
                          label="Password"
                          surface="light"
                          autoComplete="current-password"
                          error={signInForm.formState.errors.password?.message}
                          {...signInForm.register('password')}
                        />
                        <Button type="submit" loading={submitting} leftIcon={KeyRound}>
                          Sign In
                        </Button>
                      </form>
                    ),
                  },
                  {
                    id: 'signup',
                    label: 'Create Account',
                    tamilLabel: 'பதிவு',
                    content: (
                      <form
                        onSubmit={signUpForm.handleSubmit(onSignUpSubmit)}
                        noValidate
                        className="space-y-4"
                      >
                        <Input
                          label="Display Name"
                          surface="light"
                          hint="Used only to greet you inside the app."
                          error={signUpForm.formState.errors.displayName?.message}
                          {...signUpForm.register('displayName')}
                        />
                        <Input
                          label="Email Address"
                          type="email"
                          surface="light"
                          autoComplete="email"
                          error={signUpForm.formState.errors.email?.message}
                          {...signUpForm.register('email')}
                        />
                        <PasswordInput
                          label="Password"
                          surface="light"
                          autoComplete="new-password"
                          error={signUpForm.formState.errors.password?.message}
                          {...signUpForm.register('password')}
                        />
                        <Button type="submit" loading={submitting} leftIcon={UserPlus}>
                          Create Sanctuary Account
                        </Button>
                      </form>
                    ),
                  },
                ]}
              />
            </div>
          )}

          <Alert variant="info" title="Privacy & Ownership Protection">
            Health intake answers are stored per authenticated account and never placed in URLs or
            browser analytics logs.
          </Alert>
        </div>
      </section>

      <Dialog
        open={deleteDialogOpen}
        heading="Request Account Deletion"
        description="This marks your profile, health intake, and pain logs for deletion and closes your session."
        confirmLabel="Delete My Account"
        confirmVariant="destructive"
        onConfirm={() => void deleteAccount()}
        onClose={() => setDeleteDialogOpen(false)}
      >
        <p className="inline-flex items-start gap-2 text-xs text-[#A94C36]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>This action revokes access to your saved intake and session history.</span>
        </p>
      </Dialog>
    </PageShell>
  );
}
