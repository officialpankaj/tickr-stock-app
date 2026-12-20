import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { FieldError, FieldValues, Path, RegisterOptions, UseFormRegister } from "react-hook-form";

type FormInputProps<T extends FieldValues> = {
  name: Path<T>;
  label: string;
  placeholder: string;
  type?:
    | "text"
    | "password"
    | "email"
    | "date"
    | "checkbox"
    | "radio"
    | "color"
    | "number"
    | "range"
    | "file"
    | "time"
    | "tel"
    | "url";
  register: UseFormRegister<T>;
  error?: FieldError;
  validation?: RegisterOptions<T, Path<T>>;
  disabled?: boolean;
  value?: string;
};

const InputField = <T extends FieldValues>({
  name,
  label,
  placeholder,
  type = "text",
  register,
  error,
  validation,
  disabled,
  value,
}: FormInputProps<T>) => {
  return (
    <div className="space-y-2">
      <Label htmlFor={name} className="form-label">
        {label}
      </Label>
      <Input
        type={type}
        id={name}
        placeholder={placeholder}
        disabled={disabled}
        value={value}
        className={cn("form-input", { "cursor-not-allowed opacity-50": disabled })}
        {...register(name, validation)}
      />
      {error && <p className="text-sm text-red-500">{error.message}</p>}
    </div>
  );
};
export default InputField;