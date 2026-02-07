import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth.token;

    // Redirect authenticated users away from login
    if (pathname === "/login" && token) {
      return NextResponse.redirect(new URL("/", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl;

        // Allow access to login page
        if (pathname === "/login") return true;

        // Allow access to API auth routes
        if (pathname.startsWith("/api/auth")) return true;

        // Allow cron routes (they handle their own auth via CRON_SECRET)
        if (pathname.startsWith("/api/cron/")) return true;

        // Require auth for everything else
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
