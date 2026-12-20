import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Modal } from "../../components/cards";
import { formatCurrency } from "../../data/menu";
import { getOrders } from "../../data/orders";

function getOrderLabel(order) {
    const tableName = order.tableName || order.table?.name;
    const customerName = order.customerName?.trim();

    if (customerName && tableName) return `${customerName} - ${tableName}`;
    return customerName || tableName || "Pesanan";
}

function formatDateTime(value) {
    if (!value) return "-";
    return new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(new Date(value));
}

function getPaymentMethodLabel(method) {
    const labels = {
        CASH: "Tunai",
        QRIS: "QRIS",
        DEBIT_CARD: "Kartu Debit",
        BANK_TRANSFER: "Transfer Bank",
    };
    return labels[method] ?? "-";
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[character]);
}

export default function Riwayat() {
    const [search, setSearch] = useState("");
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [printError, setPrintError] = useState("");

    const ordersQuery = useQuery({
        queryKey: ["orders"],
        queryFn: getOrders,
        refetchInterval: 10000,
    });

    const paidOrders = (ordersQuery.data ?? []).filter((order) => order.status === "PAID");
    const filteredOrders = useMemo(() => {
        const normalizedSearch = search.trim().toLocaleLowerCase("id-ID");
        if (!normalizedSearch) return paidOrders;
        return paidOrders.filter((order) => (
            getOrderLabel(order).toLocaleLowerCase("id-ID").includes(normalizedSearch)
        ));
    }, [paidOrders, search]);

    function openDetails(order) {
        setSelectedOrder(order);
        setPrintError("");
        const dialog = document.getElementById("cashier-history-details");
        if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
    }

    function printReceipt() {
        if (!selectedOrder) return;

        const printWindow = window.open("", "_blank", "popup,width=440,height=720");
        if (!printWindow) {
            setPrintError("Popup diblokir browser. Izinkan popup untuk mencetak struk.");
            return;
        }

        const itemsMarkup = selectedOrder.items.map((item) => `
            <tr>
                <td>${escapeHtml(item.menuItemName)} × ${item.quantity}</td>
                <td class="amount">${escapeHtml(formatCurrency(item.subtotal))}</td>
            </tr>
        `).join("");
        const paidDate = formatDateTime(selectedOrder.paidAt ?? selectedOrder.createdAt);
        const html = `<!doctype html>
            <html lang="id">
                <head>
                    <meta charset="utf-8">
                    <title>Struk Pesanan</title>
                    <style>
                        @page { margin: 0; }
                        body { box-sizing: border-box; font: 14px Arial, sans-serif; margin: 0 auto; max-width: 360px; padding: 12mm 10mm; color: #111; }
                        h1 { font-size: 20px; text-align: center; margin-bottom: 4px; }
                        .muted { color: #555; text-align: center; margin: 0 0 16px; }
                        .meta { border-block: 1px dashed #777; padding: 10px 0; line-height: 1.6; }
                        table { width: 100%; border-collapse: collapse; margin: 12px 0; }
                        td { padding: 6px 0; vertical-align: top; }
                        .amount { text-align: right; white-space: nowrap; padding-left: 12px; }
                        .total { border-top: 1px dashed #777; padding-top: 10px; line-height: 1.8; }
                        .thanks { text-align: center; margin-top: 20px; }
                        .back-button { display: block; width: 100%; margin-top: full; padding: 10px 14px; border: 0; border-radius: 8px; background: #2563eb; color: white; font-size: 14px; cursor: pointer; }
                        @media print {
                            body { padding: 12mm 10mm; }
                            .screen-only { display: none !important; }
                        }
                    </style>
                </head>
                <body>
                    <h1>Struk Pembayaran</h1>
                    <p class="muted">Pesanan ${escapeHtml(getOrderLabel(selectedOrder))}</p>
                    <div class="meta">
                        <div>Tanggal: ${escapeHtml(paidDate)}</div>
                        <div>Metode: ${escapeHtml(getPaymentMethodLabel(selectedOrder.paymentMethod))}</div>
                    </div>
                    <table><tbody>${itemsMarkup}</tbody></table>
                    <div class="total">
                        <div>Total: <span style="float:right">${escapeHtml(formatCurrency(selectedOrder.total))}</span></div>
                        <div>Dibayar: <span style="float:right">${escapeHtml(formatCurrency(selectedOrder.amountPaid ?? selectedOrder.total))}</span></div>
                        <div>Kembalian: <span style="float:right">${escapeHtml(formatCurrency(selectedOrder.changeAmount ?? 0))}</span></div>
                    </div>
                    ${selectedOrder.note ? `<p>Catatan: ${escapeHtml(selectedOrder.note)}</p>` : ""}
                    <p class="thanks">Terima kasih</p>
                    <button class="back-button screen-only" type="button" onclick="if (window.opener && !window.opener.closed) window.opener.focus(); window.close();">
                        Kembali
                    </button>
                    <script>window.onload = () => { window.print(); };</script>
                </body>
            </html>`;

        printWindow.document.open();
        printWindow.document.write(html);
        printWindow.document.close();
        setPrintError("");
    }

    return (
        <div className="space-y-5">
            {ordersQuery.error && (
                <p role="alert" className="rounded-xl bg-red-100 p-3 text-red-700">
                    {ordersQuery.error.message}
                </p>
            )}

            <label className="flex items-center gap-3 rounded-xl bg-gray-200 px-4 py-3">
                <Search className="shrink-0 text-gray-500" aria-hidden="true" />
                <span className="sr-only">Cari pesanan</span>
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Cari Pesanan"
                    className="w-full bg-transparent outline-none placeholder:text-gray-500"
                />
            </label>

            <div className="overflow-x-auto rounded-2xl bg-white shadow">
                <table className="w-full min-w-[760px] border-collapse text-left">
                    <thead>
                        <tr className="bg-[#e6a23c] text-white">
                            <th className="px-4 py-3 font-medium">Nama pelanggan dan meja</th>
                            <th className="px-4 py-3 font-medium">Total pesanan</th>
                            <th className="px-4 py-3 font-medium">Total harga</th>
                            <th className="px-4 py-3 font-medium">Tipe pembayaran</th>
                            <th className="px-4 py-3 font-medium">Tanggal dan waktu</th>
                        </tr>
                    </thead>
                    <tbody>
                        {ordersQuery.isLoading ? (
                            Array.from({ length: 6 }, (_, index) => (
                                <tr key={index} className={index % 2 === 0 ? "bg-gray-100" : "bg-gray-200"}>
                                    <td colSpan={5} className="h-12 px-4">
                                        <div className="h-4 animate-pulse rounded bg-gray-300" />
                                    </td>
                                </tr>
                            ))
                        ) : filteredOrders.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                                    {search ? "Tidak ada pesanan yang cocok." : "Belum ada riwayat pembayaran."}
                                </td>
                            </tr>
                        ) : (
                            filteredOrders.map((order, index) => (
                                <tr
                                    key={order.id}
                                    onClick={() => openDetails(order)}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter" || event.key === " ") {
                                            event.preventDefault();
                                            openDetails(order);
                                        }
                                    }}
                                    tabIndex={0}
                                    role="button"
                                    className={`${index % 2 === 0 ? "bg-gray-100" : "bg-gray-200"} cursor-pointer hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-[#9e6d3b]`}
                                >
                                    <td className="px-4 py-3 font-medium">{getOrderLabel(order)}</td>
                                    <td className="px-4 py-3">{order.items.reduce((sum, item) => sum + item.quantity, 0)}</td>
                                    <td className="px-4 py-3">{formatCurrency(order.total)}</td>
                                    <td className="px-4 py-3">{getPaymentMethodLabel(order.paymentMethod)}</td>
                                    <td className="px-4 py-3">{formatDateTime(order.paidAt ?? order.createdAt)}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <Modal
                modalFor="cashier-history-details"
                title="Detail Pesanan"
                headerContent={selectedOrder && <p className="text-sm text-gray-600">Pesanan {getOrderLabel(selectedOrder)}</p>}
                className="fixed left-1/2 top-1/2 m-0 max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
                onClose={() => {
                    setSelectedOrder(null);
                    setPrintError("");
                }}
            >
                <div className="max-h-[45vh] space-y-3 overflow-y-auto">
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
                <div className="space-y-2">
                    <div className="flex justify-between font-semibold">
                        <span>Total:</span>
                        <span>{selectedOrder ? formatCurrency(selectedOrder.total) : formatCurrency(0)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span>Pembayaran ({getPaymentMethodLabel(selectedOrder?.paymentMethod)}):</span>
                        <span>{formatCurrency(selectedOrder?.amountPaid ?? selectedOrder?.total ?? 0)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span>Kembalian:</span>
                        <span>{formatCurrency(selectedOrder?.changeAmount ?? 0)}</span>
                    </div>
                </div>
                {printError && <p role="alert" className="mt-3 text-sm text-red-700">{printError}</p>}
                <button
                    type="button"
                    onClick={printReceipt}
                    className="mt-4 w-full rounded-xl bg-blue-500 p-3 text-white hover:bg-blue-400"
                >
                    Cetak Struk
                </button>
            </Modal>
        </div>
    );
}

