import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Controller } from 'react-hook-form';
import type {
  Control,
  FieldErrors,
  FieldValues,
  Path,
  RegisterOptions,
  UseFormRegister,
  UseFormSetValue,
} from 'react-hook-form';
import { Eye, EyeOff, Upload, X } from 'lucide-react';

export interface SelectOption {
  value: string | number;
  label: string;
}

export type FieldType =
  | 'text'
  | 'email'
  | 'password'
  | 'number'
  | 'textarea'
  | 'select'
  | 'checkbox'
  | 'file'
  | 'date'
  | 'hidden';

export interface FieldConfig<T extends FieldValues = FieldValues> {
  name: Path<T>;
  label: string;
  type?: FieldType;
  isTextArea?: boolean;
  options?: SelectOption[];
  placeholder?: string;
  required?: boolean;
  isDisabled?: boolean;
  rules?: RegisterOptions<T, Path<T>>;
  onChangeHandler?: (value: unknown) => void;
  accept?: string;
  previewUrl?: string | null;
  step?: number | string;
  min?: number | string;
  max?: number | string;
  allowDecimal?: boolean;
  rows?: number;
  fullWidth?: boolean;
  className?: string;
}

export interface FormProps<T extends FieldValues = FieldValues> {
  fieldConfigs: FieldConfig<T>[];
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  control?: Control<T>;
  setValue?: UseFormSetValue<T>;
  gridClassName?: string;
  formElementClassName?: string;
  serverError?: string | string[] | null;
  showPasswordFields?: Record<string, boolean>;
  togglePasswordVisibility?: (name: string) => void;
}

function FileFieldInput({
  id,
  value,
  onChange,
  accept,
  isDisabled,
  previewUrl,
}: {
  id: string;
  value: unknown;
  onChange: (file: File | null) => void;
  accept?: string;
  isDisabled?: boolean;
  previewUrl?: string | null;
}) {
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const selectedFile = value instanceof File ? value : null;

  useEffect(() => {
    if (!selectedFile) {
      setLocalPreview(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setLocalPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const activePreview = localPreview ?? previewUrl ?? null;

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {activePreview && (
        <img
          src={activePreview}
          alt="Preview"
          className="w-14 h-14 rounded-lg object-cover border border-gray-200"
        />
      )}
      <label
        htmlFor={id}
        className={`inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-50 border border-gray-300 rounded-lg hover:bg-gray-100 ${
          isDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        <Upload className="w-4 h-4" />
        <span className="truncate max-w-[200px]">
          {selectedFile ? selectedFile.name : 'Choose file'}
        </span>
        <input
          id={id}
          type="file"
          accept={accept}
          disabled={isDisabled}
          className="hidden"
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        />
      </label>
      {selectedFile && !isDisabled && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="text-xs text-gray-500 hover:text-red-600 cursor-pointer"
        >
          Remove
        </button>
      )}
    </div>
  );
}

export default function Form<T extends FieldValues = FieldValues>({
  fieldConfigs,
  register,
  errors,
  control,
  gridClassName = 'grid grid-cols-1 md:grid-cols-2 gap-4',
  formElementClassName = '',
  serverError = null,
  showPasswordFields,
  togglePasswordVisibility,
}: FormProps<T>) {
  const [error, setError] = useState<string | string[] | null>(serverError);
  const [internalShowPasswords, setInternalShowPasswords] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setError(serverError);
  }, [serverError]);

  const activeShowPasswords = showPasswordFields ?? internalShowPasswords;
  const handleTogglePassword = (name: string) => {
    if (togglePasswordVisibility) {
      togglePasswordVisibility(name);
    } else {
      setInternalShowPasswords((prev) => ({ ...prev, [name]: !prev[name] }));
    }
  };

  const baseInputClass = (hasError: boolean) =>
    `w-full border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed ${
      hasError
        ? 'border-red-400 focus:ring-red-400'
        : 'border-gray-300 focus:ring-indigo-500'
    }`;

  return (
    <div className="space-y-4">
      <div className={gridClassName}>
        {fieldConfigs.map((field) => {
          const {
            name,
            label,
            type = 'text',
            isTextArea = false,
            options = [],
            placeholder = '',
            required = false,
            isDisabled = false,
            rules,
            onChangeHandler,
            accept,
            previewUrl,
            step,
            min,
            max,
            allowDecimal = false,
            rows = 3,
            fullWidth = false,
            className = '',
          } = field;

          const fieldError = errors[name];
          const hasError = Boolean(fieldError);
          const mergedRules: RegisterOptions<T, Path<T>> = {
            ...(required ? { required: `${label} is required` } : {}),
            ...rules,
          };

          if (type === 'hidden') {
            return <input key={name} type="hidden" id={name} {...register(name, mergedRules)} />;
          }

          const wrapperClass = fullWidth
            ? 'col-span-full'
            : className || formElementClassName;

          const renderTextArea = isTextArea || type === 'textarea';

          if (type === 'checkbox') {
            const reg = register(name, mergedRules);
            return (
              <div key={name} className={wrapperClass}>
                <label
                  htmlFor={name}
                  className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer"
                >
                  <input
                    id={name}
                    type="checkbox"
                    disabled={isDisabled}
                    className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    {...reg}
                    onChange={(e) => {
                      reg.onChange(e);
                      onChangeHandler?.(e.target.checked);
                    }}
                  />
                  <span>
                    {label} {required && <span className="text-red-500">*</span>}
                  </span>
                </label>
                {hasError && (
                  <p className="text-xs text-red-600 mt-1">{fieldError?.message as ReactNode}</p>
                )}
              </div>
            );
          }

          return (
            <div key={name} className={wrapperClass}>
              <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
                {label} {required && <span className="text-red-500">*</span>}
              </label>

              {renderTextArea ? (
                (() => {
                  const reg = register(name, mergedRules);
                  return (
                    <textarea
                      id={name}
                      rows={rows}
                      placeholder={placeholder}
                      disabled={isDisabled}
                      className={baseInputClass(hasError)}
                      {...reg}
                      onChange={(e) => {
                        reg.onChange(e);
                        onChangeHandler?.(e.target.value);
                      }}
                    />
                  );
                })()
              ) : type === 'select' ? (
                (() => {
                  const reg = register(name, mergedRules);
                  return (
                    <select
                      id={name}
                      disabled={isDisabled}
                      className={baseInputClass(hasError)}
                      {...reg}
                      onChange={(e) => {
                        reg.onChange(e);
                        onChangeHandler?.(e.target.value);
                      }}
                    >
                      {placeholder && <option value="">{placeholder}</option>}
                      {options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  );
                })()
              ) : type === 'password' ? (
                (() => {
                  const isVisible = Boolean(activeShowPasswords[name]);
                  const reg = register(name, mergedRules);
                  return (
                    <div className="relative">
                      <input
                        id={name}
                        type={isVisible ? 'text' : 'password'}
                        placeholder={placeholder}
                        disabled={isDisabled}
                        className={`${baseInputClass(hasError)} pr-10`}
                        {...reg}
                        onChange={(e) => {
                          reg.onChange(e);
                          onChangeHandler?.(e.target.value);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => handleTogglePassword(name)}
                        aria-label={isVisible ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                      >
                        {isVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  );
                })()
              ) : type === 'number' ? (
                (() => {
                  const reg = register(name, mergedRules);
                  return (
                    <input
                      id={name}
                      type="number"
                      step={step}
                      min={min}
                      max={max}
                      placeholder={placeholder}
                      inputMode={allowDecimal ? 'decimal' : 'numeric'}
                      disabled={isDisabled}
                      className={baseInputClass(hasError)}
                      {...reg}
                      onKeyDown={(e) => {
                        if (['e', 'E', '+', '-'].includes(e.key)) {
                          e.preventDefault();
                        }
                        if (!allowDecimal && e.key === '.') {
                          e.preventDefault();
                        }
                      }}
                      onInput={(e: FormEvent<HTMLInputElement>) => {
                        const input = e.currentTarget;
                        const raw = input.value;
                        const sanitized = allowDecimal
                          ? raw.replace(/[^0-9.]/g, '')
                          : raw.replace(/[^0-9]/g, '');
                        if (sanitized !== raw) {
                          input.value = sanitized;
                        }
                      }}
                      onChange={(e) => {
                        reg.onChange(e);
                        onChangeHandler?.(e.target.value);
                      }}
                    />
                  );
                })()
              ) : type === 'file' && control ? (
                <Controller
                  name={name}
                  control={control}
                  rules={mergedRules}
                  render={({ field: ctrlField }) => (
                    <FileFieldInput
                      id={name}
                      value={ctrlField.value}
                      accept={accept}
                      isDisabled={isDisabled}
                      previewUrl={previewUrl}
                      onChange={(file) => {
                        ctrlField.onChange(file);
                        onChangeHandler?.(file);
                      }}
                    />
                  )}
                />
              ) : (
                (() => {
                  const reg = register(name, mergedRules);
                  return (
                    <input
                      id={name}
                      type={type}
                      placeholder={placeholder}
                      disabled={isDisabled}
                      className={baseInputClass(hasError)}
                      {...reg}
                      onChange={(e) => {
                        reg.onChange(e);
                        onChangeHandler?.(e.target.value);
                      }}
                    />
                  );
                })()
              )}

              {hasError && (
                <div className="text-xs text-red-600 mt-1">
                  {Array.isArray(fieldError?.message)
                    ? (fieldError.message as string[]).map((msg, idx) => <div key={idx}>{msg}</div>)
                    : (fieldError?.message as ReactNode)}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <div>
            {Array.isArray(error) ? (
              <ul className="list-disc pl-4 space-y-0.5">
                {error.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            ) : (
              <span>{error}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="text-red-500 hover:text-red-700 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
