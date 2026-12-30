/** These are Firebase's public Web App identifiers, not service-account credentials. */
export function firebaseWebConfig() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim();
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim();
  if (!apiKey || !authDomain || !projectId || !appId ||
    !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(authDomain) || !/^[a-z0-9-]+$/i.test(projectId)) return null;
  return { apiKey, authDomain, projectId, appId };
}
