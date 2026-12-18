import { Wordmark } from "@/components/ui/Wordmark";

export function BackendSetupView() {
  return (
    <section className="vk-backend-setup" aria-labelledby="backend-setup-title">
      <Wordmark large />
      <div className="vk-backend-setup__card">
        <span className="vk-backend-setup__eyebrow">Live campus data</span>
        <h1 id="backend-setup-title">Connect your campus</h1>
        <p>
          This build is not connected to VarsityKe accounts yet. Demo students,
          sample messages and auto-replies are hidden until the live database is
          configured.
        </p>
        <ol>
          <li>Create a Supabase project and run the SQL files in <code>supabase/migrations</code>.</li>
          <li>Add the project URL and publishable key to the GitHub Actions secrets.</li>
          <li>Build a new app so real sign-ins, profiles, posts and messages can sync.</li>
        </ol>
        <a
          className="vk-btn vk-btn--primary vk-btn--full"
          href="https://github.com/KingBerur/VarsityKe/settings/secrets/actions"
          target="_blank"
          rel="noreferrer"
        >
          Open app build settings
        </a>
        <p className="vk-backend-setup__note">
          Use <code>NEXT_PUBLIC_SUPABASE_URL</code> and
          <code> NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>. Never add a
          service-role key to the app.
        </p>
      </div>
    </section>
  );
}
