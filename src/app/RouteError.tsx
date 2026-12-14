import { useRouteError } from 'react-router';

/** Shown instead of a blank page when a route cannot load. */
export function RouteError() {
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);
  return (
    <main className="route-error" role="alert">
      <p className="route-error-mark">NUVÉ</p>
      <p>La page n’a pas pu se charger. / The page could not load.</p>
      <button type="button" onClick={() => window.location.reload()}>
        Recharger / Reload
      </button>
    </main>
  );
}
