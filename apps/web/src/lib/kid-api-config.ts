/** Public configuration only. Credentials are entered in the local parent-session form. */
export const USE_API = process.env.NEXT_PUBLIC_USE_API === "true";
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";
