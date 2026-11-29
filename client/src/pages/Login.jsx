import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import { supabase } from "../lib/supabase";
import LoginForm from "../form/loginForm";

export default function Login(){
    const [hasSession, setSession] = useState(null)
    const [checkFailed, setFailed] = useState(false)

    useEffect(() => {
        let active = true

        supabase.auth.getSession().then(({data, error}) => {
            if (!active) return

            if (error) {
                console.error("could not check session:", error)
                setFailed(true)
                return
            }

            setSession(Boolean(data.session))
        }).catch((error) => {
            if (!active) return
            console.error("could not check session:", error)
            setFailed(true)
        })

        return () => {
            active = false
        }
    })

    if (hasSession === null && !checkFailed) return null
    if (checkFailed) return <p role="alert">Could not verify your session. Please try again.</p>
    if (hasSession) return <Navigate to="/dashboard" replace/>

    return(
        <div className="flex flex-col min-h-screen items-center justify-center">
            <LoginForm />
        </div>
    )
}