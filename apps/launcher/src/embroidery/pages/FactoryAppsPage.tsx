import {
  EMBROIDERY_APP_ROLES,
  EMBROIDERY_ROLE_LABELS,
  EMBROIDERY_ROLE_NAV,
  type EmbroideryAppRole,
} from "@platform/contracts";
import { EmbPageShell, EmbPanel } from "../ui/EmbUi";

const LIVE_WEB = "https://universal-application-system.vercel.app";

function rolePages(role: EmbroideryAppRole): string {
  const nav = EMBROIDERY_ROLE_NAV[role];
  if (!nav) return "Saari factory screens";
  return `${nav.length} screens`;
}

function loginPath(role: EmbroideryAppRole): string {
  return `/login?role=${encodeURIComponent(role)}&system=embroidery`;
}

export function FactoryAppsPage(): JSX.Element {
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  return (
    <EmbPageShell
      title="Apps, iPhone link, APK"
      subtitle="Har kaam karne wale ka apna app. Us role ke functions hi khulte hain."
    >
      <EmbPanel title="Admin app">
        <AppCard
          role="admin"
          origin={origin}
          note="Admin Android APK aur iPhone link. Factory ki saari screens."
        />
      </EmbPanel>

      <EmbPanel title="Staff apps">
        <div className="grid gap-3 lg:grid-cols-2">
          {EMBROIDERY_APP_ROLES.filter((role) => role !== "admin").map((role) => (
            <AppCard
              key={role}
              role={role}
              origin={origin}
              note={`${EMBROIDERY_ROLE_LABELS[role]} ko sirf apne kaam ki screens milti hain.`}
            />
          ))}
        </div>
      </EmbPanel>
    </EmbPageShell>
  );
}

function AppCard({
  role,
  origin,
  note,
}: {
  role: EmbroideryAppRole;
  origin: string;
  note: string;
}): JSX.Element {
  const localLink = `${origin}${loginPath(role)}`;
  const liveLink = `${LIVE_WEB}${loginPath(role)}`;
  const apkHref = `/embroidery-apks/embroidery-${role}-release.apk`;

  return (
    <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
        {EMBROIDERY_ROLE_LABELS[role]}
      </div>
      <p className="mt-1 text-xs text-slate-500">{note}</p>
      <p className="mt-1 text-xs text-slate-500">{rolePages(role)}</p>
      <div className="mt-3 flex flex-col gap-2 text-sm">
        <a className="font-semibold text-teal-700 hover:underline" href={apkHref} download>
          Android APK download
        </a>
        <a className="font-semibold text-teal-700 hover:underline" href={localLink}>
          iPhone / browser link
        </a>
        <a className="break-all text-xs text-slate-500 hover:underline" href={liveLink}>
          Live iPhone link: {liveLink}
        </a>
      </div>
    </div>
  );
}
