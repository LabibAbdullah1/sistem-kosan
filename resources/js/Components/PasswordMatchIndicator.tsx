interface PasswordMatchIndicatorProps {
    password: string;
    confirmation: string;
}

export default function PasswordMatchIndicator({ password, confirmation }: PasswordMatchIndicatorProps) {
    if (!password && !confirmation) return null;

    const lengthValid = password.length >= 6;
    const matchValid = confirmation.length > 0 && password === confirmation;

    return (
        <div className="space-y-1 rounded-[5px] border border-[#e4e4e7] bg-[#fafafa] px-3 py-2 text-xs">
            <p className={lengthValid ? 'text-emerald-700' : 'text-rose-700'}>
                {lengthValid ? 'Minimal 6 karakter terpenuhi' : 'Kata sandi minimal 6 karakter'}
            </p>
            {confirmation.length > 0 ? (
                <p className={matchValid ? 'text-emerald-700' : 'text-rose-700'}>
                    {matchValid ? 'Kata sandi dan konfirmasi cocok' : 'Konfirmasi kata sandi belum cocok'}
                </p>
            ) : null}
        </div>
    );
}
