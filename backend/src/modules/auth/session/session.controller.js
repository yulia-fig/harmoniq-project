import { controllerWrapper } from '../../../middlewares/controllerWrapper.js';
import { clearAuthCookies, setAuthCookies } from '../shared/authCookies.js';
import { logoutAuthSession, refreshAuthSession } from './session.service.js';

export const refreshSessionController = controllerWrapper(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;
  const sessionId = req.cookies?.sessionId;

  // No session is a valid anonymous state. Never turn it into a 401.
  if (!refreshToken || !sessionId) {
    clearAuthCookies(res);
    return res.status(204).send();
  }

  try {
    const session = await refreshAuthSession(refreshToken, sessionId);
    setAuthCookies(res, session.refreshToken, session.sessionId);

    return res.status(200).json({
      data: { accessToken: session.accessToken },
      message: 'Successfully refreshed a session!',
    });
  } catch (error) {
    // An expired/invalid refresh cookie means the visitor is simply a guest.
    // Clear stale cookies so registration/login remain available.
    if (error?.status === 401) {
      clearAuthCookies(res);
      return res.status(204).send();
    }
    throw error;
  }
});

export const logoutSessionController = controllerWrapper(async (req, res) => {
  const sessionId = req.cookies?.sessionId;

  if (sessionId) {
    await logoutAuthSession(sessionId);
  }

  clearAuthCookies(res);
  return res.status(204).send();
});
