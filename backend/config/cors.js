const PRIVATE_LAN_REGEX =
  /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})(:\d+)?$/;

const normalizeOrigin = (url) => url.trim().replace(/\/+$/, '');

export const getCorsOptions = () => {
  const configured = process.env.CLIENT_URL || 'http://localhost:5173';
  const allowedOrigins = new Set(
    configured.split(',').map(normalizeOrigin).filter(Boolean)
  );

  const renderHost = process.env.RENDER_EXTERNAL_HOSTNAME;
  if (renderHost && renderHost.endsWith('.onrender.com')) {
    allowedOrigins.add(
      `https://${renderHost.replace('.onrender.com', '-frontend.onrender.com')}`
    );
  }

  return {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const cleanOrigin = normalizeOrigin(origin);
      if (allowedOrigins.has(cleanOrigin)) return callback(null, true);
      if (
        process.env.NODE_ENV !== 'production' &&
        PRIVATE_LAN_REGEX.test(cleanOrigin)
      ) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked origin: ${origin}`));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  };
};
