import { OAuthCallback } from "@/components/auth/oauth-callback";
export const metadata = { title: "Sign in · Li-Nooks", robots: { index: false, follow: false } };
export default function OAuthCallbackPage() {
  return <OAuthCallback />;
}
