import { InputField } from "../components/inputComponents";
import { useEffect, useState, type SubmitEvent, type ChangeEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getSupabaseSession } from "../lib/supabaseSession";
import { deleteStaff, updateStaff, type Staff } from "../data/staff";

type StaffRole = "Waiter" | "Chef" | "Cashier";

type StaffValues = {
    username: string;
    role: StaffRole;
    email: string;
    password: string;
    confirmPassword: string;
};

type FieldErrors = Partial<Record<"username" | "role" | "email" | "password" | "confirmPassword", string | string[]>>;

function firstErrorMessage(error?: string | string[]) {
    return Array.isArray(error) ? error[0] ?? "" : error ?? "";
}

class StaffRequestError extends Error {
    fieldErrors?: FieldErrors;

    constructor(message: string, fieldErrors?: FieldErrors) {
        super(message);
        this.name = "StaffRequestError";
        if (fieldErrors !== undefined) this.fieldErrors = fieldErrors;
    }
}

export function AddStaffForm({role}: {role: StaffRole}){
    // inputed value
    const [staffVal, setStaffVal] = useState<StaffValues>({
        username: "",
        role: role,
        email: "",
        password: "",
        confirmPassword: "",
    })

    // error message
    const [validationError, setValidationError] = useState({
        passErr: "",
        userErr: "",
        emailErr: "",
    });

    // custom type untuk menunjukan error duplikat
    // logika respon dari server
    const queryClient = useQueryClient();
    const staffMutation = useMutation<{ userId: string }, StaffRequestError, Omit<typeof staffVal, "confirmPassword">>({
        mutationFn: async (staffData) => {
            const session = await getSupabaseSession();
            if (!session) throw new Error("No active session");

            const response = await fetch("/api/staff", {
                method: "POST",
                headers: { "Content-Type": "application/json",
                    "Authorization": `Bearer ${session?.access_token}`
                },
                body: JSON.stringify(staffData),
            });

            if (!response.ok) {
                const error = await response.json().catch(() => ({})) as {
                    message?: string;
                    fieldErrors?: FieldErrors;
                };
                throw new StaffRequestError(
                    error.message ?? "Staff failed. Please try again.",
                    error.fieldErrors,
                );
            }

            return response.json();
        },

        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["staff"] });
            setStaffVal({
                username: "",
                role: role,
                email: "",
                password: "",
                confirmPassword: "",
            });
        },
        onError: (error) => {
            setValidationError((current) => ({
                ...current,
                userErr: firstErrorMessage(error.fieldErrors?.username),
                emailErr: firstErrorMessage(error.fieldErrors?.email),
                passErr: firstErrorMessage(error.fieldErrors?.password),
            }));
        },
    });

    // logika submit form
    function handleSubmit(e: SubmitEvent<HTMLFormElement>){
        e.preventDefault();
        setValidationError({
            passErr: "",
            userErr: "",
            emailErr: ""
        });
        if (staffVal.password !== staffVal.confirmPassword) {
            setValidationError(prev => ({...prev, passErr: "Passwords do not match."}));
            return;
        } else if (staffVal.password.length < 8) {
            setValidationError(prev => ({...prev, passErr: "Password must be at least 8 characters."}));
            return;
        } else if (staffVal.username.trim() === "") {
            setValidationError(prev => ({...prev, userErr: "Username is required."}));
            return;
        } else if (staffVal.email.trim() === "") {
            setValidationError(prev => ({...prev, emailErr: "Email is required."}));
            return;
        }

        staffMutation.mutate({
            username: staffVal.username,
            email: staffVal.email,
            role: staffVal.role,
            password: staffVal.password,
        });
    }

    return(
        <form onSubmit={handleSubmit} noValidate>
            {/* global error message */}
            {staffMutation.error && !staffMutation.error.fieldErrors &&
                <div className="mb-2 p-3 bg-red-200 rounded-xl text-red-700 text-xs">
                    <p role="alert">{staffMutation.error.message}</p>
                </div>
            }

            <InputField
                textColor="black"
                type="text"
                label="Name"
                value={staffVal.username}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setStaffVal({
                    ...staffVal, username: e.target.value
                })}
                error={validationError.userErr}
            />

            <InputField
                textColor="black"
                type="email"
                label="Email"
                value={staffVal.email}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setStaffVal({
                    ...staffVal, email: e.target.value
                })}
                error={validationError.emailErr}
            />

            <InputField
                textColor="black"
                type="password"
                label="Password"
                value={staffVal.password}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setStaffVal({
                    ...staffVal, password: e.target.value
                })}
                error={validationError.passErr}
            />

            <InputField
                textColor="black"
                type="password"
                label="Confirm Password"
                value={staffVal.confirmPassword}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setStaffVal({
                    ...staffVal, confirmPassword: e.target.value
                })}
                error={validationError.passErr}
            />

            <button
                type="submit"
                disabled={staffMutation.isPending}
                className="p-2 rounded-xl mt-4 bg-blue-500 hover:bg-blue-400 cursor-pointer text-center text-white w-full disabled:opacity-60"
            >
                {staffMutation.isPending ? "Menyimpan..." : "Simpan"}
            </button>
        </form>
    )
}

export function EditStaffForm({ staff, onSuccess }: { staff: Staff; onSuccess: () => void }){
    const [staffVal, setStaffVal] = useState({
        username: staff.username,
        email: staff.email,
        password: "",
        confirmPassword: ""
    });

    const [errorMessage, setErrorMessage] = useState("");

    const queryClient = useQueryClient();

    useEffect(() => {
        setStaffVal({
            username: staff.username,
            email: staff.email,
            password: "",
            confirmPassword: ""
        });
        setErrorMessage("");
    }, [staff]);

    const mutation = useMutation({
        mutationFn: () => updateStaff(staff.id, {
            username: staffVal.username,
            email: staffVal.email,
            ...(staffVal.password ? { password: staffVal.password } : {}),
        }),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["staff"] });
            onSuccess();
        },
        onError: (error: Error) => setErrorMessage(error.message),
    });

    function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        setErrorMessage("");
        if (!staffVal.username.trim()) {
            setErrorMessage("Name is required.");
            return;
        }
        if (!staffVal.email.trim()) {
            setErrorMessage("Email is required.");
            return;
        }
        if (staffVal.password && staffVal.password.length < 8) {
            setErrorMessage("Password must be at least 8 characters.");
            return;
        }
        if (staffVal.password !== staffVal.confirmPassword) {
            setErrorMessage("Passwords do not match.");
            return;
        }
        mutation.mutate();
    }

    return (
        <form onSubmit={handleSubmit} noValidate>
            {errorMessage && <p role="alert" className="mb-2 text-sm text-red-700">{errorMessage}</p>}
            <InputField
                textColor="black"
                type="text"
                label="Name"
                value={staffVal.username}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setStaffVal({ ...staffVal, username: e.target.value })}
            />
            <InputField
                textColor="black"
                type="email"
                label="Email"
                value={staffVal.email}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setStaffVal({ ...staffVal, email: e.target.value })}
            />
            <InputField
                textColor="black"
                type="password"
                label="New password (optional)"
                value={staffVal.password}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setStaffVal({ ...staffVal, password: e.target.value })}
            />
            <InputField
                textColor="black"
                type="password"
                label="Confirm new password"
                value={staffVal.confirmPassword}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setStaffVal({ ...staffVal, confirmPassword: e.target.value })}
            />
            <p className="mt-2 text-xs text-gray-600">Leave the password blank to keep the current one.</p>
            <button
                type="submit"
                disabled={mutation.isPending}
                className="p-2 rounded-xl mt-4 bg-blue-500 hover:bg-blue-400 cursor-pointer text-center text-white w-full disabled:opacity-60"
            >
                {mutation.isPending ? "Menyimpan..." : "Simpan"}
            </button>
        </form>
    );
}

export function DeleteStaffForm({ staff, onSuccess }: { staff: Staff; onSuccess: () => void }){
    const [errorMessage, setErrorMessage] = useState("");
    const queryClient = useQueryClient();
    const mutation = useMutation({
        mutationFn: () => deleteStaff(staff.id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["staff"] });
            onSuccess();
        },
        onError: (error: Error) => setErrorMessage(error.message),
    });

    return (
        <div>
            <p>Delete {staff.username}? This action cannot be undone.</p>
            {errorMessage && <p role="alert" className="mt-2 text-sm text-red-700">{errorMessage}</p>}
            <button
                type="button"
                disabled={mutation.isPending}
                onClick={() => mutation.mutate()}
                className="p-2 rounded-xl mt-4 bg-red-500 hover:bg-red-400 text-white w-full disabled:opacity-60"
            >
                {mutation.isPending ? "Menghapus..." : "Delete staff"}
            </button>
        </div>
    );
}