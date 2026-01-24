interface FormActionsProps {
  isSubmitting: boolean;
  isSubmitDisabled: boolean;
  submitLabel: string;
  savingLabel: string;
  cancelLabel: string;
  onCancel?: () => void;
}

export default function FormActions({
  isSubmitting,
  isSubmitDisabled,
  submitLabel,
  savingLabel,
  cancelLabel,
  onCancel,
}: FormActionsProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 pt-4">
      <button
        type="submit"
        disabled={isSubmitDisabled}
        className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-4 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] text-base"
      >
        {isSubmitting ? savingLabel : submitLabel}
      </button>
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500 text-gray-800 dark:text-gray-200 font-medium py-2 px-4 rounded-md transition-colors min-h-[44px] text-base"
        >
          {cancelLabel}
        </button>
      )}
    </div>
  );
}
