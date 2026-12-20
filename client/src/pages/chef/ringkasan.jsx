import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getOrders, markOrderReady, processOrder } from "../../data/orders";
import { formatCurrency } from "../../data/menu";
import { Card, Modal } from "../../components/cards";

function getOrderLabel(order) {
    const tableName = order.tableName || order.table?.name;
    const customerName = order.customerName?.trim();

    if (customerName && tableName) return `${customerName} - ${tableName}`;
    return customerName || tableName || "Pesanan";
}

function OrderRow({ order, onClick, clickable = true }) {
    const content = (
        <>
            <div className="min-w-0 flex-1 py-2 px-4">
                <p className="truncate text-lg font-medium">Pesanan {getOrderLabel(order)}</p>
                <p className="truncate text-sm text-gray-600">Catatan: {order.note || "-"}</p>
            </div>
            <span className="m-3 self-start rounded-lg bg-white/80 px-2 py-1 text-xs">{order.status}</span>
        </>
    );

    if (!clickable) {
        return (
            <div className="flex w-full items-center gap-3 rounded-xl bg-gray-200 text-left">
                {content}
            </div>
        );
    }

    return (
        <button
            type="button"
            onClick={onClick}
            className="flex w-full items-center gap-3 rounded-xl bg-gray-200 text-left transition hover:bg-gray-300 focus-visible:outline-2 focus-visible:outline-[#9e6d3b]"
        >
            {content}
        </button>
    );
}

function OrderList({ title, orders, onSelect, clickable = true, emptyMessage }) {
    return (
        <Card height={"360px"}>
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
                            clickable={clickable}
                            onClick={() => onSelect(order)}
                        />
                    ))}
                </div>
            )}
        </Card>
    );
}

function CountCard({ label, count, loading }) {
    return (
        <Card>
            <p className="text-base">{label}</p>
            <p className="mt-1 text-3xl">{loading ? "—" : count}</p>
        </Card>
    );
}

export default function Ringkasan() {
    const [selectedOrder, setSelectedOrder] = useState(null);
    const queryClient = useQueryClient();

    const ordersQuery = useQuery({
        queryKey: ["orders"],
        queryFn: getOrders,
        refetchInterval: 10000,
    });

    const processMutation = useMutation({
        mutationFn: (order) => order.status === "OPEN"
            ? processOrder(order.id)
            : markOrderReady(order.id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["orders"] });
            closeDialogs();
        },
    });

    const orders = ordersQuery.data ?? [];
    const openOrders = orders.filter((order) => order.status === "OPEN");
    const processedOrders = orders.filter((order) => order.status === "PROCESSED");
    const summaryCards = [
        { label: "Pesanan aktif", count: openOrders.length, loading: ordersQuery.isLoading },
        { label: "Sedang diproses", count: processedOrders.length, loading: ordersQuery.isLoading },
        { label: "Siap disajikan", count: orders.filter((order) => order.status === "READY").length, loading: ordersQuery.isLoading },
        { label: "Total pesanan", count: orders.length, loading: ordersQuery.isLoading },
    ];

    function openDetails(order) {
        setSelectedOrder(order);
        const dialog = document.getElementById("chef-order-details");
        if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
    }

    function closeDialogs() {
        for (const id of ["chef-order-details", "chef-process-confirmation"]) {
            const dialog = document.getElementById(id);
            if (dialog instanceof HTMLDialogElement && dialog.open) dialog.close();
        }
        setSelectedOrder(null);
        processMutation.reset();
    }

    function confirmProcessing() {
        const dialog = document.getElementById("chef-process-confirmation");
        if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
    }

    return (
        <div className="space-y-6">
            {ordersQuery.error && (
                <p role="alert" className="rounded-xl bg-red-100 p-3 text-red-700">
                    {ordersQuery.error.message}
                </p>
            )}

            <div className="grid gap-5 grid-cols-2 xl:grid-cols-4">
                {summaryCards.map((card) => (
                    <CountCard key={card.label} label={card.label} count={card.count} loading={card.loading}/>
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
                        orders={openOrders}
                        emptyMessage="Belum ada pesanan dalam antrian."
                        onSelect={openDetails}
                    />
                    <OrderList
                        title="Diproses di Dapur"
                        orders={processedOrders}
                        emptyMessage="Belum ada pesanan yang diproses."
                        onSelect={openDetails}
                    />
                </div>
            )}

            <Modal
                modalFor="chef-order-details"
                title="Detail Pesanan"
                headerContent={selectedOrder && <p className="text-sm text-gray-600">Pesanan {getOrderLabel(selectedOrder)}</p>}
                className="fixed left-1/2 top-1/2 m-0 max-h-[85vh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
                onClose={() => setSelectedOrder(null)}
            >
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
                    <span>Total:</span>
                    <span>{selectedOrder ? formatCurrency(selectedOrder.total) : formatCurrency(0)}</span>
                </div>
                <div className="mt-4 rounded-xl bg-gray-100 p-4">
                    <p className="font-medium">Catatan:</p>
                    <p className="mt-1 whitespace-pre-wrap text-gray-700">{selectedOrder?.note || "-"}</p>
                </div>
                {processMutation.error && (
                    <p role="alert" className="mt-3 text-sm text-red-700">{processMutation.error.message}</p>
                )}
                <button
                    type="button"
                    onClick={confirmProcessing}
                    disabled={!selectedOrder || processMutation.isPending}
                    className="mt-4 w-full rounded-xl bg-blue-500 p-3 text-white hover:bg-blue-400 disabled:opacity-60"
                >
                    {selectedOrder?.status === "PROCESSED" ? "Siap Disajikan" : "Proses Pesanan"}
                </button>
            </Modal>

            <Modal
                modalFor="chef-process-confirmation"
                title="Konfirmasi Pesanan"
                className="fixed left-1/2 top-1/2 m-0 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl"
                closeDisabled={processMutation.isPending}
                onClose={() => processMutation.reset()}
            >
                <p>
                    Yakin ingin mengubah status pesanan {selectedOrder && <strong>{getOrderLabel(selectedOrder)}</strong>} menjadi {selectedOrder?.status === "PROCESSED" ? "READY" : "PROCESSED"}?
                </p>
                {processMutation.error && (
                    <p role="alert" className="mt-3 text-sm text-red-700">{processMutation.error.message}</p>
                )}
                <div className="mt-5 flex gap-3">
                    <button
                        type="button"
                        onClick={() => {
                            const dialog = document.getElementById("chef-process-confirmation");
                            if (dialog instanceof HTMLDialogElement) dialog.close();
                            processMutation.reset();
                        }}
                        disabled={processMutation.isPending}
                        className="w-full rounded-xl border border-gray-300 p-3 hover:bg-gray-50 disabled:opacity-60"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={() => selectedOrder && processMutation.mutate(selectedOrder)}
                        disabled={!selectedOrder || processMutation.isPending}
                        className="w-full rounded-xl bg-blue-500 p-3 text-white hover:bg-blue-400 disabled:opacity-60"
                    >
                        {processMutation.isPending
                            ? "Menyimpan..."
                            : selectedOrder?.status === "PROCESSED" ? "Ya, siap disajikan" : "Ya, proses"}
                    </button>
                </div>
            </Modal>
        </div>
    );
}

