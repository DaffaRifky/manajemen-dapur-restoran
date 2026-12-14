import { useQuery } from "@tanstack/react-query";
import { getStaff } from "../data/staff";

export function StaffTable({ role, onEdit, onDelete }) {
    const { data, isPending, error } = useQuery({
        queryKey: ["staff"],
        queryFn: getStaff,
    });
    const staff = data ?? [];

    const filteredStaff = staff.filter((person) => person.role === role)

    return (
        <div className="w-full overflow-hidden rounded-lg shadow-md">

        {error && (
            <p role="alert" className="p-4 text-sm text-red-700">
            {error.message}
            </p>
        )}

        <table >
            <thead className="text-left">
                <tr>
                    <th>Nama</th>
                    <th>Email</th>
                    <th className="text-center">Action</th>
                </tr>
            </thead>

            <tbody>

            {isPending ? (
                <tr>
                    <td colSpan={3} className="text-center">
                        Loading...
                    </td>
                </tr>
            ) : filteredStaff.length > 0 ? (
                filteredStaff.map((person) => (
                    <tr
                        key={person.id}
                        className="even:bg-slate-200 hover:bg-gray-300"
                    >
                        <td>{person.username}</td>
                        <td>{person.email}</td>
                        <td>
                            <div className="flex items-start justify-center gap-2">
                                <button
                                    type="button"
                                    className="bg-green-500 px-2 pb-0.5 rounded-lg text-white hover:bg-green-400 hover:text-green-900"
                                    onClick={() => onEdit(person)}
                                >
                                    Edit
                                </button>
                                <button
                                    type="button"
                                    className="bg-red-500 px-2 pb-0.5 rounded-lg text-white hover:bg-red-400 hover:text-red-900"
                                    onClick={() => onDelete(person)}
                                >
                                    Delete
                                </button>
                            </div>
                        </td>
                    </tr>
                ))
            ) : (
                <tr>
                    <td colSpan={3} className="text-center">
                        No {role} found.
                    </td>
                </tr>
            )}

            </tbody>
        </table>
        </div>
    );
}

export function IngredientTable() {
    return (
        <div className="w-full overflow-hidden rounded-lg shadow-md">

        <table>
            <thead className="text-left">
                <tr>
                    <th>Nama</th>
                    <th>Unit</th>
                    <th>Total</th>
                    <th className="text-center">Action</th>
                </tr>
            </thead>

            <tbody className="bg-slate-50">

                    <tr
                        className="even:bg-slate-200 hover:bg-gray-300"
                    >
                        <td>Egg</td>
                        <td>pcs</td>
                        <td>10</td>
                        <td>
                            <div className="flex items-start justify-center gap-2">
                                <button
                                    type="button"
                                    className="bg-green-500 px-2 pb-0.5 rounded-lg text-white hover:bg-green-400 hover:text-green-900"
                                >
                                    Edit
                                </button>
                                <button
                                    type="button"
                                    className="bg-red-500 px-2 pb-0.5 rounded-lg text-white hover:bg-red-400 hover:text-red-900"
                                >
                                    Delete
                                </button>
                            </div>
                        </td>
                    </tr>

            </tbody>
        </table>
        </div>
    );
}
