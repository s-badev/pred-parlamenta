import "@fontsource/lora/cyrillic-600-italic.css";
import "@fontsource/lora/latin-600-italic.css";
import "@fontsource/sofia-sans-extra-condensed/cyrillic-900.css";
import "@fontsource/sofia-sans-extra-condensed/latin-900.css";
import "@fontsource/sofia-sans/cyrillic-400.css";
import "@fontsource/sofia-sans/cyrillic-600.css";
import "@fontsource/sofia-sans/cyrillic-700.css";
import "@fontsource/sofia-sans/latin-400.css";
import "@fontsource/sofia-sans/latin-600.css";
import "@fontsource/sofia-sans/latin-700.css";

import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import type { ReactNode } from "react";

import { AgeGate } from "@/components/AgeGate";
import { AppShell } from "@/components/AppShell";
import { EmptyState, ErrorState } from "@/components/states";
import { APP_DESCRIPTION, APP_NAME } from "@/data/texts";
import appCss from "@/styles.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#0d1732" },
      { title: APP_NAME },
      { name: "description", content: APP_DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "bg_BG" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: Shell,
  component: Root,
  notFoundComponent: NotFound,
  errorComponent: RootError,
});

function Shell({ children }: { children: ReactNode }) {
  return (
    <html lang="bg">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function Root() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AgeGate>
        <Outlet />
      </AgeGate>
    </QueryClientProvider>
  );
}

function NotFound() {
  return (
    <AppShell>
      <div className="on-paper grow py-14">
        <div className="wrap">
          <EmptyState title="Тази страница я няма в дневния ред">
            <Link to="/" className="btn btn-primary">
              Към началото
            </Link>
          </EmptyState>
        </div>
      </div>
    </AppShell>
  );
}

function RootError({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  return (
    <AppShell>
      <div className="on-paper grow py-14">
        <div className="wrap">
          <ErrorState
            onRetry={() => {
              void router.invalidate();
              reset();
            }}
          />
        </div>
      </div>
    </AppShell>
  );
}
