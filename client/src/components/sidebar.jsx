import { NavLink, useLocation } from "react-router";
import { appRoutes, subAppRoutes } from "../routes/routes";
import { getSupabaseSession } from "../lib/supabaseSession";
import { useQuery } from "@tanstack/react-query";
import {
    IdCard,
    ChevronDown,
    ChevronUp,
    X,
    LogOut
} from "lucide-react";
import { useState } from "react";

export default function Sidebar(props){
    // styling tailwind
    const line = "w-full mx-auto rounded-2xl opacity-50"
    const button = "block text-left p-1.5 mt-2 rounded-xl hover:cursor-pointer"
    const unactivebutton = `${button} hover:bg-[#596475] text-white`
    const activeButton = `${button} bg-[#e6a23c] text-black`

    // hooks, variables, and functions
    const [ddActive, setddActive] = useState(false) // check apakah dropdown aktif
    function handleDD(){
        setddActive((active) => !active) // mengubah isi ddActive menjadi true dan sebaliknya
    }

    // check apakah dropdown aktif atau link didalam dropdown aktif
    const location = useLocation();
    const visibleAppRoutes = appRoutes.filter(({ role }) => role === props.role);
    const visibleSubAppRoutes = subAppRoutes.filter(({ role }) => role === props.role);
    const isStaffRoute = visibleSubAppRoutes.some(({ path }) => location.pathname === path);
    const staffOpen = ddActive || isStaffRoute;

    // display informasi user beserta hari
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
        <nav
            className={`${props.isOpen ? "translate-x-0 duration-300" : "-translate-x-full duration-300"} lg:translate-x-0 flex flex-col lg:shadow-none shadow-lg h-screen w-64 fixed inset-y-0 left-0 z-50 overflow-y-auto bg-[#1F2232] text-white border-r-2 border-black px-4`}
        >

            {/* top */}
            <div className="flex flex-row  items-center">
                <p className="bg-[#E6A23C] p-2 my-2 text-xl mx-auto text-black">LOGO</p>
                <button
                    className="bg-[#E6A23C] p-2 my-2 text-xl mx-auto text-black lg:hidden"
                    onClick={props.handleToggleMenu}
                >
                    <X />
                </button>
            </div>

            <hr className={line}/> {/* pembatas */}

            {/* middle */}
            {visibleAppRoutes.map(({ label, path, icon }) => (
                <NavLink
                key={path}
                to={path}
                className={({ isActive }) => isActive ? activeButton : unactivebutton }>
                    <div className="flex flex-row gap-2 w-full">
                        {icon}
                        {label}
                    </div>
                </NavLink>
            ))}

            {visibleSubAppRoutes.length > 0 &&
                <>
                    <button
                    onClick={handleDD}
                    className={`${unactivebutton} w-full`}
                    disabled={isStaffRoute}>
                        <div className="flex flex-row gap-2 w-full">
                            <IdCard />
                            Staff
                            <div className="ml-auto">
                                {staffOpen ? <ChevronUp /> : <ChevronDown />}
                            </div>
                        </div>
                    </button>

                    {staffOpen &&
                        <div className="flex flex-row">
                            <div className="w-0.5 h-30 bg-amber-50 my-2.25 mx-4 rounded-2xl"></div>
                            <div className="w-full">
                                {visibleSubAppRoutes.map(({ label, path, icon }) => (
                                    <NavLink
                                    key={path}
                                    to={path}
                                    className={({ isActive }) =>isActive ? activeButton : unactivebutton }>
                                        <div className="flex flex-row gap-2 w-full">
                                            {icon}
                                            {label}
                                        </div>
                                    </NavLink>
                                ))}
                            </div>
                        </div>
                    }
                </>
            }

            <div className="flex flex-col w-full gap-2 items-center mt-auto">

                {/* mendisplay informasi user */}
                <div className="flex flex-col px-4 py-2 border border-black/50 text-black rounded-xl bg-gray-50">
                    <p className="font-bold text-xl">
                        {data?.user.username}
                    </p>
                    <p className="text-sm text-black/70">
                        {data?.user.role} of restaurant {data?.restaurant.name}
                    </p>

                    <hr className="my-2"/>

                    <p>
                        {showDate}, {showTime}
                    </p>
                </div>

                <hr className={`${line}`}/> {/* pembatas */}
            </div>
            {/* bottom */}

            <button className="flex flex-row gap-2 hover:bg-red-500/30 text-red-500 text-left py-1.5 px-2 my-2 rounded-xl w-full" onClick={props.handleLogout}>
                <LogOut />
                Logout
            </button>
        </nav>
    )
}