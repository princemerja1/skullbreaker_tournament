import { StageStatus, TournamentStatus, StageType } from "./index";
import { TeamStanding, TiebreakerFlag } from "./qualifier";

export type ExceptionSeverity = "BLOCKER" | "WARNING" | "INFO";

export type ExceptionType =
  | "MISSING_SCORES"
  | "UNVERIFIED_SCORES"
  | "CUTOFF_TIE"
  | "INCOMPLETE_STAGE"
  | "DISQUALIFIED_TEAM"
  | "INVALID_CONFIGURATION"
  | "UPSTREAM_PENDING"
  | "NO_GROUPS"
  | "NO_MATCHES"
  | "STALE_STANDINGS";

export interface WorkflowBlocker {
  id: string;
  severity: ExceptionSeverity;
  type: ExceptionType;
  title: string;
  description: string;
  entityId?: string; // stage_id, group_id, or match_id
  entityType?: "stage" | "group" | "match" | "team";
  actionLabel?: string;
  actionTarget?: string; // e.g., "scorekeeper", "draw", "tiebreak", "matches", "config"
}

export type ActionUrgency = "critical" | "warning" | "primary" | "neutral";

export type NextActionType =
  | "FIX_CONFIGURATION"
  | "LOCK_ROSTER"
  | "REVIEW_DRAW"
  | "COMMIT_DRAW"
  | "GENERATE_MATCHES"
  | "DISPATCH_CREDENTIALS"
  | "ENTER_RESULTS"
  | "VERIFY_RESULTS"
  | "RESOLVE_TIE"
  | "REVIEW_ADVANCEMENT"
  | "CONFIRM_ADVANCEMENT"
  | "CONFIGURE_NEXT_STAGE"
  | "FINALIZE_QUALIFICATION"
  | "STANDBY";

export interface NextActionInfo {
  type: NextActionType;
  title: string;
  description: string;
  reason: string;
  affectedEntities?: {
    type: "stage" | "group" | "match" | "team";
    name: string;
    id: string;
  }[];
  urgency: ActionUrgency;
  actionTarget: string; // tab or modal trigger
  buttonText: string;
  isDangerous?: boolean;
}

export interface StageOperationalProgress {
  stageId: string;
  stageName: string;
  stageOrder: number;
  stageType: StageType;
  status: StageStatus;
  totalTeams: number;
  totalGroups: number;
  qualifyCount: number | null;
  totalMatches: number;
  completedMatches: number;
  verifiedMatches: number;
  hasCutoffTies: boolean;
  qualifiedTeamsCount: number;
  isReadyForAdvancement: boolean;
  isUpstreamCompleted: boolean;
  isFinalStage: boolean;
}

export interface QualifierCockpitState {
  tournamentId: string;
  tournamentName: string;
  tournamentStatus: TournamentStatus;
  activeStageId: string;
  activeStageOrder: number;
  activeStageName: string;
  activeStageStatus: StageStatus;
  stagesProgress: StageOperationalProgress[];
  nextAction: NextActionInfo;
  blockers: WorkflowBlocker[];
  warnings: WorkflowBlocker[];
  infoAlerts: WorkflowBlocker[];
  stats: {
    totalStages: number;
    completedStages: number;
    activeStageIndex: number;
    totalVerifiedTeams: number;
    pendingExceptionsCount: number;
  };
}
