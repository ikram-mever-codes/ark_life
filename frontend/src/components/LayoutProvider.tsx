"use client";
import { ReactNode } from "react";
import { Provider } from "react-redux";
import { usePathname } from "next/navigation";
import store from "@/app/Redux/store";
import { Toaster } from "react-hot-toast";

// Import your custom components
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { LEGAL_ROUTES } from "@/legal/content";

const LayoutProvider = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname();
  const excludedPaths = [
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
    "/verify",
    "/verify-otp",
    // Legal pages have their own standalone layout.
    ...Object.values(LEGAL_ROUTES),
  ];

  const shouldRenderLayout = !excludedPaths.includes(pathname || "");
  // Avatar pages have their own 64px dashboard header (TwinNav): don't stack
  // the global header on top of it.
  const isTwinPage = /^\/avatars\/[^/]+(\/chat)?\/?$/.test(pathname || "");

  return (
    <Provider store={store}>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: "var(--surface-elevated)",
            color: "var(--foreground)",
            border: "1px solid var(--border-color)",
            boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
            borderRadius: "var(--radius-md)",
            padding: "12px 16px",
          },
          success: {
            iconTheme: {
              primary: "var(--success)",
              secondary: "var(--surface-elevated)",
            },
          },
          error: {
            iconTheme: {
              primary: "var(--error)",
              secondary: "var(--surface-elevated)",
            },
          },
        }}
      />

      {shouldRenderLayout ? (
        <div className="w-full min-h-screen  flex">
          {/* Main Content Area */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Header - Fixed at top */}
            {!isTwinPage && <Header />}

            {/* Main Content */}
            <main className="flex-1 p-6 px-0 py-0">
              <div className="w-full px-0 py-0 mx-auto ">{children}</div>
            </main>

            {/* Footer */}
            <footer className="  py-4">
              <Footer />
            </footer>
          </div>
        </div>
      ) : (
        <div className="w-full min-h-screen ">{children}</div>
      )}
    </Provider>
  );
};

export default LayoutProvider;
