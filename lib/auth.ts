import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { clearHits, clientIp, isLimited, recordHit } from "@/lib/rate-limit";

const WINDOW = 15 * 60_000;
// Compared against when the email is unknown, so a wrong email and a wrong password take the same time.
const DUMMY_HASH = "$2a$12$CwTycUXWue0Thq9StjUM0uJ8.QfFhKSqvOeBy8ZK8ZQm1k3xhTiFi";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
  secret: process.env.NEXTAUTH_SECRET,
  pages: { signIn: "/auth/login", error: "/auth/login" },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;
        if (!email || !password) return null;

        const byEmail = `login:${email}`;
        const byIp = `login-ip:${clientIp(req?.headers)}`;
        if ((await isLimited(byEmail, 5, WINDOW)) || (await isLimited(byIp, 30, WINDOW))) {
          throw new Error("RateLimited");
        }

        const user = await prisma.user.findUnique({ where: { email } });
        const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
        if (!user || !valid) {
          await Promise.all([recordHit(byEmail), recordHit(byIp)]);
          return null;
        }
        await clearHits(byEmail);
        return { id: user.id, name: user.name, email: user.email, image: user.avatarUrl ?? undefined };
      },
    }),
  ],
  callbacks: {
    // Only the id travels in the token. Role and points are read from the database per request (lib/session.ts).
    async jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    async session({ session, token }) {
      if (session.user) (session.user as { id?: string }).id = token.id as string;
      return session;
    },
  },
};
