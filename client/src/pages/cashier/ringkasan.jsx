import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { getOrders, payOrder } from "../../data/orders";
import { formatCurrency } from "../../data/menu";
import { Card, Modal } from "../../components/cards";

function getOrderLabel(order) {
    const tableName = order.tableName || order.table?.name;
    const customerName = order.customerName?.trim();

    if (customerName && tableName) return `${customerName} - ${tableName}`;
    return customerName || tableName || "Pesanan";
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
    const [paymentMethod, setPaymentMethod] = useState("CASH");
    const [amountPaid, setAmountPaid] = useState("");
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    const ordersQuery = useQuery({
        queryKey: ["orders"],
        queryFn: getOrders,
        refetchInterval: 10000,
    });

    const paymentMutation = useMutation({
        mutationFn: () => {
            if (!selectedOrder) throw new Error("Pilih pesanan terlebih dahulu.");
            const amount = Number(amountPaid);
            if (!Number.isSafeInteger(amount) || amount < Number(selectedOrder.total)) {
                throw new Error("Jumlah pembayaran harus sama dengan atau lebih besar dari total pesanan.");
            }
            return payOrder({
                id: selectedOrder.id,
                paymentMethod,
                amountPaid: amount,
            });
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["orders"] });
            closeModal();
            navigate("/riwayat");
        },
    });

    const orders = ordersQuery.data ?? [];
    const servedOrders = orders.filter((order) => order.status === "SERVED");
    const paidOrders = orders.filter((order) => order.status === "PAID");

    const summaryCards = [
        { label: "Pesanan Sudah Disajikan", count: servedOrders.length, loading: ordersQuery.isLoading },
        { label: "Pesanan Sudah Dibayar", count: paidOrders.length, loading: ordersQuery.isLoading },
        { label: "Total pesanan", count: orders.length },
    ];

    function openPayment(order) {
        setSelectedOrder(order);
        setPaymentMethod("CASH");
        setAmountPaid(String(Math.ceil(Number(order.total))));
        paymentMutation.reset();
        const dialog = document.getElementById("cashier-payment-modal");
        if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
    }

    function closeModal() {
        const dialog = document.getElementById("cashier-payment-modal");
        if (dialog instanceof HTMLDialogElement && dialog.open) dialog.close();
        setSelectedOrder(null);
        paymentMutation.reset();
    }

    const totalPaidItems = (order) => order.items.reduce((total, item) => total + item.quantity, 0);

    return (
        <div className="space-y-6">
            {ordersQuery.error && (
                <p role="alert" className="rounded-xl bg-red-100 p-3 text-red-700">
                    {ordersQuery.error.message}
                </p>
            )}

            <div className="grid gap-5 sm:grid-cols-3">
                {summaryCards.map((card) => (
                    <CountCard key={card.label} label={card.label} count={card.count} loading={card.loading}/>
                ))}
            </div>

            <Card height={"360px"}>
                <h1 className="text-2xl font-medium">Antrian Pesanan</h1>
                <hr className="my-4 border-black/30" />
                <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-4 border-b border-gray-300 px-3 pb-2 text-sm text-gray-500">
                    <span>Nama meja dan pelanggan</span>
                    <span>Total pesanan</span>
                    <span>Total harga</span>
                </div>

                {ordersQuery.isLoading ? (
                    <div className="mt-3 space-y-2">
                        {Array.from({ length: 5 }, (_, index) => (
                            <div key={index} className="h-12 animate-pulse rounded-xl bg-gray-200" />
                        ))}
                    </div>
                ) : servedOrders.length === 0 ? (
                    <p className="py-5 text-sm text-gray-500">Belum ada pesanan yang menunggu pembayaran.</p>
                ) : (
                    <div className="mt-3 space-y-2">
                        {servedOrders.map((order) => (
                            <button
                                key={order.id}
                                type="button"
                                onClick={() => openPayment(order)}
                                className="grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 rounded-xl bg-gray-200 px-3 py-3 text-left transition hover:bg-gray-300 focus-visible:outline-2 focus-visible:outline-[#9e6d3b]"
                            >
                                <span className="truncate font-medium">Pesanan {getOrderLabel(order)}</span>
                                <span>{totalPaidItems(order)}</span>
                                <span className="font-medium">{formatCurrency(order.total)}</span>
                            </button>
                        ))}
                    </div>
                )}
            </Card>

            <Modal
                modalFor="cashier-payment-modal"
                title="Detail Pesanan"
                headerContent={selectedOrder && <p className="text-sm text-gray-600">Pesanan {getOrderLabel(selectedOrder)}</p>}
                className="fixed left-1/2 top-1/2 m-0 max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
                closeDisabled={paymentMutation.isPending}
                onClose={() => {
                    setSelectedOrder(null);
                    paymentMutation.reset();
                }}
            >
                <div className="max-h-[38vh] space-y-3 overflow-y-auto">
                    {selectedOrder?.items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-4 rounded-xl bg-gray-100 p-4">
                            <div className="min-w-0">
                                <p className="truncate text-lg font-medium">{item.menuItemName}</p>
                                {item.menuItemCategory && <p className="text-sm text-gray-500">{item.menuItemCategory}</p>}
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

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                        <label htmlFor="payment-method" className="mb-1 block text-sm">Metode Pembayaran</label>
                        <select
                            id="payment-method"
                            value={paymentMethod}
                            onChange={(event) => setPaymentMethod(event.target.value)}
                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3"
                            disabled={paymentMutation.isPending}
                        >
                            <option value="CASH">Tunai</option>
                            <option value="QRIS">QRIS</option>
                            <option value="DEBIT_CARD">Kartu Debit</option>
                            <option value="BANK_TRANSFER">Transfer Bank</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="amount-paid" className="mb-1 block text-sm">Jumlah Dibayar</label>
                        <input
                            id="amount-paid"
                            type="number"
                            min={selectedOrder ? Math.ceil(Number(selectedOrder.total)) : 1}
                            step="1"
                            onChange={(event) => setAmountPaid(event.target.value)}
                            className="w-full rounded-xl border border-gray-300 px-4 py-3"
                            disabled={paymentMutation.isPending}
                        />
                    </div>
                </div>
                {selectedOrder && Number(amountPaid) >= Number(selectedOrder.total) && (
                    <p className="mt-3 text-right text-sm text-gray-700">
                        Kembalian: {formatCurrency(Number(amountPaid) - Number(selectedOrder.total))}
                    </p>
                )}
                {paymentMutation.error && (
                    <p role="alert" className="mt-3 text-sm text-red-700">{paymentMutation.error.message}</p>
                )}
                <button
                    type="button"
                    onClick={() => paymentMutation.mutate()}
                    disabled={
                        !selectedOrder
                        || paymentMutation.isPending
                        || !Number.isSafeInteger(Number(amountPaid))
                        || Number(amountPaid) < Number(selectedOrder.total)
                    }
                    className="mt-4 w-full rounded-xl bg-blue-500 p-3 text-white hover:bg-blue-400 disabled:cursor-not-allowed disabled:bg-gray-400"
                >
                    {paymentMutation.isPending ? "Menyimpan pembayaran..." : "Konfirmasi Pembayaran"}
                </button>
            </Modal>
        </div>
    );
}

