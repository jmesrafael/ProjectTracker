export type NotificationTask = {
  taskId: string;
  projectId: string;
  projectName: string;
  label: string;
  dueDate: string | null;
  daysLeft: string;
};

export type NotificationsPayload = {
  overdue: NotificationTask[];
  dueSoon: NotificationTask[];
};
