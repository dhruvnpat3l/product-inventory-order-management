import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { X } from 'lucide-react';
import { useUpdateStock } from '../hooks/products';
import Form from './Form';
import type { FieldConfig } from './Form';
import type { Product } from '../types';

interface StockFormValues {
  stock: number;
  low_stock_threshold: number;
}

const STOCK_FIELDS: FieldConfig<StockFormValues>[] = [
  {
    name: 'stock',
    label: 'Available Stock',
    type: 'number',
    min: 0,
    required: true,
    fullWidth: true,
    rules: {
      min: { value: 0, message: 'Stock cannot be negative' },
      valueAsNumber: true,
    },
  },
  {
    name: 'low_stock_threshold',
    label: 'Low Stock Threshold',
    type: 'number',
    min: 0,
    required: true,
    fullWidth: true,
    rules: {
      min: { value: 0, message: 'Threshold cannot be negative' },
      valueAsNumber: true,
    },
  },
];

interface StockModalProps {
  product: Product | null;
  onClose: () => void;
}

export default function StockModal({ product, onClose }: StockModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StockFormValues>();

  useEffect(() => {
    if (product) {
      reset({
        stock: product.stock,
        low_stock_threshold: product.low_stock_threshold,
      });
    }
  }, [product, reset]);

  const stockMutation = useUpdateStock(() => onClose());

  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl border border-gray-200 w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Manage Stock</h2>
            <p className="text-xs text-gray-500 mt-0.5">{product.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit((values) =>
            stockMutation.mutate({
              id: product.id,
              payload: {
                stock: Number(values.stock),
                low_stock_threshold: Number(values.low_stock_threshold),
              },
            })
          )}
          className="p-5 space-y-5"
        >
          <Form
            fieldConfigs={STOCK_FIELDS}
            register={register}
            errors={errors}
            gridClassName="grid grid-cols-1 gap-4"
          />

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={stockMutation.isPending}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50 cursor-pointer"
            >
              {stockMutation.isPending ? 'Saving...' : 'Update Stock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
