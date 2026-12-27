import { Navigate, Outlet, useLocation } from "react-router-dom";
import {
  embroideryHomePathForRole,
  resolveEmbroideryNavAllowlist,
} from "@platform/contracts";
import { useSessionStore } from "../../stores/sessionStore";

function navPathFromLocation(pathname: string): string {
  return pathname.replace(/^\/pops\/?/, "");
}

export function EmbroideryRoleGate(): JSX.Element {
  const location = useLocation();
  const claims = useSessionStore((s) => s.claims);
  const path = navPathFromLocation(location.pathname);
  const allow = resolveEmbroideryNavAllowlist(claims?.role, claims?.navAllowlist);

  if (!path.startsWith("embroidery/") && path !== "embroidery") {
    return <Outlet />;
  }
  if (!allow) return <Outlet />;
  if (allow.includes(path)) return <Outlet />;
  return <Navigate to={embroideryHomePathForRole(claims?.role)} replace />;
}
