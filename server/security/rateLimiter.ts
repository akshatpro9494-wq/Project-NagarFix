import type { NextFunction, Request, Response } from 'express';

interface WindowBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, WindowBucket>();

export function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(self)');
  next();
}

export function createRateLimiter(options?: { maxRequests?: number; windowMs?: number }) {
  const maxRequests = options?.maxRequests ?? Number(process.env.API_RATE_LIMIT_MAX || 60);
  const windowMs = options?.windowMs ?? Number(process.env.API_RATE_LIMIT_WINDOW_MS || 60000);

  return (req: Request, res: Response, next: NextFunction): void => {
    const ip =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0]?.trim()
        : undefined) ||
      req.socket.remoteAddress ||
      'unknown';

    const key = `${ip}:${req.path}`;
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || now > existing.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (existing.count >= maxRequests) {
      res.status(429).json({
        ok: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please wait a moment and try again.',
        },
        requestId: res.locals.requestId || 'unknown',
      });
      return;
    }

    existing.count += 1;
    next();
  };
}
