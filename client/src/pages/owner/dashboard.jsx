import { Card } from "../../components/cards"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { getSupabaseSession } from "../../lib/supabaseSession";
import { useQuery } from "@tanstack/react-query";

export default function Dashboard() {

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

    return(
        <>
        <div className="grid gap-7 xs:grid-cols-2 lg:grid-cols-4 ">
            <Card height={120} > </Card>
            <Card height={120} > </Card>
            <Card height={120} > </Card>
            <Card height={120} > </Card>
        </div>
        <div className="grid gap-7 md:grid-cols-4 lg:grid-cols-5 mt-6">
            <div className="col-span-2">
                <Card height={400}>
                    <div className="bg-gray-300 hover:bg-gray-400 w-10 h-10 rounded-full shadow-md mr-auto -ml-5 flex items-center justify-center"><ChevronLeft /></div>
                    <div className="bg-gray-300 hover:bg-gray-400 w-10 h-10 rounded-full shadow-md ml-auto -mr-5 flex items-center justify-center"><ChevronRight /></div>
                </Card>
            </div>
            <div className="col-span-2 lg:col-span-3">
                <Card height={400}/>
            </div>
            <p>welcome {data?.user.username}</p>
            <p>you are logged in as the {data?.user.role} of {data?.restaurant.name} Restaurant</p>

        </div>
        </>
    )
}