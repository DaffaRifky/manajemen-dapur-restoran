import { NavLink, useLocation } from "react-router";
import { appRoutes, subAppRoutes } from "../routes/routes";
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

            <hr className={`${line} mt-auto`}/> {/* pembatas */}
            {/* bottom */}

            <button className="flex flex-row gap-2 hover:bg-red-500/30 text-red-500 text-left py-1.5 px-2 my-2 rounded-xl w-full" onClick={props.handleLogout}>
                <LogOut />
                Logout
            </button>
        </nav>
    )
}