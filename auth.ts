import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { neon } from '@neondatabase/serverless';
export const { handlers, auth, signIn, signOut } = NextAuth({
  pages: { signIn: '/login' },
  providers: [Credentials({
    credentials: { email: {}, clave: {} },
    async authorize(c) {
      const sql = neon(process.env.DATABASE_URL!);
      const [u] = await sql`select id, email, clave from usuarios where email=${String(c.email).toLowerCase()}`;
      return u && await bcrypt.compare(String(c.clave), u.clave) ? { id: String(u.id), email: u.email } : null;
    },
  })],
});
