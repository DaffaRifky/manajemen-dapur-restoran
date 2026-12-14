import { useEffect, useState, type ChangeEvent, type SubmitEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InputField } from "../components/inputComponents";
import { createMeja, deleteMeja, updateMeja, type Meja } from "../data/meja";

type MejaValues = {
    name: string;
    chairs: number | null;
};

const initialValues: MejaValues = { name: "", chairs: null };

function MejaFields({ values, onChange }: { values: MejaValues; onChange: (values: MejaValues) => void }) {
    return (
        <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
                <InputField
                    type="text"
                    label="Nama Meja"
                    placeholder="Masukkan nama meja"
                    value={values.name}
                    onChange={(event: ChangeEvent<HTMLInputElement>) => onChange({ ...values, name: event.target.value })}
                />
            </div>
            <div>
            <InputField
                type="number"
                label="Jumlah Kursi"
                value={values.chairs ?? 0}
                onChange={(event: ChangeEvent<HTMLInputElement>) => onChange({
                    ...values,
                    chairs: event.target.value === "" ? null : Number(event.target.value),
                })}
            />
            </div>
        </div>
    );
}

function MejaSubmitButton({ pending, label }: { pending: boolean; label: string }) {
    return (
        <button
            type="submit"
            disabled={pending}
            className="p-2 w-full rounded-xl mt-4 bg-blue-500 hover:bg-blue-400 cursor-pointer text-center text-white w-full disabled:opacity-60"
        >
            {pending ? "Menyimpan..." : label}
        </button>
    );
}

export function AddMejaForm({ onSuccess }: { onSuccess: () => void }) {
    const [values, setValues] = useState<MejaValues>(initialValues);
    const queryClient = useQueryClient();
    const mutation = useMutation({
        mutationFn: () => {
            if (values.chairs === null) throw new Error("Masukkan jumlah kursi.");
            return createMeja({ name: values.name.trim(), chairs: values.chairs });
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["meja"] });
            setValues(initialValues);
            onSuccess();
        },
    });

    function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        mutation.mutate();
    }

    return (
        <form onSubmit={handleSubmit}>
            {mutation.error && <p role="alert" className="mb-2 text-sm text-red-700">{mutation.error.message}</p>}
            <MejaFields values={values} onChange={setValues} />
            <MejaSubmitButton pending={mutation.isPending} label="Simpan" />
        </form>
    );
}

export function EditMejaForm({ meja, onSuccess, deleteModalId }: {
    meja: Meja;
    onSuccess: () => void;
    deleteModalId: string;
}) {
    const [values, setValues] = useState<MejaValues>({ name: meja.name, chairs: meja.chairs });
    const queryClient = useQueryClient();

    useEffect(() => {
        setValues({ name: meja.name, chairs: meja.chairs });
    }, [meja]);

    const mutation = useMutation({
        mutationFn: () => {
            if (values.chairs === null) throw new Error("Masukkan jumlah kursi.");
            return updateMeja(meja.id, { name: values.name.trim(), chairs: values.chairs });
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["meja"] });
            onSuccess();
        },
    });

    function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        mutation.mutate();
    }

    return (
        <form onSubmit={handleSubmit}>
            {mutation.error && <p role="alert" className="mb-2 text-sm text-red-700">{mutation.error.message}</p>}
            <MejaFields values={values} onChange={setValues} />

            <div className="flex flex-row gap-2">
                <MejaSubmitButton pending={mutation.isPending} label="Simpan Perubahan" />
                <button
                    type="button"
                    onClick={() => {
                        const dialog = document.getElementById(deleteModalId);
                        if (dialog instanceof HTMLDialogElement) dialog.showModal();
                    }}
                    className="mt-4 p-2 w-full rounded-xl bg-red-500 hover:bg-red-400 text-white"
                >
                    Hapus Meja
                </button>
            </div>

        </form>
    );
}

export function DeleteMejaForm({ meja, onSuccess }: { meja: Meja; onSuccess: () => void }) {
    const [errorMessage, setErrorMessage] = useState("");
    const queryClient = useQueryClient();
    const mutation = useMutation({
        mutationFn: () => deleteMeja(meja.id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["meja"] });
            onSuccess();
        },
        onError: (error: Error) => setErrorMessage(error.message),
    });

    return (
        <div>
            <p>Hapus {meja.name}? Tindakan ini tidak dapat dibatalkan.</p>
            {errorMessage && <p role="alert" className="mt-2 text-sm text-red-700">{errorMessage}</p>}
            <button
                type="button"
                disabled={mutation.isPending}
                onClick={() => {
                    setErrorMessage("");
                    mutation.mutate();
                }}
                className="p-2 rounded-xl mt-4 bg-red-500 hover:bg-red-400 text-white w-full disabled:opacity-60"
            >
                {mutation.isPending ? "Menghapus..." : "Hapus Meja"}
            </button>
        </div>
    );
}
