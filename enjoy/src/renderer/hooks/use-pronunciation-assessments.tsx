import { t } from "i18next";

export const usePronunciationAssessments = () => ({
  async createAssessment(_params: { language: string; recording?: RecordingType; reference?: string; targetId?: string; targetType?: string }) {
    throw new Error(t("pronunciationAssessmentUnavailable"));
  },
});
