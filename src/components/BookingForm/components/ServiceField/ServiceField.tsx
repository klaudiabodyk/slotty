import type { Service } from '../../../../data/services';
import InfoTooltip from '../../../InfoTooltip/InfoTooltip';

interface ServiceFieldProps {
  label: string;
  tooltip?: string;
  serviceId: string;
  services: Service[];
  onChange: (value: string) => void;
  error?: string;
  minutesLabel: string;
  isDurationLocked: boolean;
  noServicesMessage?: string;
}

export default function ServiceField({
  label,
  tooltip,
  serviceId,
  services,
  onChange,
  error,
  minutesLabel,
  isDurationLocked,
  noServicesMessage,
}: ServiceFieldProps) {
  return (
    <div>
      <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        <span>{label}</span>
        {tooltip && <InfoTooltip content={tooltip} />}
      </label>
      <select
        value={serviceId}
        onChange={(event) => onChange(event.target.value)}
        className={`w-full px-3 py-2 border rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 ${
          error ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
        }`}
      >
        {services.map((service) => (
          <option key={service.id} value={service.id}>
            {service.name} ({service.duration} {minutesLabel})
          </option>
        ))}
      </select>
      {error && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{error}</p>}
      {isDurationLocked && services.length === 0 && noServicesMessage && (
        <p className="text-red-500 dark:text-red-400 text-xs mt-1">{noServicesMessage}</p>
      )}
    </div>
  );
}
