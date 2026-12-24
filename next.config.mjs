export default {
  output: "standalone",
  devIndicators: false,
  async rewrites() {
    return [
      { source: "/products", destination: "/" },
    ];
  },
};
