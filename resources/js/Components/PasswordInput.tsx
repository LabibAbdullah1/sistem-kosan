import { useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
    value: string;
    onValueChange: (value: string) => void;
}

export default function PasswordInput({
    value,
    onValueChange,
    className = '',
    ...props
}: PasswordInputProps) {
    const [visible, setVisible] = useState(false);

    return (
        <div className="relative">
            <input
                {...props}
                type={visible ? 'text' : 'password'}
                value={value}
                onChange={(e) => onValueChange(e.target.value)}
                className={`min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] pr-12 pl-3 text-sm text-[#000000] ${className}`}
            />
            <button
                type="button"
                onClick={() => setVisible((prev) => !prev)}
                aria-label={visible ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                className="absolute top-1/2 right-0 flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-[5px] text-[#52525b] hover:text-[#000000]"
            >
                {visible ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.5} />
                )}
            </button>
        </div>
    );
}
