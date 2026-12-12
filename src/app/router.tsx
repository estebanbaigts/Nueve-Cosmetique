import { createBrowserRouter } from 'react-router';
import { NotFoundPage } from '../pages/NotFoundPage';
import { LocaleLayout } from './LocaleLayout';
import { RootLayout } from './RootLayout';
import { RootRedirect } from './RootRedirect';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

export const router = createBrowserRouter(
  [
    {
      Component: RootLayout,
      HydrateFallback: () => null,
      children: [
        { path: '/', element: <RootRedirect /> },
        ...(import.meta.env.DEV
          ? [
              {
                path: '/studio',
                lazy: async () => ({ Component: (await import('../pages/StudioPage')).StudioPage }),
              },
            ]
          : []),
        {
          path: '/:locale',
          element: <LocaleLayout />,
          children: [
            {
              index: true,
              lazy: async () => ({ Component: (await import('../pages/HomePage')).HomePage }),
            },
            {
              path: 'shop',
              lazy: async () => ({ Component: (await import('../pages/ShopPage')).ShopPage }),
            },
            {
              path: 'shop/:slug',
              lazy: async () => ({ Component: (await import('../pages/ProductPage')).ProductPage }),
            },
            {
              path: 'checkout',
              lazy: async () => ({
                Component: (await import('../pages/CheckoutPage')).CheckoutPage,
              }),
            },
            {
              path: 'checkout/confirmation',
              lazy: async () => ({
                Component: (await import('../pages/ConfirmationPage')).ConfirmationPage,
              }),
            },
            { path: '*', Component: NotFoundPage },
          ],
        },
      ],
    },
  ],
  { basename },
);
