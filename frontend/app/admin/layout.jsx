import AdminShell from "./AdminShell";

export default function layoutadmin({ children }) {
    return (
        <AdminShell>
            {children}
        </AdminShell>
    )
}
