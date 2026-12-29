const nextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  serverExternalPackages: ['better-auth', '@neondatabase/serverless', 'nodemailer'],
  async headers() {
    return [
      ...['/admin/:path*','/faculty/:path*','/employer/:path*','/api/:path*'].map(source=>({source,headers:[{key:'Cache-Control',value:'private, no-store'}]})),
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          {key:'Content-Security-Policy',value:"frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'"},
          ...(process.env.APP_URL?.startsWith('https://')?[{key:'Strict-Transport-Security',value:'max-age=31536000'}]:[]),
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      // The authenticated draft preview alone may be framed by the same-origin Studio.
      {source:'/admin/studio/preview',headers:[{key:'X-Frame-Options',value:'SAMEORIGIN'},{key:'Content-Security-Policy',value:"frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'"}]},
    ];
  },
};
export default nextConfig;
