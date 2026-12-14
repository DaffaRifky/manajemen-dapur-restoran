import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import { Navigate, useLocation, Outlet } from "react-router";

export default function ProtectedRoutes(){
    const [status, setStatus] = useState("loading")
    const [role, setRole] = useState(null)
    const location = useLocation()

    useEffect(() => {
        let isMounted = true
        let requestId = 0

        async function loadRole(session) {
            const currentRequestId = ++requestId
            if (!session) {
                if (isMounted && currentRequestId === requestId) {
                    setRole(null)
                    setStatus("unauthed")
                }
                return
            }

            if (isMounted && currentRequestId === requestId) setStatus("loading")
            try {
                const response = await fetch("/api/auth/user", {
                    headers: {
                        Authorization: `Bearer ${session.access_token}`,
                    },
                })

                if (!response.ok) {
                    throw new Error(`Could not verify user role (${response.status})`)
                }

                const { user } = await response.json()
                if (typeof user?.role !== "string") {
                    throw new Error("User profile did not include a role")
                }

                if (isMounted && currentRequestId === requestId) {
                    setRole(user.role)
                    setStatus("authed")
                }
            } catch (error) {
                console.error("Could not verify user role:", error)
                if (isMounted && currentRequestId === requestId) {
                    setRole(null)
                    setStatus("error")
                }
            }
        }

        supabase.auth.getSession().then(({ data, error }) => {
            if (!isMounted) return
            if (error) throw error
            return loadRole(data.session)
        }).catch((error) => {
            console.error("Could not verify session:", error)
            if (isMounted) setStatus("error")
        })

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            void loadRole(session)
        })

        return () => {
            isMounted = false;
            subscription.unsubscribe();
        }
    }, []);

    if (status === "loading") {
        return <p role="status">Verifying access...</p>
    }

    if (status === "error") {
        return <p role="alert">Could not verify your account. Please refresh and try again.</p>
    }

    if (status === "unauthed") {
        return (
            <Navigate
                to = "/login"
                replace
                state = {{from: location.pathname}}
            />
        )
    }

    return <Outlet context={role} />
}