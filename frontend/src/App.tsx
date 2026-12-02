import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { router } from './router/router';

export default function App() {
  return (
    <AuthProvider>
      <Toaster
        position="top-right"
        gutter={10}
        containerStyle={{ zIndex: 9999 }}
        toastOptions={{
          duration: 3500,
          style: {
            fontSize: '0.875rem',
            borderRadius: '0.75rem',
            padding: '12px 16px',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)',
          },
          success: {
            style: {
              background: '#ecfdf5',
              color: '#065f46',
              border: '1px solid #a7f3d0',
            },
            iconTheme: {
              primary: '#059669',
              secondary: '#ecfdf5',
            },
          },
          error: {
            duration: 4500,
            style: {
              background: '#fef2f2',
              color: '#991b1b',
              border: '1px solid #fecaca',
            },
            iconTheme: {
              primary: '#dc2626',
              secondary: '#fef2f2',
            },
          },
        }}
      />
      <RouterProvider router={router} />
    </AuthProvider>
  );
}
