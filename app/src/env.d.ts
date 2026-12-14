declare const __APP_VERSION__: string;
interface ImportMetaEnv {
  readonly VITE_API_BASE?: string;
  readonly VITE_LIVE_ROOT?: string;
  /** The Web Push certificate's public key (Firebase console, Cloud Messaging). Without it push is off. */
  readonly VITE_FCM_VAPID_KEY?: string;
}