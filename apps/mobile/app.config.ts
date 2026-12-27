const variant = process.env.APP_VARIANT === "customer" ? "customer" : "business";
const customer = variant === "customer";

const config = {
  name: customer ? "RentFlow Cliente" : "RentFlow Business",
  slug: customer ? "rentflow-customer" : "rentflow-business",
  version: "0.1.0",
  orientation: "portrait",
  scheme: customer ? "rentflow-customer" : "rentflow-business",
  userInterfaceStyle: "light",
  newArchEnabled: true,
  ios: { supportsTablet: true, bundleIdentifier: customer ? "mz.acjl.rentflow.customer.dev" : "mz.acjl.rentflow.business.dev" },
  android: { package: customer ? "mz.acjl.rentflow.customer.dev" : "mz.acjl.rentflow.business.dev", edgeToEdgeEnabled: true },
  plugins: ["expo-router", "expo-sqlite", ["expo-image-picker", { photosPermission: "O RentFlow permite anexar fotografias ao registo de entrega ou devolução.", cameraPermission: "O RentFlow utiliza a câmara para registar evidências da viatura.", microphonePermission: false }]],
  experiments: { typedRoutes: true },
  extra: { appVariant: variant },
};
export default config;
