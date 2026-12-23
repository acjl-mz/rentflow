import type { ExpoConfig } from "expo/config";

const variant = process.env.APP_VARIANT === "customer" ? "customer" : "business";
const customer = variant === "customer";

const config: ExpoConfig = {
  name: customer ? "RentFlow Cliente" : "RentFlow Business",
  slug: customer ? "rentflow-customer" : "rentflow-business",
  version: "0.1.0",
  orientation: "portrait",
  scheme: customer ? "rentflow-customer" : "rentflow-business",
  userInterfaceStyle: "light",
  newArchEnabled: true,
  ios: { supportsTablet: true, bundleIdentifier: customer ? "mz.acjl.rentflow.customer.dev" : "mz.acjl.rentflow.business.dev" },
  android: { package: customer ? "mz.acjl.rentflow.customer.dev" : "mz.acjl.rentflow.business.dev", edgeToEdgeEnabled: true },
  plugins: ["expo-router", "expo-sqlite"],
  experiments: { typedRoutes: true },
  extra: { appVariant: variant },
};
export default config;
