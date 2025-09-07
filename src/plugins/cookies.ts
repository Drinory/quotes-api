import cookie from '@fastify/cookie';
import { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { COOKIE_SECRET } from '../constants.js';

/**
 * Cookie plugin with signing support for anonymous user tracking
 */
async function cookiesPlugin(fastify: FastifyInstance) {
  await fastify.register(cookie, {
    secret: COOKIE_SECRET,
    parseOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 180 * 24 * 60 * 60 * 1000, // 180 days in milliseconds
    },
  });

  fastify.log.info('🍪 Cookie plugin registered with signing enabled');
}

export default fp(cookiesPlugin, {
  name: 'cookies',
});
