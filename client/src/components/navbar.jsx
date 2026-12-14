import { Menu } from "lucide-react"
import { getSupabaseSession } from "../lib/supabaseSession";
import { useQuery } from "@tanstack/react-query";

export default function Navbar(props) {
    const { data, /* isPending,  error */ } = useQuery({
        queryKey: ["authed-user"],
        queryFn: async () => {
            const session = await getSupabaseSession()

            if (!session) throw new Error("No active session")

            const response = await fetch("/api/auth/user", {
            headers: {
                Authorization: `Bearer ${session.access_token}`,
            },
            });

            if (!response.ok) {
            throw new Error(`Could not load user (${response.status})`);
            }

            return response.json();
        },
    });

    const date = new Date();
    const showTime = date.getHours() + ':' + date.getMinutes();
    const showDate = date.getDay() + '/' + date.getMonth() + "/" + date.getFullYear();

    return(
        <div className="fixed top-0 left-0 right-0 lg:left-64 z-25 duration-300 h-15 bg-white shadow border-b-2 border-gray-200 flex items-center px-8 gap-4">
            <button
                className="p-2 rounded-lg bg-[#1f2232] hover:bg-[#e6a23c] text-[#f4ebbe] hover:text-[#1f2232] lg:hidden transition-colors duration-200"
                onClick={props.handleToggleMenu}
            >
                <Menu />
            </button>
            {props.children}

            <div className="flex ml-auto gap-2 items-center">

                <div>
                    <p className="flex flex-col px-4 border border-black/50 text-black rounded-lg bg-gray-50">
                        {showDate}, {showTime}
                    </p>
                </div>

                <div className="flex flex-col px-4 border border-black/50 text-black rounded-xl bg-gray-50">
                    <p className="font-bold text-xl">
                        {data?.user.username}
                    </p>
                    <p className="text-sm text-black/50">
                        {data?.user.role} of restaurant {data?.restaurant.name}
                    </p>
                </div>
            </div>
        </div>
    )
}