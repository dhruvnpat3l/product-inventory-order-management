import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLogin } from '../../hooks/auth';
import Form from '../../components/Form';
import type { FieldConfig } from '../../components/Form';
import { ROUTES } from '../../router/routes';
import type { LoginPayload } from '../../types';

const LOGIN_FIELDS: FieldConfig<LoginPayload>[] = [
  {
    name: 'email',
    label: 'Email',
    type: 'email',
    placeholder: 'you@example.com',
    required: true,
    fullWidth: true,
    rules: {
      pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
    },
  },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    placeholder: 'Enter your password',
    required: true,
    fullWidth: true,
  },
];

export default function LoginPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginPayload>();

  const loginMutation = useLogin((data) => {
    const user = setSession(data);
    navigate(user.role === 'ADMIN' ? ROUTES.ADMIN_DASHBOARD : ROUTES.CUSTOMER_DASHBOARD, {
      replace: true,
    });
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-md border border-gray-100 p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Sign in</h1>
        <p className="text-sm text-gray-500 mb-6">Product Inventory &amp; Order Management</p>

        <form onSubmit={handleSubmit((data) => loginMutation.mutate(data))} className="space-y-5">
          <Form
            fieldConfigs={LOGIN_FIELDS}
            register={register}
            errors={errors}
            gridClassName="grid grid-cols-1 gap-4"
          />

          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="w-full bg-indigo-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
          >
            {loginMutation.isPending ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-sm text-center text-gray-600 mt-6">
          New customer?{' '}
          <Link to={ROUTES.REGISTER} className="text-indigo-600 font-medium hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
