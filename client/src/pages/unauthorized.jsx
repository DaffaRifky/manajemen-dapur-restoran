export default function Unauthorized() {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-2 px-4 text-center">
            <h1 className="text-3xl font-bold">Access denied</h1>
            <p>You do not have permission to view this page.</p>
        </main>
    );
}
