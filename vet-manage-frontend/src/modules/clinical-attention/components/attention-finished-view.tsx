import { PrescriptionSection } from '../../prescriptions/components/prescription-section';
import type { PrescriptionSnapshot } from '../../prescriptions/hooks/use-prescription';
import type { ClinicalAttentionContext } from '../../scheduling/appointments/types';
import { AttentionConsultationSection } from './attention-consultation-section';

type Props = {
  context: ClinicalAttentionContext;
  prescriptionReloadKey: number;
  onPrescriptionSnapshot: (snapshot: PrescriptionSnapshot) => void;
};

export function AttentionFinishedView({ context, prescriptionReloadKey, onPrescriptionSnapshot }: Props) {
  const attention = context.clinicalAttention;

  return (
    <>
      <AttentionConsultationSection
        reasonForVisit={attention?.reasonForVisit ?? ''}
        diagnosis={attention?.diagnosis ?? ''}
        observations={attention?.observations ?? ''}
        errors={{}}
        readOnly
        metaLabel={attention?.createdAtLabel ? `Registrada el ${attention.createdAtLabel}` : undefined}
      />

      <div id="ca-prescription">
        <PrescriptionSection
          appointmentId={context.appointmentId}
          reloadKey={prescriptionReloadKey}
          readOnly
          onSnapshotChange={onPrescriptionSnapshot}
        />
      </div>
    </>
  );
}
