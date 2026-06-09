import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({
        to: "/auth",
        search: {
          tab: "signin" as const,
          // Preserve the page the user was trying to reach
          redirect: location.pathname,
        },
      });
    }
    return { user: data.user };
  },
  component: () => <Outlet />,
});
