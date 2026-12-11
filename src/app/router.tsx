import { createBrowserRouter } from 'react-router';
import { NotFoundPage } from '../pages/NotFoundPage';
import { LocaleLayout } from './LocaleLayout';
import { RootRedirect } from './RootRedirect';

export const router = createBrowserRouter([
  { path: '/', element: <RootRedirect /> },
  {
    path: '/:locale',
    element: <LocaleLayout />,
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import('../pages/HomePage')).HomePage }),
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]);
