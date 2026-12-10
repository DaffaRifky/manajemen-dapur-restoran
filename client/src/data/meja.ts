import { getSupabaseSession } from "../lib/supabaseSession";

export type Meja = {
    id: number;
    name: string;
    chairs: number;
};

type MejaResponse = {
    meja: Meja[];
};

async function mejaRequest(path: string, method: "POST" | "PATCH" | "DELETE" | "GET", data?: Pick<Meja, "name" | "chairs">) {
    const session = await getSupabaseSession();
    if (!session) throw new Error("No active session");

    const response = await fetch(path, {
        method,
        headers: {
            Authorization: `Bearer ${session.access_token}`,
            ...(data ? { "Content-Type": "application/json" } : {}),
        },
        ...(data ? { body: JSON.stringify(data) } : {}),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({})) as { message?: string };
        throw new Error(error.message ?? `Meja request failed (${response.status})`);
    }

    if (response.status === 204) return;
    return response.json();
}

export async function getMeja(): Promise<Meja[]> {
    const body = await mejaRequest("/api/meja", "GET") as MejaResponse;
    return body.meja;
}

export async function createMeja(data: Pick<Meja, "name" | "chairs">): Promise<void> {
    await mejaRequest("/api/meja", "POST", data);
}

export async function updateMeja(id: number, data: Pick<Meja, "name" | "chairs">): Promise<void> {
    await mejaRequest(`/api/meja/${id}`, "PATCH", data);
}

export async function deleteMeja(id: number): Promise<void> {
    await mejaRequest(`/api/meja/${id}`, "DELETE");
}
