import { createMiddleware } from "@tanstack/react-start";

/**
 * Every shop server function receives its user identity from a verified
 * Better Auth session. Client-supplied user ids are never accepted.
 */
export const authMiddleware = createMiddleware({ type: "function" })
  .client(async ({ next }) => {
    const { getBearerToken } = await import("./client");
    return next({ sendContext: { bearerToken: getBearerToken() ?? undefined } });
  })
  .server(async ({ next, context }) => {
    const { assertSameSiteRequest } = await import("./isolation.server");
    const { getSessionUser, requireUserId } = await import("./verify.server");
    assertSameSiteRequest();

    const sessionUser = await getSessionUser(context.bearerToken);
    // Keep the development fallback for the explicitly auth-disabled preview,
    // while preserving the fail-closed behavior when a real database is used.
    const userId =
      sessionUser?.id ?? (await requireUserId(context.bearerToken));

    return next({
      context: {
        userId,
        userEmail: sessionUser?.email ?? null,
        userName: sessionUser?.name ?? null,
      },
    });
  });
