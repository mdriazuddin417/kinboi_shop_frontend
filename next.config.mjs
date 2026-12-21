export default {
  devIndicators: false,
  async rewrites() {
    return [
      { source: "/products", destination: "/" },
      {
        source: "/api/:path*",
        destination: (process.env.API_URL || "http://127.0.0.1:4100") + "/api/:path*",
      },
    ];
  },
};
