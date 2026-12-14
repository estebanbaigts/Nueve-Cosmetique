import { createBrowserRouter } from 'react-router';
import { NotFoundPage } from '../pages/NotFoundPage';
import { LocaleLayout } from './LocaleLayout';
import { RootLayout } from './RootLayout';
import { RootRedirect } from './RootRedirect';
import { RouteError } from './RouteError';
import { lazyPage } from './lazyPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

export const router = createBrowserRouter(
  [
    {
      Component: RootLayout,
      HydrateFallback: () => null,
      errorElement: <RouteError />,
      children: [
        { path: '/', element: <RootRedirect /> },
        ...(import.meta.env.DEV
          ? [
              {
                path: '/studio',
                lazy: async () => ({
                  Component: (await lazyPage(() => import('../pages/StudioPage'))).StudioPage,
                }),
              },
            ]
          : []),
        {
          path: '/:locale',
          element: <LocaleLayout />,
          children: [
            {
              index: true,
              lazy: async () => ({
                Component: (await lazyPage(() => import('../pages/HomePage'))).HomePage,
              }),
            },
            {
              path: 'shop',
              lazy: async () => ({
                Component: (await lazyPage(() => import('../pages/ShopPage'))).ShopPage,
              }),
            },
            {
              path: 'shop/:slug',
              lazy: async () => ({
                Component: (await lazyPage(() => import('../pages/ProductPage'))).ProductPage,
              }),
            },
            {
              path: 'checkout',
              lazy: async () => ({
                Component: (await lazyPage(() => import('../pages/CheckoutPage'))).CheckoutPage,
              }),
            },
            {
              path: 'checkout/confirmation',
              lazy: async () => ({
                Component: (await lazyPage(() => import('../pages/ConfirmationPage')))
                  .ConfirmationPage,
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
