import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { getOrders, serveOrder } from "../../data/orders";
import { formatCurrency } from "../../data/menu";

function getOrderLabel(order) {
    return order.customerName?.trim() || order.tableName || order.table?.name || "Pesanan";
}

function OrderRow({ order, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex w-full items-center gap-3 rounded-xl bg-gray-200 text-left transition hover:bg-gray-300 focus-visible:outline-2 focus-visible:outline-[#9e6d3b]"
        >
            <div className="h-[72px] w-[72px] shrink-0 rounded-xl bg-gray-300" />
            <div className="min-w-0 flex-1 py-2">
                <p className="truncate text-lg font-medium">{getOrderLabel(order)}</p>
                {order.status !== "READY" && (
                    <p className="truncate text-sm text-gray-600">
                        Catatan: {order.note || "-"}
                    </p>
                )}
            </div>
            <span className="mr-3 self-start rounded-lg bg-white/80 px-2 py-1 text-xs">{order.status}</span>
        </button>
    );
}

function OrderList({ title, orders, onSelect, emptyMessage }) {
    return (
        <section className="flex min-h-[360px] flex-col rounded-2xl bg-white p-6 shadow">
            <h2 className="text-2xl font-medium">{title}</h2>
            <hr className="my-4 border-black/30" />
            {orders.length === 0 ? (
                <p className="py-4 text-sm text-gray-500">{emptyMessage}</p>
            ) : (
                <div className="flex-1 space-y-3 overflow-y-auto pr-1 lg:max-h-[470px]">
                    {orders.map((order) => (
                        <OrderRow
                            key={order.id}
                            order={order}
                            onClick={() => onSelect(order)}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}

export function Ringkasan() {
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [dialogType, setDialogType] = useState(null);
    const queryClient = useQueryClient();

    const ordersQuery = useQuery({
        queryKey: ["orders"],
        queryFn: getOrders,
        refetchInterval: 10000,
    });

    const serveMutation = useMutation({
        mutationFn: (id) => serveOrder(id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["orders"] });
            closeDialog();
        },
    });

    const orders = ordersQuery.data ?? [];
    const activeOrders = orders.filter((order) => order.status === "OPEN" || order.status === "PROCESSED");
    const readyOrders = orders.filter((order) => order.status === "READY");
    const summaryCards = [
        { label: "Pesanan aktif", count: orders.filter((order) => order.status === "OPEN").length },
        { label: "Siap disajikan", count: readyOrders.length },
        { label: "Sudah disajikan", count: orders.filter((order) => order.status === "SERVED").length },
        { label: "Total pesanan", count: orders.length },
    ];

    function openDialog(order, type) {
        setSelectedOrder(order);
        setDialogType(type);
        const dialogId = type === "details" ? "waiter-order-details" : "waiter-serve-confirmation";
        const dialog = document.getElementById(dialogId);
        if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
    }

    function closeDialog() {
        for (const id of ["waiter-order-details", "waiter-serve-confirmation"]) {
            const dialog = document.getElementById(id);
            if (dialog instanceof HTMLDialogElement && dialog.open) dialog.close();
        }
        setSelectedOrder(null);
        setDialogType(null);
        serveMutation.reset();
    }

    return (
        <div className="space-y-6">
            {ordersQuery.error && (
                <p role="alert" className="rounded-xl bg-red-100 p-3 text-red-700">
                    {ordersQuery.error.message}
                </p>
            )}

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {summaryCards.map((card) => (
                    <article key={card.label} className="rounded-2xl bg-white p-4 shadow">
                        <p className="text-base">{card.label}</p>
                        <p className="mt-1 text-3xl">{ordersQuery.isLoading ? "—" : card.count}</p>
                    </article>
                ))}
            </div>

            {ordersQuery.isLoading ? (
                <div className="grid gap-6 lg:grid-cols-2">
                    <div className="h-[430px] animate-pulse rounded-2xl bg-white/70" />
                    <div className="h-[430px] animate-pulse rounded-2xl bg-white/70" />
                </div>
            ) : (
                <div className="grid gap-6 lg:grid-cols-2">
                    <OrderList
                        title="Antrian Pesanan"
                        orders={activeOrders}
                        emptyMessage="Belum ada pesanan dalam antrian."
                        onSelect={(order) => openDialog(order, "details")}
                    />
                    <OrderList
                        title="Perlu Disajikan"
                        orders={readyOrders}
                        emptyMessage="Tidak ada pesanan yang perlu disajikan."
                        onSelect={(order) => openDialog(order, "serve")}
                    />
                </div>
            )}

            <dialog
                id="waiter-order-details"
                className="fixed left-1/2 top-1/2 m-0 max-h-[85vh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl"
            >
                <div className="flex items-center">
                    <div>
                        <h2 className="text-2xl font-semibold">Detail Pesanan</h2>
                        {selectedOrder && <p className="text-sm text-gray-600">{getOrderLabel(selectedOrder)}</p>}
                    </div>
                    <button type="button" className="ml-auto rounded-lg p-2 hover:bg-gray-100" aria-label="Tutup" onClick={closeDialog}>
                        <X />
                    </button>
                </div>
                <hr className="my-4 border-black/30" />
                <div className="max-h-[50vh] space-y-3 overflow-y-auto">
                    {selectedOrder?.items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-4 rounded-xl bg-gray-100 p-4">
                            <div className="min-w-0">
                                <p className="truncate text-lg font-medium">{item.menuItemName}</p>
                                {item.menuItemCategory && (
                                    <p className="text-sm text-gray-500">{item.menuItemCategory}</p>
                                )}
                                <p className="text-sm text-gray-600">
                                    {formatCurrency(item.unitPrice)} × {item.quantity}
                                </p>
                            </div>
                            <p className="shrink-0 font-medium">{formatCurrency(item.subtotal)}</p>
                        </div>
                    ))}
                </div>
                <hr className="my-4 border-black/30" />
                <div className="flex justify-between font-semibold">
                    <span>Total</span>
                    <span>{selectedOrder ? formatCurrency(selectedOrder.total) : formatCurrency(0)}</span>
                </div>
                <div className="mt-4 rounded-xl bg-gray-100 p-4">
                    <p className="font-medium">Catatan</p>
                    <p className="mt-1 whitespace-pre-wrap text-gray-700">{selectedOrder?.note || "-"}</p>
                </div>
            </dialog>

            <dialog
                id="waiter-serve-confirmation"
                className="fixed left-1/2 top-1/2 m-0 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl"
            >
                <div className="flex items-center">
                    <h2 className="text-2xl font-semibold">Konfirmasi Pesanan</h2>
                    <button type="button" className="ml-auto rounded-lg p-2 hover:bg-gray-100" aria-label="Tutup" onClick={closeDialog} disabled={serveMutation.isPending}>
                        <X />
                    </button>
                </div>
                <hr className="my-4 border-black/30" />
                <p>
                    Tandai pesanan {selectedOrder && <strong>{getOrderLabel(selectedOrder)}</strong>} sebagai sudah disajikan?
                </p>
                {serveMutation.error && (
                    <p role="alert" className="mt-3 text-sm text-red-700">{serveMutation.error.message}</p>
                )}
                <div className="mt-5 flex gap-3">
                    <button
                        type="button"
                        onClick={closeDialog}
                        disabled={serveMutation.isPending}
                        className="w-full rounded-xl border border-gray-300 p-3 hover:bg-gray-50 disabled:opacity-60"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={() => selectedOrder && serveMutation.mutate(selectedOrder.id)}
                        disabled={!selectedOrder || serveMutation.isPending || dialogType !== "serve"}
                        className="w-full rounded-xl bg-blue-500 p-3 text-white hover:bg-blue-400 disabled:opacity-60"
                    >
                        {serveMutation.isPending ? "Menyimpan..." : "Ya, sudah disajikan"}
                    </button>
                </div>
            </dialog>
        </div>
    );
}

export default Ringkasan;
