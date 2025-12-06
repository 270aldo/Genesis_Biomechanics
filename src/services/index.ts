// ============================================
// GENESIS BIOMECHANICS - SERVICES INDEX
// ============================================

export { analysisService } from './analysis';
export { quotaService } from './quota';
export { authService } from './auth';
export {
  eventBus,
  emitAnalysisCompleted,
  emitIssueDetected,
  emitQuotaDepleted,
  emitUpgradeRequested,
  onAgentRecommendation,
} from './events';
