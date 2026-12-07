// Bundle the ESM contracts package so its extensionless imports work in Node.js.
module.exports = (options) => ({
  ...options,
  module: {
    ...options.module,
    rules: [
      {
        test: /\.tsx?$/,
        exclude: /node_modules/,
        use: [
          {
            loader: require.resolve("ts-loader"),
            options: {
              compiler: require.resolve("typescript"),
              configFile: "tsconfig.build.json",
              transpileOnly: true,
            },
          },
        ],
      },
      { test: /\.m?js$/, resolve: { fullySpecified: false } },
    ],
  },
  externals: [
    ({ request }, callback) => {
      if (
        !request ||
        request.startsWith(".") ||
        request.startsWith("/") ||
        request === "@linooks/contracts"
      ) {
        return callback();
      }
      callback(null, `commonjs ${request}`);
    },
  ],
});
