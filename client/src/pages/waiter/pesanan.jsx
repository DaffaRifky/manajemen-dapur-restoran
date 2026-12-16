import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { ChevronDown, ChevronUp, Minus } from "lucide-react";
import { ImageCard, Section } from "../../components/cards";
import { getMenuCategory, getMenuItem } from "../../data/menu";
import { createOrder, getOrders } from "../../data/orders";
import { formatCurrency } from "../../data/menu";
import { getMeja } from "../../data/meja";
import supabase from "../../lib/supabase";

export default function Pesanan() {
    const [orderVal, setOrderVal] = useState({
        selectedTableId: "",
        customerName: "",
        note: "",
        quantities: {},
    });
    const { selectedTableId, customerName, note, quantities } = orderVal;

    const queryClient = useQueryClient();
    const navigate = useNavigate();

    const categoriesQuery = useQuery({
        queryKey: ["menu-category"],
        queryFn: getMenuCategory,
    });
    const itemsQuery = useQuery({
        queryKey: ["menu-items"],
        queryFn: getMenuItem,
    });
    const tablesQuery = useQuery({
        queryKey: ["meja"],
        queryFn: getMeja,
    });
    const ordersQuery = useQuery({
        queryKey: ["orders"],
        queryFn: getOrders,
        refetchInterval: 10000,
    });

    const categories = categoriesQuery.data ?? [];
    const menuItems = itemsQuery.data ?? [];
    const mejaList = tablesQuery.data ?? [];
    const orders = ordersQuery.data ?? [];
    const isTableOccupied = (tableId) => orders.some(
        (order) => order.tableId === tableId && order.status !== "PAID",
    );
    const cartItems = menuItems.filter((item) => quantities[item.id] > 0);
    const total = cartItems.reduce(
        (sum, item) => sum + Number(item.price) * quantities[item.id],
        0,
    );

    const createOrderMutation = useMutation({
        mutationFn: () => {
            if (!selectedTableId) throw new Error("Pilih meja terlebih dahulu.");
            if (cartItems.length === 0) throw new Error("Pilih minimal satu menu.");

            return createOrder({
                tableId: Number(selectedTableId),
                customerName: customerName.trim(),
                note: note.trim(),
                items: cartItems.map((item) => ({
                    menuItemId: item.id,
                    quantity: quantities[item.id],
                })),
            });
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["orders"] });
            navigate("/ringkasan-waiter");
        },
        onError: async () => {
            await queryClient.invalidateQueries({ queryKey: ["orders"] });
        },
    });

    function changeQuantity(itemId, amount) {
        setOrderVal((current) => {
            const nextQuantity = (current.quantities[itemId] ?? 0) + amount;
            const next = { ...current.quantities };
            if (nextQuantity <= 0) {
                delete next[itemId];
            } else {
                next[itemId] = nextQuantity;
            }
            return { ...current, quantities: next };
        });
    }

    const queryError = categoriesQuery.error || itemsQuery.error || tablesQuery.error || ordersQuery.error;
    const isLoading = categoriesQuery.isLoading || itemsQuery.isLoading || tablesQuery.isLoading || ordersQuery.isLoading;

    const [isActive, setIsActive] = useState(false)

    return (
        <div className="grid items-start gap-6 xl:grid-cols-3">
            <section className="rounded-2xl bg-white/80 p-6 shadow xl:col-span-2">
                <h1 className="text-2xl font-semibold">Pilih Menu</h1>
                <hr className="my-4 border-black/20" />

                {queryError && (
                    <p role="alert" className="mb-4 text-sm text-red-700">{queryError.message}</p>
                )}

                {isLoading ? (
                <div className="animate-pulse">
                    <Section isLoading/>
                    <div className="grid grid-cols-2 gap-5 md:grid-cols-3 2xl:grid-cols-4 mb-8">
                        <ImageCard />
                        <ImageCard />
                        <ImageCard />
                    </div>
                    <Section isLoading />
                    <div className="grid grid-cols-2 gap-5 md:grid-cols-3 2xl:grid-cols-4 mb-8">
                        <ImageCard />
                        <ImageCard />
                    </div>
                </div>
                ) : categories.length === 0 ? (
                    <p className="text-gray-600">Belum ada kategori menu aktif.</p>
                ) : (
                    <div className="space-y-6">
                        {[...categories].sort((a, b) => a.name.localeCompare(b.name)).map((category) => {
                            const categoryItems = menuItems
                                .filter((item) => item.categoryId === category.id)
                                .sort((a, b) => a.name.localeCompare(b.name));

                            return (
                                <div key={category.id}>
                                    <Section text={category.name} readOnly />
                                    {categoryItems.length === 0 ? (
                                        <p className="text-sm text-gray-500">Belum ada menu di kategori ini.</p>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 2xl:grid-cols-4">
                                            {categoryItems.map((item) => {
                                                const imageUrl = item.imagePath
                                                    ? supabase.storage.from("menu item images").getPublicUrl(item.imagePath).data.publicUrl
                                                    : undefined;
                                                const quantity = quantities[item.id] ?? 0;

                                                return (
                                                    <ImageCard
                                                        key={item.id}
                                                        name={item.name}
                                                        subname={formatCurrency(item.price)}
                                                        image={imageUrl}
                                                        selectable
                                                        quantity={quantity}
                                                        onClick={() => changeQuantity(item.id, 1)}
                                                    />
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    createOrderMutation.mutate();
                }}
                className={`fixed inset-x-0 bottom-0 z-40 lg:z-0 max-h-[calc(100dvh-7rem)] w-full space-y-4 overflow-x-hidden rounded-t-2xl bg-white p-6 shadow-2xl transition-transform duration-300 ease-in-out xl:static xl:max-h-none xl:translate-y-0 xl:overflow-visible xl:rounded-2xl xl:shadow ${isActive ? "translate-y-0 overflow-y-auto lg:left-64 lg:w-auto" : "translate-y-[calc(100%-5.5rem)] overflow-y-hidden lg:left-64 lg:w-auto"}`}
            >
                <h2 className="hidden text-2xl font-semibold xl:flex">Buat Pesanan</h2>
                <button
                    type="button"
                    className="flex w-full items-center justify-between rounded-xl text-left text-2xl font-semibold xl:hidden"
                    aria-expanded={isActive}
                    aria-controls="waiter-order-form-fields"
                    onClick={() => setIsActive((active) => !active)}
                >
                    Buat Pesanan
                    {isActive ? <ChevronDown aria-hidden="true" /> : <ChevronUp aria-hidden="true" />}
                </button>

                <hr className=" xl:my-4 border-black/20" />

                <div id="waiter-order-form-fields" className="space-y-4">
                <div>
                    <label htmlFor="order-table" className="mb-1 block text-sm">Meja</label>
                    <select
                        id="order-table"
                        value={selectedTableId}
                        onChange={(event) => setOrderVal((current) => ({
                            ...current,
                            selectedTableId: event.target.value,
                        }))}
                        required
                        className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 focus:border-[#9e6d3b] focus:outline-none focus:ring-2 focus:ring-[#9e6d3b]/30"
                    >
                        <option value="">Pilih meja</option>
                        {mejaList.map((table) => {
                            const occupied = isTableOccupied(table.id);
                            return (
                                <option
                                    key={table.id}
                                    value={table.id}
                                    disabled={occupied || !ordersQuery.data}
                                >
                                    {table.name}{occupied ? " (Sedang digunakan)" : ""}
                                </option>
                            );
                        })}
                    </select>
                    {ordersQuery.isError && (
                        <p role="alert" className="mt-1 text-xs text-red-700">
                            Status meja tidak dapat dimuat. Coba muat ulang sebelum membuat pesanan.
                        </p>
                    )}
                    {!tablesQuery.isLoading && mejaList.length === 0 && (
                        <p className="mt-1 text-xs text-red-700">Belum ada meja yang tersedia.</p>
                    )}
                </div>

                <div>
                    <label htmlFor="customer-name" className="mb-1 block text-sm">Nama Pelanggan (opsional)</label>
                    <input
                        id="customer-name"
                        value={customerName}
                        onChange={(event) => setOrderVal((current) => ({
                            ...current,
                            customerName: event.target.value,
                        }))}
                        maxLength={100}
                        className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-[#9e6d3b] focus:outline-none focus:ring-2 focus:ring-[#9e6d3b]/30"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                        Jika kosong, pesanan akan ditampilkan dengan nama meja.
                    </p>
                </div>

                <div>
                    <p className="mb-2 text-sm">Menu</p>
                    {cartItems.length === 0 ? (
                        <p className="rounded-xl bg-gray-50 p-3 text-sm text-gray-500">Belum ada menu dipilih.</p>
                    ) : (
                        <ul className="max-h-52 space-y-2 overflow-y-auto">
                            {cartItems.map((item) => (
                                <li key={item.id} className="flex items-center gap-3 rounded-xl bg-gray-100 p-2">
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-medium">{item.name}</p>
                                        <p className="text-xs text-gray-600">
                                            {formatCurrency(item.price)} × {quantities[item.id]}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        aria-label={`Kurangi ${item.name}`}
                                        onClick={() => changeQuantity(item.id, -1)}
                                        className="rounded-lg p-2 text-red-600 hover:bg-red-100"
                                    >
                                        <Minus size={18} />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div>
                    <label htmlFor="order-note" className="mb-1 block text-sm">Catatan (opsional)</label>
                    <textarea
                        id="order-note"
                        value={note}
                        onChange={(event) => setOrderVal((current) => ({
                            ...current,
                            note: event.target.value,
                        }))}
                        maxLength={1000}
                        rows={3}
                        className="w-full resize-y rounded-xl border border-gray-300 px-4 py-3 focus:border-[#9e6d3b] focus:outline-none focus:ring-2 focus:ring-[#9e6d3b]/30"
                    />
                </div>

                {createOrderMutation.error && (
                    <p role="alert" className="text-sm text-red-700">{createOrderMutation.error.message}</p>
                )}

                <hr className="border-black/20" />
                <div className="flex items-center justify-between font-medium">
                    <span>Total:</span>
                    <span>{formatCurrency(total)}</span>
                </div>
                <button
                    type="submit"
                    disabled={!selectedTableId || isTableOccupied(Number(selectedTableId)) || !ordersQuery.data || cartItems.length === 0 || createOrderMutation.isPending || mejaList.length === 0}
                    className="w-full rounded-xl bg-blue-500 px-4 py-3 text-white hover:bg-blue-400 disabled:cursor-not-allowed disabled:bg-gray-400"
                >
                    {createOrderMutation.isPending ? "Membuat pesanan..." : "Buat Pesanan"}
                </button>
                </div>
            </form>
        </div>
    );
}
