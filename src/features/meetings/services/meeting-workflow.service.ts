import {
  ACTIVE_CAPACITY_MEETING_STATUSES,
  type ApprovalRequestRecord,
  type CrmUserAccount,
  type DepartmentMeetingRecord,
  type DepartmentMeetingReport,
  type DepartmentMeetingType,
} from "@/types/v3";

export const MAX_MEETINGS_PER_EMPLOYEE_PER_DAY = 2;

export function countEmployeeActiveMeetingsOnDate(
  meetings: readonly DepartmentMeetingRecord[],
  employeeId: string,
  scheduledDate: string,
  excludeMeetingId?: string,
): number {
  return meetings.filter(
    (m) =>
      m.id !== excludeMeetingId &&
      m.assignedEmployeeId === employeeId &&
      m.scheduledDate === scheduledDate &&
      ACTIVE_CAPACITY_MEETING_STATUSES.includes(m.status),
  ).length;
}

export function getDepartmentEmployeesWithCapacity(params: {
  readonly meetings: readonly DepartmentMeetingRecord[];
  readonly users: readonly CrmUserAccount[];
  readonly departmentId: string;
  readonly scheduledDate: string;
  readonly excludeMeetingId?: string;
}): ReadonlyArray<{
  readonly user: CrmUserAccount;
  readonly activeCount: number;
  readonly available: boolean;
}> {
  return params.users
    .filter((u) => u.status === "ACTIVE" && u.departmentId === params.departmentId)
    .map((user) => {
      const activeCount = countEmployeeActiveMeetingsOnDate(
        params.meetings,
        user.employeeId,
        params.scheduledDate,
        params.excludeMeetingId,
      );
      return {
        user,
        activeCount,
        available: activeCount < MAX_MEETINGS_PER_EMPLOYEE_PER_DAY,
      };
    });
}

export interface MeetingAssignmentValidation {
  readonly ok: boolean;
  readonly error?: string;
  readonly activeCount: number;
  readonly suggestedEmployees: readonly CrmUserAccount[];
}

export function canAssignMeetingEmployee(params: {
  readonly meetings: readonly DepartmentMeetingRecord[];
  readonly users: readonly CrmUserAccount[];
  readonly departmentId: string;
  readonly employeeId: string;
  readonly scheduledDate: string;
  readonly excludeMeetingId?: string;
}): MeetingAssignmentValidation {
  const targetUser = params.users.find(
    (u) => u.employeeId === params.employeeId && u.status === "ACTIVE",
  );
  if (!targetUser) {
    return {
      ok: false,
      error: "Selected employee is not active or does not exist.",
      activeCount: 0,
      suggestedEmployees: [],
    };
  }

  if (targetUser.departmentId !== params.departmentId) {
    return {
      ok: false,
      error: `${targetUser.fullName} does not belong to the required meeting department.`,
      activeCount: 0,
      suggestedEmployees: getDepartmentEmployeesWithCapacity(params)
        .filter((e) => e.available)
        .map((e) => e.user),
    };
  }

  const activeCount = countEmployeeActiveMeetingsOnDate(
    params.meetings,
    params.employeeId,
    params.scheduledDate,
    params.excludeMeetingId,
  );

  if (activeCount >= MAX_MEETINGS_PER_EMPLOYEE_PER_DAY) {
    const suggestedEmployees = getDepartmentEmployeesWithCapacity(params)
      .filter((e) => e.available && e.user.employeeId !== params.employeeId)
      .map((e) => e.user);

    const suggestionText =
      suggestedEmployees.length > 0
        ? ` Available in department: ${suggestedEmployees.map((s) => s.fullName).join(", ")}.`
        : " No other employees are available in this department on that date.";

    return {
      ok: false,
      error: `${targetUser.fullName} already has ${activeCount}/${MAX_MEETINGS_PER_EMPLOYEE_PER_DAY} active meetings on ${params.scheduledDate}.${suggestionText}`,
      activeCount,
      suggestedEmployees,
    };
  }

  return {
    ok: true,
    activeCount,
    suggestedEmployees: [],
  };
}

export function createDepartmentMeetingRequest(params: {
  readonly existingMeetings: readonly DepartmentMeetingRecord[];
  readonly leadId: string;
  readonly customerName: string;
  readonly contactPerson: string;
  readonly phone: string;
  readonly email?: string;
  readonly title: string;
  readonly description: string;
  readonly departmentId: string;
  readonly meetingType: DepartmentMeetingType;
  readonly meetingMode: "IN_PERSON" | "ONLINE";
  readonly scheduledDate: string;
  readonly scheduledTime: string;
  readonly location: string;
  readonly priority: "Low" | "Medium" | "High" | "Urgent";
  readonly customerRequirements: string;
  readonly notes?: string;
  readonly requestedBy: string;
}): DepartmentMeetingRecord {
  const now = new Date().toISOString();
  const nextNum = 4001 + params.existingMeetings.length;
  return {
    id: `DMTG-${Date.now()}`,
    meetingCode: `MTG-${nextNum}`,
    leadId: params.leadId,
    customerName: params.customerName,
    contactPerson: params.contactPerson,
    phone: params.phone,
    email: params.email,
    title: params.title,
    description: params.description,
    departmentId: params.departmentId,
    meetingType: params.meetingType,
    meetingMode: params.meetingMode,
    scheduledDate: params.scheduledDate,
    scheduledTime: params.scheduledTime,
    location: params.location,
    priority: params.priority,
    customerRequirements: params.customerRequirements,
    notes: params.notes,
    requestedBy: params.requestedBy,
    assignedEmployeeId: undefined,
    assignedBy: undefined,
    status: "AWAITING_EMPLOYEE_ASSIGNMENT",
    assignmentHistory: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function assignDepartmentMeetingEmployee(params: {
  readonly meetings: readonly DepartmentMeetingRecord[];
  readonly users: readonly CrmUserAccount[];
  readonly meetingId: string;
  readonly employeeId: string;
  readonly assignedById: string;
  readonly assignedByName: string;
  readonly reason: string;
}): {
  readonly ok: boolean;
  readonly error?: string;
  readonly meetings: readonly DepartmentMeetingRecord[];
  readonly suggestedEmployees: readonly CrmUserAccount[];
} {
  const target = params.meetings.find((m) => m.id === params.meetingId);
  if (!target) {
    return {
      ok: false,
      error: "Meeting record not found.",
      meetings: params.meetings,
      suggestedEmployees: [],
    };
  }

  const check = canAssignMeetingEmployee({
    meetings: params.meetings,
    users: params.users,
    departmentId: target.departmentId,
    employeeId: params.employeeId,
    scheduledDate: target.scheduledDate,
    excludeMeetingId: target.id,
  });

  if (!check.ok) {
    return {
      ok: false,
      error: check.error,
      meetings: params.meetings,
      suggestedEmployees: check.suggestedEmployees,
    };
  }

  const now = new Date().toISOString();
  const updated = params.meetings.map((m) =>
    m.id === target.id
      ? {
          ...m,
          assignedEmployeeId: params.employeeId,
          assignedBy: params.assignedById,
          status: "EMPLOYEE_ASSIGNED" as const,
          assignmentHistory: [
            ...m.assignmentHistory,
            {
              id: `MASH-${Date.now()}`,
              meetingId: m.id,
              previousEmployeeId: m.assignedEmployeeId,
              newEmployeeId: params.employeeId,
              assignedById: params.assignedById,
              assignedByName: params.assignedByName,
              reason: params.reason || "Assigned by Sales Manager",
              timestamp: now,
            },
          ],
          updatedAt: now,
        }
      : m,
  );

  return {
    ok: true,
    meetings: updated,
    suggestedEmployees: [],
  };
}

export function buildMeetingReportApprovalRequest(params: {
  readonly meeting: DepartmentMeetingRecord;
  readonly report: DepartmentMeetingReport;
}): ApprovalRequestRecord {
  const now = new Date().toISOString();
  return {
    id: `APR-${Date.now()}`,
    type: "MEETING_REPORT",
    leadId: params.meeting.leadId,
    customerName: params.meeting.customerName,
    requestedById: params.report.submittedById,
    requestedByName: params.report.submittedByName,
    assignedEmployeeId: params.meeting.assignedEmployeeId,
    departmentId: params.meeting.departmentId,
    relatedEntityId: params.meeting.id,
    title: `Meeting Report — ${params.meeting.customerName} (${params.meeting.meetingCode})`,
    details: params.report.discussionSummary,
    supportingNotes: params.report.followUpRecommendation,
    status: "PENDING",
    submittedAt: now,
    updatedAt: now,
  };
}
