import { AdminShell, type AdminShellProps } from "./AdminShell";

/**
 * Shown instead of an admin form when the storage (Vercel Blob) can't be read.
 * Showing the bundled defaults there would invite saving them over the real data.
 */
export function AdminStorageError(props: Omit<AdminShellProps, "children">) {
  return (
    <AdminShell {...props}>
      <div role="alert" className="max-w-2xl rounded-soft bg-nm-surface p-6 shadow-soft-sm">
        <h2 className="font-heading text-2xl text-nm-text">No se puede cargar esta sección</h2>
        <p className="mt-3 text-nm-muted">
          No se pudo leer el almacenamiento (Vercel Blob). Tus datos no se perdieron, pero por seguridad no se muestran
          ni se pueden guardar cambios hasta que el almacenamiento vuelva a funcionar. Mostrarte los datos de ejemplo
          podría hacer que los guardes encima de los reales.
        </p>
        <p className="mt-3 text-nm-muted">
          La causa más común es que se agotó el cupo mensual del plan de Vercel Blob. Podés revisarlo en Vercel, en
          Storage, pestaña Usage. Cuando se restablezca, recargá esta página.
        </p>
        <a
          href=""
          className="nm-transition mt-5 inline-flex h-10 items-center rounded-pill bg-nm-surface px-4 text-sm text-nm-text shadow-soft-sm hover:shadow-soft"
        >
          Reintentar
        </a>
      </div>
    </AdminShell>
  );
}
