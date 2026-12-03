// frontend/src/Auth/authApi.js

const configuredBackend =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_BACKEND_URL ||
  'http://localhost:5000';

export const BACKEND_URL =
  String(
    configuredBackend
  ).replace(
    /\/$/,
    ''
  );

let csrfTokenCache =
  null;

let csrfRequest =
  null;


/*
 * Retrieve the CSRF token issued by the server.
 */
export async function getCsrfToken(
  forceRefresh = false
) {
  if (
    csrfTokenCache &&
    !forceRefresh
  ) {
    return csrfTokenCache;
  }

  if (
    csrfRequest &&
    !forceRefresh
  ) {
    return csrfRequest;
  }

  csrfRequest =
    fetch(
      `${BACKEND_URL}/api/auth/csrf`,
      {
        method: 'GET',

        credentials:
          'include',

        headers: {
          Accept:
            'application/json',
        },
      }
    )
      .then(
        async (
          response
        ) => {
          const data =
            await response
              .json()
              .catch(
                () => ({})
              );

          if (
            !response.ok ||
            !data.csrfToken
          ) {
            throw new Error(
              data.message ||
                'Unable to initialize secure authentication.'
            );
          }

          csrfTokenCache =
            data.csrfToken;

          return csrfTokenCache;
        }
      )
      .finally(
        () => {
          csrfRequest =
            null;
        }
      );

  return csrfRequest;
}


/*
 * Every state-changing request goes through this helper.
 *
 * Authentication:
 *   HttpOnly cookies
 *
 * CSRF:
 *   X-CSRF-Token header + CSRF cookie
 *
 * Recovery:
 *   One fresh-CSRF retry is allowed.
 */
export async function secureFetch(
  path,
  options = {}
) {
  const method =
    String(
      options.method ||
        'GET'
    ).toUpperCase();

  const stateChanging =
    ![
      'GET',
      'HEAD',
      'OPTIONS',
    ].includes(
      method
    );

  let headers =
    new Headers(
      options.headers ||
        {}
    );

  if (
    !headers.has(
      'Accept'
    )
  ) {
    headers.set(
      'Accept',
      'application/json'
    );
  }

  const token =
    localStorage.getItem('jwt_token');

  if (
    token &&
    !headers.has('Authorization')
  ) {
    headers.set(
      'Authorization',
      `Bearer ${token}`
    );
  }

  if (stateChanging) {
    const csrfToken =
      await getCsrfToken();

    headers.set(
      'X-CSRF-Token',
      csrfToken
    );
  }

  const requestOptions = {
    ...options,
    method,
    headers,
    credentials:
      'include',
  };

  let response =
    await fetch(
      `${BACKEND_URL}${path}`,
      requestOptions
    );

  /*
   * Recover from a stale CSRF token exactly once.
   */
  if (
    stateChanging &&
    response.status ===
      403
  ) {
    const data =
      await response
        .clone()
        .json()
        .catch(
          () => ({})
        );

    const csrfFailure =
      String(
        data.message ||
          ''
      )
        .toLowerCase()
        .includes(
          'csrf'
        );

    if (csrfFailure) {
      const freshToken =
        await getCsrfToken(
          true
        );

      headers =
        new Headers(
          headers
        );

      headers.set(
        'X-CSRF-Token',
        freshToken
      );

      response =
        await fetch(
          `${BACKEND_URL}${path}`,
          {
            ...options,

            method,

            headers,

            credentials:
              'include',
          }
        );
    }
  }

  return response;
}


export function clearAuthClientState() {
  csrfTokenCache =
    null;

  csrfRequest =
    null;
}

export function dashboardPathForRole(role) {
  const normalizedRole = normalizeMarketplaceRole(role);

  if (normalizedRole === 'admin') return '/admin';
  if (normalizedRole === 'buyer' || normalizedRole === 'customer') return '/home';
  if (normalizedRole === 'seller') return '/seller';
  return '/login';
}

export function normalizeMarketplaceRole(role) {
  const legacyRoles = {
    instructor: 'buyer',
    student: 'seller',
    tutor: 'seller',
    super_admin: 'admin',
  };
  return legacyRoles[role] || role;
}