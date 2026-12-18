import { NextResponse } from 'next/server';

export function middleware(request) {
    const { pathname } = request.nextUrl;

    // Allow Next.js internals, static files, and login page
    if (
        pathname.startsWith('/_next') ||
        pathname.startsWith('/api') ||
        pathname.startsWith('/storage') ||
        pathname === '/login' ||
        pathname.includes('.')
    ) {
        return NextResponse.next();
    }

    const isLoggedIn = request.cookies.get('is_logged_in');

    // If not logged in and requesting root or protected routes, redirect to /login
    if (!isLoggedIn || !isLoggedIn.value) {
        return NextResponse.redirect(new URL('/login', request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/', '/dashboard', '/mess', '/personnel', '/armory', '/logistics', '/communication', '/vehicles', '/generators', '/fuel', '/users'],
};
