export default function Table(){
    const staff = [
        { name: "Ayu Lestari", email: "ayu.lestari@example.com" },
        { name: "Budi Santoso", email: "budi.santoso@example.com" },
        { name: "Budi Santoso", email: "budi.santoso@example.com" },
        { name: "Budi Santoso", email: "budi.santoso@example.com" },
        { name: "Citra Dewi", email: "citra.dewi@example.com" }
    ]

    return(
        <div className="w-full overflow-hidden rounded-lg shadow-md">
            <table className="w-full ">
                <thead className="text-left bg-indigo-500 text-white">
                    <tr>
                        <th >Name</th>
                        <th >Email</th>
                        <th className="text-center">Action</th>
                    </tr>
                </thead>
                <tbody className="bg-slate-50">
                    {staff.map((person) => (
                        <tr key={person.email} className="even:bg-slate-200 hover:bg-gray-300">
                            <td>{person.name}</td>
                            <td>{person.email}</td>
                            <td>
                                <div className="flex items-start justify-center gap-2">
                                    <button
                                        type="button"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}