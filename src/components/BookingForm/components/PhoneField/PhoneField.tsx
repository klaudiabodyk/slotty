interface PhoneFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  error?: string
}

export default function PhoneField({
  label,
  value,
  onChange,
  placeholder,
  error,
}: PhoneFieldProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        {label}
      </label>
      <div
        className={`flex items-center overflow-hidden rounded-md border bg-white dark:bg-gray-700 ${
          error ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
        }`}
      >
        <input
          type="text"
          value="+48"
          disabled
          className="w-16 bg-gray-100 px-3 py-2 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
        />
        <input
          type="tel"
          inputMode="numeric"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="w-full px-3 py-2 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 min-h-[44px] text-base"
        />
      </div>
      {error && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{error}</p>}
    </div>
  )
}
