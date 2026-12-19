import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const isPublicRoute = createRouteMatcher([
  '/',
  '/login(.*)',
  '/register(.*)',
  '/legal(.*)',
  '/support',
  '/pricing(.*)',
  '/formation(.*)',
  '/formation-eo(.*)',
  '/onboarding',
  '/redirect',
  '/ambassador/join(.*)',
  '/api/webhooks(.*)',
  '/api/contact',
  '/api/report',
  '/api/newsletter',
  '/api/ambassador/invite',
  '/api/ref/(.*)',
]);

const isAdminRoute = createRouteMatcher(['/admin(.*)']);

export default clerkMiddleware(async (auth, req) => {
  if (isPublicRoute(req)) return;

  const { userId } = await auth.protect();

  // Admin — seul le compte admin peut accéder
  if (isAdminRoute(req)) {
    if (userId !== process.env.ADMIN_USER_ID) {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }
  }
});

export const config = {
  matcher: ['/((?!_next|.*\\..*).*)'],
};
