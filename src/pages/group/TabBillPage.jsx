import { Download } from 'lucide-react';
import { useParams } from 'react-router-dom';

import GroupBillCard from '@/components/group/GroupBillCard';
import { Page, PageHeader } from '@/components/layout/Page';
import RequireAuth from '@/components/layout/RequireAuth';
import { Button } from '@/components/ui';

/** The whole Group Tab as one bill. */
export default function TabBillPage() {
  const { id } = useParams();
  return (
    <RequireAuth title="Group Bill">
      <Page
        footer={
          <Button block size="lg" icon={Download} onClick={() => window.print()}>
            Download PDF
          </Button>
        }
      >
        <PageHeader title="Group Bill" fallback="/bill" />
        <div className="px-4 pb-4">
          <GroupBillCard tabId={id} />
        </div>
      </Page>
    </RequireAuth>
  );
}
