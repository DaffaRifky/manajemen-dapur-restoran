import { getSupabaseSession } from "../lib/supabaseSession";

export type Staff = {
    id: string,
    username: string,
    email: string,
    role: "Waiter" | "Chef" | "Cashier",
}

type StaffPayload = Pick<Staff, "username" | "email"> & { password?: string };

type RoleRes = {
    staff: Staff[]
}

async function staffRequest(path: string, method: "PATCH" | "DELETE", body?: StaffPayload) {
    const session = await getSupabaseSession();
    if (!session) throw new Error("No active session");

    const response = await fetch(path, {
        method,
        headers: {
            Authorization: `Bearer ${session.access_token}`,
            ...(body ? { "Content-Type": "application/json" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({})) as {
            message?: string;
            fieldErrors?: Record<string, string[]>;
        };
        const fieldError = Object.values(error.fieldErrors ?? {})
            .flat()
            .join(" ");
        throw new Error(error.message ?? fieldError ?? `Staff request failed (${response.status})`);
    }
}

export async function getStaff(): Promise<Staff[]>{
    const session = await getSupabaseSession();

    if (!session) throw new Error("No active session");

    const response = await fetch(`/api/staff`, {
        headers: {
            Authorization: `Bearer ${session.access_token}`,
        },
    })

    if (!response.ok) {
        throw new Error(`could not load staff ${response.status}`);
    }

    const body = await response.json() as RoleRes;
    return body.staff;
}

export async function updateStaff(id: string, staff: StaffPayload): Promise<void> {
    await staffRequest(`/api/staff/${encodeURIComponent(id)}`, "PATCH", staff);
}

export async function deleteStaff(id: string): Promise<void> {
    await staffRequest(`/api/staff/${encodeURIComponent(id)}`, "DELETE");
}

