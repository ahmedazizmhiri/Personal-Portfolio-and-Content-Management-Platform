export const dynamic = "force-dynamic";

import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { getAdminContentSnapshot } from "@/lib/cms";
import { offersDesignTexts } from "@/lib/design-texts";
import type { Row } from "@/lib/firebase/database";
import { requireAdminPage } from "@/lib/security/admin-auth";

export default async function AdminPage() {
  const admin = await requireAdminPage({ next: "/admin", requireMfa: true });
  const content = await getAdminContentSnapshot();

  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen">
      <AdminDashboard
        content={content}
        email={admin.user.email ?? undefined}
        offersDesignTexts={offersDesignTexts(content as Record<string, Row[]>)}
      />
    </main>
  );
}
