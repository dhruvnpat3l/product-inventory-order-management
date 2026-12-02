import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useRegister } from '../../hooks/auth';
import Form from '../../components/Form';
import type { FieldConfig } from '../../components/Form';
import { ROUTES } from '../../router/routes';
import type { RegisterPayload } from '../../types';

export default function RegisterPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterPayload>();

  const registerMutation = useRegister((data) => {
    setSession(data);
    navigate(ROUTES.CUSTOMER_DASHBOARD, { replace: true });
  });

  const fieldConfigs: FieldConfig<RegisterPayload>[] = [
    { name: 'first_name', label: 'First Name', placeholder: 'John' },
    { name: 'last_name', label: 'Last Name', placeholder: 'Doe' },
    {
      name: 'username',
      label: 'Username',
      placeholder: 'johndoe',
      required: true,
      fullWidth: true,
    },
    {
      name: 'email',
      label: 'Email',
      type: 'email',
      placeholder: 'john@example.com',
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
      required: true,
      fullWidth: true,
      rules: {
        minLength: { value: 8, message: 'Must be at least 8 characters' },
      },
    },
    {
      name: 'password2',
      label: 'Confirm Password',
      type: 'password',
      required: true,
      fullWidth: true,
      rules: {
        validate: (val) => val === watch('password') || 'Passwords do not match',
      },
    },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8">
      <div className="w-full max-w-md bg-white rounded-xl shadow-md border border-gray-100 p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Create Customer Account</h1>
        <p className="text-sm text-gray-500 mb-6">Browse products and place orders</p>

        <form
          onSubmit={handleSubmit((data) => registerMutation.mutate(data))}
          className="space-y-5"
        >
          <Form
            fieldConfigs={fieldConfigs}
            register={register}
            errors={errors}
            gridClassName="grid grid-cols-2 gap-3"
          />

          <button
            type="submit"
            disabled={registerMutation.isPending}
            className="w-full bg-indigo-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
          >
            {registerMutation.isPending ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>

        <p className="text-sm text-center text-gray-600 mt-6">
          Already have an account?{' '}
          <Link to={ROUTES.LOGIN} className="text-indigo-600 font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
