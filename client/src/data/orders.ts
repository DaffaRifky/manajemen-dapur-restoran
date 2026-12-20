import { getSupabaseSession } from "../lib/supabaseSession";

export type OrderStatus =
    | "OPEN"
    | "PROCESSED"
    | "READY"
    | "SERVED"
    | "PAID"
    | "CANCELLED"
    | "REFUNDED";

export type PaymentMethod = "CASH" | "QRIS" | "DEBIT_CARD" | "BANK_TRANSFER";

export type OrderItem = {
    id: number;
    menuItemId: number | null;
    menuItemName: string;
    menuItemCategory: string | null;
    unitPrice: number | string;
    quantity: number;
    subtotal: number | string;
};

export type Order = {
    id: number;
    status: OrderStatus;
    subtotal: number | string;
    total: number | string;
    createdAt: string;
    tableId: number | null;
    tableName: string | null;
    customerName: string | null;
    note: string | null;
    paidAt: string | null;
    paymentMethod: PaymentMethod | null;
    amountPaid: number | string | null;
    changeAmount: number | string | null;
    table: { name: string } | null;
    items: OrderItem[];
};

export type CreateOrderInput = {
    tableId: number;
    customerName: string;
    note: string;
    items: { menuItemId: number; quantity: number }[];
};

async function orderRequest<T>(path: string, method: "GET" | "POST" | "PATCH", data?: unknown): Promise<T> {
    const session = await getSupabaseSession();
    if (!session) throw new Error("Sesi login tidak ditemukan.");

    const response = await fetch(path, {
        method,
        headers: {
            Authorization: `Bearer ${session.access_token}`,
            ...(data ? { "Content-Type": "application/json" } : {}),
        },
        ...(data ? { body: JSON.stringify(data) } : {}),
    });

    const body = await response.json().catch(() => ({})) as { message?: string };
    if (!response.ok) {
        throw new Error(body.message ?? `Permintaan pesanan gagal (${response.status}).`);
    }

    return body as T;
}

export async function getOrders(): Promise<Order[]> {
    const response = await orderRequest<{ orders: Order[] }>("/api/orders", "GET");
    return response.orders;
}

export async function createOrder(data: CreateOrderInput): Promise<{ id: number; status: OrderStatus }> {
    return orderRequest<{ id: number; status: OrderStatus }>("/api/orders", "POST", data);
}

export async function serveOrder(id: number): Promise<void> {
    await orderRequest(`/api/orders/${id}/serve`, "PATCH");
}

export async function processOrder(id: number): Promise<void> {
    await orderRequest(`/api/orders/${id}/process`, "PATCH");
}

export async function markOrderReady(id: number): Promise<void> {
    await orderRequest(`/api/orders/${id}/ready`, "PATCH");
}

export async function payOrder(data: {
    id: number;
    paymentMethod: PaymentMethod;
    amountPaid: number;
}): Promise<void> {
    await orderRequest(`/api/orders/${data.id}/pay`, "PATCH", {
        paymentMethod: data.paymentMethod,
        amountPaid: data.amountPaid,
    });
}
