import { Outlet } from 'react-router';
import { ExperienceProvider } from '../experience/ExperienceProvider';

/** The WebGL stage outlives route changes: it is mounted once, above the locale routes. */
export function RootLayout() {
  return (
    <ExperienceProvider>
      <Outlet />
    </ExperienceProvider>
  );
}
