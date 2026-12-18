"use client";

import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { CapacitorUpdater } from "@capgo/capacitor-updater";
import { useStore } from "@/lib/store";
import { AuthView } from "@/components/auth/AuthView";
import { OnboardingView } from "@/components/auth/OnboardingView";
import { BottomNav } from "@/components/BottomNav";
import { ToastHost } from "@/components/ui/ToastHost";
import { SplashScreen } from "@/components/ui/SplashScreen";
import { BackendSetupView } from "@/components/auth/BackendSetupView";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { authStage, authReady, isLiveBackend } = useStore();

  useEffect(() => {
    if (
      Capacitor.isNativePlatform() &&
      Capacitor.isPluginAvailable("CapacitorUpdater")
    ) {
      void CapacitorUpdater.notifyAppReady();
    }
  }, []);

  return (
    <div className="vk-shell">
      {!isLiveBackend ? (
        <main className="vk-main vk-main--bare">
          <BackendSetupView />
        </main>
      ) : !authReady ? (
        <main className="vk-main vk-main--bare" aria-busy="true" />
      ) : authStage === "logged_out" ? (
        <main className="vk-main vk-main--bare">
          <AuthView />
        </main>
      ) : authStage === "onboarding" ? (
        <main className="vk-main vk-main--bare">
          <OnboardingView />
        </main>
      ) : (
        <>
          <main className="vk-main">{children}</main>
          <BottomNav />
        </>
      )}
      <ToastHost />
      <SplashScreen />
    </div>
  );
}

