import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: string[];
  audience?: "customer" | "staff";
  redirectTo?: string;
  onUnauthorized?: () => void;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  audience = "customer",
  redirectTo = "/",
  onUnauthorized,
}) => {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function checkAuth() {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const session = sessionData?.session;

        if (!session?.user) {
          if (isMounted) {
            setAuthorized(false);
            setLoading(false);
            if (onUnauthorized) onUnauthorized();
            else window.location.href = redirectTo;
          }
          return;
        }

        // Verify role and active status directly against Supabase public.profiles (with app_metadata fallback)
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, is_active, is_banned")
          .eq("id", session.user.id)
          .maybeSingle();

        const role = profile?.role || session.user.app_metadata?.role || "customer";
        const isActive = profile ? profile.is_active !== false : true;
        const isBanned = profile ? profile.is_banned === true : false;

        if (isMounted) {
          if (isActive && !isBanned && allowedRoles.includes(role)) {
            setAuthorized(true);
          } else {
            setAuthorized(false);
            if (onUnauthorized) onUnauthorized();
            else window.location.href = redirectTo;
          }
          setLoading(false);
        }
      } catch {
        if (isMounted) {
          setAuthorized(false);
          setLoading(false);
          if (onUnauthorized) onUnauthorized();
          else window.location.href = redirectTo;
        }
      }
    }

    checkAuth();

    return () => {
      isMounted = false;
    };
  }, [allowedRoles, audience, redirectTo, onUnauthorized]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FEF5EE] flex flex-col items-center justify-center p-6 text-[#5E0A0A] font-lilex">
        <div className="w-10 h-10 border-3 border-[#5E0A0A] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs uppercase tracking-widest font-bold">Verifying Supabase Security Clearance...</p>
      </div>
    );
  }

  if (!authorized) {
    return null;
  }

  return <>{children}</>;
};
