/**
 * Home page of the signed-in user, "/" when nobody is signed in.
 * @param {import("./user").Session} session
 */
export const homePath = (session) =>
  session?.userData?.id ? `/${session.role}/${session.userData.id}` : "/";
