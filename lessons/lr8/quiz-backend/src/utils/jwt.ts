import { verify } from 'hono/jwt';

export async function verifyJwtFromHeader(authHeader: string | undefined) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { error: 'Unauthorized' as const };
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return { error: 'Unauthorized' as const };
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return { error: 'JWT secret is not configured' as const };
  }

  try {
    const payload = await verify(token, secret, 'HS256');
    return { payload };
  } catch {
    return { error: 'Invalid token' as const };
  }
}
