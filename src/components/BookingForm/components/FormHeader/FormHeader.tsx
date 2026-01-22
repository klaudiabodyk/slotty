interface FormHeaderProps {
  title: string;
}

export default function FormHeader({ title }: FormHeaderProps) {
  return <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">{title}</h2>;
}
